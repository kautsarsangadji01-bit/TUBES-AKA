# JobSort AKA — Analisis Selection Sort vs Quick Sort (Studi Kasus #67)

Aplikasi web lokal untuk **Tugas Besar Analisis Kompleksitas Algoritma (AKA)** yang mengurutkan daftar lowongan kerja dari dataset **LinkedIn Job Postings 2023–2024** berdasarkan waktu posting (`listed_time`) menggunakan implementasi manual **Selection Sort (iteratif)** dan **Quick Sort (rekursif)** dengan **Strategy Pattern**.

---

## Struktur Proyek

```text
.
├── index.html                          # Halaman utama Job Portal & Benchmark UI
├── styles/
│   └── main.css                        # Styling antarmuka web
├── data/
│   └── linkedin_postings_sample.json   # 2.500 data lowongan asli hasil ekstrak postings.csv
├── scripts/
│   └── extract-dataset.ps1             # Script ekstraksi subset dari postings.csv
├── src/
│   ├── main.js                         # Entry point UI & orkestrasi event
│   ├── sorting/
│   │   ├── SortStrategy.js             # Kontrak antarmuka Strategy Pattern
│   │   ├── SelectionSortStrategy.js    # Implementasi manual Selection Sort (iteratif)
│   │   ├── QuickSortStrategy.js        # Implementasi manual Quick Sort (rekursif)
│   │   └── JobSorterContext.js         # Context pemanggil strategi sorting
│   ├── data/
│   │   └── datasetPreparer.js          # Sampling/bootstrap data uji & penyusun Best/Average/Worst Case
│   ├── benchmark/
│   │   └── benchmarkRunner.js          # Eksekusi benchmark multi-ukuran (n = 100..1000)
│   ├── ui/
│   │   └── chartRenderer.js            # Grafik garis Canvas HiDPI (Waktu & Comparisons vs n)
│   └── utils/
│       ├── timeNormalizer.js           # Pembersihan & normalisasi nilai listed_time
│       └── csvParser.js                # Parser CSV RFC-4180 untuk upload CSV opsional
├── server.ps1                          # Server HTTP localhost tanpa dependensi tambahan (Windows)
├── start-server.bat                    # Shortcut 1-klik membuka server & browser
└── postings.csv                        # Dataset asli LinkedIn Job Postings (500+ MB)
```

---

## Cara Menjalankan Secara Lokal (`localhost`)

### Opsi 1 — Windows (Tanpa Instalasi Node.js / Python)
1. Klik dua kali **`start-server.bat`**, atau jalankan lewat PowerShell di folder proyek:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\server.ps1 -Port 8080
   ```
2. Buka browser ke: **`http://localhost:8080/`**

### Opsi 2 — Jika Node.js atau Python Tersedia
- Menggunakan Node.js:
  ```bash
  npx serve -l 8080 .
  ```
- Menggunakan Python 3:
  ```bash
  python -m http.server 8080
  ```

> **Catatan:** Jangan membuka `index.html` langsung via `file://`, karena browser memblokir `fetch()` dan ES Modules (`<script type="module">`) pada protokol `file://`.

---

## Ringkasan Implementasi Wajib

### 1. Pembersihan & Normalisasi `listed_time`
- Diimplementasikan di [`src/utils/timeNormalizer.js`](src/utils/timeNormalizer.js).
- Menangani timestamp numerik (`"1713397508000.0"`, epoch detik/milidetik/mikrodetik), string tanggal ISO/umum, serta nilai kosong/`NaN`/tidak valid.
- Mengisi fallback `"Perusahaan Tidak Dicantumkan"` jika `company_name` kosong dan menempatkan record tanpa `listed_time` valid di urutan paling akhir secara deterministik.

### 2. Strategy Pattern & Algoritma Manual
- Kontrak [`SortStrategy`](src/sorting/SortStrategy.js) mendefinisikan `sort(items, comparator)` dan mengembalikan `{ sortedItems, metrics }`.
- [`SelectionSortStrategy`](src/sorting/SelectionSortStrategy.js): Selection Sort iteratif manual, menghitung `comparisons` dan `swaps`.
- [`QuickSortStrategy`](src/sorting/QuickSortStrategy.js): Quick Sort rekursif manual (partisi Lomuto, pivot elemen akhir), menghitung `comparisons` dan `swaps`.
- [`JobSorterContext`](src/sorting/JobSorterContext.js): Konteks pemanggil yang memungkinkan pertukaran strategi tanpa mengubah kode UI atau benchmark.
- Tidak ada pemanggilan `Array.prototype.sort()` maupun library sorting pihak ketiga di seluruh kode sumber.

### 3. Pengukuran Waktu Presisi Tinggi & Persiapan Data Uji
- Di dalam `sort()`, salinan array (`items.slice()`) dibuat **sebelum** `performance.now()`. Pengukuran waktu (`endTime - startTime`) hanya mencakup proses inti algoritma sorting.
- Data uji diambil dari data asli (`data/linkedin_postings_sample.json`, hasil ekstrak `postings.csv`) melalui [`sampleOrBootstrapDataset`](src/data/datasetPreparer.js):
  - **Sampling** tanpa pengembalian jika $n \le N_{\text{dataset}}$.
  - **Bootstrap/duplikasi** dari dataset asli jika $n > N_{\text{dataset}}$ (dapat diuji dengan memilih ukuran kustom $> 2500$ atau mengunggah potongan CSV kecil via tombol **Muat CSV Kustom**).
- Skenario uji:
  - **Best Case**: Data terurut untuk Selection Sort (0 swaps, $O(n^2)$ comparisons); permutasi *balanced-pivot* untuk Quick Sort agar pivot selalu membagi seimbang ($O(n \log n)$).
  - **Average Case**: Data acak alami dari sampling dataset asli.
  - **Worst Case**: Data terurut terbalik untuk Selection Sort; data terurut monoton untuk Quick Sort sehingga pivot elemen akhir selalu ekstrem ($O(n^2)$).
- Benchmark menguji 6 ukuran data: **`100, 250, 400, 600, 800, 1000`** serta menyediakan grafik interaktif (dapat diunduh sebagai `.png`) dan tabel ringkasan hasil uji.

### Memperbarui Ekstrak Dataset dari `postings.csv` (Opsional)
Jika ingin mengubah jumlah baris sampel dari `postings.csv`:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\extract-dataset.ps1 -MaxRows 2500
```
