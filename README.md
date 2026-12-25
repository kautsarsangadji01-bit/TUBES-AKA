# Pengurutan Lowongan Kerja Berdasarkan Waktu Posting pada Aplikasi Job Portal Menggunakan Selection Sort (Iteratif) dan Quick Sort (Rekursif)

| Atribut | Keterangan |
| :--- | :--- |
| **Mata Kuliah** | Analisis Kompleksitas Algoritma (CAK2BAB2) |
| **Kelas** | SE-49-04 |
| **Semester** | Ganjil 2026/2027 |
| **Topik Studi Kasus** | #67 — Fitur Urutkan Lowongan Kerja berdasarkan Waktu Posting (`listed_time`) pada Aplikasi Job Portal |
| **Dataset** | LinkedIn Job Postings 2023–2024 (Kaggle — [`arshkon/linkedin-job-postings`](https://www.kaggle.com/datasets/arshkon/linkedin-job-postings)) |
| **Nama Repositori** | [`kautsarsangadji01-bit/TUBES-AKA`](https://github.com/kautsarsangadji01-bit/TUBES-AKA) |


Proyek ini disusun untuk memenuhi Tugas Besar mata kuliah **Analisis Kompleksitas Algoritma**. Aplikasi web lokal yang dikembangkan mensimulasikan fitur pengurutan daftar lowongan kerja berdasarkan atribut `listed_time` (waktu posting) dari dataset **LinkedIn Job Postings 2023–2024**. Fokus utama proyek adalah mengimplementasikan serta membandingkan secara teoritis dan empiris dua algoritma pengurutan buatan sendiri — **Selection Sort (Iteratif)** dan **Quick Sort (Rekursif, partisi Lomuto)** — yang terintegrasi melalui satu kontrak bersama berbasis **Strategy Pattern**.

---

## Anggota Kelompok

| Nama Lengkap | NIM | Peran |
| :--- | :---: | :---: |
| **Muhammad Kautsar Sangadji** | `103022530009` | Ketua Kelompok |
| **Haikal Aksahira** | `103022500127` | Anggota |

---

## Latar Belakang & Studi Kasus

Pada aplikasi *job portal* berskala besar, jumlah lowongan kerja yang masuk dapat mencapai ratusan ribu entri. Pencari kerja umumnya ingin segera menemukan lowongan yang **paling baru diposting** agar peluang melamar lebih awal tetap optimal. Tanpa pengurutan yang efisien, waktu respons saat menampilkan atau menyusun ulang daftar lowongan akan menurun drastis seiring bertambahnya ukuran data.

Melalui proyek ini, dibangun aplikasi web *job portal* sekaligus alat eksperimen untuk membandingkan:
1. **Selection Sort (Iteratif)** — algoritma berbasis pemindaian berulang yang sederhana, namun memiliki kompleksitas kuadratik $\Theta(n^2)$ pada seluruh skenario input (*non-adaptive*).
2. **Quick Sort (Rekursif, Partisi Lomuto)** — algoritma *Divide and Conquer* yang sangat cepat secara rata-rata ($\Theta(n \log n)$), namun dapat mengalami degradasi ke $O(n^2)$ apabila pemilihan pivot buruk (misalnya pada data yang sudah terurut monoton dengan pivot elemen akhir).

### User Story
> *"Sebagai pengguna aplikasi pencari kerja, saya ingin mengurutkan daftar lowongan kerja berdasarkan waktu posting, sehingga saya bisa menemukan lowongan paling baru diposting."*

### Rincian Dataset
* **Nama Dataset:** LinkedIn Job Postings 2023–2024
* **Sumber:** [Kaggle — LinkedIn Job Postings (`arshkon/linkedin-job-postings`)](https://www.kaggle.com/datasets/arshkon/linkedin-job-postings)
* **File Dataset di Proyek:**
  * `data/linkedin_postings_sample.json` — subset default yang dimuat aplikasi (**`2.500` entri lowongan**, diekstrak dari `postings.csv` setiap baris ke-4 dari `9.997` baris yang dipindai).
  * `linkedin_3kolom.csv` — ekstrak 3 kolom (`company_name,title,listed_time`) berjumlah **`123.849` entri data** (opsional untuk diuji via tombol **Muat CSV Kustom**).
  * `postings.csv` — file mentah asli (>500 MB), diabaikan oleh `.gitignore` agar repositori tetap ringan.
* **Kolom yang Tersedia pada `linkedin_postings_sample.json`:** `job_id`, `title`, `company_name`, `listed_time`, `original_listed_time`, `location`, `work_type`, `experience_level`, `job_posting_url`.
* **Kolom Kunci Pengurutan:** `listed_time` (dinormalisasi ke *epoch milliseconds*, mendukung pengurutan **Terbaru ke Terlama / Descending** maupun **Terlama ke Terbaru / Ascending**).
* **Kolom Pendukung Tampilan:** `title`, `company_name`, `location`, `work_type`, `experience_level`, dan tautan `job_posting_url`.
* **Rentang Nilai `listed_time` (Sampel Default):** `2024-04-05 19:34:35 UTC` (`1712345675000`) s.d. `2024-04-20 00:04:22 UTC` (`1713571462000`).
* **Statistik Kualitas Data (`2.500` record sampel):** `0` record tanpa `listed_time`, `81` record tanpa `company_name`, **`1.679`** nilai `listed_time` unik (**`821` record / ~32,8%** memiliki `listed_time` duplikat).
* **Pengambilan Data Uji:** Seluruh pengujian mengambil potongan data asli via **sampling tanpa pengembalian** jika $n \le N_{\text{dataset}}$, atau **bootstrap / duplikasi dari dataset asli** jika $n > N_{\text{dataset}}$ (tanpa data sintetis acak dari luar dataset).

### Pengolahan Dataset (*Preprocessing* & Normalisasi)
Proses pembersihan dilakukan oleh `scripts/extract-dataset.ps1` dan `src/utils/timeNormalizer.js`:
1. **Ekstraksi Subset Ringan:** `scripts/extract-dataset.ps1` membaca `postings.csv` menggunakan `TextFieldParser`, melewati baris dengan `title` kosong, lalu menyimpan sampel tersebar (setiap baris ke-4) ke `data/linkedin_postings_sample.json` agar browser dapat memuat data seketika.
2. **Normalisasi `listed_time`:** `normalizeListedTime()` mendukung berbagai format input — Unix *seconds* (10 digit), *milliseconds* (termasuk string float seperti `"1713397508000.0"`), *microseconds*, *nanoseconds*, serta string tanggal ISO/umum — lalu memvalidasinya pada rentang tahun `2000–2100`.
3. **Penanganan Data Kosong / Invalid:**
   * Nilai `company_name` kosong diisi fallback `"Perusahaan Tidak Dicantumkan"`.
   * Record dengan `listed_time` kosong/`null`/`NaN`/tidak valid ditandai `listed_time_valid = false` dan selalu ditempatkan di urutan paling akhir secara deterministik oleh comparator.
4. **Tie-Breaker Deterministik:** `createJobComparator()` menambahkan `_sampleUid` sebagai pembanding cadangan saat dua record memiliki `listed_time_ms` sama, sehingga hasil kedua algoritma selalu memiliki urutan total yang seragam.

### Fitur Aplikasi Web
* **Pemilihan Mode Algoritma (Strategy Pattern):** Pengguna dapat memilih atau menukar langsung antara **Selection Sort (Iteratif)** dan **Quick Sort (Rekursif)** lewat tombol **Tukar Strategi & Bandingkan**.
* **Pengaturan Arah Urutan, Ukuran Data (`n`), & Skenario Uji:** Mendukung urutan Descending/Ascending, pilihan ukuran `n = 100, 250, 400, 600, 800, 1000`, ukuran kustom (mis. `3000` untuk menguji mode *bootstrap*), serta skenario **Best / Average / Worst Case**.
* **Pengukuran Performa Real-Time:** Setiap kali pengurutan dijalankan, UI menampilkan **waktu eksekusi inti (`ms`)**, **jumlah perbandingan (*comparisons*)**, **jumlah pertukaran (*swaps*)**, metode persiapan data (`sampling`/`bootstrap`), dan **status verifikasi terurut**.
* **Benchmark Otomatis & Grafik Interaktif:** Menjalankan kedua algoritma pada **6 ukuran data** (`100, 250, 400, 600, 800, 1000`) dengan opsi repetisi `1x`, `5x`, atau `10x`, menampilkan tabel hasil uji + rasio waktu, serta grafik HTML5 Canvas HiDPI (tab **Waktu Eksekusi (ms)** dan **Comparisons**) yang dapat diunduh sebagai `.png`.
* **Job Portal View & Upload CSV Kustom:** Menampilkan daftar lowongan terurut dengan fitur filter judul/perusahaan dan paginasi (24 item per halaman), serta opsi memuat file CSV LinkedIn lain.
* **Implementasi Murni Tanpa Sort Bawaan:** Tidak ada pemanggilan `Array.prototype.sort()` di seluruh kode sumber (bahkan penyusunan input *Best/Worst Case* menggunakan helper `manualMergeSort()` di `src/data/datasetPreparer.js`).

---

## Algoritma yang Digunakan & Kontrak Strategy Pattern

### 1. Selection Sort (Iteratif) — `src/sorting/SelectionSortStrategy.js`
Selection Sort membagi salinan array `items.slice()` menjadi segmen terurut (kiri) dan belum terurut (kanan). Pada setiap iterasi luar `i` (`0` hingga `n - 2`), iterasi dalam `j` (`i + 1` hingga `n - 1`) memindai seluruh sisa elemen untuk menemukan indeks elemen paling kecil/besar (`selectedIdx`) berdasarkan fungsi `comparator(arr[j], arr[selectedIdx]) < 0`. Jika `selectedIdx !== i`, elemen pada posisi `i` dan `selectedIdx` ditukar (`swaps++`).

* **Relevansi:** Berfungsi sebagai *baseline* iteratif yang mudah dipahami. Cocok untuk membuktikan karakteristik algoritma *non-adaptive* yang jumlah perbandingannya tidak dipengaruhi oleh tingkat keterurutan awal data lowongan.

### 2. Quick Sort (Rekursif, Partisi Lomuto) — `src/sorting/QuickSortStrategy.js`
Quick Sort menerapkan paradigma *Divide and Conquer* secara rekursif menggunakan **partisi Lomuto** dengan **pivot elemen terakhir (`arr[high]`)**:
1. Menetapkan `pivot = arr[high]` dan pointer batas `i = low - 1`.
2. Memindai `j` dari `low` hingga `high - 1`; setiap kali `comparator(arr[j], pivot) <= 0`, `i` dinaikkan lalu elemen `arr[i]` dan `arr[j]` ditukar (bila `i !== j`).
3. Menempatkan pivot pada posisi final `pivotIndex = i + 1` dengan menukar `arr[pivotIndex]` dan `arr[high]`.
4. Memanggil `quickSortRecursive(low, pivotIndex - 1)` dan `quickSortRecursive(pivotIndex + 1, high)`.

* **Relevansi:** Memperlihatkan performa rata-rata $O(n \log n)$ yang jauh melampaui Selection Sort pada pengurutan `listed_time`, sekaligus secara nyata mendemonstrasikan *worst case* $O(n^2)$ ketika data sudah terurut monoton dengan pivot elemen akhir.

### 3. Strategy Pattern — `src/sorting/SortStrategy.js` & `src/sorting/JobSorterContext.js`
Kedua algoritma mewarisi kontrak `SortStrategy` dengan method `sort(items, comparator)` yang mengembalikan `{ sortedItems, metrics }`. UI dan modul benchmark hanya memanggil `JobSorterContext`:

```mermaid
classDiagram
    class SortStrategy {
        <<abstract>>
        +get id() string
        +get name() string
        +get complexity() object
        +sort(items, comparator) SortResult
    }
    class SelectionSortStrategy {
        +sort(items, comparator) SortResult
    }
    class QuickSortStrategy {
        +sort(items, comparator) SortResult
    }
    class JobSorterContext {
        -strategy SortStrategy
        +setStrategy(strategy)
        +getStrategy() SortStrategy
        +sortJobs(jobs, comparator) SortResult
    }

    SortStrategy <|-- SelectionSortStrategy
    SortStrategy <|-- QuickSortStrategy
    JobSorterContext o-- SortStrategy
```

```javascript
// src/sorting/JobSorterContext.js
export class JobSorterContext {
  constructor(strategy) {
    this.setStrategy(strategy);
  }

  setStrategy(strategy) {
    if (!(strategy instanceof SortStrategy)) {
      throw new TypeError("Strategi harus merupakan instance dari SortStrategy.");
    }
    this.strategy = strategy;
  }

  sortJobs(jobs, comparator) {
    return this.strategy.sort(jobs, comparator);
  }
}
```

Pengukuran `performance.now()` dilakukan di dalam masing-masing strategi **setelah** `const arr = items.slice()` selesai, sehingga durasi yang dilaporkan murni waktu eksekusi inti algoritma.

---

## Struktur Direktori

```text
TUBES-AKA/
├── index.html                          # Halaman utama Job Portal & Benchmark UI
├── README.md                           # Dokumentasi lengkap & laporan analisis AKA
├── ADR.md                              # Dokumen lengkap Mini ADR (ADR-001)
├── screenshots/                        # Screenshot aplikasi & hasil benchmark untuk README
│   ├── 01-job-portal.jpg               # Tampilan utama (header, normalisasi, panel kontrol & metrik)
│   ├── 02-single-selection-sort.png    # Eksekusi tunggal Selection Sort (n=400, Average Case)
│   ├── 03-single-quick-sort-compare.png # Perbandingan langsung Quick Sort vs Selection Sort (n=400)
│   ├── 04-benchmark-best-case.png      # Grafik & tabel benchmark Best Case
│   ├── 05-benchmark-average-case.png   # Grafik & tabel benchmark Average Case
│   ├── 06-benchmark-worst-case.png     # Grafik & tabel benchmark Worst Case (waktu ms)
│   └── 07-benchmark-worst-comparisons.png # Grafik perbandingan Worst Case (comparisons)
├── styles/
│   └── main.css                        # Styling antarmuka web
├── data/
│   └── linkedin_postings_sample.json   # 2.500 data lowongan asli hasil ekstrak postings.csv
├── linkedin_3kolom.csv                 # Ekstrak 3 kolom (123.849 baris data)
├── companies/                          # File pendukung dari dataset Kaggle
├── jobs/                               # File pendukung dari dataset Kaggle
├── mappings/                           # File mapping industri & skill dari dataset Kaggle
├── scripts/
│   └── extract-dataset.ps1             # Script PowerShell ekstraksi postings.csv -> JSON
├── src/
│   ├── main.js                         # Entry point UI, verifikasi hasil, filter, & paginasi
│   ├── sorting/
│   │   ├── SortStrategy.js             # Kontrak antarmuka Strategy Pattern
│   │   ├── SelectionSortStrategy.js    # Implementasi manual Selection Sort (iteratif)
│   │   ├── QuickSortStrategy.js        # Implementasi manual Quick Sort (rekursif, Lomuto)
│   │   └── JobSorterContext.js         # Context pemanggil strategi sorting
│   ├── data/
│   │   └── datasetPreparer.js          # Sampling/bootstrap deterministik & penyusun skenario
│   ├── benchmark/
│   │   └── benchmarkRunner.js          # Eksekusi benchmark otomatis (n = 100..1000)
│   ├── ui/
│   │   └── chartRenderer.js            # Grafik garis Canvas HiDPI + ekspor PNG
│   └── utils/
│       ├── timeNormalizer.js           # Pembersihan & normalisasi nilai listed_time
│       └── csvParser.js                # Parser CSV RFC-4180 untuk upload CSV kustom
├── server.ps1                          # Server HTTP localhost tanpa dependensi (Windows)
├── start-server.bat                    # Shortcut 1-klik membuka server lokal
└── .gitignore                          # Mengabaikan postings.csv (>500 MB)
```

---

## Panduan Instalasi & Cara Menjalankan

* **Teknologi:** HTML5, CSS3, Vanilla JavaScript (ES Modules), HTML5 Canvas API, PowerShell HTTP Server. **Tanpa dependensi `npm` / build step.**
* **Prasyarat:** Browser modern (Chrome/Edge/Firefox). Untuk menjalankan server lokal, gunakan Windows PowerShell (bawaan), atau opsional Node.js / Python 3.

### Opsi 1 — Windows (Tanpa Instalasi Node.js / Python)
1. Klik dua kali **`start-server.bat`**, atau jalankan lewat PowerShell di dalam folder `TUBES-AKA/`:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\server.ps1 -Port 8080
   ```
2. Buka browser ke **`http://localhost:8080/`**.

### Opsi 2 — Menggunakan Node.js atau Python 3
```bash
# Node.js
npx serve -l 8080 .

# atau Python 3
python -m http.server 8080
```

> **Catatan:** Jangan membuka `index.html` langsung via protokol `file://`, karena browser memblokir `fetch()` dan ES Modules (`<script type="module">`) pada `file://`.

### Memperbarui Ekstrak Dataset dari `postings.csv` (Opsional)
Jika file asli `postings.csv` tersedia di folder `TUBES-AKA/` dan ingin mengubah jumlah sampel:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\extract-dataset.ps1 -MaxRows 2500
```

---

## Screenshot Aplikasi

### 1. Halaman Utama (Job Portal, Normalisasi Data & Panel Kontrol)
![Tampilan Awal Job Portal](screenshots/01-job-portal.jpg)

Menampilkan status normalisasi dataset default (`linkedin_postings_sample.json`: **2.500** record, **2.500** `listed_time` valid, **0** waktu kosong/invalid, **81** perusahaan kosong, format `unix_ms_float`), panel **1. Konfigurasi Pengurutan (Strategy Pattern)**, dan **2. Metrik Eksekusi Algoritma**.

### 2. Perbandingan Eksekusi Tunggal (`n = 400`, Average Case, Descending)
| Selection Sort (Iteratif) | Quick Sort (Rekursif) & Perbandingan Langsung |
| :---: | :---: |
| ![Selection Sort n=400](screenshots/02-single-selection-sort.png) | ![Quick Sort Compare n=400](screenshots/03-single-quick-sort-compare.png) |

Pada pengujian tunggal `n = 400` (*Average Case*, terbaru → terlama):
- **Selection Sort (Iteratif):** `0.400 ms`, **`79.800`** *comparisons*, **`394`** *swaps*, status **VALID**.
- **Quick Sort (Rekursif, Lomuto pivot akhir):** `0.200 ms`, **`3.620`** *comparisons*, **`1.716`** *swaps*, status **VALID** (**`22.04×`** lebih sedikit perbandingan dibanding Selection Sort).

> *Catatan:* Kamu dapat menambahkan screenshot bagian **4. Daftar Lowongan Kerja Terurut** ke folder `screenshots/` jika diperlukan untuk dokumentasi tambahan.

---

## Metodologi Pengujian

Pengujian otomatis dijalankan melalui panel **3. Benchmark & Grafik Kompleksitas** (`src/benchmark/benchmarkRunner.js`) dengan parameter berikut:
* **Alat ukur waktu:** Browser **Performance API** (`performance.now()`) di dalam metode `sort()` masing-masing strategi.
* **Ruang lingkup pengukuran:** Timer hanya membungkus proses inti loop Selection Sort atau panggilan `quickSortRecursive()`. Proses `fetch()`, normalisasi data, `items.slice()`, sampling/bootstrap, penyusunan skenario, dan render DOM berada **di luar** rentang timer.
* **Variasi ukuran input (`n`):** **6 ukuran** dalam rentang `100` s.d. `1.000`, yaitu:
  `DEFAULT_BENCHMARK_SIZES = [100, 250, 400, 600, 800, 1000]`
* **Pengulangan (*Trials*):** Pilihan `1x`, `5x` (default), atau `10x` repetisi per ukuran dan algoritma, kemudian diambil rata-rata (`avgTimeMs`) serta dicatat nilai minimum/maksimumnya.
* **Reproduksibilitas:** Sampling dan pengacakan menggunakan PRNG deterministik **Mulberry32** dengan seed `2026 + n`.

### Definisi Skenario Pengujian (`src/data/datasetPreparer.js`)
* **Best Case:**
  * *Selection Sort:* Data sudah terurut sesuai arah yang dipilih (`0` swaps; perbandingan tetap $n(n-1)/2$).
  * *Quick Sort:* Permutasi **balanced-pivot** (`buildBalancedPivotOrder`) sehingga pivot elemen akhir Lomuto selalu membagi sub-array secara seimbang ($\Theta(n \log n)$).
* **Average Case:** Data acak alami hasil *sampling* dataset asli yang diacak secara deterministik menggunakan *Fisher-Yates Shuffle*.
* **Worst Case:**
  * *Selection Sort:* Data terurut terbalik dari arah yang diminta.
  * *Quick Sort:* Data sudah terurut monoton sesuai arah yang dipilih sehingga pivot elemen akhir `arr[high]` selalu bernilai ekstrem (partisi berukuran `k - 1` dan `0`, memicu $O(n^2)$ dan kedalaman rekursi `n - 1`).

### Mekanisme Pengujian yang Adil & Validasi Hasil
* **Data & Comparator Identik:** Kedua strategi menerima sampel data yang identik pada setiap nilai `n` dan menggunakan fungsi pembanding yang sama (`createJobComparator(direction)`).
* **Immutability Input:** Kedua strategi melakukan `items.slice()` di awal `sort()`, sehingga urutan input sumber tidak termodifikasi antar eksekusi atau antar repetisi.
* **Verifikasi Keterurutan (`verifySortedOrder`):** Pada setiap eksekusi pengurutan tunggal di `src/main.js`, seluruh pasangan elemen bersebelahan diperiksa (`comparator(items[i - 1], items[i]) <= 0`) di luar timer untuk memastikan hasil benar-benar terurut.

---

## Analisis Kompleksitas Teoritis

### Ringkasan Kelas Kompleksitas

| Algoritma | Paradigma | Best Case | Average Case | Worst Case | Kompleksitas Ruang |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Selection Sort** | Iteratif | $\Theta(n^2)$ | $\Theta(n^2)$ | $\Theta(n^2)$ | $O(1)$ algoritma; $O(n)$ termasuk salinan `items.slice()` |
| **Quick Sort (Lomuto, Pivot Akhir)** | Rekursif (*Divide & Conquer*) | $\Theta(n \log n)$ | $\Theta(n \log n)$ | $\Theta(n^2)$ | $O(\log n)$ rata-rata / $O(n)$ terburuk (*stack* rekursi) + $O(n)$ salinan `items.slice()` |

### Penurunan Matematis

#### 1. Selection Sort (Iteratif)
Operasi dasar adalah perbandingan `comparator(arr[j], arr[selectedIdx]) < 0` di dalam dua loop bersarang tanpa kondisi berhenti dini (*early exit*). Oleh karena itu, jumlah perbandingan selalu konstan untuk semua skenario input:

$$
C(n) = \sum_{i=0}^{n-2} \sum_{j=i+1}^{n-1} 1 = \sum_{i=0}^{n-2} (n - 1 - i) = \sum_{k=1}^{n-1} k = \frac{n(n-1)}{2} \in \Theta(n^2)
$$

*Verifikasi teoritis untuk 6 ukuran uji:*
* $n = 100 \Rightarrow \frac{100 \times 99}{2} = 4.950$ perbandingan.
* $n = 250 \Rightarrow \frac{250 \times 249}{2} = 31.125$ perbandingan.
* $n = 400 \Rightarrow \frac{400 \times 399}{2} = 79.800$ perbandingan.
* $n = 600 \Rightarrow \frac{600 \times 599}{2} = 179.700$ perbandingan.
* $n = 800 \Rightarrow \frac{800 \times 799}{2} = 319.600$ perbandingan.
* $n = 1.000 \Rightarrow \frac{1000 \times 999}{2} = 499.500$ perbandingan.

Sementara jumlah pertukaran (*swaps*) bervariasi: `0` swap pada Best Case (sudah terurut), paling banyak $n - 1$ swap secara umum, dan $\lfloor n/2 \rfloor$ swap pada array yang terurut terbalik ketat.

#### 2. Quick Sort (Rekursif, Partisi Lomuto Pivot Akhir)
* **Best Case (partisi selalu seimbang):**
  $$T(n) = 2T\left(\frac{n}{2}\right) + \Theta(n) \implies T(n) \in \Theta(n \log n)$$
  *(berdasarkan Master Theorem dengan $a = 2, b = 2, d = 1 \Rightarrow a = b^d$).*
* **Average Case (elemen unik acak, akibat *tie-breaker* `_sampleUid`):**
  Ekspektasi jumlah perbandingan teoritis memenuhi:
  $$E[C(n)] = 2(n+1)H_n - 4n \approx 1{,}386\, n \log_2 n \in \Theta(n \log n)$$
  *(dengan $H_n$ adalah bilangan harmonik ke-$n$).*
* **Worst Case (data terurut monoton, pivot `arr[high]` ekstrem):**
  Karena setiap elemen bersifat unik di bawah comparator (`_sampleUid`), setiap partisi hanya memangkas ukuran sub-masalah sebesar `1` (menghasilkan segmen berukuran `k - 1` dan `0`), dengan kedalaman rekursi mencapai `n - 1`:
  $$T(n) = T(n - 1) + (n - 1) \implies C_{\text{worst}}(n) = \frac{n(n-1)}{2} \in \Theta(n^2)$$

---

## Hasil Pengujian Empiris & Grafik

Seluruh angka di bawah ini diperoleh langsung dari pengujian di browser lokal (`http://localhost:8080/`, panel **3. Benchmark & Grafik Kompleksitas**) dengan repetisi **`5x (rata-rata)`** dan metode persiapan data **`Sampling`** pada 6 ukuran input (`n = 100, 250, 400, 600, 800, 1000`).

### 1. Best Case (`Selection`: Terurut; `Quick`: Balanced-Pivot)

| Ukuran Data (`n`) | Waktu Selection (ms) | Perbandingan Selection | Waktu Quick Sort (ms) | Perbandingan Quick Sort | Rasio Waktu (Sel / Quick) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 100 | `0.120` | `4.950` | `0.020` | `480` | **`6.00x`** |
| 250 | `0.100` | `31.125` | `0.0000`* | `1.503` | **`-`** |
| 400 | `0.240` | `79.800` | `0.020` | `2.698` | **`12.00x`** |
| 600 | `0.600` | `179.700` | `0.040` | `4.387` | **`15.00x`** |
| 800 | `1.04` | `319.600` | `0.040` | `6.187` | **`26.00x`** |
| 1.000 | `1.62` | `499.500` | `0.040` | `7.987` | **`40.50x`** |

*\*Nilai `0.0000 ms` pada `n = 250` disebabkan pembatasan resolusi timer browser (`performance.now()` dibulatkan ke kelipatan `0.1 ms` di browser berbasis Chromium sebagai mitigasi keamanan; rata-rata 5 percobaan menghasilkan langkah `0.020 ms`).*

![Benchmark Best Case](screenshots/04-benchmark-best-case.png)

### 2. Average Case (Data Acak Alami Dataset, Seed Deterministik)

| Ukuran Data (`n`) | Waktu Selection (ms) | Perbandingan Selection | Waktu Quick Sort (ms) | Perbandingan Quick Sort | Rasio Waktu (Sel / Quick) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 100 | `0.220` | `4.950` | `0.020` | `607` | **`11.00x`** |
| 250 | `0.220` | `31.125` | `0.040` | `1.923` | **`5.50x`** |
| 400 | `0.360` | `79.800` | `0.040` | `3.223` | **`9.00x`** |
| 600 | `0.660` | `179.700` | `0.100` | `6.494` | **`6.60x`** |
| 800 | `1.14` | `319.600` | `0.100` | `7.994` | **`11.40x`** |
| 1.000 | `1.82` | `499.500` | `0.100` | `9.800` | **`18.20x`** |

![Benchmark Average Case](screenshots/05-benchmark-average-case.png)

### 3. Worst Case (`Selection`: Terurut Terbalik; `Quick`: Terurut Monoton)

| Ukuran Data (`n`) | Waktu Selection (ms) | Perbandingan Selection | Waktu Quick Sort (ms) | Perbandingan Quick Sort | Rasio Waktu (Sel / Quick) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 100 | `0.220` | `4.950` | `0.080` | `4.950` | `2.75x` |
| 250 | `0.200` | `31.125` | `0.220` | `31.125` | **`0.91x`** |
| 400 | `0.400` | `79.800` | `0.400` | `79.800` | `1.00x` |
| 600 | `0.900` | `179.700` | `0.800` | `179.700` | `1.13x` |
| 800 | `1.62` | `319.600` | `1.82` | `319.600` | **`0.89x`** |
| 1.000 | `2.52` | `499.500` | `2.70` | `499.500` | **`0.93x`** |

| Grafik Waktu Eksekusi (Worst Case) | Grafik Perbandingan / Comparisons (Worst Case)* |
| :---: | :---: |
| ![Benchmark Worst Case Waktu](screenshots/06-benchmark-worst-case.png) | ![Benchmark Worst Case Comparisons](screenshots/07-benchmark-worst-comparisons.png) |

*\*Pada tangkapan layar grafik comparisons sebelah kanan, kedua kurva (`Selection Sort` dan `Quick Sort`) berimpit sempurna di `4.950` s.d. `499.500` (`499.5k`) sesuai hasil skenario **Worst Case** (dropdown terlihat berpindah ke `Average Case`, namun data tabel dan grafik masih menampilkan hasil eksekusi **Worst Case** sebelumnya).*

---

## Pembahasan & Kesesuaian Hasil Empiris dengan Teori

1. **Perilaku Selection Sort yang Relatif Konstan Antar Skenario**
   Jumlah *comparisons* Selection Sort tepat sama di ketiga skenario dan cocok 100% dengan rumus $\frac{n(n-1)}{2}$ (`4.950` hingga `499.500`). Hal ini terjadi karena dua loop bersarangnya berjalan penuh tanpa kondisi berhenti dini (*early exit*). Pada `n = 1.000`, waktu eksekusi Selection Sort tercatat `1.62 ms` (*Best Case*), `1.82 ms` (*Average Case*), dan `2.52 ms` (*Worst Case*). Selisih kecil ini terutama berasal dari jumlah *swaps* (`0` pada data sudah terurut vs lebih banyak pada data acak/terurut terbalik) serta fluktuasi *runtime* browser pada skala milidetik.

2. **Keunggulan Tajam Quick Sort pada Best Case dan Average Case**
   * **Best Case (`n = 1.000`):** Quick Sort hanya membutuhkan `7.987` perbandingan (**62.54× lebih sedikit**, menghemat **98,40%**) dan waktu `0.040 ms` — **`40.50×` lebih cepat** dibanding Selection Sort (`1.62 ms`).
   * **Average Case (`n = 1.000`):** Quick Sort hanya membutuhkan `9.800` perbandingan (**50.97× lebih sedikit**, menghemat **98,04%**) dan waktu `0.100 ms` — **`18.20×` lebih cepat** dibanding Selection Sort (`1.82 ms`). Angka empiris `9.800` ini sejalan dengan orde pertumbuhan teoretis $2(n+1)H_n - 4n \approx 10.986$.
   * **Single Run `n = 400` (*Average Case*):** `Quick Sort` melakukan `3.620` perbandingan vs `79.800` milik `Selection Sort` (**`22.04×`** lebih sedikit). Meski demikian, *swaps* Lomuto lebih banyak (`1.716` vs `394`) karena mekanisme pertukaran elemen saat partisi.

3. **Degradasi Quick Sort pada Worst Case (Pivot Elemen Akhir)**
   Pada skenario **Worst Case** (data terurut monoton), *pivot* elemen akhir `arr[high]` selalu memilih nilai ekstrem sehingga partisi timpang (`k - 1` dan `0`). Akibatnya, jumlah perbandingan Quick Sort identik dengan Selection Sort di seluruh ukuran uji (`4.950` hingga `499.500`). Pada `n = 1.000`, waktu Quick Sort melonjak ke **`2.70 ms`**:
   * **`27.00×` lebih lambat** dibanding *Average Case*-nya sendiri (`0.100 ms`).
   * **`67.50×` lebih lambat** dibanding *Best Case*-nya (`0.040 ms`).
   * Bahkan **sedikit lebih lambat dari Selection Sort** (`2.70 ms` vs `2.52 ms`, rasio **`0.93×`**; demikian pula di `n = 250` dengan `0.91×` dan `n = 800` dengan `0.89×`) akibat *overhead* rekursi dan jumlah *swap* partisi Lomuto yang lebih tinggi.

---

## Keterbatasan Pengujian

* **Atribut Tunggal:** Pengurutan hanya berfokus pada `listed_time` (dengan `_sampleUid` sebagai *tie-breaker*), belum menguji pengurutan multi-kolom (misalnya `listed_time` lalu `company_name` atau `title`).
* **Batas Ukuran Benchmark Default:** Pengujian otomatis default dibatasi hingga `n = 1.000` (meski dataset sampel berisi `2.500` entri dan `linkedin_3kolom.csv` berisi `123.849` entri). Mode *bootstrap* tersedia untuk ukuran kustom `n > 2.500`.
* **Pengaruh Perangkat, Runtime, & Resolusi Timer Browser:** Waktu eksekusi aktual dalam milidetik dipengaruhi spesifikasi CPU, beban sistem operasi, *garbage collection*, serta optimasi JIT engine JavaScript. Pada browser berbasis Chromium, `performance.now()` dibulatkan ke kelipatan `0.1 ms` untuk mitigasi keamanan, sehingga rata-rata 5 percobaan memiliki langkah `0.020 ms` dan dapat menghasilkan `0.0000 ms` pada kasus sangat cepat (Quick Sort Best Case `n = 250`).
* **Sensitivitas Pivot & Kedalaman Rekursi:** Implementasi Quick Sort saat ini menggunakan partisi Lomuto berpivot akhir sehingga sensitif terhadap data terurut monoton dan berisiko `RangeError: Maximum call stack size exceeded` pada ukuran data terurut yang sangat besar.
* **Efek *Tie-Breaker* Unik:** Karena `createJobComparator()` menambahkan `_sampleUid`, seluruh record diperlakukan berbeda meskipun `821` record (~32,8%) di sampel memiliki `listed_time` yang identik. Akibatnya, *worst case* benar-benar membentuk partisi `k - 1` dan `0`.

---

## Mini ADR (Architecture Decision Record)

> Versi lengkap dan analisis mendalam tersedia di **[ADR.md](ADR.md)**.

* **Status:** Accepted *(dengan catatan eksperimen prototipe)*
* **Topik:** Pemilihan algoritma pengurutan `listed_time` untuk lingkungan produksi aplikasi job portal.
* **Konteks:** Baik Selection Sort maupun Quick Sort sama-sama memiliki kasus terburuk $O(n^2)$. Aplikasi job portal di produksi harus mengurutkan ribuan hingga ratusan ribu lowongan yang sering datang secara kronologis (*nearly sorted*) dan mengandung banyak nilai `listed_time` duplikat (~32,8% pada sampel).

### Keputusan
**Quick Sort (yang diperkuat strategi mitigasi *worst case*, idealnya berkembang ke Introsort)** dipilih untuk lingkungan produksi, sedangkan **Selection Sort** hanya dipertahankan di balik `SortStrategy` sebagai pembanding akademis.

### Alasan Keputusan
1. **Average-Case $O(n \log n)$ vs Kuadratik Inheren $O(n^2)$:** Hasil benchmark browser pada `n = 1.000` membuktikan Quick Sort **`18.20×` lebih cepat** di *Average Case* (`0.100 ms` / `9.800` *comparisons* vs `1.82 ms` / `499.500`) dan **`40.50×` lebih cepat** di *Best Case* (`0.040 ms` / `7.987` vs `1.62 ms` / `499.500`). Pada `n = 123.849` baris, Selection Sort selalu membutuhkan **`7,67 miliar`** perbandingan vs ekspektasi Quick Sort ~**`2,55 juta`** (~`3.005×` lebih sedikit). Worst case Quick Sort terbukti terjadi pada implementasi naif (`2.70 ms` vs `2.52 ms` di `n = 1.000`), namun bersifat dapat dicegah dengan pemilihan pivot yang baik.
2. **CPU Cache Locality & Faktor Konstanta Rendah:** Partisi *in-place* Quick Sort memindai memori secara sekuensial sehingga ramah CPU cache.
3. **Fleksibilitas Strategy Pattern:** Pergantian ke algoritma produksi cukup menambah kelas strategi baru tanpa mengubah `JobSorterContext`, UI, maupun modul benchmark.

### Strategi Mitigasi Worst Case Quick Sort *(Usulan Pengembangan Produksi)*
> **Catatan Implementasi Saat Ini:** `src/sorting/QuickSortStrategy.js` pada proyek ini **sengaja tetap menggunakan partisi Lomuto dengan pivot elemen akhir (`arr[high]`)** agar skenario *worst case* dapat direproduksi secara nyata dalam eksperimen AKA. Strategi berikut merupakan **rekomendasi produksi**:

1. **Randomized Pivot Selection:** Memilih pivot secara acak pada rentang `[low, high]` untuk memutus ketergantungan pada pola input terurut.
2. **Median-of-Three Pivot:** Memilih median dari `arr[low]`, `arr[mid]`, dan `arr[high]` — sangat efektif untuk data kronologis / *nearly sorted*.
3. **3-Way Partitioning (Dutch National Flag):** Memisahkan elemen `< pivot`, `== pivot`, dan `> pivot` — sangat relevan karena ~32,8% `listed_time` pada sampel bernilai duplikat.
4. **Introsort (*Introspective Sort*):** Memantau kedalaman rekursi; beralih ke **Heap Sort** saat melewati $2 \lfloor \log_2 n \rfloor$ untuk menjamin *worst case* ketat $O(n \log n)$, dan beralih ke **Insertion Sort** untuk sub-array kecil ($n \le 16\text{–}32$).
5. **Rekursi ke Partisi Lebih Kecil (*Tail-Call Optimization*):** Selalu rekursi ke partisi lebih kecil terlebih dahulu sehingga kedalaman *call stack* dibatasi maksimal $O(\log n)$.
6. **Partisi Hoare:** Mengurangi jumlah *swap* rata-rata sekitar ~3× dibanding partisi Lomuto.

---

## Referensi

1. `arshkon`. *LinkedIn Job Postings (2023–2024)*. Kaggle. [https://www.kaggle.com/datasets/arshkon/linkedin-job-postings](https://www.kaggle.com/datasets/arshkon/linkedin-job-postings)
2. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press.
3. Sedgewick, R., & Wayne, K. (2011). *Algorithms* (4th ed.). Addison-Wesley. (Bagian *Quicksort*, *Median-of-Three*, & *3-Way Partitioning*).
4. Musser, D. R. (1997). *Introspective Sorting and Selection Algorithms*. Software: Practice and Experience, 27(8), 983–993.
5. Slide & Modul Perkuliahan *Analisis Kompleksitas Algoritma (CAK2BAB2)*, Fakultas Informatika, Telkom University.
6. MDN Web Docs — `Performance.now()`: [https://developer.mozilla.org/en-US/docs/Web/API/Performance/now](https://developer.mozilla.org/en-US/docs/Web/API/Performance/now)
7. MDN Web Docs — Canvas API: [https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
