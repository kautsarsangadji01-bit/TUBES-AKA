import { SelectionSortStrategy } from "./sorting/SelectionSortStrategy.js";
import { QuickSortStrategy } from "./sorting/QuickSortStrategy.js";
import { JobSorterContext } from "./sorting/JobSorterContext.js";
import { normalizeDatasetRecords } from "./utils/timeNormalizer.js";
import { parseCsvRecords } from "./utils/csvParser.js";
import {
  createJobComparator,
  prepareScenarioInput,
  sampleOrBootstrapDataset,
} from "./data/datasetPreparer.js";
import {
  DEFAULT_BENCHMARK_SIZES,
  runBenchmarkSuite,
} from "./benchmark/benchmarkRunner.js";
import { renderBenchmarkChart } from "./ui/chartRenderer.js";

const PAGE_SIZE = 24;

// Registrasi Strategy Pattern
const STRATEGIES = {
  "selection-sort": new SelectionSortStrategy(),
  "quick-sort": new QuickSortStrategy(),
};
const sorterContext = new JobSorterContext(STRATEGIES["quick-sort"]);

// State aplikasi
const state = {
  sourceName: "linkedin_postings_sample.json",
  sourceJobs: [],
  normStats: null,
  sortedJobs: [],
  filteredJobs: [],
  currentPage: 1,
  lastSingleRun: null,
  previousSingleRun: null,
  benchmarkResult: null,
  activeChartMetric: "time",
};

// Elemen DOM
const els = {
  datasetBadge: document.getElementById("dataset-badge"),
  csvUploadInput: document.getElementById("csv-upload-input"),
  resetDatasetBtn: document.getElementById("reset-dataset-btn"),
  normSource: document.getElementById("norm-source"),
  normTotal: document.getElementById("norm-total"),
  normValid: document.getElementById("norm-valid"),
  normInvalid: document.getElementById("norm-invalid"),
  normCompanyEmpty: document.getElementById("norm-company-empty"),
  normFormats: document.getElementById("norm-formats"),

  sortForm: document.getElementById("sort-controls-form"),
  algorithmSelect: document.getElementById("algorithm-select"),
  directionSelect: document.getElementById("direction-select"),
  sizeSelect: document.getElementById("size-select"),
  customSizeInput: document.getElementById("custom-size-input"),
  scenarioSelect: document.getElementById("scenario-select"),
  runSortBtn: document.getElementById("run-sort-btn"),
  swapCompareBtn: document.getElementById("swap-compare-btn"),
  activeStrategyPill: document.getElementById("active-strategy-pill"),
  scenarioNote: document.getElementById("scenario-note"),

  prepMethodPill: document.getElementById("prep-method-pill"),
  metricTime: document.getElementById("metric-time"),
  metricComplexity: document.getElementById("metric-complexity"),
  metricComparisons: document.getElementById("metric-comparisons"),
  metricSwaps: document.getElementById("metric-swaps"),
  metricVerified: document.getElementById("metric-verified"),
  metricSampleInfo: document.getElementById("metric-sample-info"),
  lastComparisonBanner: document.getElementById("last-comparison-banner"),

  benchScenarioSelect: document.getElementById("bench-scenario-select"),
  benchTrialsSelect: document.getElementById("bench-trials-select"),
  runBenchmarkBtn: document.getElementById("run-benchmark-btn"),
  benchmarkProgress: document.getElementById("benchmark-progress"),
  benchmarkProgressText: document.getElementById("benchmark-progress-text"),
  benchmarkProgressFill: document.getElementById("benchmark-progress-fill"),
  benchmarkChart: document.getElementById("benchmark-chart"),
  chartPlaceholder: document.getElementById("chart-placeholder"),
  downloadChartBtn: document.getElementById("download-chart-btn"),
  benchmarkTbody: document.getElementById("benchmark-tbody"),
  chartTabBtns: document.querySelectorAll("[data-chart-metric]"),

  jobsListSubtitle: document.getElementById("jobs-list-subtitle"),
  jobSearchInput: document.getElementById("job-search-input"),
  prevPageBtn: document.getElementById("prev-page-btn"),
  nextPageBtn: document.getElementById("next-page-btn"),
  pageIndicator: document.getElementById("page-indicator"),
  jobsList: document.getElementById("jobs-list"),
};

