import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import {
  configureSimulationEngine,
  simulateClassification,
  simulationLimits,
  type Prediction,
} from '@/demo/engine';
import { sampleMetrics, scenarios, tiers, type Scenario } from '@/demo/fixtures';
import './demo.css';

type ImageSelection = {
  name: string;
  url: string;
  base64: string;
  pixels: ImageData;
  bytes: number;
};

type JsonRecord = Record<string, unknown>;

type MetricSnapshot = {
  requests_total: number;
  inferences_total: number;
  errors_total: number;
  error_rate: number;
  uptime_seconds: number;
  latency_ms: { p50: number; p95: number; p99: number };
  queue: { depth: number; capacity: number };
  batching: { batches_total: number; average_batch_size: number };
  memory: { process_rss_bytes: number; system_used_bytes: number; system_total_bytes: number; system_percent: number };
  model: { ready: boolean; name: string; device: string };
  dependencies: { redis_connected: boolean; demo_mode: boolean };
};

type Classification = {
  predictions: Prediction[];
  processing_ms: number;
  model: string;
  device: string;
  source: 'Live API' | 'Browser simulation';
  roundTripMs: number;
};

const API_KEY = 'demo-starter-key';
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const apiRoot = (() => {
  const url = new URL(
    import.meta.env.VITE_INFERENCE_API_URL || 'https://py-torch-inference-api.replit.app/demo',
    window.location.href,
  );
  url.search = '';
  url.hash = '';
  const path = url.pathname.replace(/\/+$/, '');
  if (path.endsWith('/demo')) url.pathname = path.slice(0, -'/demo'.length) || '/';
  return url.toString().replace(/\/+$/, '');
})();

function isObject(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function requestJson(path: string, init: RequestInit = {}): Promise<{ response: Response; data: JsonRecord }> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(`${apiRoot}${path}`, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json', ...init.headers },
    });
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      throw new Error('The endpoint returned an HTML page instead of JSON.');
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new Error('The endpoint did not return valid JSON.');
    }
    if (!isObject(payload)) throw new Error('The endpoint returned an unexpected JSON shape.');
    if (!response.ok) {
      throw new Error(`The API returned HTTP ${response.status}.`);
    }
    return { response, data: payload };
  } finally {
    window.clearTimeout(timeout);
  }
}

function percentile(values: number[], pct: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * pct) - 1)].toFixed(2));
}

function bytesLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Not exposed';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit ? 1 : 0)} ${units[unit]}`;
}

function pretty(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

function createClientMetrics(): MetricSnapshot {
  return {
    requests_total: 0,
    inferences_total: 0,
    errors_total: 0,
    error_rate: 0,
    uptime_seconds: 0,
    latency_ms: { p50: 0, p95: 0, p99: 0 },
    queue: { depth: 0, capacity: simulationLimits.queueCapacity },
    batching: { batches_total: 0, average_batch_size: 0 },
    memory: { process_rss_bytes: 0, system_used_bytes: 0, system_total_bytes: 0, system_percent: 0 },
    model: { ready: true, name: 'ResNet-18-style browser simulator', device: 'browser · CPU' },
    dependencies: { redis_connected: false, demo_mode: true },
  };
}

async function prepareImage(file: File): Promise<ImageSelection> {
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!supportedTypes.includes(file.type)) {
    throw new Error('Choose a JPEG, PNG, or WebP image.');
  }
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB.');

  const bitmap = await createImageBitmap(file);
  if (bitmap.width * bitmap.height > 20_000_000) {
    bitmap.close();
    throw new Error('The image is too large to process in this browser demo.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    bitmap.close();
    throw new Error('This browser could not prepare the image for inference.');
  }
  context.drawImage(bitmap, 0, 0, 64, 64);
  bitmap.close();
  const pixels = context.getImageData(0, 0, 64, 64);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The selected image could not be read.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
  const comma = dataUrl.indexOf(',');
  if (comma < 0) throw new Error('The selected image could not be encoded.');
  return {
    name: file.name || 'Generated sample',
    url: URL.createObjectURL(file),
    base64: dataUrl.slice(comma + 1),
    pixels,
    bytes: file.size,
  };
}

async function makeSampleImage(): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas image generation is not available in this browser.');
  const sky = context.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, '#dce8ed');
  sky.addColorStop(0.56, '#8db1b4');
  sky.addColorStop(1, '#425f61');
  context.fillStyle = sky;
  context.fillRect(0, 0, 512, 384);
  context.fillStyle = '#f3d997';
  context.beginPath();
  context.arc(405, 72, 34, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#627f7b';
  context.beginPath();
  context.moveTo(0, 275);
  context.lineTo(135, 113);
  context.lineTo(231, 256);
  context.lineTo(335, 98);
  context.lineTo(512, 279);
  context.lineTo(512, 384);
  context.lineTo(0, 384);
  context.fill();
  context.fillStyle = '#eef0e7';
  context.beginPath();
  context.moveTo(99, 156);
  context.lineTo(135, 113);
  context.lineTo(166, 159);
  context.lineTo(142, 150);
  context.lineTo(126, 161);
  context.fill();
  context.fillStyle = '#223c3e';
  context.fillRect(0, 324, 512, 60);
  context.fillStyle = '#e7f0e9';
  context.font = '600 14px monospace';
  context.fillText('INFERENCE LAB · LOCAL SAMPLE', 20, 359);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('The browser could not create a sample image.'));
    }, 'image/jpeg', 0.92);
  });
  return new File([blob], 'inference-lab-sample.jpg', { type: 'image/jpeg' });
}

