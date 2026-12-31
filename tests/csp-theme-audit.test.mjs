import assert from "node:assert";
import { readFileSync, existsSync } from "node:fs";
const base="artifacts/api-server/inference_api/";
for (const f of ["demo.html","metrics.html"]) {
  const html=readFileSync(base+f,"utf8");
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(html),f+" no inline script");
  assert.ok(!/<style[\s>]/.test(html),f+" no inline style");
  assert.ok(html.includes("theme.js"),f+" external theme");
  assert.ok(html.includes("aria-pressed"),f+" toggle aria");
}
for (const f of ["demo.css","demo.js","theme.js","metrics.css","metrics.js","metrics.html"])
  assert.ok(existsSync(base+f),f+" exists");
const main=readFileSync(base+"main.py","utf8");
assert.ok(main.includes("script-src 'self'")&&!main.includes("unsafe-inline"),"CSP no unsafe-inline");
assert.ok(readFileSync(base+"demo.js","utf8").includes("clampNumber"));
assert.ok(readFileSync(base+"demo.html","utf8").includes("1,000,000"),"clamp explained");
console.log("pytorch csp/theme tests passed");
