export type Prediction = { label: string; score: number };

type SimulatedResult = {
  predictions: Prediction[];
  processing_ms: number;
  batch_size: number;
};

type Job = {
  pixels: ImageData;
  resolve: (result: SimulatedResult) => void;
};

const MAX_QUEUE_SIZE = 128;
const MAX_BATCH_SIZE = 8;
const BATCH_WAIT_MS = 12;

let queue: Job[] = [];
let flushTimer: number | undefined;
let queueListener: (depth: number) => void = () => {};
let batchListener: (size: number) => void = () => {};

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function features(image: ImageData) {
  const { data, width, height } = image;
  let red = 0;
  let green = 0;
  let blue = 0;
  let brightness = 0;
  let saturation = 0;
  let warm = 0;
  let cool = 0;
  let edges = 0;
  let count = 0;
  let previous = 0;

  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const index = (y * width + x) * 4;
      const r = data[index] / 255;
      const g = data[index + 1] / 255;
      const b = data[index + 2] / 255;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      red += r;
      green += g;
      blue += b;
      brightness += luma;
      saturation += chroma;
      if (r > b * 1.18 && r > g * 0.98) warm++;
      if (b > r * 1.1 && g > r * 0.95) cool++;
      if (count > 0) edges += Math.abs(luma - previous);
      previous = luma;
      count++;
    }
  }

  const divisor = Math.max(1, count);
  return {
    red: red / divisor,
    green: green / divisor,
    blue: blue / divisor,
    brightness: brightness / divisor,
    saturation: saturation / divisor,
    warm: warm / divisor,
    cool: cool / divisor,
    edges: edges / divisor,
  };
}

function predict(image: ImageData): Prediction[] {
  const f = features(image);
  const scores: [string, number][] = [
    ['mountain landscape', 0.18 + f.cool * 0.65 + f.green * 0.22 + (1 - f.saturation) * 0.12],
    ['golden retriever', 0.16 + f.warm * 0.54 + f.saturation * 0.15 + f.brightness * 0.1],
    ['flower', 0.17 + f.saturation * 0.55 + f.warm * 0.12 + f.edges * 0.16],
    ['ocean', 0.16 + f.blue * 0.58 + f.cool * 0.24 + f.brightness * 0.08],
    ['tabby cat', 0.18 + f.edges * 0.52 + f.warm * 0.18 + f.saturation * 0.12],
    ['sports car', 0.16 + f.red * 0.32 + f.edges * 0.3 + f.saturation * 0.16],
    ['songbird', 0.16 + f.green * 0.24 + f.saturation * 0.26 + f.edges * 0.17],
    ['banana', 0.16 + f.warm * 0.46 + f.brightness * 0.22],
    ['espresso', 0.16 + (1 - f.brightness) * 0.55 + f.warm * 0.12],
    ['laptop', 0.16 + f.edges * 0.4 + (1 - f.saturation) * 0.2],
    ['mushroom', 0.16 + f.warm * 0.24 + f.edges * 0.2 + (1 - f.brightness) * 0.14],
    ['red fox', 0.15 + f.warm * 0.46 + f.edges * 0.16],
  ];
  const sorted = scores
    .map(([label, raw]) => ({ label, raw: Math.max(0.01, raw) }))
    .sort((a, b) => b.raw - a.raw)
    .slice(0, 5);
  const total = sorted.reduce((sum, item) => sum + Math.exp(item.raw * 2.1), 0);
  return sorted.map((item) => ({
    label: item.label,
    score: Number((Math.exp(item.raw * 2.1) / total).toFixed(4)),
  }));
}

function estimatedLatency(image: ImageData): number {
  const f = features(image);
  return Number((18 + f.edges * 34 + f.saturation * 11).toFixed(2));
}

function flushQueue() {
  flushTimer = undefined;
  if (!queue.length) return;
  const batch = queue.splice(0, MAX_BATCH_SIZE);
  queueListener(queue.length);
  batchListener(batch.length);

  for (const job of batch) {
    const processing_ms = estimatedLatency(job.pixels);
    window.setTimeout(() => {
      job.resolve({
        predictions: predict(job.pixels),
        processing_ms,
        batch_size: batch.length,
      });
    }, Math.max(10, Math.round(processing_ms)));
  }

  if (queue.length) {
    queueListener(queue.length);
    flushTimer = window.setTimeout(flushQueue, BATCH_WAIT_MS);
  }
}

export function configureSimulationEngine(
  onQueueDepth: (depth: number) => void,
  onBatch: (size: number) => void,
) {
  queueListener = onQueueDepth;
  batchListener = onBatch;
}

export function simulateClassification(pixels: ImageData): Promise<SimulatedResult> {
  return new Promise((resolve, reject) => {
    if (queue.length >= MAX_QUEUE_SIZE) {
      reject(new Error('The local demo queue is full. Wait for pending requests to finish.'));
      return;
    }
    queue.push({ pixels, resolve });
    queueListener(queue.length);
    if (queue.length >= MAX_BATCH_SIZE && flushTimer === undefined) {
      flushQueue();
    } else if (flushTimer === undefined) {
      flushTimer = window.setTimeout(flushQueue, BATCH_WAIT_MS);
    }
  });
}

export const simulationLimits = {
  queueCapacity: MAX_QUEUE_SIZE,
  maxBatchSize: MAX_BATCH_SIZE,
  batchWaitMs: BATCH_WAIT_MS,
};
