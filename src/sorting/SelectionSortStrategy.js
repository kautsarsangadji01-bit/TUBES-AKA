import { SortStrategy } from "./SortStrategy.js";

/**
 * Implementasi manual Selection Sort (iteratif) menggunakan Strategy Pattern.
 * Tidak menggunakan Array.prototype.sort() atau library eksternal.
 */
export class SelectionSortStrategy extends SortStrategy {
  get id() {
    return "selection-sort";
  }

  get name() {
    return "Selection Sort (Iteratif)";
  }

  get complexity() {
    return {
      best: "O(n²)",
      average: "O(n²)",
      worst: "O(n²)",
      space: "O(1) auxiliary",
    };
  }

  /**
   * @override
   */
  sort(items, comparator) {
    if (typeof comparator !== "function") {
      throw new TypeError("Comparator harus berupa fungsi.");
    }

    // Persiapan/duplikasi array dilakukan di luar blok pengukuran waktu
    const arr = items.slice();
    const n = arr.length;
    let comparisons = 0;
    let swaps = 0;

    // Mulai pengukuran waktu HANYA pada proses inti algoritma Selection Sort
    const startTime = performance.now();

    for (let i = 0; i < n - 1; i++) {
      let selectedIdx = i;

      for (let j = i + 1; j < n; j++) {
        comparisons++;
        if (comparator(arr[j], arr[selectedIdx]) < 0) {
          selectedIdx = j;
        }
      }

      if (selectedIdx !== i) {
        const temp = arr[i];
        arr[i] = arr[selectedIdx];
        arr[selectedIdx] = temp;
        swaps++;
      }
    }

    const endTime = performance.now();

    return {
      sortedItems: arr,
      metrics: {
        executionTimeMs: endTime - startTime,
        comparisons,
        swaps,
        strategyId: this.id,
        strategyName: this.name,
      },
    };
  }
}
