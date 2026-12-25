# ADR-001: Pemilihan Quick Sort (dengan Mitigasi Worst Case) dibanding Selection Sort untuk Pengurutan Lowongan Kerja

| Metadata | Keterangan |
| :--- | :--- |
| **Status** | Accepted (dengan catatan eksperimen prototipe) |
| **Tanggal** | 25 Desember 2026 |
| **Studi Kasus** | #67 — Fitur Urutkan Lowongan Kerja berdasarkan `listed_time` (LinkedIn Job Postings 2023–2024) |
| **Komponen Terkait** | `SortStrategy.js`, `SelectionSortStrategy.js`, `QuickSortStrategy.js`, `JobSorterContext.js` |

---

## 1. Konteks

Aplikasi job portal membutuhkan fitur untuk mengurutkan daftar lowongan kerja berdasarkan waktu posting (`listed_time`) sehingga pencari kerja dapat menemukan lowongan terbaru terlebih dahulu. Pada tugas besar ini, dua algoritma diimplementasikan secara manual di balik **Strategy Pattern**:

1. **Selection Sort (iteratif)** — kompleksitas $O(n^2)$ di semua kasus, ruang tambahan $O(1)$.
2. **Quick Sort (rekursif, partisi Lomuto dengan pivot elemen akhir)** — kompleksitas $O(n \log n)$ pada kasus terbaik/rata-rata, namun turun ke $O(n^2)$ pada kasus terburuk dengan ruang stack $O(n)$.

Karakteristik dataset nyata (**LinkedIn Job Postings 2023–2024**) yang relevan dengan keputusan produksi:
- Pada sampel default [`data/linkedin_postings_sample.json`](data/linkedin_postings_sample.json) (`2.500` record), terdapat **`821` record (~32,8%) dengan nilai `listed_time` duplikat** (`1.679` nilai unik).
- Pada file ekstrak penuh [`linkedin_3kolom.csv`](linkedin_3kolom.csv), ukuran data mencapai **`123.849` baris**.
- Dalam sistem job portal produksi, daftar lowongan baru sering masuk secara **kronologis / hampir terurut (*nearly sorted*)**, yaitu pola input yang justru memicu *worst case* pada Quick Sort naif berpivot tetap.

**Pertanyaan keputusan:** *Mengapa Quick Sort umumnya lebih dipilih di produksi dibanding Selection Sort meskipun keduanya sama-sama memiliki kasus terburuk $O(n^2)$, dan strategi apa saja yang harus dipakai untuk menghindari worst case Quick Sort?*

---

## 2. Keputusan

Untuk **lingkungan produksi**, dipilih **Quick Sort yang diperkuat strategi mitigasi *worst case*** (dan idealnya dipadukan menjadi **Introsort**), **bukan** Selection Sort.

Di dalam **repositori eksperimen tugas besar ini**, implementasi [`QuickSortStrategy.js`](src/sorting/QuickSortStrategy.js) **sengaja dipertahankan menggunakan partisi Lomuto dengan pivot elemen akhir** agar skenario *worst case* $O(n^2)$ dapat direproduksi secara deterministik saat pengujian AKA. Karena kedua algoritma berada di balik antarmuka `SortStrategy` dan dipanggil lewat `JobSorterContext`, peningkatan ke strategi produksi dapat dilakukan hanya dengan menambah/menukar kelas strategi tanpa mengubah kode UI maupun benchmark.

---

## 3. Mengapa Quick Sort Lebih Dipilih di Produksi Meski Sama-sama $O(n^2)$?

### A. Kompleksitas Rata-rata ($O(n \log n)$) vs Kuadratik Inheren ($O(n^2)$)
Worst case $O(n^2)$ pada Quick Sort bersifat **patologis dan dapat dicegah**, sedangkan $O(n^2)$ pada Selection Sort bersifat **inheren** (tidak bisa dipercepat secara asimtotik pada skenario apa pun karena loop bersarangnya selalu menjalankan tepat $n(n-1)/2$ perbandingan).

Perbandingan jumlah perbandingan (*comparisons*) teoretis untuk elemen berbeda:

