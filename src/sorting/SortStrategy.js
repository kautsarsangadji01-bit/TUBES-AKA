/**
 * Kontrak antarmuka Strategy Pattern untuk algoritma pengurutan lowongan kerja.
 * Setiap strategi wajib mengimplementasikan `sort(items, comparator)`.
 */
export class SortStrategy {
  /**
   * Identifier unik strategi.
   * @returns {string}
   */
  get id() {
    throw new Error("Property 'id' harus diimplementasikan oleh subclass SortStrategy.");
  }

  /**
   * Nama tampilan strategi.
   * @returns {string}
   */
  get name() {
    throw new Error("Property 'name' harus diimplementasikan oleh subclass SortStrategy.");
  }

  /**
   * Ringkasan kompleksitas asimtotik algoritma.
   * @returns {{ best: string, average: string, worst: string, space: string }}
   */
  get complexity() {
    throw new Error("Property 'complexity' harus diimplementasikan oleh subclass SortStrategy.");
  }

  /**
   * Mengurutkan salinan array `items` menggunakan fungsi pembanding `comparator(a, b)`.
   * Pengukuran `performance.now()` wajib dilakukan HANYA pada proses inti algoritma sorting,
   * setelah persiapan/duplikasi array selesai dilakukan.
   *
   * @template T
   * @param {T[]} items
   * @param {(a: T, b: T) => number} comparator
   * @returns {{
   *   sortedItems: T[],
   *   metrics: {
   *     executionTimeMs: number,
   *     comparisons: number,
   *     swaps: number,
   *     strategyId: string,
   *     strategyName: string
   *   }
   * }}
   */
  sort(items, comparator) {
    throw new Error("Method 'sort(items, comparator)' harus diimplementasikan oleh subclass SortStrategy.");
  }
}
