import { SortStrategy } from "./SortStrategy.js";

/**
 * Implementasi manual Quick Sort (rekursif, partisi Lomuto dengan pivot elemen akhir)
 * menggunakan Strategy Pattern.
 * Tidak menggunakan Array.prototype.sort() atau library eksternal.
 */
export class QuickSortStrategy extends SortStrategy {
  get id() {
    return "quick-sort";
  }

  get name() {
    return "Quick Sort (Rekursif)";
  }

  get complexity() {
    return {
      best: "O(n log n)",
      average: "O(n log n)",
      worst: "O(n²)",
      space: "O(log n) avg / O(n) worst stack",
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
    let comparisons = 0;
    let swaps = 0;

    function partition(low, high) {
      const pivot = arr[high];
      let i = low - 1;

      for (let j = low; j < high; j++) {
        comparisons++;
        if (comparator(arr[j], pivot) <= 0) {
          i++;
          if (i !== j) {
            const temp = arr[i];
            arr[i] = arr[j];
            arr[j] = temp;
            swaps++;
          }
        }
      }

      const pivotIndex = i + 1;
      if (pivotIndex !== high) {
        const temp = arr[pivotIndex];
        arr[pivotIndex] = arr[high];
        arr[high] = temp;
        swaps++;
      }

      return pivotIndex;
    }

    function quickSortRecursive(low, high) {
      if (low < high) {
        const pivotIndex = partition(low, high);
        quickSortRecursive(low, pivotIndex - 1);
        quickSortRecursive(pivotIndex + 1, high);
      }
    }

    // Mulai pengukuran waktu HANYA pada proses inti algoritma Quick Sort
    const startTime = performance.now();

    if (arr.length > 1) {
      quickSortRecursive(0, arr.length - 1);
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
