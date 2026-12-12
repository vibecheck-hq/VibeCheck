<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0">
<title>ParityBundle Stage 2 v1.1 — Bristol Meteorological &amp; Syntactic Allocation Enricher</title>
<style>
  :root {
    --bg: #F8FAFC;
    --card: #FFFFFF;
    --ink: #0F172A;
    --muted: #475569;
    --border: #CBD5E1;
    --accent: #1E3A8A;
    --accent-soft: #EFF6FF;
    --ok: #166534;
    --ok-bg: #DCFCE7;
    --warn: #92400E;
    --warn-bg: #FEF3C7;
    --err: #991B1B;
    --err-bg: #FEE2E2;
    --lock: #64748B;
    --lock-bg: #F1F5F9;
    --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    --sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  }
  [data-theme="dark"] {
    --bg: #0B1120;
    --card: #111827;
    --ink: #F1F5F9;
    --muted: #94A3B8;
    --border: #334155;
    --accent: #60A5FA;
    --accent-soft: #1E293B;
    --ok: #86EFAC;
    --ok-bg: #052E16;
    --warn: #FCD34D;
    --warn-bg: #451A03;
    --err: #FCA5A5;
    --err-bg: #450A0A;
    --lock: #94A3B8;
    --lock-bg: #1E293B;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: var(--sans);
    background: var(--bg);
    color: var(--ink);
    line-height: 1.45;
    padding-bottom: 52px;
  }
  header {
    position: sticky;
    top: 0;
    z-index: 30;
    background: var(--card);
    border-bottom: 1px solid var(--border);
    padding: 12px 16px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .brand h1 {
    margin: 0;
    font-size: 1.04rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .brand .sub {
    font-size: 0.77rem;
    color: var(--muted);
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.73rem;
    font-weight: 600;
    background: var(--ok-bg);
    color: var(--ok);
    border: 1px solid currentColor;
  }
  .pill.warn { background: var(--warn-bg); color: var(--warn); }
  .pill.lock { background: var(--lock-bg); color: var(--lock); border-color: var(--border); }
  .pill.err { background: var(--err-bg); color: var(--err); }
  .header-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  main {
    max-width: 1320px;
    margin: 0 auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .card {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 16px;
  }
  .card h2 {
    margin: 0 0 10px 0;
    font-size: 0.98rem;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }
  .grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; }
  .grid-5 { display: grid; grid-template-columns: repeat(auto-fit, minmax(155px, 1fr)); gap: 10px; }
  label { display: block; font-size: 0.77rem; font-weight: 600; color: var(--muted); margin-bottom: 4px; }
  input[type="text"], input[type="number"], select {
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: var(--ink);
    font-size: 0.88rem;
    font-family: var(--sans);
  }
  .btn {
    min-height: 44px;
    padding: 8px 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--card);
    color: var(--ink);
    font-weight: 600;
    font-size: 0.84rem;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .btn.primary {
    background: var(--accent);
    color: #FFFFFF;
    border-color: var(--accent);
  }
  .btn.accent-outline {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--accent-soft);
  }
  .btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .dropzone {
    border: 2px dashed var(--accent);
    background: var(--accent-soft);
    border-radius: 10px;
    padding: 18px;
    text-align: center;
    cursor: pointer;
    min-height: 88px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
  }
  .dropzone strong { font-size: 0.92rem; }
  .dropzone span { font-size: 0.78rem; color: var(--muted); }
  .checks {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 10px;
    align-items: center;
  }
  .check-item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    font-size: 0.83rem;
    cursor: pointer;
  }
  .check-item input { width: 20px; height: 20px; margin: 0; }
  .kpi {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 10px 12px;
  }
  .kpi .k-label { font-size: 0.71rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.03em; }
  .kpi .k-val { font-size: 1.14rem; font-weight: 700; font-family: var(--mono); margin-top: 2px; }
  .kpi .k-sub { font-size: 0.72rem; color: var(--muted); margin-top: 2px; }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    border-bottom: 1px solid var(--border);
    padding-bottom: 10px;
  }
  .tab-btn {
    min-height: 44px;
    padding: 8px 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--ink);
    font-weight: 600;
    font-size: 0.84rem;
    cursor: pointer;
  }
  .tab-btn.active {
    background: var(--accent);
    color: #FFFFFF;
    border-color: var(--accent);
  }
  .tab-panel { display: none; }
  .tab-panel.active { display: block; }
  .table-wrap {
    width: 100%;
    overflow-x: auto;
    border: 1px solid var(--border);
    border-radius: 8px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.79rem;
    min-width: 740px;
  }
  th, td {
    padding: 8px 10px;
    border-bottom: 1px solid var(--border);
    text-align: left;
    vertical-align: top;
  }
  th {
    background: var(--bg);
    font-weight: 700;
    white-space: nowrap;
    position: sticky;
    top: 0;
  }
  td.num, th.num { text-align: right; font-family: var(--mono); white-space: nowrap; }
  tr.locked-row { opacity: 0.65; background: var(--lock-bg); }
  .banner {
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 0.81rem;
    margin-bottom: 12px;
    border: 1px solid transparent;
  }
  .banner.ok { background: var(--ok-bg); color: var(--ok); border-color: currentColor; }
  .banner.warn { background: var(--warn-bg); color: var(--warn); border-color: currentColor; }
  .banner.err { background: var(--err-bg); color: var(--err); border-color: currentColor; }
  .progress-wrap {
    height: 10px;
    background: var(--lock-bg);
    border-radius: 999px;
    overflow: hidden;
    margin-top: 8px;
    display: none;
  }
  .progress-bar {
    height: 100%;
    width: 0%;
    background: var(--accent);
    transition: width 0.2s ease;
  }
  .status-line {
    font-family: var(--mono);
    font-size: 0.78rem;
    color: var(--muted);
    margin-top: 6px;
  }
  .pager {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
  }
  .filter-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: flex-end;
    margin-bottom: 12px;
    padding: 12px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
  }
  .filter-bar > div { flex: 1 1 170px; }
  .small-note { font-size: 0.75rem; color: var(--muted); }
  code { font-family: var(--mono); font-size: 0.77rem; }
</style>
</head>
<body>
<header>
  <div class="brand">
    <h1>ParityBundle Stage 2 v1.1 — Meteorological &amp; Syntactic Allocation Enricher</h1>
    <div class="sub">Zero-Cloud .txt / .docx / .zip Ingestion • Bristol Open-Meteo Archive • Cosinor &amp; Seasonal z-Scores • SI Units</div>
  </div>
  <div class="header-actions">
    <span class="pill" id="privacyPill">LOCAL RAM ONLY • 0 Chat Bytes Sent</span>
    <button class="btn" id="btnDemo" type="button">Load Demo (180 Turns)</button>
    <button class="btn" id="btnTheme" type="button">Dark / Light</button>
  </div>
</header>

<main>
  <!-- STEP 1: INGEST & LOCATION -->
  <section class="card">
    <h2>
      <span>1. Multi-Format WhatsApp Ingestion (.txt, .log, .docx, .zip) &amp; Bristol Met Parameters</span>
      <span class="pill lock" id="invariantPill">Invariants Locked: baseline=0 | var=0 | 5th=10 | struct=0</span>
    </h2>

    <div class="dropzone" id="dropzone" tabindex="0" role="button" aria-label="Select WhatsApp .txt, .log, .docx, or .zip files">
      <strong>Tap or drop WhatsApp exports — <code>.txt</code>, <code>.log</code>, <code>.docx</code>, or <code>.zip</code> (multi-file supported)</strong>
      <span id="fileSummary">No files loaded. All unpacking, XML parsing, and PII/name redaction run strictly in local browser memory.</span>
      <input type="file" id="fileInput" accept=".txt,.log,.docx,.zip,text/plain,application/zip,application/x-zip-compressed,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple hidden>
    </div>

    <div class="grid-5" style="margin-top:12px;">
      <div>
        <label for="latInput">Latitude (°N)</label>
        <input type="number" id="latInput" step="0.0001" value="51.4545">
      </div>
      <div>
        <label for="lonInput">Longitude (°E, West = −)</label>
        <input type="number" id="lonInput" step="0.0001" value="-2.5879">
      </div>
      <div>
        <label for="dateModeSelect">Date Format Override</label>
        <select id="dateModeSelect">
          <option value="AUTO" selected>Auto (4-Rule Global Detector)</option>
          <option value="DMY">Force UK (DD/MM/YYYY)</option>
          <option value="MDY">Force US (MM/DD/YYYY)</option>
          <option value="YMD">Force ISO (YYYY/MM/DD)</option>
        </select>
      </div>
      <div>
        <label for="padDaysInput">Seasonal Baseline Pad (±Days)</label>
        <input type="number" id="padDaysInput" min="7" max="60" value="15">
      </div>
      <div>
        <label for="customRedactInput">Custom Redact Terms (comma-sep)</label>
        <input type="text" id="customRedactInput" placeholder="e.g. Caroline, Travis, Redland">
      </div>
    </div>

    <div class="checks">
      <label class="check-item"><input type="checkbox" id="chkRedactPii" checked> Pre-Logging UK PII Redaction</label>
      <label class="check-item"><input type="checkbox" id="chkPseudonym" checked> Pseudonymise Third-Party Speakers &amp; Chats</label>
      <label class="check-item"><input type="checkbox" id="chkScrubNames" checked> Scrub Speaker First Names Inside Bodies (Fix B-03)</label>
      <label class="check-item"><input type="checkbox" id="chkStripX" checked> Strip Phatic x/xx Before W Count (Stage 2)</label>
    </div>

    <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:12px;">
      <button class="btn primary" id="btnRunLive" type="button" disabled>Enrich via Open-Meteo Archive (Live)</button>
      <button class="btn" id="btnRunOffline" type="button" disabled>Enrich via Synthetic Bristol Weather (Offline)</button>
      <button class="btn" id="btnClearFiles" type="button" disabled>Clear Loaded Files</button>
      <button class="btn" id="btnExportCsv" type="button" disabled>Export Enriched CSV (UTF-8 BOM)</button>
      <button class="btn" id="btnExportJson" type="button" disabled>Export Full Cross-Tab JSON</button>
    </div>

    <div class="progress-wrap" id="progressWrap"><div class="progress-bar" id="progressBar"></div></div>
    <div class="status-line" id="statusLine">Ready. Tap the upload box to select .txt, .docx, or .zip exports (or tap "Load Demo").</div>
  </section>

  <!-- KPI SUMMARY -->
  <section class="grid-4" id="kpiStrip" style="display:none;">
    <div class="kpi"><div class="k-label">Raw → Retained / Excluded</div><div class="k-val" id="kpiRaw">—</div><div class="k-sub" id="kpiIdentity">—</div></div>
    <div class="kpi"><div class="k-label">Clean (W ≥ 4) / Lossy (W ≤ 3)</div><div class="k-val" id="kpiClean">—</div><div class="k-sub" id="kpiLossyPct">—</div></div>
    <div class="kpi"><div class="k-label">Span &amp; Distinct Weather Days</div><div class="k-val" id="kpiDays">—</div><div class="k-sub" id="kpiDateLocale">—</div></div>
    <div class="kpi"><div class="k-label">Weather Join &amp; Privacy Gate</div><div class="k-val" id="kpiMet">—</div><div class="k-sub" id="kpiPii">—</div></div>
  </section>

  <!-- RESULTS TABS -->
  <section class="card" id="resultsCard" style="display:none;">
    <!-- GLOBAL SCOPE FILTER BAR (applies across Tabs 1, 3, and 4) -->
    <div class="filter-bar">
      <div>
        <label for="speakerFilter">Target Speaker Scope</label>
        <select id="speakerFilter"><option value="__ALL__">All Speakers Combined</option></select>
      </div>
      <div>
        <label for="chatFilter">Chat / Dyad Source</label>
        <select id="chatFilter"><option value="__ALL__">All Loaded Chats</option></select>
      </div>
      <div>
        <label for="holidayFilterSelect">Holiday / Birthday Scripts (Fix B-04)</label>
        <select id="holidayFilterSelect">
          <option value="INCLUDE" selected>Include All Clean Turns</option>
          <option value="EXCLUDE">Exclude Holiday &amp; Birthday Scripts</option>
        </select>
      </div>
      <div style="flex: 0 0 auto;">
        <button class="btn accent-outline" id="btnIsolateOp" type="button">Isolate Operator (Rob)</button>
      </div>
    </div>

    <div class="tabs" role="tablist">
      <button class="tab-btn active" data-tab="tabCross" type="button">1. Diurnal × Met × Syntactic Cross-Tab</button>
      <button class="tab-btn" data-tab="tabLedger" type="button">2. Stage 1–2 Count Ledger</button>
      <button class="tab-btn" data-tab="tabDiag" type="button">3. Correlations, Cosinor &amp; Variance</button>
      <button class="tab-btn" data-tab="tabRows" type="button">4. Enriched Clean Turns</button>
    </div>

    <!-- TAB 1: CROSS-TAB -->
    <div class="tab-panel active" id="tabCross" style="margin-top:14px;">
      <div class="grid-4" style="margin-bottom:12px;">
        <div>
          <label for="metAxisSelect">Meteorological Axis</label>
          <select id="metAxisSelect">
            <option value="thermal" selected>Thermal Regime (Split: T ≥ 24°C vs. z_T ≥ +1.5)</option>
            <option value="sky">Barometric &amp; Sky Regime (z_P, Cloud, Rain, Wind)</option>
            <option value="solar">Solar Elevation Angle Band (θ☉)</option>
            <option value="photoperiod">Photoperiod Slope (dL/dt min/day)</option>
            <option value="precip">Precipitation State (Dry vs. Wet)</option>
          </select>
        </div>
        <div>
          <label for="includeOvernightSelect">Overnight Bin (00:00–04:59)</label>
          <select id="includeOvernightSelect">
            <option value="QUAR" selected>Show Separately (Quarantined)</option>
            <option value="HIDE">Hide Overnight Quarantine</option>
          </select>
        </div>
        <div>
          <label for="lockFloorSelect">Sample-Size Lock Floor</label>
          <select id="lockFloorSelect">
            <option value="10" selected>Strict ParityBundle (n &lt; 10 Locked)</option>
            <option value="5">Exploratory Sensitivity (n &lt; 5 Locked)</option>
          </select>
        </div>
      </div>

      <div id="crossBanner"></div>
      <div class="table-wrap">
        <table id="crossTable">
          <thead>
            <tr>
              <th>Diurnal Bin</th>
              <th>Meteorological Regime</th>
              <th class="num">Clean n (d)</th>
              <th class="num">Med W</th>
              <th class="num">Med μ_w</th>
              <th class="num">Med CNI</th>
              <th class="num">Punct/100w (IQR)</th>
              <th class="num">Φ_colloc %</th>
              <th class="num">? %</th>
              <th class="num">Phatic x %</th>
              <th class="num">TWP %</th>
              <th class="num">Mean T (°C)</th>
              <th class="num">Mean z_T</th>
              <th class="num">Mean θ☉ (°)</th>
              <th>Lock Status</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
      <p class="small-note" style="margin-top:8px;">
        <strong>Metrics Key (SI):</strong> <code>Med W</code> = median clean words; <code>Med μ_w</code> = median word length in chars (heat-compression channel); <code>Med CNI</code> = 1 + clauses/sentences; <code>Punct/100w</code> = per-turn median punctuation density + IQR (Patch F-04); <code>Φ_colloc %</code> = repeated bigrams with PMI &gt; 2.0; <code>TWP %</code> = Terminal Warmth Paradox; <code>θ☉</code> = solar elevation angle (deg).
      </p>
    </div>

    <!-- TAB 2: COUNT LEDGER -->
    <div class="tab-panel" id="tabLedger" style="margin-top:14px;">
      <div id="ledgerBanner"></div>
      <div class="table-wrap">
        <table id="ledgerTable">
          <thead>
            <tr>
              <th>Speaker ID</th>
              <th class="num">Raw</th>
              <th class="num">Retained</th>
              <th class="num">Excluded</th>
              <th class="num">Lossy (W ≤ 3)</th>
              <th class="num">Clean (W ≥ 4)</th>
              <th class="num">Morn (05–11)</th>
              <th class="num">Mid (12–16)</th>
              <th class="num">EoD (17–23)</th>
              <th class="num">Overnight (00–04 Quar.)</th>
              <th class="num">Dates (d)</th>
              <th>Lock Status</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
      <div style="margin-top:12px;" id="exclusionBreakdown"></div>
    </div>

    <!-- TAB 3: CORRELATIONS, COSINOR & VARIANCE -->
    <div class="tab-panel" id="tabDiag" style="margin-top:14px;">
      <div id="diagBanner"></div>

      <h3 style="margin:0 0 8px 0; font-size:0.9rem;">A. Spearman Rank Correlations (ρ): Syntactic Allocation vs. Meteorological &amp; Solar Covariates</h3>
      <div class="table-wrap" style="margin-bottom:16px;">
        <table id="corrTable">
          <thead>
            <tr>
              <th>Environmental Covariate (SI)</th>
              <th class="num">n (d)</th>
              <th class="num">ρ(μ_w) Word Len</th>
              <th class="num">ρ(W) Turn Len</th>
              <th class="num">ρ(CNI) Nesting</th>
              <th class="num">ρ(Φ_colloc)</th>
              <th class="num">ρ(Punct/100w)</th>
              <th>Epistemic Gate &amp; Interpretation</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>

      <h3 style="margin:0 0 8px 0; font-size:0.9rem;">B. Continuous 24h + 12h Cosinor Harmonic Fit (Active Scope, Overnight Excluded)</h3>
      <div class="table-wrap" style="margin-bottom:16px;">
        <table id="cosinorTable">
          <thead>
            <tr>
              <th>Syntactic Target Y</th>
              <th class="num">n (d)</th>
              <th class="num">Mesor β₀</th>
              <th class="num">24h Amp A₂₄</th>
              <th class="num">24h Peak Hour φ₂₄</th>
              <th class="num">12h Amp A₁₂</th>
              <th class="num">R²_cosinor</th>
              <th>Status / Interpretation</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>

      <h3 style="margin:0 0 8px 0; font-size:0.9rem;">C. Variance Decomposition (η² Share of Clean μ_w &amp; W Variance) &amp; Kemp (2025) Short-Text Audit</h3>
      <div class="table-wrap">
        <table id="varTable">
          <thead>
            <tr>
              <th>Factor / Audit Check</th>
              <th class="num">Target Scope</th>
              <th class="num">Metric Value</th>
              <th>Falsification &amp; ParityBundle Guardrail Note</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
    </div>

    <!-- TAB 4: ENRICHED ROWS -->
    <div class="tab-panel" id="tabRows" style="margin-top:14px;">
      <div class="pager">
        <div class="small-note" id="pagerInfo">Showing 0–0 of 0 clean enriched turns</div>
        <div style="display:flex; gap:8px;">
          <button class="btn" id="btnPrevPage" type="button">← Prev 50</button>
          <button class="btn" id="btnNextPage" type="button">Next 50 →</button>
        </div>
      </div>
      <div class="table-wrap">
        <table id="rowsTable">
          <thead>
            <tr>
              <th>Local Timestamp</th>
              <th>Chat</th>
              <th>Bin</th>
              <th>Speaker</th>
              <th class="num">W</th>
              <th class="num">μ_w</th>
              <th class="num">CNI</th>
              <th class="num">Φ%</th>
              <th class="num">T (°C)</th>
              <th class="num">z_T</th>
              <th class="num">RH%</th>
              <th class="num">P (hPa)</th>
              <th class="num">ΔP6h</th>
              <th class="num">R (mm)</th>
              <th class="num">θ☉ (°)</th>
              <th>Redacted Text Preview</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
    </div>
  </section>
