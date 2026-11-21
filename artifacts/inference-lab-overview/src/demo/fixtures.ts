export type Scenario = {
  id: string;
  title: string;
  area: string;
  description: string;
  method: string;
  path: string;
  requestHeaders: Record<string, string>;
  requestBody: unknown;
  statusCode: number;
  responseHeaders: Record<string, string>;
  responseBody: unknown;
  note: string;
};

export const scenarios: Scenario[] = [
  {
    id: 'success',
    title: 'Valid starter request',
    area: 'Authentication',
    description: 'A demo key is accepted and the API returns a sample classification response.',
    method: 'POST',
    path: '/v1/classify',
    requestHeaders: { 'X-API-Key': 'demo-starter-key', 'Content-Type': 'application/json' },
    requestBody: { image_base64: '<sample image payload>' },
    statusCode: 200,
    responseHeaders: { 'X-RateLimit-Limit': '60', 'X-RateLimit-Remaining': '59', 'X-RateLimit-Tier': 'starter' },
    responseBody: {
      model: 'resnet18-imagenet1k-v1',
      device: 'cpu',
      predictions: [
        { label: 'golden retriever', score: 0.842 },
        { label: 'Labrador retriever', score: 0.091 },
        { label: 'tennis ball', score: 0.027 },
      ],
      processing_ms: 18.42,
    },
    note: 'Scripted fixture only. Use the image playground for live API or local simulated predictions.',
  },
  {
    id: 'invalid_key',
    title: 'Unknown API key',
    area: 'Authentication',
    description: 'An unrecognized key is rejected before inference.',
    method: 'POST',
    path: '/v1/classify',
    requestHeaders: { 'X-API-Key': 'invalid-demo-key', 'Content-Type': 'application/json' },
    requestBody: { image_base64: '<sample image payload>' },
    statusCode: 401,
    responseHeaders: {},
    responseBody: { detail: 'A valid X-API-Key header is required.' },
    note: 'No model work is queued for an unauthenticated request.',
  },
  {
    id: 'rate_limited',
    title: 'Subscription limit reached',
    area: 'Rate limiting',
    description: 'The sliding window blocks a request after its tier allowance is used.',
    method: 'POST',
    path: '/v1/classify',
    requestHeaders: { 'X-API-Key': 'demo-starter-key', 'Content-Type': 'application/json' },
    requestBody: { image_base64: '<sample image payload>' },
    statusCode: 429,
    responseHeaders: { 'Retry-After': '60' },
    responseBody: { detail: 'Subscription tier rate limit exceeded.' },
    note: 'Simulated only. This does not consume a live API quota.',
  },
  {
    id: 'queue_full',
    title: 'Inference queue full',
    area: 'Batch queue',
    description: 'The bounded queue rejects new work rather than growing without limit.',
    method: 'POST',
    path: '/v1/classify',
    requestHeaders: { 'X-API-Key': 'demo-starter-key', 'Content-Type': 'application/json' },
    requestBody: { image_base64: '<sample image payload>' },
    statusCode: 429,
    responseHeaders: {},
    responseBody: { detail: 'Inference queue is full; retry shortly.' },
    note: 'Fixture only. The browser simulator remains bounded to 128 queued jobs.',
  },
  {
    id: 'redis_unavailable',
    title: 'Rate-limit store unavailable',
    area: 'Redis dependency',
    description: 'Protected production requests fail closed when Redis cannot enforce limits.',
    method: 'POST',
    path: '/v1/classify',
    requestHeaders: { 'X-API-Key': '<configured production key>', 'Content-Type': 'application/json' },
    requestBody: { image_base64: '<sample image payload>' },
    statusCode: 503,
    responseHeaders: {},
    responseBody: { detail: 'Rate-limit storage is unavailable.' },
    note: 'Fixture only. No production credential is used in this demo.',
  },
  {
    id: 'model_not_ready',
    title: 'Model not ready',
    area: 'Model availability',
    description: 'Inference is rejected until the model and worker queue have initialized.',
    method: 'POST',
    path: '/v1/classify',
    requestHeaders: { 'X-API-Key': 'demo-starter-key', 'Content-Type': 'application/json' },
    requestBody: { image_base64: '<sample image payload>' },
    statusCode: 503,
    responseHeaders: {},
    responseBody: { detail: 'Inference model is not ready.' },
    note: 'Simulated only. The service model state is not changed.',
  },
  {
    id: 'batch_burst',
    title: 'Concurrent batch burst',
    area: 'Batch queue',
    description: 'Concurrent requests can be collected into one tensor batch by a queue worker.',
    method: 'POST × 6',
    path: '/v1/classify',
    requestHeaders: { 'X-API-Key': 'demo-starter-key' },
    requestBody: { concurrent_requests: 6, image_base64: '<six sample image payloads>' },
    statusCode: 200,
    responseHeaders: {},
    responseBody: { requests_completed: 6, batches_processed: 1, average_batch_size: 6, queue_depth_after_run: 0 },
    note: 'Illustrative fixture. Use the burst control to exercise the browser queue.',
  },
];

export const sampleMetrics = [
  { label: '−25m', requests: 17, p95_ms: 142, queue_depth: 1, error_rate: 0, batch_size: 1 },
  { label: '−20m', requests: 24, p95_ms: 156, queue_depth: 3, error_rate: 0, batch_size: 2 },
  { label: '−15m', requests: 31, p95_ms: 188, queue_depth: 6, error_rate: 0.032, batch_size: 4 },
  { label: '−10m', requests: 22, p95_ms: 163, queue_depth: 2, error_rate: 0, batch_size: 2 },
  { label: '−5m', requests: 38, p95_ms: 211, queue_depth: 8, error_rate: 0.026, batch_size: 6 },
  { label: 'Now', requests: 29, p95_ms: 174, queue_depth: 3, error_rate: 0, batch_size: 3 },
];

export const tiers = [
  { name: 'Starter', limit: 60, window: 'minute', included: 'Public demo tier', featured: true },
  { name: 'Pro', limit: 600, window: 'minute', included: 'Illustrative tier', featured: false },
  { name: 'Enterprise', limit: 6000, window: 'minute', included: 'Illustrative tier', featured: false },
];
