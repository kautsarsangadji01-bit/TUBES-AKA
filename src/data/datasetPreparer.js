/**
 * Persiapan data uji dari dataset asli LinkedIn Job Postings:
 * - Sampling (tanpa pengembalian) jika ukuran uji <= jumlah data asli
 * - Bootstrap / duplikasi dari data asli jika ukuran uji > jumlah data asli
 * - Penyusunan skenario Best Case, Average Case, dan Worst Case tanpa Array.prototype.sort()
 */

/**
 * PRNG deterministik Mulberry32 agar hasil sampling dan benchmark dapat direproduksi.
 * @param {number} seed
 * @returns {() => number}
 */
function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Mengacak salinan array menggunakan Fisher-Yates shuffle.
 * @template T
 * @param {T[]} items
 * @param {number} seed
 * @returns {T[]}
 */
export function shuffleDeterministic(items, seed = 2026) {
  const arr = items.slice();
  const rng = createSeededRandom(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Merge Sort manual khusus untuk persiapan skenario data uji (Best/Worst Case),
 * memastikan tidak ada pemanggilan Array.prototype.sort() di seluruh aplikasi.
 * @template T
 * @param {T[]} items
 * @param {(a: T, b: T) => number} comparator
 * @returns {T[]}
 */
function manualMergeSort(items, comparator) {
  if (items.length <= 1) {
    return items.slice();
  }

  const mid = Math.floor(items.length / 2);
  const left = manualMergeSort(items.slice(0, mid), comparator);
  const right = manualMergeSort(items.slice(mid), comparator);

  const merged = [];
  let i = 0;
  let j = 0;

  while (i < left.length && j < right.length) {
    if (comparator(left[i], right[j]) <= 0) {
      merged.push(left[i]);
      i++;
    } else {
      merged.push(right[j]);
      j++;
    }
  }

  while (i < left.length) {
    merged.push(left[i]);
    i++;
  }
  while (j < right.length) {
    merged.push(right[j]);
    j++;
  }

  return merged;
}

/**
 * Membuat fungsi pembanding (comparator) berdasarkan `listed_time_ms`.
 * Data dengan `listed_time` tidak valid selalu ditempatkan di bagian akhir.
 * @param {"desc"|"asc"} direction
 * @returns {(a: Object, b: Object) => number}
 */
export function createJobComparator(direction = "desc") {
  const isDesc = direction === "desc";

  return function compareJobsByListedTime(a, b) {
    if (a.listed_time_valid !== b.listed_time_valid) {
      return a.listed_time_valid ? -1 : 1;
    }

    if (a.listed_time_valid && b.listed_time_valid) {
      if (a.listed_time_ms !== b.listed_time_ms) {
        return isDesc
          ? b.listed_time_ms - a.listed_time_ms
          : a.listed_time_ms - b.listed_time_ms;
      }
    }

    const aKey = a._sampleUid || a.id || "";
    const bKey = b._sampleUid || b.id || "";
    if (aKey < bKey) return -1;
    if (aKey > bKey) return 1;
    return 0;
  };
}

/**
 * Menyiapkan sampel data uji dari dataset asli:
 * - Sampling jika `targetSize <= sourceJobs.length`
 * - Duplikasi/bootstrap dari dataset asli jika `targetSize > sourceJobs.length`
 *
 * @param {Array<Object>} sourceJobs
 * @param {number} targetSize
 * @param {number} [seed=2026]
 * @returns {{
 *   items: Array<Object>,
 *   method: "sampling"|"bootstrap",
 *   sourceSize: number,
 *   targetSize: number
 * }}
 */
export function sampleOrBootstrapDataset(sourceJobs, targetSize, seed = 2026) {
  if (!Array.isArray(sourceJobs) || sourceJobs.length === 0) {
    throw new Error("Dataset sumber kosong atau belum dimuat.");
  }

  const n = Math.max(1, Math.floor(targetSize));
  const rng = createSeededRandom(seed + n);

  if (n <= sourceJobs.length) {
    // Sampling tanpa pengembalian dari dataset asli
    const pool = sourceJobs.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const sampled = pool.slice(0, n).map((job, idx) => ({
      ...job,
      _sampleUid: `${job.id}#${idx}`,
    }));
    return {
      items: sampled,
      method: "sampling",
      sourceSize: sourceJobs.length,
      targetSize: n,
    };
  }

  // Bootstrap / duplikasi dari dataset asli saat targetSize > sourceJobs.length
  const bootstrapped = [];
  for (let i = 0; i < n; i++) {
    const pickIdx = i < sourceJobs.length
      ? i
      : Math.floor(rng() * sourceJobs.length);
    const job = sourceJobs[pickIdx];
    bootstrapped.push({
      ...job,
      _sampleUid: `${job.id}#boot-${i}`,
    });
  }

  const shuffledBootstrap = shuffleDeterministic(bootstrapped, seed + n);
  return {
    items: shuffledBootstrap,
    method: "bootstrap",
    sourceSize: sourceJobs.length,
    targetSize: n,
  };
}

/**
 * Menyusun array terurut menjadi permutasi balanced-pivot untuk Quick Sort Lomuto
 * (pivot = arr[high]), sehingga setiap partisi rekursif selalu memilih elemen median
 * dan menghasilkan kompleksitas Best Case O(n log n).
 * @template T
 * @param {T[]} sorted
 * @returns {T[]}
 */
function buildBalancedPivotOrder(sorted) {
  if (sorted.length <= 2) {
    return sorted.slice();
  }

  const mid = Math.floor((sorted.length - 1) / 2);
  const pivot = sorted[mid];
  const leftDesired = buildBalancedPivotOrder(sorted.slice(0, mid));
  const rightDesired = buildBalancedPivotOrder(sorted.slice(mid + 1));

  // Kompensasi swap(arr[mid], arr[high]) pada akhir partisi Lomuto:
  // elemen terakhir rightDesired diletakkan di awal segmen kanan agar setelah swap
  // kembali menempati posisi pivot segmen kanan.
  let rightPrePartition = rightDesired;
  if (rightDesired.length > 1) {
    rightPrePartition = [
      rightDesired[rightDesired.length - 1],
      ...rightDesired.slice(0, rightDesired.length - 1),
    ];
  }

  return [...leftDesired, ...rightPrePartition, pivot];
}

/**
 * Mengatur urutan data uji sesuai skenario kasus (Best / Average / Worst Case).
 * @param {Array<Object>} sampledJobs
 * @param {"best"|"average"|"worst"} scenario
 * @param {"selection-sort"|"quick-sort"} strategyId
 * @param {(a: Object, b: Object) => number} comparator
 * @param {number} [seed=2026]
 * @returns {{
 *   preparedItems: Array<Object>,
 *   scenarioNote: string
 * }}
 */
export function prepareScenarioInput(
  sampledJobs,
  scenario,
  strategyId,
  comparator,
  seed = 2026
) {
  if (scenario === "average") {
    return {
      preparedItems: shuffleDeterministic(sampledJobs, seed + sampledJobs.length),
      scenarioNote: "Urutan acak alami dari hasil sampling dataset asli.",
    };
  }

  if (scenario === "best") {
    const sorted = manualMergeSort(sampledJobs, comparator);
    if (strategyId === "quick-sort") {
      return {
        preparedItems: buildBalancedPivotOrder(sorted),
        scenarioNote:
          "Permutasi balanced-pivot: median tiap sub-array ditempatkan pada posisi pivot akhir sehingga partisi selalu seimbang O(n log n).",
      };
    }
    return {
      preparedItems: sorted,
      scenarioNote:
        "Data sudah terurut sesuai arah yang dipilih (0 pertukaran / minimal swaps, perbandingan tetap n(n-1)/2).",
    };
  }

  if (scenario === "worst") {
    if (strategyId === "quick-sort") {
      const monotonicSorted = manualMergeSort(sampledJobs, comparator);
      return {
        preparedItems: monotonicSorted,
        scenarioNote:
          "Data sudah terurut monoton sehingga pivot elemen akhir Lomuto selalu memilih elemen ekstrem (partisi 0 dan k-1) -> O(n²).",
      };
    }

    const reverseComparator = (a, b) => -comparator(a, b);
    const reverseSorted = manualMergeSort(sampledJobs, reverseComparator);
    return {
      preparedItems: reverseSorted,
      scenarioNote:
        "Data terurut terbalik sehingga memaksimalkan pertukaran dan tetap melakukan n(n-1)/2 perbandingan O(n²).",
    };
  }

  return {
    preparedItems: sampledJobs.slice(),
    scenarioNote: "Urutan dataset.",
  };
}