</main>

<script>
(() => {
  'use strict';

  // =========================================================================
  // 1. STATE & CONSTANTS (ParityBundle Stage 1-2 v1.1 + Bristol 51.45N, -2.59E)
  // =========================================================================
  const state = {
    rawFiles: [],       // Array<{ name: string, sourceType: string, content: string }>
    parsed: null,
    weatherMap: null,
    weatherSource: '',
    enrichedClean: [],
    page: 0,
    pageSize: 50
  };

  const BINS = ['Morning', 'Midday', 'End of Day', 'Overnight'];
  const MAX_ZIP_ENTRIES = 5000;
  const MAX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024; // 100 MiB text/xml safety cap

  const DEFENSIVE_RE = /\b(fine|whatever|up to you|never mind|nevermind|leave it|busy|not ideal|a bit tricky|fair enough|no worries|ok\.|k\.)\b/i;
  const WARMTH_TRAIL_RE = /(?:x{1,5}|❤️|♥️|🥰|😘|cheers|love you|!!+)\s*$/i;
  const PHATIC_X_TRAIL_RE = /(?:^|\s)([xX]{1,5}|xxc|z|Z)[.!?]*$/i;
  const CLAUSE_MARKER_RE = /(?:,|;|:|\b(?:and|but|or|so|because|cos|tho|though|although|while|when|if|that|which|who|since|unless|whereas)\b)/gi;
  const URL_RE = /https?:\/\/\S+/gi;
  const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu;
  const ASCII_EMOTICON_RE = /(?:^|\s)(?:[:;=8][\-o\*']?[\)\]\(\[dDpP\/:\}\{@\|\\])(?=\s|$)/g;
  const HOLIDAY_SCRIPT_RE = /\b(happy\s+birthday|merry\s+christmas|happy\s+christmas|happy\s+new\s+year|happy\s+anniversary|happy\s+easter|happy\s+mother'?s\s+day|happy\s+father'?s\s+day|boxing\s+day|many\s+happy\s+returns)\b/i;

  const ANCHORED_SYS_RE = /^(?:Messages and calls are end-to-end encrypted\.|image omitted|audio omitted|video omitted|sticker omitted|GIF omitted|document omitted|Contact card omitted|Voice call|Video call|Missed voice call|Missed video call|Silenced voice call|Silenced video call|<attached:[^>]+>|You created group|.*created group "|.*changed the subject from "|.*added you$|.*removed you$|You were added|Your security code with .* changed\.|You blocked this contact|You unblocked this contact)/i;
  const WHOLE_BODY_STUB_RE = /^(?:<(?:Media|Video note|Audio|Image) omitted>|null|This message was deleted\.?|You deleted this message\.?|live location shared|location:\s*https?:\/\/\S+|[^\n]+\.(?:jpg|jpeg|png|webp|heic|mp4|opus|ogg|m4a|pdf|docx?|xlsx?|vcf)\s+\(file attached\)|POLL:[\s\S]*)$/i;

  // Generic words never treated as third-party personal first names for in-body scrubbing
  const NAME_SCRUB_STOPWORDS = new Set([
    'rob', 'robert', 'dad', 'mum', 'mom', 'auntie', 'aunty', 'uncle', 'cousin', 'sis', 'bro',
    'sister', 'brother', 'grandma', 'grandad', 'nan', 'nanna', 'family', 'group', 'work',
    'admin', 'info', 'help', 'home', 'the', 'and', 'for', 'you', 'may', 'will', 'mark',
    'pat', 'day', 'art', 'joy', 'hope', 'grace', 'faith', 'chat', 'user', 'unknown', 'customer'
  ]);

  // =========================================================================
  // 2. ZERO-DEPENDENCY PURE-JS ZIP & DOCX EXTRACTOR (DecompressionStream)
  // =========================================================================
  function isUnsafeZipPath(path) {
    return path.startsWith('/') || path.startsWith('\\') || path.includes('../') || path.includes('..\\');
  }

  async function inflateDeflateRaw(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser lacks DecompressionStream API (update Firefox/Chrome to unpack .docx/.zip)');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
    const ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  }

  function parseZipCentralDirectory(u8) {
    const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    // Locate End of Central Directory (0x06054b50) scanning backward up to 64 KiB + 22 bytes
    const minOffset = Math.max(0, u8.length - 65557);
    let eocdPos = -1;
    for (let i = u8.length - 22; i >= minOffset; i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocdPos = i; break; }
    }
    if (eocdPos === -1) throw new Error('Invalid ZIP/DOCX container (EOCD signature missing)');

    const totalEntries = view.getUint16(eocdPos + 10, true);
    const cdSize = view.getUint32(eocdPos + 12, true);
    const cdOffset = view.getUint32(eocdPos + 16, true);
    if (totalEntries > MAX_ZIP_ENTRIES) throw new Error(`ZIP entry limit exceeded (${totalEntries} > ${MAX_ZIP_ENTRIES})`);
    if (cdOffset === 0xFFFFFFFF || cdSize === 0xFFFFFFFF) throw new Error('Zip64 archive (>4 GB) not supported in single-file mode');

    const entries = [];
    const utf8 = new TextDecoder('utf-8', { fatal: false });
    let pos = cdOffset;
    const end = Math.min(u8.length, cdOffset + cdSize);

    while (pos + 46 <= end) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const compMethod = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const uncompSize = view.getUint32(pos + 24, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localHeaderOffset = view.getUint32(pos + 42, true);

      const nameBytes = u8.subarray(pos + 46, pos + 46 + nameLen);
      const name = utf8.decode(nameBytes);
      pos += 46 + nameLen + extraLen + commentLen;

      if (isUnsafeZipPath(name)) throw new Error(`Zip Slip traversal blocked: ${name}`);
      entries.push({ name, compMethod, compSize, uncompSize, localHeaderOffset });
    }
    return entries;
  }

  async function extractZipEntryBytes(u8, entry) {
    const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const lh = entry.localHeaderOffset;
    if (lh + 30 > u8.length || view.getUint32(lh, true) !== 0x04034b50) {
      throw new Error(`Corrupt ZIP local header for ${entry.name}`);
    }
    const localNameLen = view.getUint16(lh + 26, true);
    const localExtraLen = view.getUint16(lh + 28, true);
    const dataStart = lh + 30 + localNameLen + localExtraLen;
    const compSlice = u8.subarray(dataStart, dataStart + entry.compSize);

    if (entry.compMethod === 0) return compSlice; // STORED
    if (entry.compMethod === 8) return await inflateDeflateRaw(compSlice); // DEFLATE
    throw new Error(`Unsupported ZIP compression method ${entry.compMethod} on ${entry.name}`);
  }

  function extractTextFromDocxXml(xmlString) {
    const doc = new DOMParser().parseFromString(xmlString, 'application/xml');
    const parseErr = doc.getElementsByTagName('parsererror');
    if (parseErr && parseErr.length > 0) {
      throw new Error('Malformed word/document.xml inside .docx');
    }

    const paragraphs = doc.getElementsByTagNameNS('*', 'p');
    const outLines = [];

    function walkNode(node, parts) {
      if (node.nodeType === 1) {
        const ln = node.localName;
        if (ln === 'delText' || ln === 'instrText') return; // skip tracked deletions & field codes
        if (ln === 't') { parts.push(node.textContent || ''); return; }
        if (ln === 'tab') { parts.push('\t'); return; }
        if (ln === 'br' || ln === 'cr') { parts.push('\n'); return; }
        for (let c = node.firstChild; c; c = c.nextSibling) walkNode(c, parts);
      }
    }

    for (let i = 0; i < paragraphs.length; i++) {
      const parts = [];
      walkNode(paragraphs[i], parts);
      outLines.push(parts.join(''));
    }
    return outLines.join('\n');
  }

  async function ingestUploadedFile(file) {
    const lower = file.name.toLowerCase();
    const utf8 = new TextDecoder('utf-8', { fatal: false });

    if (lower.endsWith('.txt') || lower.endsWith('.log')) {
      return [{ name: file.name, sourceType: 'TXT', content: await file.text() }];
    }

    if (lower.endsWith('.docx')) {
      const ab = await file.arrayBuffer();
      const u8 = new Uint8Array(ab);
      const entries = parseZipCentralDirectory(u8);
      const docEntry = entries.find(e => e.name.toLowerCase() === 'word/document.xml');
      if (!docEntry) throw new Error(`${file.name}: word/document.xml not found`);
      if (docEntry.uncompSize > MAX_UNCOMPRESSED_BYTES) throw new Error(`${file.name}: XML exceeds 100 MiB safety cap`);
      const xmlBytes = await extractZipEntryBytes(u8, docEntry);
      const text = extractTextFromDocxXml(utf8.decode(xmlBytes));
      return [{ name: file.name, sourceType: 'DOCX', content: text }];
    }

    if (lower.endsWith('.zip')) {
      const ab = await file.arrayBuffer();
      const u8 = new Uint8Array(ab);
      const entries = parseZipCentralDirectory(u8);
      const extracted = [];
      let totalBytes = 0;

      for (const e of entries) {
        const ename = e.name;
        const base = ename.split('/').pop() || '';
        if (!base || ename.startsWith('__MACOSX/') || base.startsWith('._') || base === '.DS_Store') continue;
        const elow = base.toLowerCase();
        if (!(elow.endsWith('.txt') || elow.endsWith('.log') || elow.endsWith('.docx'))) continue;

        totalBytes += e.uncompSize;
        if (totalBytes > MAX_UNCOMPRESSED_BYTES) throw new Error(`${file.name}: Zip Bomb guard triggered (>100 MiB text)`);

        const bytes = await extractZipEntryBytes(u8, e);
        if (elow.endsWith('.docx')) {
          const innerEntries = parseZipCentralDirectory(bytes);
          const docEntry = innerEntries.find(ie => ie.name.toLowerCase() === 'word/document.xml');
          if (docEntry) {
            const xmlBytes = await extractZipEntryBytes(bytes, docEntry);
            extracted.push({ name: `${file.name} :: ${base}`, sourceType: 'ZIP→DOCX', content: extractTextFromDocxXml(utf8.decode(xmlBytes)) });
          }
        } else {
          extracted.push({ name: `${file.name} :: ${base}`, sourceType: 'ZIP→TXT', content: utf8.decode(bytes) });
        }
      }
      if (!extracted.length) throw new Error(`${file.name}: No .txt, .log, or .docx chat files found inside ZIP`);
      return extracted;
    }

    throw new Error(`Unsupported file type: ${file.name} (use .txt, .log, .docx, or .zip)`);
  }

  // =========================================================================
  // 3. PRE-LOGGING UK PII & IN-BODY NAME REDACTION GATE (Fixes D-02 & B-03)
  // =========================================================================
  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function isValidNhsNumber(digits) {
    if (!/^\d{10}$/.test(digits) || digits.startsWith('0')) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
    let check = 11 - (sum % 11);
    if (check === 11) check = 0;
    if (check === 10) return false;
    return check === Number(digits[9]);
  }

  function redactUkPii(text, counters, nameScrubRules, customTerms) {
    if (!text) return '';
    let out = text;

    out = out.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, () => {
      counters.email++; return '[REDACTED_EMAIL]';
    });

    out = out.replace(/\bGB\d{2}\s?[A-Z]{4}(?:\s?\d{4}){3}\s?\d{2}\b/gi, (m) => {
      const compact = m.replace(/\s+/g, '').toUpperCase();
      const rearranged = compact.slice(4) + compact.slice(0, 4);
      const numeric = rearranged.replace(/[A-Z]/g, ch => String(ch.charCodeAt(0) - 55));
      try { if (BigInt(numeric) % 97n === 1n) { counters.bank++; return '[REDACTED_IBAN]'; } } catch (_) {}
      return m;
    });

    out = out.replace(/\b(?!BG|GB|KN|NK|NT|TN|ZZ)[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z](?:\s?\d{2}){3}\s?[A-D]\b/gi, () => {
      counters.nino++; return '[REDACTED_NINO]';
    });

    out = out.replace(/\b(?<!0)\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/g, (m) => {
      const d = m.replace(/\D/g, '');
      if (isValidNhsNumber(d)) { counters.nhs++; return '[REDACTED_NHS_NO]'; }
      return m;
    });

    let hadSortCode = false;
    out = out.replace(/\b\d{2}-\d{2}-\d{2}\b/g, () => {
      hadSortCode = true; counters.bank++; return '[REDACTED_SORT_CODE]';
    });

    const bankCtx = /\b(account|acct|a\/c|sort\s*code|bank|bacs|payroll|lloyds|barclays|hsbc|natwest|monzo|starling|santander|halifax|nationwide)\b/i.test(out) || hadSortCode;
    if (bankCtx) {
      out = out.replace(/\b\d{8}\b/g, () => { counters.bank++; return '[REDACTED_BANK_ACCT]'; });
    }

    out = out.replace(/(?<!\d)(?:(?:\+44|0044)\s?(?:\(0\)\s?)?|0)(?:7[1-9]\d{2}|2\d|11\d|1\d1|1\d{3}|3\d{2}|8(?:00|08|4\d|7\d))[\s-]?\d{3,4}[\s-]?\d{3,4}(?!\d)/g, () => {
      counters.phone++; return '[REDACTED_UK_PHONE]';
    });

    out = out.replace(/\b(?:GIR\s?0AA|(?:[A-PR-UWYZ][0-9]{1,2}|[A-PR-UWYZ][A-HK-Y][0-9]{1,2}|[A-PR-UWYZ][0-9][A-HJKSTUW]|[A-PR-UWYZ][A-HK-Y][0-9][ABEHMNPRVWXY])\s?[0-9][ABD-HJLNP-UW-Z]{2})\b/gi, () => {
      counters.postcode++; return '[REDACTED_POSTCODE]';
    });

    if (nameScrubRules && nameScrubRules.length) {
      for (const rule of nameScrubRules) {
        out = out.replace(rule.re, () => { counters.name++; return `[${rule.token}]`; });
      }
    }

    if (customTerms && customTerms.length) {
      for (const re of customTerms) {
        out = out.replace(re, () => { counters.custom++; return '[REDACTED_CUSTOM]'; });
      }
    }

    return out;
  }

  // =========================================================================
  // 4. UK DST & ASTRONOMICAL SOLAR ELEVATION ENGINE (Spencer 1971 / NOAA)
  // =========================================================================
  function lastSundayOfMonthUTC(year, monthIndexZeroBased) {
    const lastDay = new Date(Date.UTC(year, monthIndexZeroBased + 1, 0, 1, 0, 0));
    lastDay.setUTCDate(lastDay.getUTCDate() - lastDay.getUTCDay());
    return lastDay.getTime();
  }

  function ukUtcOffsetHours(y, m, d, h, min) {
    const approxUtc = Date.UTC(y, m - 1, d, h, min, 0);
    return (approxUtc >= lastSundayOfMonthUTC(y, 2) && approxUtc < lastSundayOfMonthUTC(y, 9)) ? 1 : 0;
  }

  function dayOfYear(y, m, d) {
    return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  }

  function solarDaylengthMinutes(latDeg, doy) {
    const gamma = (2 * Math.PI / 365) * (doy - 1);
    const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
      - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
      - 0.002697 * Math.cos(3 * gamma) + 0.001480 * Math.sin(3 * gamma);
    const lat = latDeg * Math.PI / 180;
    const zenith = -0.833 * Math.PI / 180;
    const cosH0 = (Math.sin(zenith) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
    return 8 * (Math.acos(Math.max(-1, Math.min(1, cosH0))) * 180 / Math.PI);
  }

  function computeSolarTelemetry(y, m, d, h, min, latDeg, lonDeg) {
    const offset = ukUtcOffsetHours(y, m, d, h, min);
    const utcHour = h + min / 60 - offset;
    const doy = dayOfYear(y, m, d);
    const gamma = (2 * Math.PI / 365) * (doy - 1 + (utcHour - 12) / 24);
    const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
      - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
    const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
      - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
      - 0.002697 * Math.cos(3 * gamma) + 0.001480 * Math.sin(3 * gamma);
    const tst = ((utcHour * 60 + eqtime + 4 * lonDeg) % 1440 + 1440) % 1440;
    const haRad = (tst / 4 - 180) * Math.PI / 180;
    const latRad = latDeg * Math.PI / 180;
    const sinElev = Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad);
    const elevDeg = Math.asin(Math.max(-1, Math.min(1, sinElev))) * 180 / Math.PI;
    const dLdt = (solarDaylengthMinutes(latDeg, doy < 365 ? doy + 1 : 1) - solarDaylengthMinutes(latDeg, doy > 1 ? doy - 1 : 365)) / 2;
    return {
      solarElevDeg: Number(elevDeg.toFixed(2)),
      daylengthSlopeMinPerDay: Number(dLdt.toFixed(3)),
      utcOffset: offset
    };
  }

  // =========================================================================
  // 5. STAGE 1-2 WHATSAPP PARSER (Valid-Prefix + 4-Rule Date Disambiguation)
  // =========================================================================
  const IOS_HDR_RE = /^([\u200e\u200f\u202a-\u202e]*)\[(\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{2,4})[\s,]+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:[\s\u202f\u00a0]*(?:am|pm|a\.m\.|p\.m\.))?)\][\u200e\u200f]*\s+(.*)$/i;
  const AND_HDR_RE = /^([\u200e\u200f\u202a-\u202e]*)(\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{2,4})[\s,]+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:[\s\u202f\u00a0]*(?:am|pm|a\.m\.|p\.m\.))?)\s*[-–]\s+(.*)$/i;

  function parseTimeToken(tStr) {
    const clean = tStr.replace(/[\u202f\u00a0]/g, ' ').replace(/\./g, ':').trim().toLowerCase();
    const m = clean.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/);
    if (!m) return null;
    let h = Number(m[1]), min = Number(m[2]), sec = Number(m[3] || 0);
    const ampm = m[4];
    if (ampm) {
      if (h < 1 || h > 12) return null;
      if (ampm === 'pm' && h !== 12) h += 12;
      if (ampm === 'am' && h === 12) h = 0;
    } else if (h > 23) return null;
    if (min > 59 || sec > 59) return null;
    return { h, min, sec, is24hExplicit: !ampm && h > 12 };
  }

  function resolveDateOrder(headers, overrideMode) {
    if (overrideMode !== 'AUTO') return { order: overrideMode, ambiguous: false, rule: 'Manual override' };
    let ymdHits = 0, p1Gt12 = 0, p2Gt12 = 0, has24h = false;
    const tuples = [];
    for (const h of headers) {
      const parts = h.dateRaw.split(/[\/.\-]/).map(s => s.trim());
      if (parts.length !== 3) continue;
      if (parts[0].length === 4) ymdHits++;
      const a = Number(parts[0]), b = Number(parts[1]), c = Number(parts[2]);
      if (a > 12 && parts[0].length <= 2) p1Gt12++;
      if (b > 12) p2Gt12++;
      if (h.timeParsed && h.timeParsed.is24hExplicit) has24h = true;
      tuples.push([a, b, c, h.timeParsed]);
    }
    if (ymdHits > 0 && ymdHits >= headers.length * 0.5) return { order: 'YMD', ambiguous: false, rule: 'Rule 1: ISO Year-First' };
    if (p1Gt12 > 0 && p2Gt12 === 0) return { order: 'DMY', ambiguous: false, rule: 'Rule 2: Day > 12 in Pos 1' };
    if (p2Gt12 > 0 && p1Gt12 === 0) return { order: 'MDY', ambiguous: false, rule: 'Rule 2: Day > 12 in Pos 2' };

    function countInversions(ord) {
      let inv = 0, prev = -Infinity;
      for (const [a, b, c, tp] of tuples) {
        const y = c < 100 ? 2000 + c : c;
        const m = ord === 'DMY' ? b : a, d = ord === 'DMY' ? a : b;
        if (m < 1 || m > 12 || d < 1 || d > 31) { inv += 5; continue; }
        const ts = Date.UTC(y, m - 1, d, tp ? tp.h : 0, tp ? tp.min : 0);
        if (ts < prev - 3600000) inv++;
        prev = ts;
      }
      return inv;
    }
    const invDmy = countInversions('DMY'), invMdy = countInversions('MDY');
    if (invDmy !== invMdy) {
      return { order: invDmy < invMdy ? 'DMY' : 'MDY', ambiguous: false, rule: `Rule 3: Chronological vote (DMY=${invDmy}, MDY=${invMdy})` };
    }
    return { order: 'DMY', ambiguous: !has24h, rule: has24h ? 'Rule 4: 24h Veto -> UK DMY' : 'Rule 4: UK DMY Default' };
  }

  function decodeDateTuple(dateRaw, order) {
    const parts = dateRaw.split(/[\/.\-]/).map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    let y, m, d;
    if (order === 'YMD') [y, m, d] = parts;
    else if (order === 'MDY') [m, d, y] = parts;
    else [d, m, y] = parts;
    if (y < 100) y += 2000;
    if (y < 2009 || y > 2035 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const chk = new Date(Date.UTC(y, m - 1, d));
    if (chk.getUTCFullYear() !== y || chk.getUTCMonth() !== m - 1 || chk.getUTCDate() !== d) return null;
    return { y, m, d };
  }

  function diurnalBin(hour) {
    if (hour >= 5 && hour <= 11) return 'Morning';
    if (hour >= 12 && hour <= 16) return 'Midday';
    if (hour >= 17 && hour <= 23) return 'End of Day';
    return 'Overnight';
  }

  function isHolidayOrCelebration(m, d, text) {
    const isMajorDate = (m === 12 && (d >= 24 && d <= 26 || d === 31)) || (m === 1 && d === 1);
    return isMajorDate || HOLIDAY_SCRIPT_RE.test(text);
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function parseAllFiles(files, options) {
    const piiCounters = { phone: 0, email: 0, postcode: 0, bank: 0, nino: 0, nhs: 0, name: 0, custom: 0 };
    const exclusionCounts = {
      systemBanner: 0, mediaOrStub: 0, deleted: 0, bareUrl: 0, poll: 0, emptyOrCall: 0, duplicate: 0
    };

    const customTerms = (options.customTermsRaw || '')
      .split(',').map(s => s.trim()).filter(s => s.length >= 2)
      .map(t => new RegExp(`\\b${escapeRegExp(t)}\\b`, 'gi'));

    // Pass 1: Extract raw blocks per file + resolve date order per file (prevents mixed UK/US export clash)
    const rawBlocks = [];
    const dateRuleSummary = [];
    const chatLabelMap = new Map();
    let chatSeq = 1;

    for (const f of files) {
      const chatId = options.pseudonymise ? `CHAT_${pad2(chatSeq++)}` : f.name;
      chatLabelMap.set(f.name, chatId);

      const text = f.content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const lines = text.split('\n');
      const fileBlocks = [];
      let current = null;

      for (let idx = 0; idx < lines.length; idx++) {
        const line = lines[idx];
        const mIos = line.match(IOS_HDR_RE);
        const mAnd = !mIos ? line.match(AND_HDR_RE) : null;
        const m = mIos || mAnd;

        if (m) {
          const tp = parseTimeToken(m[3]);
          if (tp) {
            if (current) fileBlocks.push(current);
            const leadingMarks = m[1] || '';
            const rest = m[4] || '';
            const spkMatch = rest.match(/^([\u200e\u200f\u202a-\u202e]*[^:\n]{1,80}):(?:\s*([\s\S]*))$/);
            let speakerRaw = null, bodyRaw = rest, hadBodySysMark = false;
            if (spkMatch) {
              speakerRaw = spkMatch[1].replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/^~\s*/, '').trim();
              bodyRaw = spkMatch[2] ?? '';
              hadBodySysMark = /^\u200e/.test(bodyRaw);
            }
            current = {
              chatId,
              dateRaw: m[2],
              timeParsed: tp,
              hadLeadingSysMark: leadingMarks.includes('\u200e'),
              hadBodySysMark,
              speakerRaw,
              bodyRaw
            };
            continue;
          }
        }
        if (current) current.bodyRaw += '\n' + line;
      }
      if (current) fileBlocks.push(current);

      const fileDateRes = resolveDateOrder(fileBlocks, options.dateMode);
      dateRuleSummary.push(`${chatId}:${fileDateRes.order}`);
      for (const b of fileBlocks) {
        b.dateOrder = fileDateRes.order;
        rawBlocks.push(b);
      }
    }

    // Pre-build deterministic speaker pseudonym map + in-body name scrub rules (Fix B-03)
    const speakerMap = new Map();
    const nameScrubMap = new Map();
    let spkSeq = 1;

    for (const blk of rawBlocks) {
      if (!blk.speakerRaw) continue;
      if (/^(rob|robert|robert woodgate|me|you)$/i.test(blk.speakerRaw)) {
        speakerMap.set(blk.speakerRaw, 'Operator (Rob)');
      } else if (!speakerMap.has(blk.speakerRaw)) {
        const pseudo = options.pseudonymise ? `SPK_${pad2(spkSeq++)}` : blk.speakerRaw;
        speakerMap.set(blk.speakerRaw, pseudo);
        if (options.scrubNames && options.pseudonymise) {
          const words = blk.speakerRaw.match(/[A-Za-z]{3,}/g) || [];
          for (const w of words) {
            const lw = w.toLowerCase();
            if (!NAME_SCRUB_STOPWORDS.has(lw) && !nameScrubMap.has(lw)) {
              nameScrubMap.set(lw, { re: new RegExp(`\\b${escapeRegExp(w)}\\b`, 'gi'), token: pseudo });
            }
          }
        }
      }
    }
    const nameScrubRules = Array.from(nameScrubMap.values());

    // Pass 2: Stage 1 Exclusion + Pre-Logging Redaction + Stage 2 Classification
    const seenExact = new Set();
    const ledgerBySpeaker = new Map();
    const cleanTurns = [];
    const lossyTurns = [];
    const excludedTurns = [];

    function ensureSpeaker(id) {
      if (!ledgerBySpeaker.has(id)) {
        ledgerBySpeaker.set(id, {
          speaker: id, raw: 0, retained: 0, excluded: 0, lossy: 0, clean: 0,
          Morning: 0, Midday: 0, 'End of Day': 0, Overnight: 0,
          dates: new Set()
        });
      }
      return ledgerBySpeaker.get(id);
    }

    for (const blk of rawBlocks) {
      const dObj = decodeDateTuple(blk.dateRaw, blk.dateOrder);
      if (!dObj) continue;

      const tsKey = `${dObj.y}-${pad2(dObj.m)}-${pad2(dObj.d)}T${pad2(blk.timeParsed.h)}:00`;
      const isoLocal = `${dObj.y}-${pad2(dObj.m)}-${pad2(dObj.d)} ${pad2(blk.timeParsed.h)}:${pad2(blk.timeParsed.min)}`;
      const dateStr = `${dObj.y}-${pad2(dObj.m)}-${pad2(dObj.d)}`;

      if (!blk.speakerRaw) {
        exclusionCounts.systemBanner++;
        continue;
      }

      const speakerId = speakerMap.get(blk.speakerRaw) || blk.speakerRaw;
      const row = ensureSpeaker(speakerId);

      // Stage 1: Strip U+200E/200F and exact WhatsApp edit tag
      let body = blk.bodyRaw.replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
      let isEdited = false;
      if (/\s*<This message was edited>\s*$/i.test(body)) {
        isEdited = true;
        body = body.replace(/\s*<This message was edited>\s*$/i, '').trim();
      }

      const safeBody = options.redactPii
        ? redactUkPii(body, piiCounters, nameScrubRules, customTerms)
        : (nameScrubRules.length || customTerms.length ? redactUkPii(body, piiCounters, nameScrubRules, customTerms) : body);

      const dedupKey = `${blk.chatId}|${isoLocal}|${speakerId}|${safeBody}`;
      if (seenExact.has(dedupKey)) {
        exclusionCounts.duplicate++;
        continue;
      }
      seenExact.add(dedupKey);

      row.raw++;

      let exclReason = null;
      if ((blk.hadLeadingSysMark || blk.hadBodySysMark) && ANCHORED_SYS_RE.test(safeBody)) {
        exclReason = 'STAGE1_SYSTEM_OR_STUB'; exclusionCounts.mediaOrStub++;
      } else if (!safeBody) {
        exclReason = 'STAGE1_EMPTY_OR_CALL'; exclusionCounts.emptyOrCall++;
      } else if (/^(?:This message was deleted|You deleted this message)\.?$/i.test(safeBody)) {
        exclReason = 'STAGE1_DELETED'; exclusionCounts.deleted++;
      } else if (/^POLL:/i.test(safeBody)) {
        exclReason = 'STAGE1_POLL'; exclusionCounts.poll++;
      } else if (WHOLE_BODY_STUB_RE.test(safeBody)) {
        exclReason = 'STAGE1_MEDIA_OR_STUB'; exclusionCounts.mediaOrStub++;
      } else if (/^https?:\/\/\S+$/i.test(safeBody)) {
        exclReason = 'STAGE1_BARE_URL'; exclusionCounts.bareUrl++;
      }

      if (exclReason) {
        row.excluded++;
        excludedTurns.push({ chatId: blk.chatId, isoLocal, speaker: speakerId, reason: exclReason, snippet: safeBody.slice(0, 120) });
        continue;
      }

      row.retained++;

      const hasPhaticX = PHATIC_X_TRAIL_RE.test(safeBody);
      const hasQuestion = /\?/.test(safeBody);
      const hasTWP = DEFENSIVE_RE.test(safeBody) && WARMTH_TRAIL_RE.test(safeBody);
      const endsWithPeriod = /\.$/.test(safeBody) && !/\.{2,}$/.test(safeBody);
      const isHoliday = isHolidayOrCelebration(dObj.m, dObj.d, safeBody);

      let lex = safeBody.replace(URL_RE, ' ').replace(EMOJI_RE, ' ').replace(ASCII_EMOTICON_RE, ' ');
      if (options.stripPhaticX) {
        lex = lex.replace(/(?:^|\s)([xX]{1,5}|xxc|z|Z)(?=[.!?,]*\s|$)/g, ' ');
      }
      const tokens = lex.match(/[A-Za-z0-9'’\-]+/g) || [];
      const W = tokens.length;

      if (W <= 3) {
        row.lossy++;
        lossyTurns.push({
          chatId: blk.chatId, isoLocal, dateStr, tsKey, speaker: speakerId, W,
          endsWithPeriod, isHoliday, flag: 'NON_INVERTIBLE_LOSSY_COLLAPSE', text: safeBody
        });
        continue;
      }

      const bin = diurnalBin(blk.timeParsed.h);
      row.clean++;
      row[bin]++;
      row.dates.add(dateStr);

      const charSum = tokens.reduce((acc, t) => acc + t.replace(/['’\-]/g, '').length, 0);
      const muW = charSum / W;
      const sentences = safeBody.split(/[.!?\n]+/).map(s => s.trim()).filter(s => /[A-Za-z0-9]/.test(s));
      const S = Math.max(1, sentences.length);
      const Nc = W / S;
      const clauseHits = (safeBody.match(CLAUSE_MARKER_RE) || []).length;
      const CNI = 1 + (clauseHits / S);
      const punctCount = (safeBody.match(/[.,!?;:\-–—()'"…]/g) || []).length;
      const punctPer100 = (punctCount / W) * 100;
      const lowerTokens = tokens.map(t => t.toLowerCase().replace(/^['’]+|['’]+$/g, '')).filter(Boolean);

      cleanTurns.push({
        chatId: blk.chatId,
        y: dObj.y, m: dObj.m, d: dObj.d,
        h: blk.timeParsed.h, min: blk.timeParsed.min,
        hourDec: blk.timeParsed.h + blk.timeParsed.min / 60,
        isoLocal, dateStr, tsKey, bin,
        speaker: speakerId,
        isEdited, isHoliday,
        W, muW, S, Nc, CNI, punctPer100,
        hasQuestion, hasPhaticX, hasTWP, endsWithPeriod,
        lowerTokens,
        phiColloc: 0,
        text: safeBody
      });
    }

    // Corpus Bigram PMI Collocational Formulaicity (Φ_colloc)
    const unigramCounts = new Map();
    const bigramCounts = new Map();
    let totalUni = 0, totalBi = 0;

    for (const t of cleanTurns) {
      for (let i = 0; i < t.lowerTokens.length; i++) {
        const w1 = t.lowerTokens[i];
        unigramCounts.set(w1, (unigramCounts.get(w1) || 0) + 1);
        totalUni++;
        if (i + 1 < t.lowerTokens.length) {
          const bg = w1 + '\u0001' + t.lowerTokens[i + 1];
          bigramCounts.set(bg, (bigramCounts.get(bg) || 0) + 1);
          totalBi++;
        }
      }
    }

    const PMI_THRESHOLD = 2.0;
    for (const t of cleanTurns) {
      const nBi = Math.max(0, t.lowerTokens.length - 1);
      if (nBi === 0 || totalBi === 0) { t.phiColloc = 0; continue; }
      let hits = 0;
      for (let i = 0; i < nBi; i++) {
        const w1 = t.lowerTokens[i], w2 = t.lowerTokens[i + 1];
        const c12 = bigramCounts.get(w1 + '\u0001' + w2) || 0;
        if (c12 < 2) continue;
        const p12 = c12 / totalBi;
        const p1 = (unigramCounts.get(w1) || 1) / totalUni;
        const p2 = (unigramCounts.get(w2) || 1) / totalUni;
        if (Math.log2(p12 / (p1 * p2)) > PMI_THRESHOLD) hits++;
      }
      t.phiColloc = (hits / nBi) * 100;
    }

    const totals = { raw: 0, retained: 0, excluded: 0, lossy: 0, clean: 0, Morning: 0, Midday: 0, 'End of Day': 0, Overnight: 0 };
    const allDates = new Set();
    for (const r of ledgerBySpeaker.values()) {
      totals.raw += r.raw; totals.retained += r.retained; totals.excluded += r.excluded;
      totals.lossy += r.lossy; totals.clean += r.clean;
      totals.Morning += r.Morning; totals.Midday += r.Midday;
      totals['End of Day'] += r['End of Day']; totals.Overnight += r.Overnight;
      for (const ds of r.dates) allDates.add(ds);
    }
    const idOk = (
      totals.raw === totals.retained + totals.excluded &&
      totals.retained === totals.lossy + totals.clean &&
      totals.clean === totals.Morning + totals.Midday + totals['End of Day'] + totals.Overnight
    );
    const sortedDates = Array.from(allDates).sort();
    const chatList = Array.from(new Set(cleanTurns.map(t => t.chatId))).sort();

    return {
      dateRuleSummary: dateRuleSummary.join(', '),
      piiCounters,
      exclusionCounts,
      ledger: Array.from(ledgerBySpeaker.values()).sort((a, b) => b.clean - a.clean),
      chatList,
      totals,
      identityOk: idOk,
      minDate: sortedDates[0] || null,
      maxDate: sortedDates[sortedDates.length - 1] || null,
      distinctDates: sortedDates.length,
      cleanTurns,
      lossyTurns,
      excludedTurns
    };
  }

  // =========================================================================
  // 6. OPEN-METEO HISTORICAL WEATHER FETCHER + SEASONAL Z-SCORES
  // =========================================================================
  function shiftDateStr(isoDate, deltaDays) {
    const dt = new Date(isoDate + 'T12:00:00Z');
    dt.setUTCDate(dt.getUTCDate() + deltaDays);
    return dt.toISOString().slice(0, 10);
  }

  async function fetchOpenMeteoEnrichment(minDate, maxDate, lat, lon, padDays, onProgress) {
    const todayIso = new Date().toISOString().slice(0, 10);
    const archiveLimitIso = shiftDateStr(todayIso, -5);
    const startPadded = shiftDateStr(minDate, -padDays);
    const endPadded = shiftDateStr(maxDate, padDays);
    const archiveEnd = endPadded < archiveLimitIso ? endPadded : archiveLimitIso;

    const hourlyVars = 'temperature_2m,relative_humidity_2m,precipitation,surface_pressure,cloud_cover,wind_speed_10m,shortwave_radiation';
    const rawHourly = new Map();
    const chunks = [];

    if (startPadded <= archiveEnd) {
      let cur = startPadded;
      while (cur <= archiveEnd) {
        let nextEnd = shiftDateStr(cur, 364);
        if (nextEnd > archiveEnd) nextEnd = archiveEnd;
        chunks.push({ type: 'archive', start: cur, end: nextEnd });
        cur = shiftDateStr(nextEnd, 1);
      }
    }
    if (maxDate > archiveLimitIso) chunks.push({ type: 'recent' });

    let completed = 0;
    for (const ch of chunks) {
      const url = ch.type === 'archive'
        ? `https://archive-api.open-meteo.com/v1/archive?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&start_date=${ch.start}&end_date=${ch.end}&hourly=${hourlyVars}&wind_speed_unit=ms&timezone=Europe%2FLondon`
        : `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&past_days=14&forecast_days=1&hourly=${hourlyVars}&wind_speed_unit=ms&timezone=Europe%2FLondon`;

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status} on ${ch.type} chunk`);
      const json = await res.json();
      if (!json.hourly || !json.hourly.time) continue;
      const H = json.hourly;
      for (let i = 0; i < H.time.length; i++) {
        const key = H.time[i];
        if (H.temperature_2m[i] === null || H.temperature_2m[i] === undefined) continue;
        rawHourly.set(key, {
          key, month: Number(key.slice(5, 7)),
          T: H.temperature_2m[i], RH: H.relative_humidity_2m[i], R: H.precipitation[i],
          P: H.surface_pressure[i], cloud: H.cloud_cover[i], vw: H.wind_speed_10m[i], Isw: H.shortwave_radiation[i]
        });
      }
      completed++;
      if (onProgress) onProgress(completed / Math.max(1, chunks.length), `Fetched Open-Meteo chunk ${completed}/${chunks.length}`);
    }
    return computeSeasonalZScores(rawHourly);
  }

  function generateSyntheticBristolWeather(minDate, maxDate, padDays) {
    const startPadded = shiftDateStr(minDate, -padDays);
    const endPadded = shiftDateStr(maxDate, padDays);
    const rawHourly = new Map();
    let cur = new Date(startPadded + 'T00:00:00Z');
    const end = new Date(endPadded + 'T23:00:00Z');
    let seed = 1337, synopticP = 1014;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    while (cur <= end) {
      const y = cur.getUTCFullYear(), m = cur.getUTCMonth() + 1, d = cur.getUTCDate(), h = cur.getUTCHours();
      const doy = dayOfYear(y, m, d);
      const seasonalT = 10.8 + 6.8 * Math.sin(2 * Math.PI * (doy - 105) / 365);
      const diurnalT = -2.8 * Math.cos(2 * Math.PI * (h - 4) / 24);
      synopticP = Math.max(982, Math.min(1038, (synopticP + (rand() - 0.5) * 1.4) * 0.995 + 1014 * 0.005));
      const T = Number((seasonalT + diurnalT + (rand() - 0.5) * 4.2).toFixed(1));
      const RH = Math.max(35, Math.min(100, Math.round(78 - diurnalT * 3.5 + (1014 - synopticP) * 0.6 + (rand() - 0.5) * 14)));
      const cloud = Math.max(0, Math.min(100, Math.round(58 + (1015 - synopticP) * 2.2 + (rand() - 0.5) * 35)));
      const R = (synopticP < 1008 && cloud > 70 && rand() > 0.62) ? Number((rand() * 3.2).toFixed(1)) : 0;
      const vw = Number(Math.max(0.5, 4.2 + Math.max(0, 1012 - synopticP) * 0.28 + rand() * 3.5).toFixed(1));
      const sol = computeSolarTelemetry(y, m, d, h, 0, 51.4545, -2.5879);
      const Isw = sol.solarElevDeg > 0 ? Math.round(920 * Math.sin(sol.solarElevDeg * Math.PI / 180) * (1 - 0.65 * Math.pow(cloud / 100, 1.5))) : 0;
      const key = `${y}-${pad2(m)}-${pad2(d)}T${pad2(h)}:00`;
      rawHourly.set(key, { key, month: m, T, RH, R, P: Number(synopticP.toFixed(1)), cloud, vw, Isw });
      cur.setUTCHours(cur.getUTCHours() + 1);
    }
    return computeSeasonalZScores(rawHourly);
  }

  function computeSeasonalZScores(rawHourly) {
    const keys = Array.from(rawHourly.keys()).sort();
    for (let i = 0; i < keys.length; i++) {
      const rec = rawHourly.get(keys[i]);
      const prevRec = i >= 6 ? rawHourly.get(keys[i - 6]) : null;
      rec.dP6h = prevRec ? Number((rec.P - prevRec.P).toFixed(2)) : 0;
    }
    const byMonth = new Map();
    for (const rec of rawHourly.values()) {
      if (!byMonth.has(rec.month)) byMonth.set(rec.month, []);
      byMonth.get(rec.month).push(rec);
    }
    const statsByMonth = new Map();
    for (const [m, arr] of byMonth.entries()) {
      const st = {};
      for (const f of ['T', 'RH', 'P', 'vw', 'Isw']) {
        const vals = arr.map(r => r[f]).filter(v => typeof v === 'number' && !Number.isNaN(v));
        const mu = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
        const vr = vals.reduce((a, b) => a + (b - mu) ** 2, 0) / Math.max(1, vals.length);
        st[f] = { mean: mu, sd: Math.sqrt(vr) || 1 };
      }
      statsByMonth.set(m, st);
    }
    for (const rec of rawHourly.values()) {
      const st = statsByMonth.get(rec.month);
      rec.zT = Number(((rec.T - st.T.mean) / st.T.sd).toFixed(3));
      rec.zRH = Number(((rec.RH - st.RH.mean) / st.RH.sd).toFixed(3));
      rec.zP = Number(((rec.P - st.P.mean) / st.P.sd).toFixed(3));
      rec.zVw = Number(((rec.vw - st.vw.mean) / st.vw.sd).toFixed(3));
      rec.zIsw = Number(((rec.Isw - st.Isw.mean) / st.Isw.sd).toFixed(3));
    }
    return rawHourly;
  }

  // =========================================================================
  // 7. REGIME CLASSIFIERS, SPEARMAN, η² & 24h+12h COSINOR SOLVER
  // =========================================================================
  function classifyMetRegime(turn, axis) {
    const w = turn.met;
    if (!w) return 'Unmatched Weather';
    if (axis === 'thermal') {
      // Fix B-04: Cleanly split physiological heat (T >= 24°C) from mild warm seasonal anomalies
      if (w.T >= 24.0) return 'Physiological Heat (T ≥ 24°C)';
      if (w.zT >= 1.5) return 'Warm Seasonal Anomaly (z_T ≥ +1.5, T < 24°C)';
      if (w.T <= 5.0 || w.zT <= -1.0) return 'Cold Anomaly (T ≤ 5°C or z_T ≤ −1.0)';
      return 'Temperate Baseline';
    }
    if (axis === 'sky') {
      if (w.R >= 0.2) return 'Wet / Precipitation (R ≥ 0.2 mm/h)';
      if (w.zP >= 1.0 && w.cloud >= 75) return 'High-Pressure Grey (z_P ≥ +1, Cloud ≥ 75%)';
      if (w.vw >= 8.0) return 'High Wind (v_w ≥ 8.0 m/s)';
      if (w.Isw >= 300) return 'Bright / High Solar (I_SW ≥ 300 W/m²)';
      return 'Calm / Mixed Overcast';
    }
    if (axis === 'solar') {
      if (turn.solarElevDeg < 0) return 'Night (θ☉ < 0°)';
      if (turn.solarElevDeg < 15) return 'Low Sun / Twilight (0° ≤ θ☉ < 15°)';
      return 'Daylight / High Sun (θ☉ ≥ 15°)';
    }
    if (axis === 'photoperiod') {
      if (turn.daylengthSlopeMinPerDay >= 1.5) return 'Lengthening Days (dL/dt ≥ +1.5 min/d)';
      if (turn.daylengthSlopeMinPerDay <= -1.5) return 'Shortening Days (dL/dt ≤ −1.5 min/d)';
      return 'Solstice Plateau (|dL/dt| < 1.5 min/d)';
    }
    if (axis === 'precip') return w.R >= 0.2 ? 'Wet (R ≥ 0.2 mm/h)' : 'Dry (R < 0.2 mm/h)';
    return 'All';
  }

  function quantile(sorted, q) {
    if (!sorted.length) return NaN;
    const pos = (sorted.length - 1) * q, base = Math.floor(pos), rest = pos - base;
    return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
  }
  function medianAndIqr(arr) {
    if (!arr.length) return { med: NaN, iqr: NaN };
    const s = [...arr].sort((a, b) => a - b);
    return { med: quantile(s, 0.5), iqr: quantile(s, 0.75) - quantile(s, 0.25) };
  }
  function mean(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN; }

  function rankArray(vals) {
    const indexed = vals.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const ranks = new Array(vals.length);
    let i = 0;
    while (i < indexed.length) {
      let j = i;
      while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j++;
      const avg = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) ranks[indexed[k].i] = avg;
      i = j + 1;
    }
    return ranks;
  }

  function spearmanRho(xs, ys) {
    if (xs.length < 3 || xs.length !== ys.length) return NaN;
    const rx = rankArray(xs), ry = rankArray(ys);
    const mx = mean(rx), my = mean(ry);
    let num = 0, dx2 = 0, dy2 = 0;
    for (let i = 0; i < rx.length; i++) {
      const dx = rx[i] - mx, dy = ry[i] - my;
      num += dx * dy; dx2 += dx * dx; dy2 += dy * dy;
    }
    const d = Math.sqrt(dx2 * dy2);
    return d === 0 ? 0 : num / d;
  }

  function etaSquared(records, groupFn, valueFn) {
    const vals = records.map(valueFn);
    if (vals.length < 2) return NaN;
    const grand = mean(vals);
    const ssTotal = vals.reduce((s, v) => s + (v - grand) ** 2, 0);
    if (ssTotal === 0) return 0;
    const groups = new Map();
    for (const r of records) {
      const g = groupFn(r);
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(valueFn(r));
    }
    let ssBetween = 0;
    for (const arr of groups.values()) {
      const gm = mean(arr);
      ssBetween += arr.length * (gm - grand) ** 2;
    }
    return ssBetween / ssTotal;
  }

  function solveLinearSystem(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let piv = col;
      for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      if (Math.abs(M[piv][col]) < 1e-12) return null;
      [M[col], M[piv]] = [M[piv], M[col]];
      const div = M[col][col];
      for (let c = col; c <= n; c++) M[col][c] /= div;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const f = M[r][col];
        for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
      }
    }
    return M.map(row => row[n]);
  }

  function fitCosinor24_12(records, valueFn) {
    if (records.length < 30) return null;
    const p = 5;
    const XtX = Array.from({ length: p }, () => new Array(p).fill(0));
    const XtY = new Array(p).fill(0);
    const ys = records.map(valueFn);
    const yBar = mean(ys);
    const ssTot = ys.reduce((s, y) => s + (y - yBar) ** 2, 0);
    if (ssTot === 0) return null;

    const Xrows = records.map(r => {
      const w1 = (2 * Math.PI * r.hourDec) / 24;
      const w2 = (4 * Math.PI * r.hourDec) / 24;
      return [1, Math.cos(w1), Math.sin(w1), Math.cos(w2), Math.sin(w2)];
    });

    for (let i = 0; i < records.length; i++) {
      const row = Xrows[i], y = ys[i];
      for (let a = 0; a < p; a++) {
        XtY[a] += row[a] * y;
        for (let b = 0; b < p; b++) XtX[a][b] += row[a] * row[b];
      }
    }
    // Tiny ridge (1e-9) on non-intercept diagonal for numerical stability
    for (let k = 1; k < p; k++) XtX[k][k] += 1e-9;
    const beta = solveLinearSystem(XtX, XtY);
    if (!beta) return null;

    let ssRes = 0;
    for (let i = 0; i < records.length; i++) {
      const row = Xrows[i];
      const pred = beta[0] + beta[1] * row[1] + beta[2] * row[2] + beta[3] * row[3] + beta[4] * row[4];
      ssRes += (ys[i] - pred) ** 2;
    }
    const r2 = Math.max(0, 1 - ssRes / ssTot);
    const amp24 = Math.hypot(beta[1], beta[2]);
    const amp12 = Math.hypot(beta[3], beta[4]);
    let phi24 = (Math.atan2(beta[2], beta[1]) * 24) / (2 * Math.PI);
    if (phi24 < 0) phi24 += 24;
    return { mesor: beta[0], amp24, phi24, amp12, r2 };
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // =========================================================================
  // 8. ENRICHMENT & RENDERING
  // =========================================================================
  function joinWeatherAndSolar() {
    const lat = Number(document.getElementById('latInput').value) || 51.4545;
    const lon = Number(document.getElementById('lonInput').value) || -2.5879;
    let matched = 0;
    state.enrichedClean = state.parsed.cleanTurns.map(t => {
      const sol = computeSolarTelemetry(t.y, t.m, t.d, t.h, t.min, lat, lon);
      const met = state.weatherMap ? (state.weatherMap.get(t.tsKey) || null) : null;
      if (met) matched++;
      return { ...t, ...sol, met };
    });
    return { matched, total: state.enrichedClean.length };
  }

  function populateScopeSelects() {
    const spkSel = document.getElementById('speakerFilter');
    const prevSpk = spkSel.value;
    spkSel.innerHTML = '<option value="__ALL__">All Speakers Combined</option>';
    let hasOp = false;
    for (const r of state.parsed.ledger) {
      const opt = document.createElement('option');
      opt.value = r.speaker;
      opt.textContent = `${r.speaker} (Clean n=${r.clean}, d=${r.dates.size})`;
      if (r.speaker === 'Operator (Rob)') hasOp = true;
      spkSel.appendChild(opt);
    }
    if (Array.from(spkSel.options).some(o => o.value === prevSpk)) spkSel.value = prevSpk;
    document.getElementById('btnIsolateOp').disabled = !hasOp;

    const chatSel = document.getElementById('chatFilter');
    const prevChat = chatSel.value;
    chatSel.innerHTML = '<option value="__ALL__">All Loaded Chats</option>';
    for (const c of state.parsed.chatList) {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      chatSel.appendChild(opt);
    }
    if (Array.from(chatSel.options).some(o => o.value === prevChat)) chatSel.value = prevChat;
  }

  function getFilteredClean() {
    const spk = document.getElementById('speakerFilter').value;
    const chat = document.getElementById('chatFilter').value;
    const exclHol = document.getElementById('holidayFilterSelect').value === 'EXCLUDE';
    return state.enrichedClean.filter(t => {
      if (spk !== '__ALL__' && t.speaker !== spk) return false;
      if (chat !== '__ALL__' && t.chatId !== chat) return false;
      if (exclHol && t.isHoliday) return false;
      return true;
    });
  }

  function renderAll() {
    const P = state.parsed;
    const matched = state.enrichedClean.filter(t => t.met).length;
    const pctMatched = state.enrichedClean.length ? ((matched / state.enrichedClean.length) * 100).toFixed(1) : '0.0';
    const lossyPct = P.totals.retained ? ((P.totals.lossy / P.totals.retained) * 100).toFixed(1) : '0.0';
    const piiTotal = Object.values(P.piiCounters).reduce((a, b) => a + b, 0);

    document.getElementById('kpiStrip').style.display = 'grid';
    document.getElementById('resultsCard').style.display = 'block';
    document.getElementById('btnExportCsv').disabled = false;
    document.getElementById('btnExportJson').disabled = false;

    document.getElementById('kpiRaw').textContent = `${P.totals.raw} → ${P.totals.retained} / ${P.totals.excluded}`;
    document.getElementById('kpiIdentity').textContent = P.identityOk ? 'Accounting Identity: PASS' : 'Accounting Identity: CHECK';
    document.getElementById('kpiClean').textContent = `${P.totals.clean} / ${P.totals.lossy}`;
    document.getElementById('kpiLossyPct').textContent = `Lossy collapse: ${lossyPct}% of retained`;
    document.getElementById('kpiDays').textContent = `${P.distinctDates} days`;
    document.getElementById('kpiDateLocale').textContent = `${P.minDate || '—'} → ${P.maxDate || '—'}`;
    document.getElementById('kpiMet').textContent = `${matched}/${state.enrichedClean.length} (${pctMatched}%)`;
    document.getElementById('kpiPii').textContent = `${state.weatherSource} • Scrubbed: ${piiTotal} (${P.piiCounters.name} names)`;

    renderCrossTab();
    renderLedger();
    renderDiagnostics();
    renderRowsPage();
  }

  function renderCrossTab() {
    const rows = getFilteredClean();
    const axis = document.getElementById('metAxisSelect').value;
    const showOvernight = document.getElementById('includeOvernightSelect').value === 'QUAR';
    const lockFloor = Number(document.getElementById('lockFloorSelect').value);
    const exclHol = document.getElementById('holidayFilterSelect').value === 'EXCLUDE';
    const holCount = state.enrichedClean.filter(t => t.isHoliday).length;

    const cellMap = new Map();
    for (const t of rows) {
      if (!showOvernight && t.bin === 'Overnight') continue;
      const reg = classifyMetRegime(t, axis);
      const key = `${t.bin}|||${reg}`;
      if (!cellMap.has(key)) cellMap.set(key, { bin: t.bin, regime: reg, items: [] });
      cellMap.get(key).items.push(t);
    }

    const cells = Array.from(cellMap.values()).sort((a, b) => {
      const bi = BINS.indexOf(a.bin) - BINS.indexOf(b.bin);
      return bi !== 0 ? bi : a.regime.localeCompare(b.regime);
    });

    const distinctDays = new Set(rows.map(r => r.dateStr)).size;
    const banner = document.getElementById('crossBanner');
    banner.innerHTML = distinctDays < 30
      ? `<div class="banner warn"><strong>Meteorological Lock [LOCK: d=${distinctDays} &lt; 30]:</strong> Descriptive only. Holiday/birthday turns in corpus: ${holCount} (${exclHol ? 'excluded' : 'included'}).</div>`
      : `<div class="banner ok"><strong>Unlocked Scope (${distinctDays} weather-days, ${rows.length} clean turns):</strong> Cell locks <code>n &lt; ${lockFloor}</code> and <code>d &lt; 2</code> active. Holiday/birthday turns in corpus: ${holCount} (${exclHol ? 'excluded' : 'included'}).</div>`;

    const tbody = document.querySelector('#crossTable tbody');
    tbody.innerHTML = '';

    for (const c of cells) {
      const n = c.items.length;
      const d = new Set(c.items.map(x => x.dateStr)).size;
      const lockedN = n < lockFloor, lockedD = d < 2, isQuar = c.bin === 'Overnight';

      const medW = medianAndIqr(c.items.map(x => x.W)).med;
      const medMu = medianAndIqr(c.items.map(x => x.muW)).med;
      const medCni = medianAndIqr(c.items.map(x => x.CNI)).med;
      const pStat = medianAndIqr(c.items.map(x => x.punctPer100));
      const meanPhi = mean(c.items.map(x => x.phiColloc));
      const qPct = (c.items.filter(x => x.hasQuestion).length / n) * 100;
      const xPct = (c.items.filter(x => x.hasPhaticX).length / n) * 100;
      const twpPct = (c.items.filter(x => x.hasTWP).length / n) * 100;
      const metItems = c.items.filter(x => x.met);
      const meanT = metItems.length ? mean(metItems.map(x => x.met.T)).toFixed(1) : '—';
      const meanZT = metItems.length ? mean(metItems.map(x => x.met.zT)).toFixed(2) : '—';
      const meanElev = mean(c.items.map(x => x.solarElevDeg)).toFixed(1);

      const locks = [];
      if (isQuar) locks.push('QUARANTINED');
      if (lockedN) locks.push(`LOCK: n<${lockFloor}`);
      if (lockedD) locks.push('LOCK: d<2');
      const statusHtml = locks.length ? `<span class="pill lock">${locks.join(' | ')}</span>` : '<span class="pill">Unlocked</span>';

      const tr = document.createElement('tr');
      if (lockedN || isQuar) tr.className = 'locked-row';
      tr.innerHTML = `
        <td><strong>${escHtml(c.bin)}</strong></td>
        <td>${escHtml(c.regime)}</td>
        <td class="num">${n} (${d})</td>
        <td class="num">${lockedN ? '—' : medW.toFixed(1)}</td>
        <td class="num">${lockedN ? '—' : medMu.toFixed(2)}</td>
        <td class="num">${lockedN ? '—' : medCni.toFixed(2)}</td>
        <td class="num">${lockedN ? '—' : `${pStat.med.toFixed(1)} (${pStat.iqr.toFixed(1)})`}</td>
        <td class="num">${lockedN ? '—' : meanPhi.toFixed(1)}%</td>
        <td class="num">${lockedN ? '—' : qPct.toFixed(1)}%</td>
        <td class="num">${lockedN ? '—' : xPct.toFixed(1)}%</td>
        <td class="num">${lockedN ? '—' : twpPct.toFixed(1)}%</td>
        <td class="num">${meanT}</td>
        <td class="num">${meanZT}</td>
        <td class="num">${meanElev}°</td>
        <td>${statusHtml}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  function renderLedger() {
    const P = state.parsed;
    document.getElementById('ledgerBanner').innerHTML = `<div class="banner ${P.identityOk ? 'ok' : 'err'}">
      <strong>Stage 1–2 Accounting Verification:</strong>
      Raw (${P.totals.raw}) = Retained (${P.totals.retained}) + Excluded (${P.totals.excluded}) |
      Retained (${P.totals.retained}) = Lossy (${P.totals.lossy}) + Clean (${P.totals.clean}) |
      Clean (${P.totals.clean}) = Morn (${P.totals.Morning}) + Mid (${P.totals.Midday}) + EoD (${P.totals['End of Day']}) + Overnight Quar. (${P.totals.Overnight}).
      Date Orders: <code>${escHtml(P.dateRuleSummary)}</code>.
    </div>`;

    const tbody = document.querySelector('#ledgerTable tbody');
    tbody.innerHTML = '';
    for (const r of P.ledger) {
      const locks = [];
      if (r.clean < 10) locks.push('LOCK: n<10');
      if (r.dates.size < 2) locks.push('LOCK: d<2');
      const tr = document.createElement('tr');
      if (r.clean < 10) tr.className = 'locked-row';
      tr.innerHTML = `
        <td><strong>${escHtml(r.speaker)}</strong></td>
        <td class="num">${r.raw}</td><td class="num">${r.retained}</td><td class="num">${r.excluded}</td>
        <td class="num">${r.lossy}</td><td class="num">${r.clean}</td>
        <td class="num">${r.Morning}${r.Morning < 10 ? '*' : ''}</td>
        <td class="num">${r.Midday}${r.Midday < 10 ? '*' : ''}</td>
        <td class="num">${r['End of Day']}${r['End of Day'] < 10 ? '*' : ''}</td>
        <td class="num">${r.Overnight}</td>
        <td class="num">${r.dates.size}</td>
        <td>${locks.length ? `<span class="pill lock">${locks.join(' | ')}</span>` : '<span class="pill">Unlocked</span>'}</td>
      `;
      tbody.appendChild(tr);
    }
    const trTot = document.createElement('tr');
    trTot.style.fontWeight = '700';
    trTot.innerHTML = `
      <td>TOTAL (Speaker-Attributed)</td>
      <td class="num">${P.totals.raw}</td><td class="num">${P.totals.retained}</td><td class="num">${P.totals.excluded}</td>
      <td class="num">${P.totals.lossy}</td><td class="num">${P.totals.clean}</td>
      <td class="num">${P.totals.Morning}</td><td class="num">${P.totals.Midday}</td>
      <td class="num">${P.totals['End of Day']}</td><td class="num">${P.totals.Overnight}</td>
      <td class="num">${P.distinctDates}</td>
      <td><span class="pill">${P.identityOk ? 'EXACT PASS' : 'CHECK'}</span></td>
    `;
    tbody.appendChild(trTot);

    const ex = P.exclusionCounts, pii = P.piiCounters;
    document.getElementById('exclusionBreakdown').innerHTML = `<div class="small-note">
      <strong>Purged Outside Speaker Raw:</strong> System Banners=${ex.systemBanner}, Exact Duplicates=${ex.duplicate}.
      <strong>Stage 1 Speaker Exclusions:</strong> Media/Stubs=${ex.mediaOrStub}, Deleted=${ex.deleted}, Bare URLs=${ex.bareUrl}, Polls=${ex.poll}, Empty/Call=${ex.emptyOrCall}.
      <strong>Pre-Logging Redactions:</strong> Phone=${pii.phone}, Email=${pii.email}, Postcode=${pii.postcode}, Bank/IBAN=${pii.bank}, NINO=${pii.nino}, NHS=${pii.nhs}, In-Body Names=${pii.name}, Custom=${pii.custom}.
    </div>`;
  }

  function renderDiagnostics() {
    const rows = getFilteredClean().filter(t => t.met && t.bin !== 'Overnight');
    const distinctDays = new Set(rows.map(r => r.dateStr)).size;

    document.getElementById('diagBanner').innerHTML = `<div class="banner ${distinctDays >= 30 ? 'ok' : 'warn'}">
      <strong>Diagnostics Scope (Overnight Excluded):</strong> <code>n = ${rows.length}</code> clean turns across <code>d = ${distinctDays}</code> distinct weather-days
      (Speaker: <code>${escHtml(document.getElementById('speakerFilter').value)}</code> | Chat: <code>${escHtml(document.getElementById('chatFilter').value)}</code> | Holiday Scripts: <code>${escHtml(document.getElementById('holidayFilterSelect').value)}</code>).
    </div>`;

    // A. Spearman Correlations
    const covariates = [
      { label: 'Temperature T (°C)', fn: r => r.met.T, note: 'Heat-compression test (PMC11270029): expect negative ρ(μ_w) with flat ρ(W) above 24°C' },
      { label: 'Seasonal Temp Anomaly z_T', fn: r => r.met.zT, note: 'Controls for calendar season (toggle Holiday Exclusion to test winter collocation confounder)' },
      { label: 'Relative Humidity RH (%)', fn: r => r.met.RH, note: 'Thermal discomfort interaction with ambient T' },
      { label: 'Surface Pressure P (hPa)', fn: r => r.met.P, note: 'UK CIDER high-pressure winter gloom vs. low-pressure frontal rain' },
      { label: 'Baric Tendency ΔP_6h (hPa/6h)', fn: r => r.met.dP6h, note: 'Rapid falling pressure ahead of Atlantic weather fronts' },
      { label: 'Wind Speed v_w (m/s)', fn: r => r.met.vw, note: 'Outdoor arboriculture / mobile-ergonomic brevity' },
      { label: 'Shortwave Irradiance I_SW (W/m²)', fn: r => r.met.Isw, note: 'Direct ambient illuminance / photic alertness channel' },
      { label: 'Solar Elevation Angle θ☉ (°)', fn: r => r.solarElevDeg, note: 'Continuous diurnal solar proxy (480 nm SCN entrainment)' },
      { label: 'Photoperiod Slope dL/dt (min/d)', fn: r => r.daylengthSlopeMinPerDay, note: 'Seasonal daylength derivative (Golder & Macy 2011)' }
    ];

    const tbody = document.querySelector('#corrTable tbody');
    tbody.innerHTML = '';
    const lockedN = rows.length < 10;
    const fmt = v => Number.isNaN(v) ? '—' : (v >= 0 ? '+' : '') + v.toFixed(3);

    for (const cov of covariates) {
      const xs = rows.map(cov.fn);
      const rMu = lockedN ? NaN : spearmanRho(xs, rows.map(r => r.muW));
      const rW = lockedN ? NaN : spearmanRho(xs, rows.map(r => r.W));
      const rCni = lockedN ? NaN : spearmanRho(xs, rows.map(r => r.CNI));
      const rPhi = lockedN ? NaN : spearmanRho(xs, rows.map(r => r.phiColloc));
      const rP = lockedN ? NaN : spearmanRho(xs, rows.map(r => r.punctPer100));
      const gate = lockedN ? '<span class="pill lock">LOCK: n&lt;10</span>'
        : distinctDays < 30 ? `<span class="pill warn">LOCK: d&lt;30</span> ${escHtml(cov.note)}`
        : escHtml(cov.note);

      const tr = document.createElement('tr');
      if (lockedN) tr.className = 'locked-row';
      tr.innerHTML = `
        <td><strong>${escHtml(cov.label)}</strong></td>
        <td class="num">${rows.length} (${distinctDays})</td>
        <td class="num">${fmt(rMu)}</td><td class="num">${fmt(rW)}</td>
        <td class="num">${fmt(rCni)}</td><td class="num">${fmt(rPhi)}</td><td class="num">${fmt(rP)}</td>
        <td>${gate}</td>
      `;
      tbody.appendChild(tr);
    }

    // B. 24h + 12h Cosinor Harmonic Fit
    const cosTbody = document.querySelector('#cosinorTable tbody');
    cosTbody.innerHTML = '';
    const cosTargets = [
      { label: 'Mean Word Length μ_w (chars)', fn: r => r.muW },
      { label: 'Turn Length W (words)', fn: r => r.W },
      { label: 'Collocational Formulaicity Φ_colloc (%)', fn: r => r.phiColloc },
      { label: 'Punctuation Density (marks/100w)', fn: r => r.punctPer100 }
    ];
    const cosLocked = rows.length < 30 || distinctDays < 5;
    for (const ct of cosTargets) {
      const fit = cosLocked ? null : fitCosinor24_12(rows, ct.fn);
      const tr = document.createElement('tr');
      if (!fit) tr.className = 'locked-row';
      const peakStr = fit ? `${pad2(Math.floor(fit.phi24))}:${pad2(Math.round((fit.phi24 % 1) * 60) % 60)}` : '—';
      tr.innerHTML = `
        <td><strong>${escHtml(ct.label)}</strong></td>
        <td class="num">${rows.length} (${distinctDays})</td>
        <td class="num">${fit ? fit.mesor.toFixed(2) : '—'}</td>
        <td class="num">${fit ? fit.amp24.toFixed(3) : '—'}</td>
        <td class="num">${peakStr}</td>
        <td class="num">${fit ? fit.amp12.toFixed(3) : '—'}</td>
        <td class="num">${fit ? (fit.r2 * 100).toFixed(2) + '%' : '—'}</td>
        <td>${!fit ? '<span class="pill lock">LOCK: n&lt;30 or d&lt;5</span>' : (fit.r2 < 0.03 ? '<span class="pill lock">Negligible diurnal curve (&lt;3%)</span>' : '<span class="pill">Modest harmonic rhythm</span>')}</td>
      `;
      cosTbody.appendChild(tr);
    }

    // C. Variance Decomposition (η²) + Kemp (2025) Audit
    const varTbody = document.querySelector('#varTable tbody');
    varTbody.innerHTML = '';
    const allNonOvernight = state.enrichedClean.filter(t => t.met && t.bin !== 'Overnight');
    const vRows = [
      {
        name: 'Speaker Idiolect η² (All Speakers)',
        scope: `n=${allNonOvernight.length}`,
        val: allNonOvernight.length >= 10
          ? `μ_w: ${(etaSquared(allNonOvernight, r => r.speaker, r => r.muW) * 100).toFixed(1)}% | W: ${(etaSquared(allNonOvernight, r => r.speaker, r => r.W) * 100).toFixed(1)}%`
          : 'LOCK: n<10',
        note: 'Inter-speaker permanent habit share across all loaded participants.'
      }
    ];
    if (state.parsed.chatList.length > 1) {
      vRows.push({
        name: 'Chat / Dyad Accommodation η² (Active Scope)',
        scope: `chats=${state.parsed.chatList.length}, n=${rows.length}`,
        val: rows.length >= 10
          ? `μ_w: ${(etaSquared(rows, r => r.chatId, r => r.muW) * 100).toFixed(1)}% | W: ${(etaSquared(rows, r => r.chatId, r => r.W) * 100).toFixed(1)}%`
          : 'LOCK: n<10',
        note: 'Measures how strongly syntax shifts by interlocutor/chat before attributing variance to clock or weather.'
      });
    }
    vRows.push(
      {
        name: 'Diurnal Bin η² (Active Scope)',
        scope: `n=${rows.length}`,
        val: rows.length >= 10 ? `μ_w: ${(etaSquared(rows, r => r.bin, r => r.muW) * 100).toFixed(1)}% | W: ${(etaSquared(rows, r => r.bin, r => r.W) * 100).toFixed(1)}%` : 'LOCK: n<10',
        note: 'Variance across Morning (05–11), Midday (12–16), and EoD (17–23).'
      },
      {
        name: 'Split Thermal Regime η² (Active Scope)',
        scope: `n=${rows.length}`,
        val: rows.length >= 10 ? `μ_w: ${(etaSquared(rows, r => classifyMetRegime(r, 'thermal'), r => r.muW) * 100).toFixed(1)}% | W: ${(etaSquared(rows, r => classifyMetRegime(r, 'thermal'), r => r.W) * 100).toFixed(1)}%` : 'LOCK: n<10',
        note: 'Variance across Cold / Temperate / Warm Anomaly / Physiological Heat (T ≥ 24°C).'
      },
      {
        name: 'Sky / Barometric Regime η² (Active Scope)',
        scope: `n=${rows.length}`,
        val: rows.length >= 10 ? `μ_w: ${(etaSquared(rows, r => classifyMetRegime(r, 'sky'), r => r.muW) * 100).toFixed(1)}% | W: ${(etaSquared(rows, r => classifyMetRegime(r, 'sky'), r => r.W) * 100).toFixed(1)}%` : 'LOCK: n<10',
        note: 'Variance across Wet, High-Pressure Grey, High Wind, Bright Solar, and Mixed skies.'
      }
    );

    const spkTarget = document.getElementById('speakerFilter').value;
    const chatTarget = document.getElementById('chatFilter').value;
    const shortPool = [
      ...state.parsed.lossyTurns.filter(t => t.W >= 1 && (spkTarget === '__ALL__' || t.speaker === spkTarget) && (chatTarget === '__ALL__' || t.chatId === chatTarget)),
      ...rows.filter(t => t.W === 4)
    ];
    const kPeriods = shortPool.filter(t => t.endsWithPeriod).length;
    const pHat = (kPeriods + 8 * 0.25) / (shortPool.length + 8);
    vRows.push({
      name: 'Kemp (2025) Full-Stop Surprisal (1 ≤ W ≤ 4 Only)',
      scope: `n_short=${shortPool.length}`,
      val: shortPool.length >= 10 ? `p̂=${(pHat * 100).toFixed(1)}% | Surprisal=${(-Math.log2(pHat)).toFixed(2)} bits` : `LOCK: n_short<10 (n=${shortPool.length})`,
      note: 'Beta-Binomial (p0=0.25, κ=8). Period cautions apply strictly to 1–4 word texts; null effect in ≥6-word texts.'
    });

    for (const vr of vRows) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><strong>${escHtml(vr.name)}</strong></td><td class="num">${escHtml(vr.scope)}</td><td class="num">${escHtml(vr.val)}</td><td>${escHtml(vr.note)}</td>`;
      varTbody.appendChild(tr);
    }
  }

  function renderRowsPage() {
    const rows = getFilteredClean();
    const total = rows.length;
    const maxPage = Math.max(0, Math.ceil(total / state.pageSize) - 1);
    if (state.page > maxPage) state.page = maxPage;
    const start = state.page * state.pageSize, end = Math.min(total, start + state.pageSize);

    document.getElementById('pagerInfo').textContent = `Showing ${total ? start + 1 : 0}–${end} of ${total} clean enriched turns`;
    document.getElementById('btnPrevPage').disabled = state.page <= 0;
    document.getElementById('btnNextPage').disabled = state.page >= maxPage;

    const tbody = document.querySelector('#rowsTable tbody');
    tbody.innerHTML = '';
    for (let i = start; i < end; i++) {
      const r = rows[i], w = r.met;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="num">${escHtml(r.isoLocal)}</td>
        <td>${escHtml(r.chatId)}</td>
        <td>${escHtml(r.bin)}</td>
        <td>${escHtml(r.speaker)}</td>
        <td class="num">${r.W}</td>
        <td class="num">${r.muW.toFixed(2)}</td>
        <td class="num">${r.CNI.toFixed(2)}</td>
        <td class="num">${r.phiColloc.toFixed(0)}%</td>
        <td class="num">${w ? w.T.toFixed(1) : '—'}</td>
        <td class="num">${w ? w.zT.toFixed(2) : '—'}</td>
        <td class="num">${w ? w.RH : '—'}</td>
        <td class="num">${w ? w.P.toFixed(1) : '—'}</td>
        <td class="num">${w ? (w.dP6h >= 0 ? '+' : '') + w.dP6h.toFixed(1) : '—'}</td>
        <td class="num">${w ? w.R.toFixed(1) : '—'}</td>
        <td class="num">${r.solarElevDeg.toFixed(1)}°</td>
        <td>${escHtml(r.text.slice(0, 85))}${r.text.length > 85 ? '…' : ''}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  // =========================================================================
  // 9. EXPORTS (UTF-8 BOM CSV & FULL JSON)
  // =========================================================================
  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  function exportCsv() {
    const headers = [
      'iso_local','date','chat_id','diurnal_bin','speaker','W','mu_w','S','Nc','CNI','punct_per_100w',
      'phi_colloc_pct','has_question','has_phatic_x','has_twp','is_edited','is_holiday',
      'solar_elev_deg','daylength_slope_min_per_day',
      'T_C','z_T','RH_pct','z_RH','P_hPa','z_P','dP_6h_hPa','R_mm','vw_ms','z_vw','cloud_pct','Isw_Wm2','z_Isw',
      'thermal_regime','sky_regime','redacted_text'
    ];
    const lines = [headers.join(',')];
    for (const r of state.enrichedClean) {
      const w = r.met || {};
      const vals = [
        r.isoLocal, r.dateStr, r.chatId, r.bin, r.speaker, r.W, r.muW.toFixed(3), r.S, r.Nc.toFixed(3),
        r.CNI.toFixed(3), r.punctPer100.toFixed(2), r.phiColloc.toFixed(2),
        r.hasQuestion, r.hasPhaticX, r.hasTWP, r.isEdited, r.isHoliday,
        r.solarElevDeg, r.daylengthSlopeMinPerDay,
        w.T ?? '', w.zT ?? '', w.RH ?? '', w.zRH ?? '', w.P ?? '', w.zP ?? '', w.dP6h ?? '',
        w.R ?? '', w.vw ?? '', w.zVw ?? '', w.cloud ?? '', w.Isw ?? '', w.zIsw ?? '',
        classifyMetRegime(r, 'thermal'), classifyMetRegime(r, 'sky'), r.text
      ].map(v => `"${String(v).replace(/"/g, '""')}"`);
      lines.push(vals.join(','));
    }
    downloadBlob(`paritybundle_stage2_v1.1_met_${new Date().toISOString().slice(0, 10)}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
  }

  function exportJson() {
    const payload = {
      schema: 'ParityBundle-Stage2-MetEnricher-v1.1',
      generated_at: new Date().toISOString(),
      location: {
        latitude: Number(document.getElementById('latInput').value),
        longitude: Number(document.getElementById('lonInput').value),
        weather_source: state.weatherSource
      },
      quarantined_invariants: { cognitive_baseline: 0, cognitive_variance: 0, fifth_law_constant: 10, structural_variance: 0 },
      accounting: { identity_ok: state.parsed.identityOk, totals: state.parsed.totals, exclusions: state.parsed.exclusionCounts, pii_redacted: state.parsed.piiCounters },
      records: state.enrichedClean.map(({ lowerTokens, ...rest }) => rest)
    };
    downloadBlob(`paritybundle_stage2_v1.1_met_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json');
  }

  // =========================================================================
  // 10. SYNTHETIC DEMO GENERATOR
  // =========================================================================
  function buildSyntheticDemoTxt() {
    const lines = ['12/06/2025, 08:00 - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.'];
    const morningRob = [
      'Morning all, heading across Clifton to inspect the boundary hedge before traffic builds up',
      'Quick structural check on the scaffolding access, looks straightforward enough for two of us',
      'Woken up feeling, revitalised today. Getting the timber load cleared before midday',
      'Just checked the council notice period for Mortimer Road, six weeks lands early next month'
    ];
    const middayHotRob = [
      'Too hot out here now, need cold water and a bit of shade soon',
      'Big job done in the sun, heading back to get some rest now',
      'Heat is mad today, just got to chop the last bit and go home x',
      'No worries at all, will sort the quote out once I cool down a bit'
    ];
    const middayCoolRob = [
      'Everything went according to the original schedule, no issues with the chipper or trailer x',
      'Im sorting out the invoice breakdown and uploading the site measurements after lunch',
      'Thats brilliant, thanks for confirming the access code and parking window for tomorrow',
      'Fair enough, we can reschedule the reduction for Thursday morning when the wind drops'
    ];
    const eodRob = [
      'Long day out in Redland, finally sat down with dinner and catching up on messages....',
      'Honestly its been a solid week, got three separate hedges finished ahead of the rain',
      'No worries at all!! Have a good evening, ill send the updated numbers over tomorrow x',
      'Im knackered after lugging logs up those steps, going to call it an early night x'
    ];
    const spk2Lines = [
      'Morning! Hope the weather holds out for your job in Redland today xx',
      'Happy Birthday Alice, have a brilliant day!! xx',
      'So grim and grey outside today, feels like winter already!! xx',
      'Ok, no worries at all, speak tomorrow when you have a spare moment x',
      'Glad you got it sorted safely, enjoy your evening and get some proper rest xx'
    ];
    const start = new Date('2025-06-15T12:00:00Z');
    for (let i = 0; i < 45; i++) {
      const dt = new Date(start.getTime() + i * 3 * 86400000);
      const dd = pad2(dt.getUTCDate()), mm = pad2(dt.getUTCMonth() + 1), yyyy = dt.getUTCFullYear();
      const isSummer = dt.getUTCMonth() <= 7;
      lines.push(`${dd}/${mm}/${yyyy}, 08:${pad2(10 + (i % 40))} - Rob: ${morningRob[i % morningRob.length]}`);
      lines.push(`${dd}/${mm}/${yyyy}, 09:${pad2(12 + (i % 35))} - Alice: ${spk2Lines[i % spk2Lines.length]}`);
      lines.push(`${dd}/${mm}/${yyyy}, 13:${pad2(15 + (i % 40))} - Rob: ${(isSummer ? middayHotRob : middayCoolRob)[i % 4]}`);
      lines.push(`${dd}/${mm}/${yyyy}, 19:${pad2(20 + (i % 35))} - Rob: ${eodRob[i % eodRob.length]}`);
      if (i % 5 === 0) lines.push(`${dd}/${mm}/${yyyy}, 14:05 - Rob: Ok.`);
      if (i % 7 === 0) lines.push(`${dd}/${mm}/${yyyy}, 15:10 - Alice: <Media omitted>`);
      if (i % 11 === 0) lines.push(`${dd}/${mm}/${yyyy}, 16:22 - Rob: Call Alice on 07700 900123 or send to BS8 2SB <This message was edited>`);
    }
    return lines.join('\n');
  }

  // =========================================================================
  // 11. EVENT WIRING
  // =========================================================================
  function setStatus(msg, pct = null) {
    document.getElementById('statusLine').textContent = msg;
    const pw = document.getElementById('progressWrap'), pb = document.getElementById('progressBar');
    if (pct === null) pw.style.display = 'none';
    else { pw.style.display = 'block'; pb.style.width = `${Math.round(pct * 100)}%`; }
  }

  function updateFileSummary() {
    const el = document.getElementById('fileSummary');
    if (!state.rawFiles.length) {
      el.textContent = 'No files loaded. All unpacking, XML parsing, and PII/name redaction run strictly in local browser memory.';
    } else {
      el.textContent = `Loaded ${state.rawFiles.length} chat stream(s): ` + state.rawFiles.map(x => `${x.name} [${x.sourceType}]`).join(' | ');
    }
    document.getElementById('btnClearFiles').disabled = !state.rawFiles.length;
  }

  function runStage12Parse() {
    if (!state.rawFiles.length) return;
    state.parsed = parseAllFiles(state.rawFiles, {
      dateMode: document.getElementById('dateModeSelect').value,
      redactPii: document.getElementById('chkRedactPii').checked,
      pseudonymise: document.getElementById('chkPseudonym').checked,
      scrubNames: document.getElementById('chkScrubNames').checked,
      stripPhaticX: document.getElementById('chkStripX').checked,
      customTermsRaw: document.getElementById('customRedactInput').value
    });
    populateScopeSelects();
    const hasClean = state.parsed.totals.clean > 0;
    document.getElementById('btnRunLive').disabled = !hasClean;
    document.getElementById('btnRunOffline').disabled = !hasClean;
    setStatus(`Stage 1–2 parsed (${state.rawFiles.length} stream(s)): ${state.parsed.totals.raw} raw → ${state.parsed.totals.clean} clean turns (${state.parsed.minDate || '—'} to ${state.parsed.maxDate || '—'}, ${state.parsed.distinctDates} days). Ready to enrich.`);
  }

  async function handleFileList(fileList) {
    const files = Array.from(fileList);
    if (!files.length) return;
    const errors = [];
    let added = 0;

    setStatus(`Unpacking ${files.length} file(s) locally...`, 0.25);
    for (const f of files) {
      try {
        const streams = await ingestUploadedFile(f);
        for (const s of streams) {
          // Replace if same filename uploaded again, otherwise append so user can add chats across multiple picks
          const idx = state.rawFiles.findIndex(r => r.name === s.name);
          if (idx >= 0) state.rawFiles[idx] = s;
          else state.rawFiles.push(s);
          added++;
        }
      } catch (err) {
        errors.push(err.message);
      }
    }
    updateFileSummary();
    if (added > 0) runStage12Parse();
    if (errors.length) {
      setStatus(`Loaded ${added} stream(s) with ${errors.length} warning(s): ${errors.join(' ; ')}`, null);
    } else {
      setStatus(`Loaded ${added} chat stream(s) cleanly. Tap "Enrich via Open-Meteo Archive (Live)" to join Bristol weather.`, null);
    }
  }

  async function executeEnrichment(mode) {
    if (!state.parsed || !state.parsed.minDate) return;
    const lat = Number(document.getElementById('latInput').value) || 51.4545;
    const lon = Number(document.getElementById('lonInput').value) || -2.5879;
    const pad = Math.max(7, Math.min(60, Number(document.getElementById('padDaysInput').value) || 15));

    try {
      if (mode === 'live') {
        setStatus(`Querying Open-Meteo Archive for (${lat}, ${lon})...`, 0.1);
        state.weatherMap = await fetchOpenMeteoEnrichment(state.parsed.minDate, state.parsed.maxDate, lat, lon, pad, (f, m) => setStatus(m, f));
        state.weatherSource = 'Open-Meteo Archive (Live)';
      } else {
        setStatus('Generating synthetic Bristol seasonal weather series (Offline)...', 0.4);
        state.weatherMap = generateSyntheticBristolWeather(state.parsed.minDate, state.parsed.maxDate, pad);
        state.weatherSource = 'Synthetic Bristol Climatology (Offline)';
      }
      const res = joinWeatherAndSolar();
      setStatus(`Enrichment complete (${state.weatherSource}): ${res.matched}/${res.total} clean turns joined across ${state.parsed.distinctDates} weather-days.`, null);
      renderAll();
    } catch (err) {
      setStatus(`Open-Meteo fetch failed (${err.message}). Tap "Enrich via Synthetic Bristol Weather (Offline)" or verify connectivity.`, null);
    }
  }

  const dz = document.getElementById('dropzone'), fi = document.getElementById('fileInput');
  dz.addEventListener('click', () => { fi.value = ''; fi.click(); });
  dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.value = ''; fi.click(); } });
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.style.opacity = '0.8'; });
  dz.addEventListener('dragleave', () => { dz.style.opacity = '1'; });
  dz.addEventListener('drop', e => { e.preventDefault(); dz.style.opacity = '1'; handleFileList(e.dataTransfer.files); });
  fi.addEventListener('change', e => handleFileList(e.target.files));

  document.getElementById('btnRunLive').addEventListener('click', () => executeEnrichment('live'));
  document.getElementById('btnRunOffline').addEventListener('click', () => executeEnrichment('offline'));
  document.getElementById('btnClearFiles').addEventListener('click', () => {
    state.rawFiles = []; state.parsed = null; state.weatherMap = null; state.enrichedClean = [];
    updateFileSummary();
    document.getElementById('btnRunLive').disabled = true;
    document.getElementById('btnRunOffline').disabled = true;
    document.getElementById('btnExportCsv').disabled = true;
    document.getElementById('btnExportJson').disabled = true;
    document.getElementById('kpiStrip').style.display = 'none';
    document.getElementById('resultsCard').style.display = 'none';
    setStatus('Cleared all loaded files from browser memory.');
  });
  document.getElementById('btnExportCsv').addEventListener('click', exportCsv);
  document.getElementById('btnExportJson').addEventListener('click', exportJson);

  document.getElementById('btnDemo').addEventListener('click', async () => {
    state.rawFiles = [{ name: 'Synthetic_Bristol_Demo.txt', sourceType: 'DEMO', content: buildSyntheticDemoTxt() }];
    updateFileSummary();
    runStage12Parse();
    await executeEnrichment('live').catch(() => executeEnrichment('offline'));
  });

  document.getElementById('btnTheme').addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
  });

  document.getElementById('btnIsolateOp').addEventListener('click', () => {
    const sel = document.getElementById('speakerFilter');
    if (Array.from(sel.options).some(o => o.value === 'Operator (Rob)')) {
      sel.value = 'Operator (Rob)';
      state.page = 0;
      renderCrossTab(); renderDiagnostics(); renderRowsPage();
    }
  });

  for (const id of ['dateModeSelect', 'chkRedactPii', 'chkPseudonym', 'chkScrubNames', 'chkStripX']) {
    document.getElementById(id).addEventListener('change', () => {
      if (state.rawFiles.length) {
        runStage12Parse();
        if (state.weatherMap) { joinWeatherAndSolar(); renderAll(); }
      }
    });
  }
  document.getElementById('customRedactInput').addEventListener('change', () => {
    if (state.rawFiles.length) {
      runStage12Parse();
      if (state.weatherMap) { joinWeatherAndSolar(); renderAll(); }
    }
  });

  for (const id of ['speakerFilter', 'chatFilter', 'holidayFilterSelect', 'metAxisSelect', 'includeOvernightSelect', 'lockFloorSelect']) {
    document.getElementById(id).addEventListener('change', () => {
      if (state.enrichedClean.length) {
        state.page = 0;
        renderCrossTab(); renderDiagnostics(); renderRowsPage();
      }
    });
  }

  document.getElementById('btnPrevPage').addEventListener('click', () => { if (state.page > 0) { state.page--; renderRowsPage(); } });
  document.getElementById('btnNextPage').addEventListener('click', () => { state.page++; renderRowsPage(); });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });
})();
</script>
</body>
</html>
