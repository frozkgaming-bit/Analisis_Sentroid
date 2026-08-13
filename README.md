# Dashboard Analisis Jarak Sentroid

Aplikasi web interaktif untuk menganalisis pergeseran koordinat titik dari data Before-After menggunakan Excel.

## 📋 Deskripsi

Aplikasi ini memungkinkan Anda untuk:
- ✅ Upload file Excel (.xlsx atau .xls)
- ✅ Memproses data koordinat Before-After secara otomatis
- ✅ Menghitung jarak dan arah pergeseran setiap titik
- ✅ Menganalisis distribusi pergeseran
- ✅ Menampilkan visualisasi dalam bentuk charts dan tabel
- ✅ Melihat insights dan statistik detail

## 🚀 Cara Menggunakan

### 1. **Persiapan**
   - Pastikan Anda memiliki file Excel dengan data koordinat Before-After
   - File harus memiliki kolom: `FID`, `X Before`, `Y Before`, `X After`, `Y After`

### 2. **Membuka Aplikasi**
   - Buka file `index.html` di browser web (Chrome, Firefox, Safari, Edge)
   - Double-click file atau drag ke browser

### 3. **Upload File**
   - Klik area upload atau drag-drop file Excel
   - Sistem akan otomatis memvalidasi format file
   - Hanya file `.xlsx` dan `.xls` yang diizinkan

### 4. **Proses Otomatis**
   - File akan diproses secara otomatis
   - Sistem menghitung:
     - Jarak pergeseran (Euclidean distance)
     - Arah pergeseran (bearing/azimuth)
     - Kuadran pergeseran (NE, NW, SE, SW)
     - Statistik lengkap (mean, median, percentiles, dll)

### 5. **Lihat Hasil**
   - Dashboard akan menampilkan:
     - Metric cards dengan statistik utama
     - Charts (histogram, compass rose, percentile)
     - Tabel analisis per kuadran
     - Statistik detail pergeseran
     - Tabel data titik (50 pertama)

## 📁 Struktur File

```
project/
├── index.html          # File HTML utama
├── style.css           # Styling aplikasi
├── script.js           # Logika JavaScript
└── README.md           # File ini
```

## 📊 Format Data Excel yang Diharapkan

### Struktur Minimum:
```
| FID | X Before | Y Before | X After | Y After |
|-----|----------|----------|---------|---------|
| 0   | 314622.8 | 741278.5 | 314655  | 741431  |
| 1   | 314571.5 | 741338.9 | 314643  | 741418  |
| ... | ...      | ...      | ...     | ...     |
```

### Catatan:
- Kolom dapat dalam urutan apapun
- Nama kolom tidak case-sensitive (X before = x_before = X_Before)
- Data numerik harus valid (tidak boleh text atau kosong)

## 🎯 Fitur Utama

### 1. **Metric Cards**
Menampilkan statistik ringkas:
- Jumlah titik yang dianalisis
- Rata-rata, median, min, max jarak pergeseran
- Standar deviasi

### 2. **Histogram Distribusi**
Visualisasi sebaran pergeseran dalam 6 bin

### 3. **Compass Rose**
Diagram mawar angin menunjukkan arah pergeseran dalam 8 kompas (N, NE, E, SE, S, SW, W, NW)

### 4. **Percentile Chart**
Kurva distribusi persentil (10%, 25%, 50%, 75%, 90%)

### 5. **Analisis Kuadran**
Breakdown pergeseran berdasarkan kuadran:
- **NE (X+, Y+)**: Timur Laut
- **NW (X-, Y+)**: Barat Laut
- **SE (X+, Y-)**: Tenggara
- **SW (X-, Y-)**: Barat Daya

### 6. **Tabel Statistik**
Detail statistik: mean, median, percentiles, min, max

### 7. **Arah Pergeseran**
Tabel jumlah dan persentase titik per arah kompas

### 8. **Data Table**
Detail setiap titik (50 pertama) dengan FID, koordinat, jarak, arah

## 🔧 Teknologi yang Digunakan

- **HTML5**: Struktur halaman
- **CSS3**: Styling modern dan responsive
- **JavaScript (Vanilla)**: Logika aplikasi tanpa framework
- **Chart.js**: Visualisasi data
- **SheetJS (XLSX)**: Membaca file Excel

## 📱 Responsive Design

Aplikasi dapat diakses di:
- ✅ Desktop (1920px ke atas)
- ✅ Tablet (768px - 1200px)
- ✅ Mobile (< 768px)

## 🔒 Keamanan & Privacy

- ✅ **Tidak ada data yang dikirim ke server** - semua proses terjadi di browser
- ✅ **Tidak ada login atau tracking** - aplikasi 100% lokal
- ✅ **File hanya dibaca di memory** - tidak disimpan

## 💡 Contoh Workflow

### 1. User Input
```
User drag-drop file Excel → Aplikasi terima file
```

### 2. Data Processing
```
File dibaca (SheetJS) → Validasi kolom → Hitung metrik → Generate statistik
```

### 3. Tampilkan UI
```
Generate metric cards → Generate charts → Generate tabel → Show dashboard
```

## 🐛 Troubleshooting

### Masalah: "Format file tidak valid"
- **Solusi**: Pastikan file berekstensi `.xlsx` atau `.xls`
- Coba save ulang file di Excel

### Masalah: "Tidak dapat menemukan data"
- **Solusi**: Pastikan nama kolom benar (X Before, Y Before, X After, Y After)
- Periksakan kolom tidak ada yang kosong

### Masalah: Charts tidak muncul
- **Solusi**: Reload browser (F5)
- Pastikan JavaScript tidak diblokir di browser

### Masalah: Data tidak lengkap
- **Solusi**: Pastikan tidak ada baris dengan data numerik yang kosong
- Hapus header/footer yang tidak perlu

## 📈 Interpretasi Hasil

### Jarak Pergeseran
- **Mean = median**: Distribusi normal
- **Mean > median**: Outlier tinggi (beberapa titik bergeser jauh)
- **Std Dev tinggi**: Variabilitas pergeseran besar

### Arah Pergeseran
- Lihat compass rose untuk pola pergeseran dominan
- Jika ada satu arah >30%, ada pola sistematis

### Kuadran
- Jika mayoritas di NE/SW: Pergeseran diagonal
- Jika mayoritas di NW/SE: Pergeseran lawan diagonal
- Distribusi merata: Pergeseran random

## 📞 Support

Jika ada pertanyaan atau masalah:
1. Periksa README ini
2. Cek file Excel format-nya
3. Coba browser lain
4. Bersihkan cache browser (Ctrl+Shift+Delete)

## 📄 Lisensi

Aplikasi ini bebas digunakan untuk keperluan apapun.

## 👨‍💻 Dibuat dengan

Dibuat menggunakan HTML5, CSS3, dan JavaScript vanilla dengan library Chart.js dan SheetJS.

---

**Versi**: 1.0  
**Update**: 13 Agustus 2024