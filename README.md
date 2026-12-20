# Change Passport — Pertemuan 13: Perubahan Organisasi & Manajemen Stres

Presentasi kelompok interaktif bergaya **3D Hardcover Flip-Book / Passport** di atas meja *green cutting mat* dengan pencahayaan bayangan daun bergerak, dilengkapi asisten suara lokal **Leo AI** (diadaptasi dari ReFourX).

## Cara Menjalankan

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

## Edit Daftar 5 Anggota Kelompok (NIM & Nama)

Buka `src/data/presentationData.ts` dan ubah array `GROUP_MEMBERS`:

```ts
export const GROUP_MEMBERS: GroupMember[] = [
  { nim: '2511120011', nama: 'Bayu Prastiya' },
  { nim: '[NIM Anggota 2]', nama: '[Nama Anggota 2]' },
  ...
];
```

## Shortcut Keyboard Proyektor (Selalu Aktif)

| Tombol | Fungsi |
|---|---|
| `→` / `Space` | Halaman / Spread berikutnya |
| `←` | Halaman / Spread sebelumnya |
| `M` | Toggle **Mode Maximize** (~97% layar + skala teks besar) |
| `1` / `2` | **Focus Reader** halaman Kiri / Kanan penuh |
| `Esc` | Keluar dari Mode Focus Reader |
| `F` | Fullscreen Browser |
| `+` / `-` | Perbesar / Perkecil ukuran huruf instan |
| `L` | Nyalakan / Matikan Mikrofon **Leo AI** |

## Perintah Suara Leo AI (`id-ID`)

- `"Leo buka"` / `"Leo mulai"` — buka sampul paspor
- `"Leo next"` / `"Leo lanjut"` / `"Leo selanjutnya"` — spread berikutnya
- `"Leo prev"` / `"Leo balik"` / `"Leo sebelumnya"` — spread sebelumnya
- `"Leo ke bab 1"` / `"Leo ke kurt lewin"` / `"Leo ke bab 2"` / `"Leo ke bab 3"` / `"Leo ke kesimpulan"` / `"Leo ke halaman [1-7]"`
- `"Leo perbesar"` / `"Leo maximize"` — aktifkan Mode Maximize
- `"Leo fokus kiri"` / `"Leo fokus kanan"` — zoom penuh halaman kiri/kanan
- `"Leo normal"` / `"Leo perkecil"` — kembali ke tampilan normal
- `"Leo buka flap"` / `"Leo tutup flap"` — buka/tutup kartu lipat 3D
- `"Leo tutup"` / `"Leo selesai"` — tutup buku ke kartu penutup
- `"Halo Leo"` / `"Leo sapa audiens"` / `"Leo kenalan"` — Leo menyapa dosen & audiens