function coerceMetrics(value: JsonRecord): MetricSnapshot | null {
  const latency = value.latency_ms;
  const queue = value.queue;
  const batching = value.batching;
  const memory = value.memory;
  const model = value.model;
  const dependencies = value.dependencies;
  if (
    !isObject(latency) ||
    !isObject(queue) ||
    !isObject(batching) ||
    !isObject(memory) ||
    !isObject(model) ||
    !isObject(dependencies)
  ) return null;
  return {
    requests_total: Number(value.requests_total) || 0,
    inferences_total: Number(value.inferences_total) || 0,
    errors_total: Number(value.errors_total) || 0,
    error_rate: Number(value.error_rate) || 0,
    uptime_seconds: Number(value.uptime_seconds) || 0,
    latency_ms: {
      p50: Number(latency.p50) || 0,
      p95: Number(latency.p95) || 0,
      p99: Number(latency.p99) || 0,
    },
    queue: { depth: Number(queue.depth) || 0, capacity: Number(queue.capacity) || 128 },
    batching: {
      batches_total: Number(batching.batches_total) || 0,
      average_batch_size: Number(batching.average_batch_size) || 0,
    },
    memory: {
      process_rss_bytes: Number(memory.process_rss_bytes) || 0,
      system_used_bytes: Number(memory.system_used_bytes) || 0,
      system_total_bytes: Number(memory.system_total_bytes) || 0,
      system_percent: Number(memory.system_percent) || 0,
    },
    model: {
      ready: Boolean(model.ready),
      name: String(model.name || 'Model'),
      device: String(model.device || '—'),
    },
    dependencies: {
      redis_connected: Boolean(dependencies.redis_connected),
      demo_mode: Boolean(dependencies.demo_mode),
    },
  };
}

