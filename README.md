# JobSort AKA — Analisis Selection Sort vs Quick Sort (Studi Kasus #67)

Aplikasi web lokal untuk **Tugas Besar Analisis Kompleksitas Algoritma (AKA)** yang mengurutkan daftar lowongan kerja dari dataset **LinkedIn Job Postings 2023–2024** berdasarkan waktu posting (`listed_time`) menggunakan implementasi manual **Selection Sort (iteratif)** dan **Quick Sort (rekursif)** dengan **Strategy Pattern**.

> **Mini ADR (Architecture Decision Record):** Lihat [ADR.md](ADR.md) untuk alasan pemilihan **Quick Sort** dibanding **Selection Sort** di lingkungan produksi serta strategi menghindari *worst case* Quick Sort.

---

## Identitas Studi Kasus

| Atribut | Keterangan |
| :--- | :--- |
| **Nomor Studi Kasus** | #67 |
| **Dataset** | LinkedIn Job Postings 2023–2024 ([Kaggle — `arshkon/linkedin-job-postings`](https://www.kaggle.com/datasets/arshkon/linkedin-job-postings)) |
| **Fitur Utama** | Urutkan daftar lowongan kerja berdasarkan waktu posting (`listed_time`) |
| **Kolom Minimal & Pendukung** | `listed_time`, `title`, `company_name` (serta `job_id`, `original_listed_time`, `location`, `work_type`, `experience_level`, `job_posting_url`) |
| **Algoritma Wajib** | Selection Sort (iteratif) & Quick Sort (rekursif) — implementasi manual |
| **Pola Desain** | Strategy Pattern (`SortStrategy` & `JobSorterContext`) |

### User Story
> *"Sebagai pengguna aplikasi pencari kerja, saya ingin mengurutkan daftar lowongan kerja berdasarkan waktu posting, sehingga saya bisa menemukan lowongan paling baru diposting."*

---

## Checklist Pemenuhan Ketentuan Tugas

- [x] Implementasi manual **Selection Sort (iteratif)** dan **Quick Sort (rekursif)** tanpa `Array.prototype.sort()` atau library sorting pihak ketiga.
- [x] Import & normalisasi data dari dataset **LinkedIn Job Postings 2023–2024** (`listed_time`, `title`, `company_name`, dan kolom pendukung relevan), lengkap dengan dukungan sampling/bootstrap dan upload CSV kustom.
- [x] Dua mode algoritma yang dapat dipilih pengguna dan ditukar tanpa mengubah kode pemanggil melalui **Strategy Pattern**.
- [x] Menampilkan **waktu eksekusi** (`performance.now()`), **jumlah perbandingan** (*comparisons*), **jumlah pertukaran** (*swaps*), dan **verifikasi keterurutan** setiap kali pengurutan dijalankan.
- [x] Benchmark otomatis pada **6 ukuran data** (`n = 100, 250, 400, 600, 800, 1000`) untuk skenario **Best Case**, **Average Case**, dan **Worst Case** dengan opsi repetisi (`1x`, `5x`, `10x`).
- [x] Grafik interaktif **Waktu Eksekusi vs Ukuran Data** (dan tab **Comparisons vs Ukuran Data**) berbasis HTML5 Canvas HiDPI yang dapat diunduh sebagai `.png`, beserta tabel ringkasan hasil uji.
- [x] Dokumen **Mini ADR** yang menjelaskan keunggulan Quick Sort di produksi dan strategi mitigasi *worst case*: lihat [ADR.md](ADR.md).

---

## Arsitektur Strategy Pattern

Kedua algoritma diakses lewat satu kontrak/interface yang sama (`SortStrategy`), sehingga kode pemanggil (UI dan modul benchmark) cukup berinteraksi dengan `JobSorterContext`.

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

- [`src/sorting/SortStrategy.js`](src/sorting/SortStrategy.js): Kontrak antarmuka Strategy Pattern (`sort(items, comparator)` mengembalikan `{ sortedItems, metrics }`).
- [`src/sorting/SelectionSortStrategy.js`](src/sorting/SelectionSortStrategy.js): Selection Sort iteratif manual (in-place pada salinan array).
- [`src/sorting/QuickSortStrategy.js`](src/sorting/QuickSortStrategy.js): Quick Sort rekursif manual (partisi **Lomuto**, pivot elemen akhir `arr[high]`).
- [`src/sorting/JobSorterContext.js`](src/sorting/JobSorterContext.js): Konteks pemanggil strategi; mengganti algoritma cukup lewat `setStrategy(...)`.
- Seluruh kode sumber bebas dari `Array.prototype.sort()`. Bahkan penyusunan input skenario *Best/Worst Case* menggunakan helper `manualMergeSort()` di [`src/data/datasetPreparer.js`](src/data/datasetPreparer.js).

---

## Struktur Proyek

```text
TUBES-AKA/
├── index.html                          # Halaman utama Job Portal & Benchmark UI
├── README.md                           # Dokumentasi proyek & panduan menjalankan aplikasi
├── ADR.md                              # Mini Architecture Decision Record (ADR-001)
├── styles/
│   └── main.css                        # Styling antarmuka web
├── data/
│   └── linkedin_postings_sample.json   # 2.500 data lowongan asli hasil ekstrak postings.csv
├── linkedin_3kolom.csv                 # Ekstrak 3 kolom (company_name, title, listed_time) — 123.849 baris data
├── companies/                          # File pendukung dari dataset Kaggle LinkedIn Job Postings
├── jobs/                               # File pendukung dari dataset Kaggle LinkedIn Job Postings
├── mappings/                           # File mapping industri & skill dari dataset Kaggle
├── scripts/
│   └── extract-dataset.ps1             # Script PowerShell untuk ekstraksi ulang postings.csv -> JSON
├── src/
│   ├── main.js                         # Entry point UI, paginasi, filter pencarian, & orkestrasi event
│   ├── sorting/
│   │   ├── SortStrategy.js             # Kontrak antarmuka Strategy Pattern
│   │   ├── SelectionSortStrategy.js    # Implementasi manual Selection Sort (iteratif)
│   │   ├── QuickSortStrategy.js        # Implementasi manual Quick Sort (rekursif, Lomuto pivot akhir)
│   │   └── JobSorterContext.js         # Context pemanggil strategi sorting
│   ├── data/
│   │   └── datasetPreparer.js          # Sampling/bootstrap deterministik & penyusun Best/Average/Worst Case
│   ├── benchmark/
│   │   └── benchmarkRunner.js          # Eksekusi benchmark multi-ukuran (n = 100..1000)
│   ├── ui/
│   │   └── chartRenderer.js            # Grafik garis Canvas HiDPI (Waktu & Comparisons vs n)
│   └── utils/
│       ├── timeNormalizer.js           # Pembersihan & normalisasi nilai listed_time
│       └── csvParser.js                # Parser CSV RFC-4180 untuk upload CSV kustom opsional
├── server.ps1                          # Server HTTP localhost tanpa dependensi tambahan (Windows)
├── start-server.bat                    # Shortcut 1-klik membuka server lokal
└── .gitignore                          # Mengabaikan postings.csv (>500 MB) dari repositori
```

> **Catatan dataset:** File mentah `postings.csv` (500+ MB) tercantum di `.gitignore` sehingga tidak ikut disimpan di repositori. Aplikasi secara default memuat **`data/linkedin_postings_sample.json`** (ekstrak ringan dari `postings.csv`). Selain itu tersedia **`linkedin_3kolom.csv`** (123.849 baris data: `company_name,title,listed_time`) yang dapat diuji lewat tombol **Muat CSV Kustom** di UI (harap perhatikan performa browser jika memuat file besar).

---

## Dataset, Pembersihan, & Normalisasi

Statistik aktual file default [`data/linkedin_postings_sample.json`](data/linkedin_postings_sample.json):
- **Sumber**: `postings.csv` (LinkedIn Job Postings 2023–2024), diambil setiap baris ke-4 dari `9.997` baris yang dipindai.
- **Jumlah Record**: **`2.500`** lowongan kerja.
- **Rentang `listed_time`**: `2024-04-05 19:34:35 UTC` (`1712345675000`) s.d. `2024-04-20 00:04:22 UTC` (`1713571462000`).
- **Kelengkapan**: `0` record tanpa `listed_time`; `81` record tanpa `company_name` (diisi fallback `"Perusahaan Tidak Dicantumkan"`).
- **Duplikasi Timestamp**: **`1.679`** nilai `listed_time` unik (artinya **`821`** record / ~**32,8%** memiliki `listed_time` yang sama dengan record lain).

Pembersihan dan normalisasi ditangani oleh [`src/utils/timeNormalizer.js`](src/utils/timeNormalizer.js):
- Mendukung timestamp numerik (epoch detik, milidetik termasuk format float string seperti `"1713397508000.0"`, mikrodetik, nanodetik) dan string tanggal ISO/umum.
- Menandai nilai kosong/`null`/`undefined`/`NaN`/di luar rentang tahun 2000–2100 sebagai tidak valid dan menempatkannya di urutan paling akhir secara deterministik.
- Comparator ([`createJobComparator`](src/data/datasetPreparer.js)) menggunakan `_sampleUid` sebagai *tie-breaker* saat `listed_time_ms` sama sehingga urutan hasil selalu total dan deterministik antar kedua algoritma.

---

## Analisis Kompleksitas & Skenario Uji

| Aspek | Selection Sort (Iteratif) | Quick Sort (Rekursif, Lomuto Pivot Akhir) |
| :--- | :---: | :---: |
| **Best Case** | `O(n²)` | `O(n log n)` |
| **Average Case** | `O(n²)` | `O(n log n)` |
| **Worst Case** | `O(n²)` | `O(n²)` |
| **Ruang Tambahan (*Auxiliary Space*)** | `O(1)` | `O(log n)` rata-rata / `O(n)` terburuk (*call stack*) |
| **Stabilitas** | Tidak stabil (karena pertukaran jarak jauh) | Tidak stabil (kecuali dengan *tie-breaker*) |

### Persiapan Skenario Uji ([`src/data/datasetPreparer.js`](src/data/datasetPreparer.js))
1. **Average Case**: Data diacak secara deterministik (Fisher-Yates + PRNG Mulberry32) dari hasil sampling dataset asli.
2. **Best Case**:
   - *Selection Sort*: Data sudah terurut sesuai arah yang dipilih (`0` swaps).
   - *Quick Sort*: Disusun menjadi permutasi **balanced-pivot** (`buildBalancedPivotOrder`) sehingga pivot elemen akhir Lomuto selalu membagi sub-array secara seimbang (`O(n log n)`).
3. **Worst Case**:
   - *Selection Sort*: Data terurut terbalik.
   - *Quick Sort*: Data sudah terurut monoton sesuai arah yang dipilih sehingga pivot `arr[high]` selalu menjadi nilai ekstrem (partisi berukuran `k - 1` dan `0`, memicu `O(n²)` dan kedalaman rekursi `n - 1`).

### Mengapa Selection Sort Tidak Berbeda Signifikan Antar Skenario?
Implementasi Selection Sort selalu menjalankan dua loop bersarang penuh (`i = 0 .. n-2`, `j = i+1 .. n-1`) **tanpa kondisi berhenti lebih awal (*early exit*)** untuk mencari elemen paling ekstrem di sisa array yang belum terurut. Akibatnya, jumlah perbandingan (*comparisons*) **selalu tetap** sebesar $n(n-1)/2$ baik pada Best Case, Average Case, maupun Worst Case (mis. tepat **`499.500`** perbandingan pada `n = 1.000`). Yang berubah antar skenario hanyalah jumlah *swap* (`0` swap pada Best Case, hingga `n - 1` swap secara umum, dan `⌊n/2⌋` swap pada data terurut terbalik ketat), sehingga perbedaan waktu eksekusinya sangat kecil dibanding Quick Sort.

### Mengapa Quick Sort Mengalami Worst Case pada Data Sudah Terurut?
Implementasi `QuickSortStrategy` memakai partisi **Lomuto dengan pivot elemen terakhir (`arr[high]`)**. Pada data yang sudah terurut monoton (dan unik akibat *tie-breaker* `_sampleUid`), setiap pemanggilan `partition()` memilih elemen paling besar/kecil sebagai pivot, sehingga ukuran masalah hanya berkurang `1` per langkah rekursi (`T(n) = T(n-1) + Θ(n)` → `Θ(n²)` dengan tepat $n(n-1)/2$ perbandingan dan kedalaman stack `n - 1`).

### Metodologi Pengukuran Waktu & Sampling
- Di dalam `sort()`, salinan array (`items.slice()`) dibuat **sebelum** `performance.now()`. Nilai `executionTimeMs` hanya mencakup eksekusi inti algoritma sorting (tanpa fetch data, cloning array, penyusunan skenario, atau render DOM).
- [`sampleOrBootstrapDataset`](src/data/datasetPreparer.js):
  - **Sampling** tanpa pengembalian jika $n \le N_{\text{dataset}}$.
  - **Bootstrap / duplikasi** dari dataset asli jika $n > N_{\text{dataset}}$ (bisa diuji via opsi ukuran **Kustom** mis. `3000`, atau dengan mengunggah CSV kecil).
- Benchmark default menguji 6 ukuran: **`100, 250, 400, 600, 800, 1000`** dengan rata-rata `5x` repetisi (bisa diubah ke `1x` atau `10x`).

---

## Cara Menjalankan Secara Lokal (`localhost`)

### Opsi 1 — Windows (Tanpa Instalasi Node.js / Python)
1. Klik dua kali **`start-server.bat`**, atau jalankan lewat PowerShell di dalam folder `TUBES-AKA/`:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\server.ps1 -Port 8080
   ```
2. Buka browser ke: **`http://localhost:8080/`**

### Opsi 2 — Menggunakan Node.js atau Python
- Node.js:
  ```bash
  npx serve -l 8080 .
  ```
- Python 3:
  ```bash
  python -m http.server 8080
  ```

> **Catatan:** Jangan membuka `index.html` langsung via `file://`, karena browser memblokir `fetch()` dan ES Modules (`<script type="module">`) pada protokol `file://`.

### Memperbarui Ekstrak Dataset dari `postings.csv` (Opsional)
Jika Anda meletakkan file asli `postings.csv` di folder `TUBES-AKA/` dan ingin mengubah jumlah sampel:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\extract-dataset.ps1 -MaxRows 2500
```

---

## Keputusan Arsitektur (Mini ADR)

Ringkasan keputusan teknis mengapa **Quick Sort** (yang diperkuat mitigasi *worst case*) lebih dipilih dibanding **Selection Sort** di produksi—beserta strategi seperti **Random Pivot**, **Median-of-Three**, **3-Way Partitioning**, **Introsort**, **Partisi Hoare**, dan **Rekursi Partisi Terkecil**—terdokumentasi lengkap di **[ADR.md](ADR.md)**.