async function init() {
  bindEvents();
  await loadDefaultDataset();
}

function bindEvents() {
  els.sizeSelect.addEventListener("change", () => {
    const isCustom = els.sizeSelect.value === "custom";
    els.customSizeInput.classList.toggle("hidden", !isCustom);
  });

  els.sortForm.addEventListener("submit", (e) => {
    e.preventDefault();
    executeSingleSort();
  });

  els.swapCompareBtn.addEventListener("click", () => {
    const currentId = els.algorithmSelect.value;
    const nextId = currentId === "quick-sort" ? "selection-sort" : "quick-sort";
    els.algorithmSelect.value = nextId;
    executeSingleSort();
  });

  els.runBenchmarkBtn.addEventListener("click", handleRunBenchmark);

  els.chartTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.chartTabBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.activeChartMetric = btn.getAttribute("data-chart-metric") || "time";
      redrawBenchmarkChart();
    });
  });

  els.downloadChartBtn.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `benchmark-${state.benchmarkResult?.scenario || "average"}-${state.activeChartMetric}.png`;
    link.href = els.benchmarkChart.toDataURL("image/png");
    link.click();
  });

  els.jobSearchInput.addEventListener("input", () => {
    state.currentPage = 1;
    applySearchFilterAndRender();
  });

  els.prevPageBtn.addEventListener("click", () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      renderJobsPage();
    }
  });

  els.nextPageBtn.addEventListener("click", () => {
    const totalPages = Math.max(1, Math.ceil(state.filteredJobs.length / PAGE_SIZE));
    if (state.currentPage < totalPages) {
      state.currentPage++;
      renderJobsPage();
    }
  });

  els.csvUploadInput.addEventListener("change", handleCsvUpload);
  els.resetDatasetBtn.addEventListener("click", async () => {
    await loadDefaultDataset();
    els.resetDatasetBtn.classList.add("hidden");
  });

  window.addEventListener("resize", () => {
    if (state.benchmarkResult) {
      redrawBenchmarkChart();
    }
  });
}

async function loadDefaultDataset() {
  els.datasetBadge.textContent = "Memuat data LinkedIn...";
  try {
    const response = await fetch("./data/linkedin_postings_sample.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const payload = await response.json();
    applyRawRecords(payload.jobs || [], "linkedin_postings_sample.json (dari postings.csv)");
  } catch (err) {
    els.datasetBadge.textContent = "Gagal memuat dataset";
    els.jobsList.innerHTML = `<div class="empty-cell">Gagal memuat dataset lokal: ${escapeHtml(err.message)}. Pastikan aplikasi dijalankan melalui server localhost.</div>`;
  }
}

async function handleCsvUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const records = parseCsvRecords(text, 5000);
    if (records.length === 0) {
      alert("File CSV tidak memiliki baris data yang valid.");
      return;
    }
    applyRawRecords(records, `CSV Kustom: ${file.name}`);
    els.resetDatasetBtn.classList.remove("hidden");
  } catch (err) {
    alert(`Gagal membaca file CSV: ${err.message}`);
  } finally {
    e.target.value = "";
  }
}

function applyRawRecords(rawRecords, sourceLabel) {
  const { jobs, stats } = normalizeDatasetRecords(rawRecords);
  state.sourceName = sourceLabel;
  state.sourceJobs = jobs;
  state.normStats = stats;
  state.previousSingleRun = null;
  state.lastSingleRun = null;

  renderNormalizationStats();
  executeSingleSort();
}

