import {
  createJobComparator,
  prepareScenarioInput,
  sampleOrBootstrapDataset,
} from "../data/datasetPreparer.js";

export const DEFAULT_BENCHMARK_SIZES = [100, 250, 400, 600, 800, 1000];

/**
 * Menjalankan benchmark perbandingan kedua strategi sorting pada daftar ukuran data n.
 * Memastikan persiapan data & sampling dilakukan DI LUAR pengukuran waktu sorting.
 *
 * @param {Object} params
 * @param {import("../sorting/JobSorterContext.js").JobSorterContext} params.sorterContext
 * @param {import("../sorting/SortStrategy.js").SortStrategy[]} params.strategies
 * @param {Array<Object>} params.sourceJobs
 * @param {number[]} [params.sizes]
 * @param {"best"|"average"|"worst"} [params.scenario="average"]
 * @param {"desc"|"asc"} [params.direction="desc"]
 * @param {number} [params.trials=5]
 * @param {(progress: { completed: number, total: number, currentSize: number, strategyName: string }) => void} [params.onProgress]
 * @returns {Promise<{
 *   scenario: string,
 *   direction: string,
 *   trials: number,
 *   rows: Array<{
 *     n: number,
 *     samplingMethod: "sampling"|"bootstrap",
 *     results: Record<string, {
 *       avgTimeMs: number,
 *       minTimeMs: number,
 *       maxTimeMs: number,
 *       comparisons: number,
 *       swaps: number
 *     }>
 *   }>
 * }>}
 */
export async function runBenchmarkSuite({
  sorterContext,
  strategies,
  sourceJobs,
  sizes = DEFAULT_BENCHMARK_SIZES,
  scenario = "average",
  direction = "desc",
  trials = 5,
  onProgress,
}) {
  const comparator = createJobComparator(direction);
  const totalSteps = sizes.length * strategies.length;
  let completedSteps = 0;
  const rows = [];

  for (let sIdx = 0; sIdx < sizes.length; sIdx++) {
    const n = sizes[sIdx];
    const sampled = sampleOrBootstrapDataset(sourceJobs, n, 2026 + n);
    const rowResults = {};

    for (let stIdx = 0; stIdx < strategies.length; stIdx++) {
      const strategy = strategies[stIdx];
      sorterContext.setStrategy(strategy);

      // Persiapkan input skenario di luar blok pengukuran waktu
      const { preparedItems } = prepareScenarioInput(
        sampled.items,
        scenario,
        strategy.id,
        comparator,
        2026 + n
      );

      let totalTime = 0;
      let minTime = Infinity;
      let maxTime = -Infinity;
      let lastComparisons = 0;
      let lastSwaps = 0;

      for (let t = 0; t < trials; t++) {
        // strategy.sort() melakukan items.slice() sebelum performance.now()
        const { metrics } = sorterContext.sortJobs(preparedItems, comparator);
        totalTime += metrics.executionTimeMs;
        if (metrics.executionTimeMs < minTime) minTime = metrics.executionTimeMs;
        if (metrics.executionTimeMs > maxTime) maxTime = metrics.executionTimeMs;
        lastComparisons = metrics.comparisons;
        lastSwaps = metrics.swaps;
      }

      rowResults[strategy.id] = {
        avgTimeMs: totalTime / trials,
        minTimeMs: minTime,
        maxTimeMs: maxTime,
        comparisons: lastComparisons,
        swaps: lastSwaps,
      };

      completedSteps++;
      if (typeof onProgress === "function") {
        onProgress({
          completed: completedSteps,
          total: totalSteps,
          currentSize: n,
          strategyName: strategy.name,
        });
      }

      // Beri jeda micro-frame agar UI tetap responsif selama benchmark berjalan
      await new Promise((resolve) => setTimeout(resolve, 12));
    }

    rows.push({
      n,
      samplingMethod: sampled.method,
      results: rowResults,
    });
  }

  return {
    scenario,
    direction,
    trials,
    rows,
  };
}