| Ukuran Data ($n$) | Selection Sort (Eksak, Semua Kasus) | Quick Sort Average Case (Ekspektasi $2(n+1)H_n - 4n$) | Quick Sort Worst Case (Lomuto Pivot Akhir, Terurut) | Rasio Sel / QS Avg |
| :---: | :---: | :---: | :---: | :---: |
| **100** | `4.950` | `~648` | `4.950` | `~7,6×` |
| **250** | `31.125` | `~2.063` | `31.125` | `~15,1×` |
| **400** | `79.800` | `~3.669` | `79.800` | `~21,7×` |
| **600** | `179.700` | `~5.984` | `179.700` | `~30,0×` |
| **800** | `319.600` | `~8.434` | `319.600` | `~37,9×` |
| **1.000** | `499.500` | `~10.986` | `499.500` | `~45,5×` |
| **123.849** *(ukuran `linkedin_3kolom.csv`)* | **`7.669.225.476`** | **`~2.552.314`** | `7.669.225.476` | **`~3.005×`** |

> *Catatan:* Pada implementasi di proyek ini, comparator menambahkan `_sampleUid` sebagai *tie-breaker* unik sehingga angka worst case Quick Sort Lomuto berpivot akhir tepat sama dengan $n(n-1)/2$. Untuk data skala penuh `123.849` baris, Selection Sort membutuhkan ribuan kali lebih banyak perbandingan dibanding Quick Sort rata-rata.

### Bukti Empiris Benchmark Aplikasi (`n = 1.000`, Repetisi `5x`)
Pengujian langsung di browser lokal (`http://localhost:8080/`, terdokumentasi di [README.md](README.md)) memperkuat keputusan ini:

| Skenario (`n = 1.000`) | Selection Sort | Quick Sort (Lomuto Pivot Akhir) | Perbandingan |
| :--- | :---: | :---: | :--- |
| **Best Case** *(QS: balanced-pivot)* | `1.62 ms` (`499.500` comp) | `0.040 ms` (`7.987` comp) | QS **`40.50×` lebih cepat**, **`62.54×` lebih sedikit perbandingan** |
| **Average Case** *(data acak alami)* | `1.82 ms` (`499.500` comp) | `0.100 ms` (`9.800` comp) | QS **`18.20×` lebih cepat**, **`50.97×` lebih sedikit perbandingan** |
| **Worst Case** *(QS: terurut monoton)* | `2.52 ms` (`499.500` comp) | `2.70 ms` (`499.500` comp) | QS **`0.93×`** (sedikit lebih lambat; **`27.00×`** lebih lambat dari *Average Case*-nya sendiri) |

Hasil *Worst Case* membuktikan secara nyata mengapa Quick Sort naif berpivot tetap **tidak boleh** dipakai langsung di produksi tanpa strategi mitigasi di Bagian 4.

### B. *Cache Locality* & Faktor Konstanta Rendah
Quick Sort memproses sub-array secara berurutan di memori (*in-place sequential scan*) sehingga memiliki **CPU cache locality** yang baik dan faktor konstanta kecil. Selain itu, ukuran kerja menyusut secara eksponensial pada partisi yang seimbang.

### C. Kapan Selection Sort Tetap Relevan?
Selection Sort hanya kompetitif pada kondisi sangat sempit:
- Ukuran data sangat kecil (mis. $n < 16\text{–}32$), di mana *overhead* rekursi lebih dominan—meski di praktik *Insertion Sort* biasanya lebih disukai karena adaptif terhadap data hampir terurut.
- Biaya **penulisan/pertukaran (*swap*)** jauh lebih mahal daripada perbandingan (Selection Sort melakukan paling banyak $n - 1$ swap, dan `0` swap jika data sudah terurut).

---

## 4. Strategi Menghindari Worst Case pada Quick Sort

Untuk mengatasi kelemahan `QuickSortStrategy` versi prototipe (Lomuto pivot akhir, risiko $O(n^2)$ dan stack overflow pada data terurut), strategi berikut dapat diterapkan secara bertahap:

1. **Random Pivot Selection**
   Pilih indeks pivot secara acak pada rentang `[low, high]`, tukar dengan `arr[high]`, lalu jalankan partisi. Ini menghilangkan ketergantungan pada pola urutan input deterministik seperti data yang sudah terurut kronologis atau terurut terbalik.

2. **Median-of-Three Pivot**
   Pilih nilai median dari tiga kandidat: `arr[low]`, `arr[mid]`, dan `arr[high]`. Biaya komputasinya $O(1)$ dan sangat efektif mencegah partisi timpang pada data terurut maupun *nearly sorted* (kasus yang umum pada feed lowongan kerja). Untuk array sangat besar dapat diperluas menjadi *median-of-medians / ninther* (median dari tiga *median-of-three*).