function renderNormalizationStats() {
  const s = state.normStats;
  if (!s) return;

  els.datasetBadge.textContent = `${s.totalRecords.toLocaleString("id-ID")} Lowongan Siap`;
  els.normSource.textContent = state.sourceName;
  els.normTotal.textContent = s.totalRecords.toLocaleString("id-ID");
  els.normValid.textContent = s.validListedTime.toLocaleString("id-ID");
  els.normInvalid.textContent = s.invalidOrEmptyListedTime.toLocaleString("id-ID");
  els.normCompanyEmpty.textContent = s.missingCompanyCount.toLocaleString("id-ID");

  const formatsSummary = Object.entries(s.formatBreakdown)
    .map(([fmt, count]) => `${fmt} (${count})`)
    .join(", ");
  els.normFormats.textContent = formatsSummary || "-";
}

function getSelectedSampleSize() {
  if (els.sizeSelect.value === "custom") {
    const val = Number(els.customSizeInput.value);
    if (!Number.isFinite(val) || val < 10) return 100;
    return Math.min(10000, Math.floor(val));
  }
  return Number(els.sizeSelect.value) || 400;
}

function executeSingleSort() {
  if (state.sourceJobs.length === 0) return;

  const strategyId = els.algorithmSelect.value;
  const direction = els.directionSelect.value;
  const targetSize = getSelectedSampleSize();
  const scenario = els.scenarioSelect.value;

  const strategy = STRATEGIES[strategyId];
  sorterContext.setStrategy(strategy);

  // 1. Persiapan sampel dari dataset asli (sampling / bootstrap) DI LUAR timer
  const sampled = sampleOrBootstrapDataset(state.sourceJobs, targetSize, 2026);
  const comparator = createJobComparator(direction);

  // 2. Penyusunan urutan kasus (Best / Average / Worst) DI LUAR timer
  const { preparedItems, scenarioNote } = prepareScenarioInput(
    sampled.items,
    scenario,
    strategy.id,
    comparator,
    2026
  );

  // 3. Eksekusi sorting melalui Strategy Context (timer ada di dalam inti strategy.sort)
  const result = sorterContext.sortJobs(preparedItems, comparator);

  // 4. Verifikasi kebenaran pengurutan secara independen
  const isVerifiedSorted = verifySortedOrder(result.sortedItems, comparator);

  state.previousSingleRun = state.lastSingleRun;
  state.lastSingleRun = {
    strategy,
    direction,
    targetSize,
    scenario,
    samplingMethod: sampled.method,
    sourceSize: sampled.sourceSize,
    metrics: result.metrics,
    isVerifiedSorted,
  };

  state.sortedJobs = result.sortedItems;
  state.currentPage = 1;

  // Update UI
  els.activeStrategyPill.textContent = `Strategy: ${strategy.name}`;
  els.scenarioNote.innerHTML = `<strong>Skenario (${formatScenarioTitle(scenario)}):</strong> ${escapeHtml(scenarioNote)}`;

  els.prepMethodPill.textContent =
    sampled.method === "sampling"
      ? `Sampling (${targetSize} dari ${sampled.sourceSize})`
      : `Bootstrap/Duplikasi (${targetSize} dari ${sampled.sourceSize})`;

  els.metricTime.textContent = `${formatTimeMs(result.metrics.executionTimeMs)} ms`;
  els.metricComplexity.textContent = `Teori ${scenario}: ${strategy.complexity[scenario]}`;
  els.metricComparisons.textContent = result.metrics.comparisons.toLocaleString("id-ID");
  els.metricSwaps.textContent = result.metrics.swaps.toLocaleString("id-ID");
  els.metricVerified.textContent = isVerifiedSorted ? "VALID" : "GAGAL";
  els.metricVerified.style.color = isVerifiedSorted ? "var(--success)" : "var(--danger)";
  els.metricSampleInfo.textContent = `n = ${targetSize} (${direction === "desc" ? "Terbaru -> Terlama" : "Terlama -> Terbaru"})`;

  renderComparisonBanner();
  applySearchFilterAndRender();
}

