// Numeric inputs are limited to 0 to 1,000,000 unless a tighter range is stated.
const clampNumber=(value,min=0,max=1000000)=>{const n=Number(value);return Math.min(max,Math.max(min,Number.isFinite(n)?n:min));};

    (() => {
      "use strict";
      const $ = (id) => document.getElementById(id);
      const state = { status: null, fixtures: null, sampleMetrics: [], imageBase64: "", imageName: "", imageUrl: "", busyClassify: false, busyBatch: false, selectedScenario: null };
      const routes = { status: "/demo/api/status", fixtures: "/demo/api/fixtures", simulate: "/demo/api/simulate", classify: "/v1/classify", health: "/health/ready", metrics: "/metrics/data" };
      const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
      const formatNumber = (value, digits = 0) => Number.isFinite(Number(value)) ? Number(value).toLocaleString(undefined, { maximumFractionDigits: digits }) : "—";
      const safeJson = (value) => JSON.stringify(value ?? {}, null, 2);
      const setAnnounce = (message) => { $("announcer").textContent = message; };
      async function requestJson(url, options = {}) {
        const response = await fetch(url, { cache: "no-store", ...options, headers: { Accept: "application/json", ...(options.headers || {}) } });
        let data;
        try { data = await response.json(); } catch (_) { data = { detail: `The server returned a non-JSON response (${response.status}).` }; }
        return { response, data };
      }
      function setButtonBusy(button, busy, busyText) {
        if (!button.dataset.label) button.dataset.label = button.textContent.trim();
        button.disabled = busy;
        button.classList.toggle("busy", busy);
        button.textContent = busy ? busyText : button.dataset.label;
      }
      function dotClass(ok) { return ok ? "dot live" : "dot fail"; }
      function getMetricValues(data) {
        return {
          requests: data?.requests_total,
          inferences: data?.inferences_total,
          queue: data?.queue?.depth,
          batches: data?.batching?.batches_total,
          avgBatch: data?.batching?.average_batch_size
        };
      }
      function snapshotMarkup(data) {
        if (!data) return "<span>Not captured</span>";
        const v = getMetricValues(data);
        return `<span>Requests <b>${escapeHtml(formatNumber(v.requests))}</b></span><span>Inferences <b>${escapeHtml(formatNumber(v.inferences))}</b></span><span>Queue <b>${escapeHtml(formatNumber(v.queue))}</b></span><span>Batches <b>${escapeHtml(formatNumber(v.batches))}</b></span><span>Avg batch <b>${escapeHtml(formatNumber(v.avgBatch, 2))}</b></span>`;
      }
      function pick(obj, keys) {
        if (!obj || typeof obj !== "object") return {};
        return Object.fromEntries(keys.filter((key) => obj[key] !== undefined).map((key) => [key, obj[key]]));
      }
      async function loadStatus() {
        try {
          const { response, data } = await requestJson(routes.status);
          if (!response.ok) throw new Error(data.detail || `Status request failed (${response.status})`);
          state.status = data;
          $("demo-key").textContent = data.api_key || "Unavailable";
          $("copy-key").disabled = !data.api_key;
          const limit = Number(data.limit);
          $("allowance-brief").textContent = `${Number.isFinite(limit) ? limit : "—"} requests / ${data.window_seconds ?? "—"}s`;
          $("limiter-brief").textContent = data.rate_limiter || "Unknown";
          $("limiter-brief").title = data.rate_limiter === "in-memory demo" ? "Process-local limiter for demo use; production uses Redis." : "Live limiter mode reported by the API.";
        } catch (error) {
          $("demo-key").textContent = "Status unavailable";
          $("allowance-brief").textContent = "Unavailable";
          $("limiter-brief").textContent = "Unavailable";
          $("copy-key").disabled = true;
          setAnnounce(`Demo status unavailable: ${error.message}`);
        }
      }
      async function loadHealth() {
        const button = $("refresh-health");
        if (button) setButtonBusy(button, true, "Checking…");
        try {
          const { response, data } = await requestJson(routes.health);
          if (!response.ok && response.status !== 503) throw new Error(data.detail || `Health request failed (${response.status})`);
          const ready = data.status === "ready";
          $("health-dot").className = dotClass(ready);
          $("health-brief").textContent = ready ? "Ready" : (data.status || "Degraded");
          $("nav-dot").className = dotClass(ready);
          $("nav-status").textContent = ready ? "Service ready" : "Service degraded";
          $("model-brief").textContent = data.model_loaded ? "Model loaded" : "Model unavailable";
          $("health-content").innerHTML = `<div class="health-status"><div class="health-state"><i class="${dotClass(ready)}"></i>${escapeHtml(data.status || "Unknown")}</div><span class="pill">${ready ? "READY" : "CHECK DETAILS"}</span></div><div class="health-grid">
            <div class="health-item"><span>MODEL LOADED</span><strong>${data.model_loaded ? "Yes" : "No"}</strong></div>
            <div class="health-item"><span>REDIS CONNECTED</span><strong>${data.redis_connected ? "Yes" : "No"}</strong></div>
            <div class="health-item"><span>API KEYS CONFIGURED</span><strong>${data.api_keys_configured ? "Yes" : "No"}</strong></div>
            <div class="health-item"><span>DEMO MODE</span><strong>${data.demo_mode ? "Enabled" : "Disabled"}</strong></div></div>`;
        } catch (error) {
          $("health-dot").className = "dot fail";
          $("health-brief").textContent = "Health unavailable";
          $("nav-dot").className = "dot fail";
          $("nav-status").textContent = "Health unavailable";
          $("model-brief").textContent = "Unknown";
          $("health-content").innerHTML = `<div class="error-inline">Could not read live readiness: ${escapeHtml(error.message)}. Use Refresh to try again.</div>`;
        } finally { if (button) setButtonBusy(button, false); }
      }
      async function loadMetrics(options = {}) {
        const button = options.button ? $(options.button) : null;
        if (button) setButtonBusy(button, true, "Refreshing…");
        try {
          const { response, data } = await requestJson(routes.metrics);
          if (!response.ok) throw new Error(data.detail || `Metrics request failed (${response.status})`);
          renderMetrics(data);
          return data;
        } catch (error) {
          $("metrics-content").innerHTML = `<div class="error-inline">Live metrics are unavailable: ${escapeHtml(error.message)}. Retry with Refresh metrics.</div>`;
          return { error };
        } finally { if (button) setButtonBusy(button, false); }
      }
      function renderMetrics(data) {
        const latency = data.latency_ms || {};
        const queue = data.queue || {};
        const batching = data.batching || {};
        const memory = data.memory || {};
        const model = data.model || {};
        const deps = data.dependencies || {};
        const tiles = [
          ["Requests", formatNumber(data.requests_total)], ["Inferences", formatNumber(data.inferences_total)], ["Errors", formatNumber(data.errors_total)],
          ["Error rate", `${(Number(data.error_rate || 0) * 100).toFixed(2)}%`], ["Latency · p50 / p95 / p99", `${formatNumber(latency.p50, 1)} / ${formatNumber(latency.p95, 1)} / ${formatNumber(latency.p99, 1)} ms`], ["Queue depth", `${formatNumber(queue.depth)} / ${formatNumber(queue.capacity)}`],
          ["Average batch", formatNumber(batching.average_batch_size, 2)], ["Batches completed", formatNumber(batching.batches_total)], ["Process memory", formatBytes(memory.process_rss_bytes)],
          ["System memory", `${formatBytes(memory.system_used_bytes)} / ${formatBytes(memory.system_total_bytes)}`], ["System memory used", Number.isFinite(Number(memory.system_percent)) ? `${formatNumber(memory.system_percent, 1)}%` : "—"],
          ["Model", model.ready ? (model.name || "Ready") : "Not loaded"], ["Device", model.device || "—"], ["Redis dependency", deps.redis_connected ? "Connected" : "Not connected"],
          ["Demo mode", deps.demo_mode ? "Enabled" : "Disabled"], ["Uptime", Number.isFinite(Number(data.uptime_seconds)) ? `${formatNumber(data.uptime_seconds, 0)} sec` : "—"]
        ];
        $("metrics-content").innerHTML = `<div class="metric-grid">${tiles.map(([label, value]) => `<div class="metric-tile"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join("")}</div><details style="margin:0 16px 14px"><summary style="cursor:pointer;color:var(--blue);font:10px var(--mono)">Inspect complete live snapshot JSON</summary><pre style="margin-top:9px">${escapeHtml(safeJson(data))}</pre></details><div class="metrics-footer"><span>Updated ${new Date().toLocaleTimeString()}</span><span>Live process snapshot</span></div>`;
      }
      function formatBytes(value) {
        let n = Number(value);
        if (!Number.isFinite(n)) return "—";
        const units = ["B", "KB", "MB", "GB"];
        let index = 0;
        while (n >= 1024 && index < units.length - 1) { n /= 1024; index++; }
        return `${n.toFixed(index ? 1 : 0)} ${units[index]}`;
      }
      function renderTiers(tiers) {
        const list = Array.isArray(tiers) ? tiers : [];
        if (!list.length) {
          $("tier-cards").innerHTML = `<div class="panel error-inline">No tier fixture data was returned. Reload fixtures to retry.</div>`;
          return;
        }
        $("tier-cards").innerHTML = list.map((tier) => {
          const active = !!tier.live_demo_key;
          return `<article class="tier-card${active ? " active" : ""}"><div class="tier-name">${escapeHtml(tier.name)}${active ? '<span class="tier-tag">Live demo key</span>' : ""}</div>
            <div class="tier-limit">${escapeHtml(formatNumber(tier.requests_per_window))}<span> requests / ${escapeHtml(formatNumber(tier.window_seconds))}s</span></div>
            <div class="tier-foot">${active ? "The only usable credential in this playground." : "Example limit only. No credential is issued for this tier."}</div>
            <span class="tier-example">${active ? "REAL · DEMO ONLY" : "EXAMPLE · NOT A CREDENTIAL"}</span></article>`;
        }).join("");
      }
      function sampleMetricValue(sample, key) {
        const value = Number(sample?.[key]);
        if (!Number.isFinite(value)) return "—";
        if (key === "error_rate") return `${(value * 100).toFixed(1)}%`;
        if (key === "p95_ms") return `${value.toFixed(0)} ms`;
        if (key === "batch_size") return value.toFixed(1);
        return formatNumber(value);
      }
      function renderSampleMetrics(samples) {
        state.sampleMetrics = Array.isArray(samples) ? samples : [];
        const rows = state.sampleMetrics;
        if (!rows.length) {
          $("sample-chart-wrap").innerHTML = `<div class="error-inline">No sample traffic fixtures are available. Reload fixtures to retry.</div>`;
          $("sample-table-body").innerHTML = `<tr><td colspan="6">No sample data</td></tr>`;
          return;
        }
        const columns = [
          ["Interval", "label"],
          ["Requests", "requests"],
          ["p95 ms", "p95_ms"],
          ["Queue", "queue_depth"],
          ["Error rate", "error_rate"],
          ["Avg batch", "batch_size"]
        ];
        $("sample-table-body").innerHTML = rows.map((sample) => `<tr>${columns.map(([, key], index) => `<td>${escapeHtml(index === 0 ? sample[key] : sampleMetricValue(sample, key))}</td>`).join("")}</tr>`).join("");
        drawSampleChart();
      }
      function drawSampleChart() {
        const rows = state.sampleMetrics;
        if (!rows.length) return;
        const key = $("sample-metric").value;
        const labels = { requests: "Requests per interval", p95_ms: "p95 latency in milliseconds", queue_depth: "Queue depth", error_rate: "Error rate", batch_size: "Average batch size" };
        const values = rows.map((sample) => Number(sample[key])).filter(Number.isFinite);
        if (!values.length) return;
        const width = 900, height = 220, left = 58, right = 22, top = 19, bottom = 34;
        const min = Math.min(0, ...values), max = Math.max(...values), span = max - min || 1;
        const x = (index) => left + (rows.length < 2 ? 0 : index * (width - left - right) / (rows.length - 1));
        const y = (value) => top + (max - value) * (height - top - bottom) / span;
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
        svg.setAttribute("class", "sample-chart");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", `Simulated ${labels[key] || key} across ${rows.length} sample intervals`);
        for (let index = 0; index < 4; index++) {
          const fraction = index / 3;
          const value = max - fraction * span;
          const line = document.createElementNS(svg.namespaceURI, "line");
          line.setAttribute("x1", String(left)); line.setAttribute("x2", String(width - right));
          line.setAttribute("y1", String(top + fraction * (height - top - bottom)));
          line.setAttribute("y2", line.getAttribute("y1"));
          line.setAttribute("class", "sample-gridline");
          svg.append(line);
          const axis = document.createElementNS(svg.namespaceURI, "text");
          axis.setAttribute("x", String(left - 10)); axis.setAttribute("y", String(top + fraction * (height - top - bottom) + 4));
          axis.setAttribute("text-anchor", "end"); axis.setAttribute("class", "sample-axis-label");
          axis.textContent = key === "error_rate" ? `${(value * 100).toFixed(0)}%` : value.toFixed(key === "batch_size" ? 1 : 0);
          svg.append(axis);
        }
        const path = document.createElementNS(svg.namespaceURI, "path");
        path.setAttribute("class", "sample-line");
        path.setAttribute("d", rows.map((sample, index) => `${index ? "L" : "M"} ${x(index)} ${y(Number(sample[key]))}`).join(" "));
        svg.append(path);
        rows.forEach((sample, index) => {
          const circle = document.createElementNS(svg.namespaceURI, "circle");
          circle.setAttribute("cx", String(x(index))); circle.setAttribute("cy", String(y(Number(sample[key]))));
          circle.setAttribute("r", "4"); circle.setAttribute("class", "sample-point");
          const title = document.createElementNS(svg.namespaceURI, "title");
          title.textContent = `${sample.label}: ${sampleMetricValue(sample, key)}`;
          circle.append(title); svg.append(circle);
          const tick = document.createElementNS(svg.namespaceURI, "text");
          tick.setAttribute("x", String(x(index))); tick.setAttribute("y", String(height - 9));
          tick.setAttribute("text-anchor", "middle"); tick.setAttribute("class", "sample-axis-label");
          tick.textContent = String(sample.label || "");
          svg.append(tick);
        });
        $("sample-chart-wrap").replaceChildren(svg);
        $("sample-chart-caption").textContent = `SIMULATED · ${labels[key] || key}`;
      }
      async function loadFixtures() {
        const button = $("reload-fixtures");
        setButtonBusy(button, true, "Loading…");
        $("scenario-list").innerHTML = `<div class="empty-inline busy">Loading scripted fixtures…</div>`;
        try {
          const { response, data } = await requestJson(routes.fixtures);
          if (!response.ok) throw new Error(data.detail || `Fixture request failed (${response.status})`);
          state.fixtures = data;
          renderTiers(data.tiers);
          renderSampleMetrics(data.sample_metrics);
          renderScenarioList(data.scenarios || []);
          if (!data.scenarios?.length) $("scenario-list").innerHTML = `<div class="empty-inline">The fixture service returned no scenarios.</div>`;
        } catch (error) {
          state.fixtures = null;
          $("tier-cards").innerHTML = `<div class="panel error-inline">Tier fixture data unavailable: ${escapeHtml(error.message)}. Reload fixtures to retry.</div>`;
          $("sample-chart-wrap").innerHTML = `<div class="error-inline">Sample traffic fixtures unavailable: ${escapeHtml(error.message)}</div>`;
          $("sample-table-body").innerHTML = `<tr><td colspan="6">Fixture data unavailable</td></tr>`;
          $("scenario-list").innerHTML = `<div class="error-inline">Could not load scripted scenarios: ${escapeHtml(error.message)}</div>`;
          $("scenario-detail").innerHTML = `<div class="empty-inline">The simulator is unavailable until fixtures can be loaded.</div>`;
        } finally { setButtonBusy(button, false); }
      }
      function renderScenarioList(scenarios) {
        $("scenario-list").innerHTML = scenarios.map((scenario) => `<button type="button" class="scenario-button${state.selectedScenario?.id === scenario.id ? " selected" : ""}" data-scenario-id="${escapeHtml(scenario.id)}">
          <span class="scenario-area">${escapeHtml(scenario.area || "Service")}</span><div class="scenario-name">${escapeHtml(scenario.title)}</div><div class="scenario-desc">${escapeHtml(scenario.description)}</div></button>`).join("");
        $("scenario-list").querySelectorAll("[data-scenario-id]").forEach((button) => button.addEventListener("click", () => selectScenario(button.dataset.scenarioId)));
      }
      function selectScenario(id) {
        const scenario = state.fixtures?.scenarios?.find((item) => String(item.id) === String(id));
        if (!scenario) return;
        state.selectedScenario = scenario;
        renderScenarioList(state.fixtures.scenarios);
        renderScenarioDetail(scenario, null, false);
      }
      function renderScenarioDetail(scenario, simulated, pending) {
        const requestHeaders = scenario.request_headers || {};
        const requestBody = scenario.request_body;
        const shown = simulated?.scenario || scenario;
        const responseHeaders = shown.response_headers || {};
        const responseBody = shown.response_body;
        $("scenario-detail").innerHTML = `<div class="sim-warning"><strong>SIMULATED FIXTURE</strong> — This response is scripted. It was not executed against the model or production.</div>
          <p class="sim-desc">${escapeHtml(scenario.description || "")}</p>
          <div class="sim-meta"><span class="method">${escapeHtml(scenario.method || "GET")}</span><span class="path">${escapeHtml(scenario.path || "—")}</span><span class="pill">Expected status ${escapeHtml(shown.status_code ?? "—")}</span></div>
          <div class="code-label">Request headers</div><pre>${escapeHtml(safeJson(requestHeaders))}</pre>
          <div class="code-label">Request body</div><pre>${escapeHtml(safeJson(requestBody))}</pre>
          ${simulated ? `<div class="code-label">Returned response headers</div><pre>${escapeHtml(safeJson(responseHeaders))}</pre><div class="code-label">Returned response JSON</div><pre>${escapeHtml(safeJson(responseBody))}</pre>` : `<div class="code-label">Fixture response preview</div><pre>${escapeHtml(safeJson(responseBody))}</pre>`}
          <div class="sim-explanation">${escapeHtml(scenario.note || "Scripted fixture for API behavior exploration.")}</div>
          <button class="btn${simulated ? "" : " primary"}" type="button" id="simulate-btn" ${pending ? "disabled" : ""} style="margin-top:15px">${pending ? "Simulating fixture…" : (simulated ? "Run simulation again" : "Simulate this scenario")}</button>`;
        $("simulate-btn").addEventListener("click", () => simulateScenario(scenario));
      }
      async function simulateScenario(scenario) {
        renderScenarioDetail(scenario, null, true);
        try {
          const { response, data } = await requestJson(routes.simulate, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scenario_id: scenario.id }) });
          if (!response.ok) throw new Error(data.detail || `Simulation failed (${response.status})`);
          renderScenarioDetail(scenario, data, false);
          setAnnounce(`Simulation complete for ${scenario.title}. This was a scripted fixture, not a model request.`);
        } catch (error) {
          $("scenario-detail").insertAdjacentHTML("beforeend", `<div class="error-box" style="margin-top:12px"><strong>Fixture simulation unavailable</strong>${escapeHtml(error.message)}. Retry; no model request was made.</div>`);
          $("scenario-detail").querySelector("#simulate-btn")?.removeAttribute("disabled");
        }
      }
      function openFilePicker() { $("image-file").click(); }
      function setImage(file, fromSample = false) {
        const error = $("image-error");
        error.textContent = "";
        if (!file) return;
        if (!fromSample && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          error.textContent = "Choose a JPEG, PNG, or WebP image.";
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          error.textContent = "Choose an image smaller than 5 MB.";
          return;
        }
        if (state.imageUrl) URL.revokeObjectURL(state.imageUrl);
        const reader = new FileReader();
        reader.onerror = () => { error.textContent = "The selected file could not be read. Try another image."; };
        reader.onload = () => {
          const result = String(reader.result || "");
          const comma = result.indexOf(",");
          if (comma < 0) { error.textContent = "Could not encode this image."; return; }
          state.imageBase64 = result.slice(comma + 1);
          state.imageName = file.name || "Generated sample";
          state.imageUrl = URL.createObjectURL(file);
          $("image-preview").src = state.imageUrl;
          $("image-preview").alt = `Preview of ${state.imageName}`;
          $("image-name").textContent = state.imageName;
          $("image-size").textContent = formatBytes(file.size);
          $("preview-wrap").hidden = false;
          $("drop-empty").hidden = true;
          $("dropzone").classList.add("has-image");
          $("clear-image").disabled = false;
          $("classify-btn").disabled = false;
          $("batch-btn").disabled = false;
          $("result-content").innerHTML = `<div class="result-empty"><span class="empty-symbol">IMAGE READY</span><strong>Ready for a real request</strong><span>Your file is encoded locally. It is sent only when you run inference or a batch.</span></div>`;
          $("response-badge").textContent = "Ready";
          setAnnounce(`${state.imageName} ready to classify.`);
        };
        reader.readAsDataURL(file);
      }
      function clearImage() {
        if (state.imageUrl) URL.revokeObjectURL(state.imageUrl);
        state.imageUrl = "";
        state.imageBase64 = "";
        state.imageName = "";
        $("image-file").value = "";
        $("preview-wrap").hidden = true;
        $("drop-empty").hidden = false;
        $("dropzone").classList.remove("has-image");
        $("clear-image").disabled = true;
        $("classify-btn").disabled = true;
        $("batch-btn").disabled = true;
        $("image-error").textContent = "";
      }
      function generateSample() {
        const canvas = document.createElement("canvas");
        canvas.width = 512; canvas.height = 384;
        const ctx = canvas.getContext("2d");
        const gradient = ctx.createLinearGradient(0, 0, 512, 384);
        gradient.addColorStop(0, "#c6d9bf"); gradient.addColorStop(.52, "#73938d"); gradient.addColorStop(1, "#31494d");
        ctx.fillStyle = gradient; ctx.fillRect(0, 0, 512, 384);
        ctx.fillStyle = "rgba(230,239,211,.72)";
        ctx.beginPath(); ctx.arc(386, 82, 48, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#243b3d"; ctx.beginPath(); ctx.moveTo(0, 278); ctx.quadraticCurveTo(145, 190, 265, 276); ctx.quadraticCurveTo(398, 332, 512, 227); ctx.lineTo(512,384); ctx.lineTo(0,384); ctx.fill();
        ctx.fillStyle = "#172c30"; ctx.beginPath(); ctx.moveTo(115, 287); ctx.lineTo(184, 147); ctx.lineTo(256, 287); ctx.fill();
        ctx.fillStyle = "#809d91"; ctx.beginPath(); ctx.moveTo(172, 270); ctx.lineTo(184, 147); ctx.lineTo(224, 263); ctx.fill();
        ctx.fillStyle = "#102226"; ctx.fillRect(0, 321, 512, 63);
        ctx.fillStyle = "rgba(218,235,219,.9)"; ctx.font = "500 12px monospace"; ctx.fillText("INFERENCE LAB · LOCAL SAMPLE", 18, 352);
        canvas.toBlob((blob) => { if (blob) setImage(new File([blob], "inference-lab-sample.jpg", { type: "image/jpeg" }), true); }, "image/jpeg", .91);
      }
      function renderClassifyError(status, data, headers) {
        const detail = typeof data.detail === "string" ? data.detail : safeJson(data);
        const headerMarkup = ["X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Tier", "X-Request-ID", "Retry-After"].map((name) => {
          const value = headers.get(name);
          return value === null ? "" : `<div><b>${escapeHtml(name)}:</b> ${escapeHtml(value)}</div>`;
        }).join("");
        $("response-badge").textContent = `${status} · Error`;
        $("response-badge").className = "pill";
        $("result-content").innerHTML = `<div class="error-box"><strong>Request failed · HTTP ${escapeHtml(status)}</strong>${escapeHtml(detail)}</div>${headerMarkup ? `<div class="header-lines" style="margin-top:12px">${headerMarkup}</div>` : ""}`;
      }
      function headersMarkup(headers) {
        const names = ["X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Tier", "X-Request-ID", "Content-Type"];
        return names.map((name) => {
          const value = headers.get(name);
          return value === null ? "" : `<div><b>${escapeHtml(name)}:</b> ${escapeHtml(value)}</div>`;
        }).join("") || "<div>No response metadata headers were exposed.</div>";
      }
      async function runClassify() {
        if (!state.imageBase64 || state.busyClassify) return;
        state.busyClassify = true;
        const button = $("classify-btn");
        setButtonBusy(button, true, "Sending request…");
        $("batch-btn").disabled = true;
        $("response-badge").textContent = "In flight";
        $("response-badge").className = "pill";
        $("result-content").innerHTML = `<div class="result-empty busy"><span class="empty-symbol">POST /v1/classify</span><strong>Waiting for model response</strong><span>The API is decoding the image and running inference.</span></div>`;
        const started = performance.now();
        try {
          const { response, data } = await requestJson(routes.classify, { method: "POST", headers: { "Content-Type": "application/json", "X-API-Key": state.status?.api_key || "demo-starter-key" }, body: JSON.stringify({ image_base64: state.imageBase64 }) });
          const elapsed = performance.now() - started;
          if (!response.ok) { renderClassifyError(response.status, data, response.headers); return; }
          const predictions = Array.isArray(data.predictions) ? data.predictions : [];
          $("response-badge").textContent = `${response.status} · Success`;
          $("response-badge").className = "pill";
          $("result-content").innerHTML = `<div class="result-topline"><div class="result-status"><i class="dot live"></i>Classification complete</div><span class="latency">API ${escapeHtml(formatNumber(data.processing_ms, 2))} ms · round trip ${escapeHtml(formatNumber(elapsed, 0))} ms</span></div>
            <div class="prediction-list">${predictions.length ? predictions.map((prediction) => {
              const score = Math.max(0, Math.min(1, Number(prediction.score) || 0));
              return `<div class="prediction"><span class="prediction-name" title="${escapeHtml(prediction.label)}">${escapeHtml(prediction.label)}</span><span class="meter"><span style="width:${(score * 100).toFixed(2)}%"></span></span><span class="prediction-score">${(score * 100).toFixed(1)}%</span></div>`;
            }).join("") : `<div class="empty-inline">The API returned no predictions.</div>`}</div>
            <div class="result-meta"><div class="meta-box"><label>MODEL</label><code>${escapeHtml(data.model || "—")}</code></div><div class="meta-box"><label>DEVICE</label><code>${escapeHtml(data.device || "—")}</code></div><div class="meta-box"><label>PROCESSING TIME</label><code>${escapeHtml(formatNumber(data.processing_ms, 2))} ms</code></div><div class="meta-box"><label>ROUND TRIP</label><code>${escapeHtml(formatNumber(elapsed, 0))} ms</code></div></div>
            <div class="headers-list"><button class="headers-toggle" id="toggle-request-headers" type="button" aria-expanded="false">Show request headers</button><div class="header-lines" id="request-headers" hidden><div><b>Content-Type:</b> application/json</div><div><b>X-API-Key:</b> ${escapeHtml(state.status?.api_key || "demo-starter-key")} <span style="color:var(--dim)">(demo-only)</span></div></div></div>
            <div class="headers-list"><button class="headers-toggle" id="toggle-response-headers" type="button" aria-expanded="false">Show response headers</button><div class="header-lines" id="response-headers" hidden>${headersMarkup(response.headers)}</div></div>`;
          $("toggle-request-headers").addEventListener("click", (event) => {
            const box = $("request-headers");
            const expanded = box.hidden;
            box.hidden = !expanded;
            event.currentTarget.setAttribute("aria-expanded", String(expanded));
            event.currentTarget.textContent = expanded ? "Hide request headers" : "Show request headers";
          });
          $("toggle-response-headers").addEventListener("click", (event) => {
            const box = $("response-headers");
            const expanded = box.hidden;
            box.hidden = !expanded;
            event.currentTarget.setAttribute("aria-expanded", String(expanded));
            event.currentTarget.textContent = expanded ? "Hide response headers" : "Show response headers";
          });
          setAnnounce(`Inference succeeded. Top prediction ${predictions[0]?.label || "not available"}.`);
        } catch (error) {
          $("response-badge").textContent = "Network error";
          $("result-content").innerHTML = `<div class="error-box"><strong>Could not reach the API</strong>${escapeHtml(error.message)}. Check that the service is available, then try again.</div>`;
        } finally {
          state.busyClassify = false;
          setButtonBusy(button, false);
          $("batch-btn").disabled = !state.imageBase64 || state.busyBatch;
        }
      }
      async function fetchMetricsSnapshot() {
        const { response, data } = await requestJson(routes.metrics);
        if (!response.ok) throw new Error(data.detail || `Metrics request failed (${response.status})`);
        return data;
      }
      async function runBatch() {
        if (!state.imageBase64 || state.busyBatch) return;
        state.busyBatch = true;
        const count = clampNumber($("batch-count").value,0,100);
        const button = $("batch-btn");
        setButtonBusy(button, true, `Sending ${count} requests…`);
        $("classify-btn").disabled = true;
        $("batch-results").innerHTML = Array.from({ length: count }, (_, index) => `<div class="batch-item" id="batch-item-${index}"><div class="batch-item-head"><span>Request ${String(index + 1).padStart(2, "0")}</span><span class="busy">Waiting</span></div><div class="batch-item-body">Queued for submission</div></div>`).join("");
        $("batch-summary").textContent = "Capturing counters, then sending requests concurrently…";
        $("batch-count-result").textContent = `0 / ${count}`;
        $("metrics-before").innerHTML = "<span>Reading snapshot…</span>";
        $("metrics-after").innerHTML = "<span>Waiting for burst…</span>";
        let before = null;
        try {
          try {
            before = await fetchMetricsSnapshot();
            $("metrics-before").innerHTML = snapshotMarkup(before);
          } catch (error) {
            $("metrics-before").innerHTML = `<span class="error-inline" style="padding:0">Unavailable: ${escapeHtml(error.message)}</span>`;
          }
          const start = performance.now();
          const jobs = Array.from({ length: count }, (_, index) => (async () => {
            const item = $(`batch-item-${index}`);
            const localStart = performance.now();
            try {
              const { response, data } = await requestJson(routes.classify, { method: "POST", headers: { "Content-Type": "application/json", "X-API-Key": state.status?.api_key || "demo-starter-key" }, body: JSON.stringify({ image_base64: state.imageBase64 }) });
              const duration = performance.now() - localStart;
              if (!response.ok) {
                const detail = typeof data.detail === "string" ? data.detail : safeJson(data);
                item.innerHTML = `<div class="batch-item-head"><span>Request ${String(index + 1).padStart(2, "0")}</span><span class="bad">HTTP ${response.status}</span></div><div class="batch-item-body">${escapeHtml(detail)}<div class="subtle">${escapeHtml(formatNumber(duration, 0))} ms · remaining ${escapeHtml(response.headers.get("X-RateLimit-Remaining") || "—")}</div></div>`;
                return { ok: false, status: response.status };
              }
              const top = data.predictions?.[0];
              item.innerHTML = `<div class="batch-item-head"><span>Request ${String(index + 1).padStart(2, "0")}</span><span class="ok">HTTP ${response.status}</span></div><div class="batch-item-body">${escapeHtml(top?.label || "No prediction")}<div class="subtle">${top ? `${(Number(top.score) * 100).toFixed(1)}% · ` : ""}${escapeHtml(formatNumber(data.processing_ms, 2))} ms processing · remaining ${escapeHtml(response.headers.get("X-RateLimit-Remaining") || "—")}</div></div>`;
              return { ok: true, status: response.status };
            } catch (error) {
              item.innerHTML = `<div class="batch-item-head"><span>Request ${String(index + 1).padStart(2, "0")}</span><span class="bad">Network error</span></div><div class="batch-item-body">${escapeHtml(error.message)}</div>`;
              return { ok: false, status: "network" };
            }
          })());
          const outcomes = await Promise.all(jobs);
          const duration = performance.now() - start;
          const successes = outcomes.filter((outcome) => outcome.ok).length;
          const failures = outcomes.length - successes;
          $("batch-summary").textContent = `${successes} succeeded · ${failures} failed · ${formatNumber(duration, 0)} ms total burst`;
          $("batch-count-result").textContent = `${successes} / ${count} OK`;
          try {
            const after = await fetchMetricsSnapshot();
            $("metrics-after").innerHTML = snapshotMarkup(after);
            renderMetrics(after);
          } catch (error) {
            $("metrics-after").innerHTML = `<span class="error-inline" style="padding:0">Unavailable: ${escapeHtml(error.message)}</span>`;
          }
          setAnnounce(`Burst complete: ${successes} succeeded and ${failures} failed.`);
        } finally {
          state.busyBatch = false;
          setButtonBusy(button, false);
          $("classify-btn").disabled = !state.imageBase64 || state.busyClassify;
        }
      }
      async function copyKey() {
        const key = state.status?.api_key;
        if (!key) return;
        try {
          await navigator.clipboard.writeText(key);
          $("copy-key").textContent = "Copied";
          setTimeout(() => { $("copy-key").textContent = "Copy"; }, 1500);
          setAnnounce("Demo API key copied to clipboard.");
        } catch (_) {
          const range = document.createRange();
          range.selectNodeContents($("demo-key"));
          const selection = window.getSelection();
          selection.removeAllRanges(); selection.addRange(range);
          $("copy-key").textContent = "Select key";
          setTimeout(() => { $("copy-key").textContent = "Copy"; selection.removeAllRanges(); }, 1600);
        }
      }
      async function copyCurlTemplate() {
        const key = state.status?.api_key;
        if (!key) return;
        const command = `curl -X POST "$API_URL/v1/classify" \\\n  -H "X-API-Key: ${key}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"image_base64":"<base64-image>"}'`;
        try {
          await navigator.clipboard.writeText(command);
          $("copy-curl").textContent = "Copied";
          setTimeout(() => { $("copy-curl").textContent = "Copy cURL template"; }, 1500);
          setAnnounce("cURL template copied. Replace the image placeholder before running it.");
        } catch (error) {
          $("copy-curl").textContent = "Clipboard unavailable";
          setTimeout(() => { $("copy-curl").textContent = "Copy cURL template"; }, 1800);
        }
      }
      const dropzone = $("dropzone");
      dropzone.addEventListener("click", (event) => { if (!event.target.closest("button")) openFilePicker(); });
      dropzone.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openFilePicker(); } });
      $("image-file").addEventListener("change", (event) => setImage(event.target.files?.[0]));
      ["dragenter", "dragover"].forEach((name) => dropzone.addEventListener(name, (event) => { event.preventDefault(); dropzone.classList.add("dragover"); }));
      ["dragleave", "drop"].forEach((name) => dropzone.addEventListener(name, (event) => { event.preventDefault(); dropzone.classList.remove("dragover"); }));
      dropzone.addEventListener("drop", (event) => setImage(event.dataTransfer.files?.[0]));
      $("sample-btn").addEventListener("click", generateSample);
      $("clear-image").addEventListener("click", clearImage);
      $("classify-btn").addEventListener("click", runClassify);
      $("batch-btn").addEventListener("click", runBatch);
      $("copy-key").addEventListener("click", copyKey);
      $("copy-curl").addEventListener("click", copyCurlTemplate);
      $("reload-fixtures").addEventListener("click", loadFixtures);
      $("sample-metric").addEventListener("change", drawSampleChart);
      $("refresh-health").addEventListener("click", loadHealth);
      $("refresh-metrics").addEventListener("click", () => loadMetrics({ button: "refresh-metrics" }));
      loadStatus();
      loadFixtures();
      loadHealth();
      loadMetrics();
    })();
  
(function(){var b=document.getElementById('theme-toggle');if(!b)return;
function sync(){var dark=document.documentElement.dataset.theme==='dark';b.setAttribute('aria-pressed',String(dark));b.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');b.textContent=dark?'Light':'Dark';}
b.addEventListener('click',function(){var next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;document.documentElement.style.colorScheme=next;try{localStorage.setItem('pytorch-inference-api:theme',next);}catch(e){}sync();});sync();})();