export default function DemoPage() {
  const imageInput = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const startedAt = useRef(performance.now());
  const latencyHistory = useRef<number[]>([]);
  const imageRef = useRef<ImageSelection | null>(null);
  const [image, setImage] = useState<ImageSelection | null>(null);
  const [imageError, setImageError] = useState('');
  const [backendLive, setBackendLive] = useState(false);
  const [backendStatus, setBackendStatus] = useState('Checking API…');
  const [backendMessage, setBackendMessage] = useState('');
  const [metrics, setMetrics] = useState<MetricSnapshot>(createClientMetrics);
  const [liveMetrics, setLiveMetrics] = useState<MetricSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [burstBusy, setBurstBusy] = useState(false);
  const [burstCount, setBurstCount] = useState(4);
  const [result, setResult] = useState<Classification | null>(null);
  const [burstResults, setBurstResults] = useState<Classification[]>([]);
  const [burstSummary, setBurstSummary] = useState('');
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(scenarios[0]);
  const [scenarioRun, setScenarioRun] = useState<Scenario | null>(null);
  const [chartMetric, setChartMetric] = useState('p95_ms');
  const [queueDepth, setQueueDepth] = useState(0);
  const [announcement, setAnnouncement] = useState('');

  const activateSimulation = useCallback((reason: string) => {
    setBackendLive(false);
    setLiveMetrics(null);
    setBackendStatus('Standalone simulation');
    setBackendMessage(reason);
  }, []);

  const refreshMetrics = useCallback(async () => {
    if (!backendLive) return;
    try {
      const { data } = await requestJson('/metrics/data');
      const next = coerceMetrics(data);
      if (!next) throw new Error('Metrics response shape was not recognized.');
      setLiveMetrics(next);
    } catch {
      activateSimulation('Metrics endpoint unavailable or non-JSON. All controls remain available locally.');
    }
  }, [activateSimulation, backendLive]);

  useEffect(() => {
    document.title = 'Inference Lab · Interactive Demo';
    configureSimulationEngine(setQueueDepth, (size) => {
      setMetrics((current) => ({
        ...current,
        batching: {
          batches_total: current.batching.batches_total + 1,
          average_batch_size:
            (current.batching.average_batch_size * current.batching.batches_total + size) /
            (current.batching.batches_total + 1),
        },
      }));
    });
    return () => {
      if (imageRef.current) URL.revokeObjectURL(imageRef.current.url);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function checkBackend() {
      try {
        const [{ data: ready }, { data: snapshot }] = await Promise.all([
          requestJson('/health/ready'),
          requestJson('/metrics/data'),
        ]);
        if (ready.status !== 'ready' || ready.model_loaded !== true) {
          throw new Error('The API model is not ready.');
        }
        const parsedMetrics = coerceMetrics(snapshot);
        if (!parsedMetrics) throw new Error('The metrics endpoint returned an unexpected response.');
        if (!active) return;
        setBackendLive(true);
        setBackendStatus('Live API connected');
        setBackendMessage('');
        setLiveMetrics(parsedMetrics);
      } catch {
        if (active) activateSimulation('Backend routes are unavailable here. Images, batching, scenarios, and telemetry run in this browser.');
      }
    }
    void checkBackend();
    return () => {
      active = false;
    };
  }, [activateSimulation]);

  useEffect(() => {
    if (!backendLive) return;
    const interval = window.setInterval(() => void refreshMetrics(), 15_000);
    return () => window.clearInterval(interval);
  }, [backendLive, refreshMetrics]);

  const displayedMetrics = liveMetrics || metrics;
  const history = useMemo(() => sampleMetrics, []);
  const chartMax = useMemo(() => {
    const values = history.map((item) => Number(item[chartMetric as keyof (typeof history)[number]]) || 0);
    return Math.max(1, ...values);
  }, [chartMetric, history]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!liveMetrics) {
        setMetrics((current) => ({ ...current, uptime_seconds: Math.floor((performance.now() - startedAt.current) / 1000) }));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [liveMetrics]);

  const recordLocalCompletion = useCallback((processingMs: number) => {
    latencyHistory.current = [...latencyHistory.current.slice(-199), processingMs];
    setMetrics((current) => {
      const nextHistory = latencyHistory.current;
      const requests = current.requests_total + 1;
      return {
        ...current,
        requests_total: requests,
        inferences_total: current.inferences_total + 1,
        error_rate: requests ? current.errors_total / requests : 0,
        latency_ms: {
          p50: percentile(nextHistory, 0.5),
          p95: percentile(nextHistory, 0.95),
          p99: percentile(nextHistory, 0.99),
        },
      };
    });
  }, []);

  const setSelectedFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setImageError('');
    try {
      const prepared = await prepareImage(file);
      if (imageRef.current) URL.revokeObjectURL(imageRef.current.url);
      imageRef.current = prepared;
      setImage(prepared);
      setResult(null);
      setBurstResults([]);
      setAnnouncement(`${prepared.name} is ready for classification.`);
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'This image could not be prepared.');
    }
  }, []);

  const makeSample = useCallback(async () => {
    try {
      await setSelectedFile(await makeSampleImage());
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Could not generate a sample image.');
    }
  }, [setSelectedFile]);

  const fetchLiveClassification = useCallback(async (selection: ImageSelection): Promise<Classification> => {
    const started = performance.now();
    const { data } = await requestJson('/v1/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': API_KEY },
      body: JSON.stringify({ image_base64: selection.base64 }),
    });
    if (!Array.isArray(data.predictions)) throw new Error('Classification response did not contain predictions.');
    return {
      predictions: data.predictions as Prediction[],
      processing_ms: Number(data.processing_ms) || performance.now() - started,
      model: String(data.model || 'ResNet-18'),
      device: String(data.device || 'API device'),
      source: 'Live API',
      roundTripMs: performance.now() - started,
    };
  }, []);

  const classifyLocally = useCallback(async (selection: ImageSelection): Promise<Classification> => {
    const started = performance.now();
    const simulated = await simulateClassification(selection.pixels);
    recordLocalCompletion(simulated.processing_ms);
    return {
      predictions: simulated.predictions,
      processing_ms: simulated.processing_ms,
      model: 'ResNet-18-style simulator',
      device: 'browser · CPU',
      source: 'Browser simulation',
      roundTripMs: performance.now() - started,
    };
  }, [recordLocalCompletion]);

  const runSingle = useCallback(async () => {
    const selection = imageRef.current;
    if (!selection || busy) return;
    setBusy(true);
    setResult(null);
    try {
      if (backendLive) {
        try {
        const live = await fetchLiveClassification(selection);
        setResult(live);
        setAnnouncement(`Live classification complete. Top result: ${live.predictions[0]?.label || 'No label'}.`);
        return;
        } catch {
          activateSimulation('Live classification failed or returned non-JSON. Continuing with local inference.');
        }
      }
      const local = await classifyLocally(selection);
      setResult(local);
      setAnnouncement(`Simulated classification complete. Top result: ${local.predictions[0]?.label || 'No label'}.`);
    } catch {
      setImageError('The browser simulator could not process this image. Try another image.');
    } finally {
      setBusy(false);
    }
  }, [activateSimulation, backendLive, busy, classifyLocally, fetchLiveClassification]);

  const runBurst = useCallback(async () => {
    const selection = imageRef.current;
    if (!selection || burstBusy) return;
    setBurstBusy(true);
    setBurstResults([]);
    setBurstSummary('Starting concurrent requests…');
    const count = burstCount;
    try {
      if (backendLive) {
        try {
          const liveResults = await Promise.all(
            Array.from({ length: count }, () => fetchLiveClassification(selection)),
          );
          setBurstResults(liveResults);
          setBurstSummary(`${liveResults.length} live requests completed.`);
          setAnnouncement(`Concurrent burst complete. ${liveResults.length} live requests succeeded.`);
          return;
        } catch {
          activateSimulation('A burst request failed or returned non-JSON. Re-running the burst in the local simulator.');
        }
      }
      const localResults = await Promise.all(
        Array.from({ length: count }, () => classifyLocally(selection)),
      );
      setBurstResults(localResults);
      const successful = localResults.filter((item) => item.predictions.length > 0).length;
      setBurstSummary(`${successful} simulated requests completed · ${localResults.length} requests submitted.`);
      setAnnouncement(`Concurrent simulated burst complete. ${successful} requests succeeded.`);
    } catch {
      setBurstSummary('The browser demo queue is busy. Wait briefly and retry.');
    } finally {
      setBurstBusy(false);
    }
  }, [activateSimulation, backendLive, burstBusy, burstCount, classifyLocally, fetchLiveClassification]);

  const selectScenario = useCallback((scenario: Scenario) => {
    setSelectedScenario(scenario);
    setScenarioRun(null);
  }, []);

  const runScenario = useCallback(() => {
    if (selectedScenario) setScenarioRun(selectedScenario);
  }, [selectedScenario]);

  const retryBackend = useCallback(async () => {
    setBackendStatus('Checking API…');
    setBackendMessage('');
    try {
      const [{ data: ready }, { data: snapshot }] = await Promise.all([
        requestJson('/health/ready'),
        requestJson('/metrics/data'),
      ]);
      const parsedMetrics = coerceMetrics(snapshot);
      if (ready.status !== 'ready' || ready.model_loaded !== true || !parsedMetrics) {
        throw new Error('The API is not ready.');
      }
      setBackendLive(true);
      setBackendStatus('Live API connected');
      setBackendMessage('');
      setLiveMetrics(parsedMetrics);
    } catch {
      activateSimulation('Backend routes are still unavailable. The local playground remains ready.');
    }
  }, [activateSimulation]);

  const onDrop = useCallback((event: DragEvent) => {
    event.preventDefault();
    dragDepth.current = 0;
    void setSelectedFile(event.dataTransfer.files[0]);
  }, [setSelectedFile]);

  return (
    <main className="demo-root">
      <div className="demo-page">
        <header className="demo-header">
          <a className="demo-brand" href={`${basePath || ''}/`} aria-label="Inference Lab overview">
            <span className="demo-brand-mark" aria-hidden="true">I</span>
            <span>INFERENCE LAB <small>/ PLAYGROUND</small></span>
          </a>
          <nav className="demo-nav" aria-label="Demo sections">
            <a href="#playground">Playground</a>
            <a href="#scenarios">Scenarios</a>
            <a href="#telemetry">Telemetry</a>
            <span className={`demo-connection ${backendLive ? 'is-live' : 'is-local'}`} data-testid="status-backend">
              <i />{backendStatus}
            </span>
          </nav>
        </header>

        <section className="demo-hero">
          <div>
            <p className="demo-eyebrow">PYTORCH INFERENCE · INTERACTIVE PUBLIC DEMO</p>
            <h1>Try the model.<br /><span>See the service.</span></h1>
            <p className="demo-hero-copy">
              Upload an image, launch a concurrent burst, and inspect service behavior. If the API is unavailable, this page automatically runs a bounded, browser-only ResNet-18-style simulation.
            </p>
          </div>
          <div className="demo-hero-card">
            <span className="demo-code-label">CLASSIFICATION ENDPOINT</span>
            <strong><i>POST</i> /v1/classify</strong>
            <span>ImageNet-style labels · top five scores</span>
            <span className="demo-mode-pill">{backendLive ? 'LIVE API' : 'STANDALONE MODE'}</span>
          </div>
        </section>

        <div className={`demo-fallback-banner ${backendLive ? 'live-banner' : ''}`} role="status" data-testid="status-mode">
          <span className="banner-mark">{backendLive ? '●' : '↗'}</span>
          <div>
            <strong>{backendLive ? 'Connected to the inference API' : 'Standalone demo is ready'}</strong>
            <p>{backendMessage || (backendLive
              ? 'Health and metrics returned JSON. Live classifications will use the API.'
              : 'No backend required. Image scoring, batching, scenarios, and metrics run locally in this tab.')}</p>
          </div>
          {!backendLive && <button className="demo-button quiet" type="button" onClick={retryBackend} data-testid="button-retry-backend">Retry API</button>}
        </div>

        <section className="demo-status-grid" aria-label="Service summary">
          <SummaryCard label="Runtime" value={backendLive ? 'Live API' : 'Browser simulator'} detail={backendLive ? 'FastAPI reachable' : 'No network dependency'} />
          <SummaryCard label="Model" value={backendLive ? displayedMetrics.model.name : 'ResNet-18 style'} detail={backendLive ? displayedMetrics.model.device : 'Heuristic image features'} />
          <SummaryCard label="Queue" value={`${displayedMetrics.queue.depth} / ${displayedMetrics.queue.capacity}`} detail="Bounded pending requests" />
          <SummaryCard label="Batch policy" value={`Up to ${simulationLimits.maxBatchSize}`} detail={`${simulationLimits.batchWaitMs} ms collection window`} />
        </section>

        <section className="demo-section" id="playground" aria-labelledby="playground-title">
          <SectionHeading index="01" title="Image playground" subtitle="Choose a supported image or generate a sample. The image stays in your browser." />
          <div className="demo-workspace">
            <article className="demo-panel">
              <div className="demo-panel-head">
                <div><strong>Request setup</strong><span>JPEG, PNG, or WebP · up to 5 MB</span></div>
                <span className="demo-chip">DEMO ONLY</span>
              </div>
              <div className="demo-panel-body">
                <input
                  ref={imageInput}
                  className="demo-file-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Choose a JPEG, PNG, or WebP image"
                  aria-hidden="true"
                  tabIndex={-1}
                  onChange={(event) => void setSelectedFile(event.currentTarget.files?.[0])}
                  data-testid="input-image"
                />
                <div
                  className={`demo-dropzone ${image ? 'has-image' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label={image ? `Selected ${image.name}. Choose another image` : 'Choose or drop an image'}
                  onClick={() => imageInput.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      imageInput.current?.click();
                    }
                  }}
                  onDragEnter={(event) => { event.preventDefault(); dragDepth.current += 1; }}
                  onDragOver={(event) => event.preventDefault()}
                  onDragLeave={(event) => { event.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1); }}
                  onDrop={onDrop}
                  data-testid="dropzone-image"
                >
                  {image
                    ? <><img src={image.url} alt={`Preview of ${image.name}`} /><div className="demo-image-caption"><strong>{image.name}</strong><span>{bytesLabel(image.bytes)} · 64 × 64 inference sample</span></div></>
                    : <><span className="demo-upload-icon" aria-hidden="true">↑</span><strong>Drop an image here or browse files</strong><span>Your image is prepared locally and only sent when you choose a live API request.</span></>}
                </div>
                <div className="demo-inline-actions">
                  <button className="demo-button quiet" type="button" onClick={() => void makeSample()} data-testid="button-generate-image">Generate sample image</button>
                  {image && <button className="demo-button quiet" type="button" onClick={() => {
                    URL.revokeObjectURL(image.url);
                    imageRef.current = null;
                    setImage(null);
                    setResult(null);
                    setBurstResults([]);
                    if (imageInput.current) imageInput.current.value = '';
                  }} data-testid="button-clear-image">Clear</button>}
                </div>
                {imageError && <p className="demo-form-error" role="alert" data-testid="text-image-error">{imageError}</p>}
                <div className="demo-key-block">
                  <span className="demo-code-label">DEMO REQUEST KEY</span>
                  <code>{API_KEY}</code>
                  <small>This public demo key is for exploration only. Never use it in production.</small>
                </div>
                <button className="demo-button primary full-width" type="button" disabled={!image || busy || burstBusy} onClick={() => void runSingle()} data-testid="button-classify">
                  {busy ? 'Classifying…' : backendLive ? 'Run live inference' : 'Run simulated inference'}
                </button>
              </div>
            </article>

            <article className="demo-panel" aria-live="polite">
              <div className="demo-panel-head">
                <div><strong>Classification result</strong><span>Top-five predictions and request timing</span></div>
                <span className={`demo-chip ${result ? 'result-chip' : ''}`}>{result?.source || 'READY'}</span>
              </div>
              <div className="demo-result-body" data-testid="panel-result">
                {result
                  ? <ResultView result={result} />
                  : <div className="demo-empty-result"><span>200 · JSON</span><strong>Ready when you are</strong><p>Generate or upload an image, then classify it to see the response.</p></div>}
              </div>
              {!backendLive && <p className="demo-disclaimer">Browser-only feature scoring for this demonstration. It is not a loaded PyTorch model and does not claim production accuracy.</p>}
            </article>
          </div>
        </section>

        <section className="demo-section" id="burst" aria-labelledby="burst-title">
          <SectionHeading index="02" title="Concurrent burst" subtitle="Send 2–8 requests together and inspect each result plus the latency counters." />
          <div className="demo-burst-layout">
            <article className="demo-panel demo-burst-control">
              <label htmlFor="burst-count">CONCURRENT REQUESTS</label>
              <select id="burst-count" value={burstCount} onChange={(event) => setBurstCount(Number(event.target.value))} data-testid="select-burst-count">
                {[2, 3, 4, 5, 6, 7, 8].map((number) => <option value={number} key={number}>{number} requests</option>)}
              </select>
              <p>All requests use the selected image and demo-only API key. The local queue accepts up to {simulationLimits.queueCapacity} pending jobs.</p>
              <button className="demo-button primary full-width" type="button" disabled={!image || busy || burstBusy} onClick={() => void runBurst()} data-testid="button-run-burst">
                {burstBusy ? 'Requests in flight…' : 'Send concurrent burst'}
              </button>
            </article>
            <article className="demo-panel demo-burst-results" aria-live="polite">
              <div className="demo-panel-head"><div><strong>Burst results</strong><span>{burstSummary || 'No burst has been sent yet.'}</span></div><span className="demo-chip">{burstResults.length || '—'} / {burstCount}</span></div>
              {burstResults.length
                ? <div className="demo-burst-grid">{burstResults.map((item, index) => (
                  <div className="demo-burst-item" key={`${item.source}-${index}`} data-testid={`card-burst-result-${index}`}>
                    <span>REQUEST {String(index + 1).padStart(2, '0')}</span>
                    <strong>{item.predictions[0]?.label || 'No prediction'}</strong>
                    <small>{item.processing_ms.toFixed(1)} ms · {item.source === 'Live API' ? 'Live' : 'Simulated'}</small>
                  </div>
                ))}</div>
                : <div className="demo-burst-placeholder">Select an image and launch a burst to see per-request outcomes.</div>}
              <div className="demo-before-after">
                <span>QUEUE DEPTH <b>{queueDepth}</b></span>
                <span>COMPLETED BATCHES <b>{displayedMetrics.batching.batches_total}</b></span>
                <span>AVERAGE BATCH <b>{displayedMetrics.batching.average_batch_size.toFixed(1)}</b></span>
              </div>
            </article>
          </div>
        </section>

        <section className="demo-section" id="scenarios" aria-labelledby="scenarios-title">
          <SectionHeading index="03" title="API scenarios" subtitle="Explore seven scripted request and response examples. They never call the model." />
          <div className="demo-scenario-layout">
            <div className="demo-panel demo-scenario-list" aria-label="Available API scenarios">
              {scenarios.map((scenario) => (
                <button
                  className={`demo-scenario-button ${selectedScenario?.id === scenario.id ? 'selected' : ''}`}
                  type="button"
                  key={scenario.id}
                  onClick={() => selectScenario(scenario)}
                  data-testid={`button-scenario-${scenario.id}`}
                  aria-pressed={selectedScenario?.id === scenario.id}
                >
                  <span>{scenario.area}</span><strong>{scenario.title}</strong><small>{scenario.description}</small>
                </button>
              ))}
            </div>
            <article className="demo-panel demo-scenario-detail">
              {selectedScenario && <>
                <div className="demo-panel-head">
                  <div><strong>{selectedScenario.title}</strong><span>{selectedScenario.description}</span></div>
                  <span className="demo-chip">SCRIPTED</span>
                </div>
                <div className="demo-scenario-content">
                  <div className="demo-scenario-warning"><strong>FIXTURE RESPONSE</strong> — This example is scripted and does not execute inference.</div>
                  <div className="demo-scenario-meta"><b>{selectedScenario.method}</b><code>{selectedScenario.path}</code><span>HTTP {selectedScenario.statusCode}</span></div>
                  <JsonPanel title="Request headers" value={selectedScenario.requestHeaders} />
                  <JsonPanel title="Request body" value={selectedScenario.requestBody} />
                  <JsonPanel title={scenarioRun ? 'Returned response JSON' : 'Fixture response preview'} value={scenarioRun?.responseBody || selectedScenario.responseBody} />
                  {scenarioRun && <JsonPanel title="Response headers" value={scenarioRun.responseHeaders} />}
                  <p className="demo-scenario-note">{selectedScenario.note}</p>
                  <button className="demo-button quiet" type="button" onClick={runScenario} data-testid="button-run-scenario">Run scripted scenario</button>
                </div>
              </>}
            </article>
          </div>
        </section>

        <section className="demo-section" id="tiers" aria-labelledby="tiers-title">
          <SectionHeading index="04" title="Access tiers" subtitle="Illustrative subscription limits; only the public demo key is shown here." />
          <div className="demo-tier-grid">
            {tiers.map((tier) => <article className={`demo-tier ${tier.featured ? 'featured' : ''}`} key={tier.name} data-testid={`card-tier-${tier.name.toLowerCase()}`}>
              <span>{tier.featured ? 'DEMO KEY AVAILABLE' : 'ILLUSTRATIVE LIMIT'}</span>
              <h3>{tier.name}</h3>
              <strong>{tier.limit.toLocaleString()}<small> req / {tier.window}</small></strong>
              <p>{tier.included}</p>
            </article>)}
          </div>
          <p className="demo-footnote">Tier values describe the API design. Local simulation does not enforce subscription quotas; protected production uses Redis-backed limits.</p>
        </section>

        <section className="demo-section" id="traffic" aria-labelledby="traffic-title">
          <SectionHeading index="05" title="Seeded traffic history" subtitle="Sample intervals for exploring the dashboard. This is not live or production telemetry." />
          <article className="demo-panel">
            <div className="demo-panel-head">
              <div><strong>Illustrative request history</strong><span>Six fixture intervals · separate from browser-session metrics</span></div>
              <label className="demo-chart-select" htmlFor="chart-metric">CHART
                <select id="chart-metric" value={chartMetric} onChange={(event) => setChartMetric(event.target.value)} data-testid="select-chart-metric">
                  <option value="requests">Requests</option>
                  <option value="p95_ms">p95 latency</option>
                  <option value="queue_depth">Queue depth</option>
                  <option value="error_rate">Error rate</option>
                  <option value="batch_size">Average batch</option>
                </select>
              </label>
            </div>
            <div className="demo-chart" role="img" aria-label={`Seeded sample chart showing ${chartMetric}`}>
              {history.map((point) => {
                const value = Number(point[chartMetric as keyof typeof point]) || 0;
                return <div className="demo-chart-column" key={point.label}>
                  <strong>{chartMetric === 'error_rate' ? `${(value * 100).toFixed(1)}%` : value.toFixed(chartMetric === 'p95_ms' ? 0 : 1)}</strong>
                  <div><i style={{ height: `${Math.max(4, (value / chartMax) * 100)}%` }} /></div>
                  <span>{point.label}</span>
                </div>;
              })}
            </div>
            <p className="demo-chart-caption">FIXTURE DATA · The chart is intentionally separate from live API and browser simulator metrics.</p>
          </article>
        </section>

        <section className="demo-section" id="telemetry" aria-labelledby="telemetry-title">
          <SectionHeading index="06" title="Health and telemetry" subtitle={backendLive ? 'Read from the live API; switches to browser metrics if the JSON route becomes unavailable.' : 'Browser-session counters replace server routes when deployed as a static site.'} />
          <div className="demo-metric-grid" data-testid="panel-metrics">
            <MetricCard label="Requests" value={displayedMetrics.requests_total.toLocaleString()} />
            <MetricCard label="Inferences" value={displayedMetrics.inferences_total.toLocaleString()} />
            <MetricCard label="Errors" value={displayedMetrics.errors_total.toLocaleString()} />
            <MetricCard label="Error rate" value={`${(displayedMetrics.error_rate * 100).toFixed(2)}%`} />
            <MetricCard label="Latency · p50" value={`${displayedMetrics.latency_ms.p50.toFixed(1)} ms`} />
            <MetricCard label="Latency · p95" value={`${displayedMetrics.latency_ms.p95.toFixed(1)} ms`} />
            <MetricCard label="Latency · p99" value={`${displayedMetrics.latency_ms.p99.toFixed(1)} ms`} />
            <MetricCard label="Queue" value={`${displayedMetrics.queue.depth} / ${displayedMetrics.queue.capacity}`} />
            <MetricCard label="Completed batches" value={displayedMetrics.batching.batches_total.toLocaleString()} />
            <MetricCard label="Average batch size" value={displayedMetrics.batching.average_batch_size.toFixed(2)} />
            <MetricCard label="Process memory" value={backendLive ? bytesLabel(displayedMetrics.memory.process_rss_bytes) : 'Browser sandbox'} />
            <MetricCard label="Uptime" value={`${Math.floor(displayedMetrics.uptime_seconds)} sec`} />
          </div>
          <div className="demo-metric-footer">
            <span><i className={backendLive ? 'is-live' : ''} />{backendLive ? 'Live process metrics' : 'Local browser-session telemetry'}</span>
            <span>{backendLive ? `Redis ${displayedMetrics.dependencies.redis_connected ? 'connected' : 'not connected'}` : 'Seeded fixtures are excluded'}</span>
          </div>
        </section>

        <footer className="demo-footer">
          <span>INFERENCE LAB · DEMO MODE</span>
          <span>Simulated predictions are illustrative, not a production PyTorch inference.</span>
          <a href={`${basePath || ''}/`}>Back to technical overview ↑</a>
        </footer>
        <div className="demo-sr-only" aria-live="polite" data-testid="status-announcement">{announcement}</div>
      </div>
    </main>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="demo-summary-card" data-testid={`summary-${label.toLowerCase().replaceAll(' ', '-')}`}>
    <span>{label}</span><strong>{value}</strong><small>{detail}</small>
  </div>;
}

function SectionHeading({ index, title, subtitle }: { index: string; title: string; subtitle: string }) {
  return <div className="demo-section-heading">
    <div><span>{index} / DEMO</span><h2>{title}</h2><p>{subtitle}</p></div>
  </div>;
}

function ResultView({ result }: { result: Classification }) {
  return <div className="demo-result">
    <div className="demo-result-status"><span>✓</span><strong>Classification complete</strong><small>{result.source} · {result.roundTripMs.toFixed(1)} ms round trip</small></div>
    <div className="demo-predictions">
      {result.predictions.slice(0, 5).map((prediction, index) => <div className="demo-prediction" key={`${prediction.label}-${index}`} data-testid={`row-prediction-${index}`}>
        <span>{prediction.label}</span><div><i style={{ width: `${Math.max(0, Math.min(100, prediction.score * 100))}%` }} /></div><strong>{(prediction.score * 100).toFixed(1)}%</strong>
      </div>)}
    </div>
    <div className="demo-result-meta">
      <span><small>MODEL</small><b>{result.model}</b></span>
      <span><small>DEVICE</small><b>{result.device}</b></span>
      <span><small>PROCESSING</small><b>{result.processing_ms.toFixed(2)} ms</b></span>
    </div>
  </div>;
}

function JsonPanel({ title, value }: { title: string; value: unknown }) {
  return <details className="demo-json-panel">
    <summary>{title}</summary>
    <pre>{pretty(value)}</pre>
  </details>;
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return <div className="demo-metric-card" data-testid={`metric-${label.toLowerCase().replaceAll(' ', '-')}`}>
    <span>{label}</span><strong>{value}</strong>
  </div>;
}
