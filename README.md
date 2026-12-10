# Aplikasi Invoice + Rekap Google Spreadsheet

Web statis untuk membuat invoice A4, mencetaknya ke PDF, dan merekap ke Google Spreadsheet.

## Mulai cepat
1. Klik tombol hijau **Code** > **Download ZIP**, lalu ekstrak.
2. Buka `index.html` di browser (perlu internet).
3. Ganti identitas toko dan hubungkan spreadsheet Anda sendiri (lihat di bawah).

## Menjalankan
- Di komputer: ekstrak ZIP, lalu buka `index.html`.
- Online: unggah folder ini ke hosting statis (Netlify, GitHub Pages, dan sejenisnya).
- Perlu internet (Tailwind CSS, Google Fonts, Google Apps Script).

## Mengganti identitas toko
1. `app.js`, bagian `DEFAULT_BUSINESS`: nama, alamat, WA, Instagram (isi invoice).
2. `index.html`: cari `NAMA TOKO ANDA` (judul dan header) serta tautan Instagram.
3. `logo.png`: ganti dengan logo Anda (nama file tetap).
4. Produk cepat: `index.html`, tombol `quick-item-btn` (`data-name`, `data-price`).
5. Contoh item awal: `app.js`, bagian `items`.

## Menghubungkan spreadsheet
1. Buka aplikasi, klik **Google Sheets**, lalu ikuti langkah pembuatan skrip (tombol **Panduan Setup**).
2. Tempel URL `/exec` milik Anda di menu **Google Sheets**, lalu simpan.

**Jangan tulis URL Apps Script di dalam kode** yang akan dibagikan. Siapa pun yang memegang URL itu
bisa mengirim data ke spreadsheet Anda. URL yang diisi lewat menu hanya tersimpan di browser Anda.

## Data
Riwayat invoice tersimpan di browser (localStorage). Ekspor ke CSV secara berkala sebagai cadangan.

## Lisensi
MIT. Bebas dipakai, diubah, dan dibagikan dengan tetap menyertakan berkas `LICENSE`.
