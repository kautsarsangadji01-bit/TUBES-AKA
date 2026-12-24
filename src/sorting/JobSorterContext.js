import { SortStrategy } from "./SortStrategy.js";

/**
 * Context pada Strategy Pattern yang memegang referensi SortStrategy aktif.
 * UI dan modul benchmark hanya berinteraksi melalui class ini sehingga algoritma
 * dapat ditukar secara dinamis tanpa mengubah kode pemanggil.
 */
export class JobSorterContext {
  /**
   * @param {SortStrategy} strategy
   */
  constructor(strategy) {
    this.setStrategy(strategy);
  }

  /**
   * Mengganti strategi pengurutan yang aktif.
   * @param {SortStrategy} strategy
   */
  setStrategy(strategy) {
    if (!(strategy instanceof SortStrategy)) {
      throw new TypeError("Strategi harus merupakan instance dari SortStrategy.");
    }
    this.strategy = strategy;
  }

  /**
   * Mengembalikan strategi pengurutan yang sedang aktif.
   * @returns {SortStrategy}
   */
  getStrategy() {
    return this.strategy;
  }

  /**
   * Menjalankan pengurutan menggunakan strategi aktif.
   * @template T
   * @param {T[]} jobs
   * @param {(a: T, b: T) => number} comparator
   */
  sortJobs(jobs, comparator) {
    return this.strategy.sort(jobs, comparator);
  }
}