function renderComparisonBanner() {
  const curr = state.lastSingleRun;
  const prev = state.previousSingleRun;

  if (
    !curr ||
    !prev ||
    curr.targetSize !== prev.targetSize ||
    curr.scenario !== prev.scenario ||
    curr.strategy.id === prev.strategy.id
  ) {
    els.lastComparisonBanner.classList.add("hidden");
    return;
  }

  const ratio =
    curr.metrics.comparisons > 0 && prev.metrics.comparisons > 0
      ? (prev.metrics.comparisons / curr.metrics.comparisons).toFixed(2)
      : "-";

  els.lastComparisonBanner.classList.remove("hidden");
  els.lastComparisonBanner.innerHTML =
    `Perbandingan langsung pada <strong>n=${curr.targetSize} (${formatScenarioTitle(curr.scenario)})</strong>: ` +
    `<strong>${prev.strategy.name}</strong> (${formatTimeMs(prev.metrics.executionTimeMs)} ms, ${prev.metrics.comparisons.toLocaleString("id-ID")} comparisons) vs ` +
    `<strong>${curr.strategy.name}</strong> (${formatTimeMs(curr.metrics.executionTimeMs)} ms, ${curr.metrics.comparisons.toLocaleString("id-ID")} comparisons) — ` +
    `rasio comparisons: <strong>${ratio}x</strong>.`;
}

async function handleRunBenchmark() {
  if (state.sourceJobs.length === 0) return;

  const scenario = els.benchScenarioSelect.value;
  const trials = Number(els.benchTrialsSelect.value) || 5;
  const direction = els.directionSelect.value;

  els.runBenchmarkBtn.disabled = true;
  els.downloadChartBtn.disabled = true;
  els.benchmarkProgress.classList.remove("hidden");
  els.benchmarkProgressFill.style.width = "0%";

  try {
    const benchmarkResult = await runBenchmarkSuite({
      sorterContext,
      strategies: [STRATEGIES["selection-sort"], STRATEGIES["quick-sort"]],
      sourceJobs: state.sourceJobs,
      sizes: DEFAULT_BENCHMARK_SIZES,
      scenario,
      direction,
      trials,
      onProgress: ({ completed, total, currentSize, strategyName }) => {
        const pct = Math.round((completed / total) * 100);
        els.benchmarkProgressFill.style.width = `${pct}%`;
        els.benchmarkProgressText.textContent = `Menguji n=${currentSize} dengan ${strategyName} (${completed}/${total})...`;
      },
    });

    state.benchmarkResult = benchmarkResult;
    els.chartPlaceholder.classList.add("hidden");
    els.downloadChartBtn.disabled = false;

    redrawBenchmarkChart();
    renderBenchmarkTable(benchmarkResult);
  } finally {
    els.runBenchmarkBtn.disabled = false;
    setTimeout(() => {
      els.benchmarkProgress.classList.add("hidden");
    }, 500);
  }
}

function redrawBenchmarkChart() {
  if (!state.benchmarkResult) return;
  renderBenchmarkChart(els.benchmarkChart, {
    rows: state.benchmarkResult.rows,
    metric: state.activeChartMetric,
    scenario: state.benchmarkResult.scenario,
    trials: state.benchmarkResult.trials,
  });
}

function renderBenchmarkTable(result) {
  const htmlRows = result.rows
    .map((row) => {
      const sel = row.results["selection-sort"];
      const quick = row.results["quick-sort"];
      const ratio =
        quick.avgTimeMs > 0
          ? `${(sel.avgTimeMs / quick.avgTimeMs).toFixed(2)}x`
          : "-";

      return `
        <tr>
          <td>${row.n}</td>
          <td>${row.samplingMethod === "sampling" ? "Sampling" : "Bootstrap"}</td>
          <td>${formatTimeMs(sel.avgTimeMs)}</td>
          <td>${sel.comparisons.toLocaleString("id-ID")}</td>
          <td>${formatTimeMs(quick.avgTimeMs)}</td>
          <td>${quick.comparisons.toLocaleString("id-ID")}</td>
          <td>${ratio}</td>
        </tr>
      `;
    })
    .join("");

  els.benchmarkTbody.innerHTML = htmlRows;
}