3. **3-Way Partitioning (Dutch National Flag)**
   Pisahkan elemen menjadi tiga zona: `< pivot`, `== pivot`, dan `> pivot`. Strategi ini **sangat relevan untuk dataset LinkedIn** karena ~**32,8%** record sampel memiliki `listed_time` yang sama; tanpa *tie-breaker* unik, partisi dua arah biasa bisa kembali tidak seimbang pada banyak nilai duplikat.

4. **Introsort (*Introspective Sort*)**
   Standar industri yang menggabungkan tiga algoritma (mis. pada C++ `std::sort`):
   - Mulai dengan **Quick Sort** untuk performa rata-rata tercepat.
   - Pantau kedalaman rekursi; jika melewati batas $2 \lfloor \log_2 n \rfloor$, **beralih ke Heap Sort** sehingga *worst case* dijamin ketat **$O(n \log n)$**.
   - Untuk sub-array kecil ($n \le 16\text{–}32$), **beralih ke Insertion Sort** untuk menekan *overhead* rekursi.

5. **Rekursi ke Partisi Lebih Kecil (*Tail-Call Optimization*)**
   Selalu lakukan panggilan rekursif pada sisi partisi yang **lebih kecil** terlebih dahulu, lalu proses sisi yang lebih besar menggunakan loop iteratif. Langkah ini membatasi kedalaman *call stack* paling banyak **$O(\log n)$**, mencegah `RangeError: Maximum call stack size exceeded` di JavaScript bahkan untuk $n$ sangat besar.

6. **Partisi Hoare (sebagai pengganti Lomuto)**
   Menggunakan dua pointer dari kedua ujung array menuju tengah. Rata-rata melakukan sekitar **3× lebih sedikit *swap*** dibanding partisi Lomuto dan menangani elemen bernilai sama dengan pembagian yang lebih seimbang.

---

## 5. Alternatif yang Dipertimbangkan

| Opsi | Best | Average | Worst | Ruang Tambahan | Stabil | Evaluasi |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Selection Sort (iteratif)** | $O(n^2)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | Tidak | Ditolak untuk produksi; perbandingan selalu kuadratik, tidak skalabel. |
| **Quick Sort (Lomuto, pivot akhir)** | $O(n \log n)$ | $O(n \log n)$ | $O(n^2)$ | $O(n)$ worst | Tidak | Dipakai di **prototipe AKA** agar *worst case* mudah didemonstrasikan; tidak aman untuk produksi. |
| **Quick Sort Teroptimasi / Introsort** | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(\log n)$ | Tidak | **Dipilih untuk produksi** jika stabilitas tidak wajib atau sudah ada *tie-breaker* unik. |
| **Merge Sort / Timsort** | $O(n \log n)$ / $O(n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | Ya | Alternatif kuat jika butuh *stable sort* (mis. default `Array.prototype.sort()` di V8 & `list.sort()` di Python). |

---

## 6. Konsekuensi

### Positif
- Throughput jauh lebih tinggi untuk daftar lowongan berskala ribuan hingga ratusan ribu record.
- Menjaga pemisahan arsitektur melalui **Strategy Pattern**: untuk beralih ke produksi, cukup membuat strategi baru (mis. `IntroSortStrategy` atau `MedianOfThreeQuickSortStrategy`) dan mendaftarkannya di `STRATEGIES` pada [`src/main.js`](src/main.js).
- Mempertahankan nilai edukatif repositori karena *worst case* Quick Sort tetap bisa diamati secara langsung pada UI & grafik benchmark.

### Negatif / Trade-off & Mitigasi
- Quick Sort **tidak stabil** secara alami; dimitigasi dengan *tie-breaker* deterministik (`_sampleUid` pada comparator), atau beralih ke **Merge Sort / Timsort** jika kebutuhan produk mewajibkan stabilitas urutan asli.
- Pada implementasi prototipe saat ini, input terurut berukuran besar (mis. `n ≥ 10.000`) berisiko melampaui batas *call stack* JavaScript dan menjadi sangat lambat; dimitigasi di produksi melalui **Introsort** dan **rekursi ke partisi lebih kecil**.
- Pada pengujian ukuran kecil ($n = 100$), perbedaan waktu dalam milidetik bisa terlihat tipis karena *noise* JIT/runtime; oleh sebab itu evaluasi disandingkan dengan metrik jumlah perbandingan (*comparisons*) yang bersifat deterministik.