function applySearchFilterAndRender() {
  const query = els.jobSearchInput.value.trim().toLowerCase();
  if (!query) {
    state.filteredJobs = state.sortedJobs;
  } else {
    state.filteredJobs = state.sortedJobs.filter(
      (job) =>
        job.title.toLowerCase().includes(query) ||
        job.company_name.toLowerCase().includes(query) ||
        job.location.toLowerCase().includes(query)
    );
  }

  renderJobsPage();
}

function renderJobsPage() {
  const total = state.filteredJobs.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (state.currentPage > totalPages) {
    state.currentPage = totalPages;
  }

  const startIdx = (state.currentPage - 1) * PAGE_SIZE;
  const pageItems = state.filteredJobs.slice(startIdx, startIdx + PAGE_SIZE);

  els.pageIndicator.textContent = `Hal ${state.currentPage} / ${totalPages}`;
  els.prevPageBtn.disabled = state.currentPage <= 1;
  els.nextPageBtn.disabled = state.currentPage >= totalPages;

  const runInfo = state.lastSingleRun;
  if (runInfo) {
    els.jobsListSubtitle.textContent = `Menampilkan ${pageItems.length} dari ${total} lowongan terurut (${runInfo.strategy.name}, ${runInfo.direction === "desc" ? "Terbaru -> Terlama" : "Terlama -> Terbaru"}).`;
  }

  if (pageItems.length === 0) {
    els.jobsList.innerHTML = `<div class="empty-cell">Tidak ada lowongan yang cocok dengan filter.</div>`;
    return;
  }

  els.jobsList.innerHTML = pageItems
    .map((job, idx) => {
      const rank = startIdx + idx + 1;
      const expTag = job.experience_level && job.experience_level !== "-" ? `<span class="job-tag">${escapeHtml(job.experience_level)}</span>` : "";
      const workTag = job.work_type && job.work_type !== "-" ? `<span class="job-tag">${escapeHtml(job.work_type)}</span>` : "";
      const locTag = job.location && job.location !== "-" ? `<span class="job-tag">${escapeHtml(job.location)}</span>` : "";

      return `
        <article class="job-card">
          <div class="job-card-top">
            <div>
              <h3 class="job-title">${escapeHtml(job.title)}</h3>
              <div class="job-company">${escapeHtml(job.company_name)}</div>
            </div>
            <span class="job-rank">#${rank}</span>
          </div>
          <div class="job-meta">
            ${locTag}${workTag}${expTag}
          </div>
          <div class="job-time-row">
            <div>
              <div class="job-time-main">${escapeHtml(job.listed_time_formatted)}</div>
              <div class="job-time-raw">raw: ${escapeHtml(job.listed_time_raw || "kosong")} (${escapeHtml(job.listed_time_format)})</div>
            </div>
            <span class="pill pill-slate">${escapeHtml(job.relative_to_latest || "-")}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function verifySortedOrder(items, comparator) {
  for (let i = 1; i < items.length; i++) {
    if (comparator(items[i - 1], items[i]) > 0) {
      return false;
    }
  }
  return true;
}

function formatTimeMs(ms) {
  if (!Number.isFinite(ms)) return "-";
  if (ms < 0.01) return ms.toFixed(4);
  if (ms < 1) return ms.toFixed(3);
  return ms.toFixed(2);
}

function formatScenarioTitle(scenario) {
  if (scenario === "best") return "Best Case";
  if (scenario === "worst") return "Worst Case";
  return "Average Case";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

init();
