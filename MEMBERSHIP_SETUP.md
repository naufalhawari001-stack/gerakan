# Modul administrasi anggota

Route privat `/admin/anggota`. Modul ini menggunakan Supabase Auth (email/password) terpisah dari NextAuth komentar yang sudah ada. Tidak mengubah halaman publik, Sanity, atau alur komentar. Jangan memakai NIK/foto asli sebelum konfigurasi serta uji akses selesai.

## Konfigurasi

1. Pastikan `NEXT_PUBLIC_MEMBERSHIP_SUPABASE_URL` dan `NEXT_PUBLIC_MEMBERSHIP_SUPABASE_ANON_KEY` mengarah ke proyek Supabase yang dimaksud. Key anon/publishable memang ditujukan untuk klien; jangan pernah memasukkan service-role key di browser atau Git. Pertahankan variabel NextAuth, Sanity, serta `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` lama untuk fitur komentar. Jangan mengganti variabel database lama. Variabel membership mengarah ke proyek terpisah `gerakan-rakyat`.
2. Backup database produksi. Jalankan migration `supabase/migrations/202612160001_membership.sql` pada proyek staging terlebih dahulu dengan Supabase CLI atau SQL Editor. Pastikan semua tabel, fungsi, trigger, kebijakan RLS dan bucket berhasil dibuat. Migration mengasumsikan tabel baru dan schema storage Supabase; jangan menerapkannya dua kali. Periksa kebijakan storage lain pada proyek.
3. Impor referensi resmi kode kecamatan enam digit (tanpa titik), dengan kolom `code,province_name,regency_name,district_name` ke `membership_districts`. Pastikan kode unik dan sesuai referensi NIK yang organisasi gunakan. Jangan mengimpor data orang ke tabel referensi. Sistem tidak memvalidasi keaslian identitas ke Dukcapil dan kode NIK lama mungkin berbeda. Tidak ada data dummy ataupun target rekaan. Referensi awal 27 kecamatan Kabupaten Banyumas tersedia di `supabase/seeds/banyumas_districts.sql` dan telah diimpor ke proyek khusus `gerakan-rakyat`. Seed ini idempoten, bukan referensi nasional. Tambahkan wilayah resmi lainnya jika cakupan penggunaan diperluas.
4. Buat pengguna admin via Supabase Dashboard > Authentication > Users (email/password, sesuai aturan organisasi); ambil UUID-nya. Di SQL Editor sebagai pengelola database, tambahkan hak akses. Contoh parameter (ganti UUID dan kode sesuai tugas, jangan pakai UUID palsu):

```sql
insert into public.membership_admins(user_id, scope_prefix)
values ('<UUID admin Supabase>', '<kode wilayah 2, 4, atau 6 digit>');
```

Gunakan `NULL` sebagai scope hanya untuk admin pusat yang benar-benar berwenang mengakses seluruh wilayah. Jangan memberikan akses tersebut secara otomatis. Admin tanpa baris `membership_admins` ditolak. Hapus baris akses saat petugas tidak lagi berwenang. Tinjau kebijakan pendaftaran akun Supabase yang sudah berjalan sebelum mengubah pengaturan Auth.
5. Deploy branch ke preview Vercel, buka `/admin/anggota`, uji dengan data sintetis. Uji user biasa dan admin dua lingkup berbeda: tidak ada akses ke data anggota, foto, atau unggahan di luar kewenangan; cek NIK duplikat, tanggal kelahiran tidak valid, consent, pencocokan wilayah, simpan tanpa foto, unggah susulan. Pastikan bucket `membership-documents` tetap privat dan tidak memiliki URL publik. Jangan mengunggah KTP sungguhan ke preview.
6. Setelah verifikasi dan review, merge ke main serta jalankan migration pada produksi secara terkontrol. Migration `membership_schema` (versi server `20261216025632`) sudah diterapkan pada proyek Supabase khusus `gerakan-rakyat`; verifikasi staging/preview dan konfigurasi Vercel masih diperlukan sebelum penggunaan produksi. Jangan mengulang migration pada proyek tersebut.

## Yang tersedia

- Form identitas, domisili kondisional, wilayah DPC bertingkat dari tabel resmi yang diimpor, pencocokan awalan NIK; NIK tidak digunakan untuk mengklaim identitas telah diverifikasi.
- NIK unik di database; precheck hanya terhadap data yang boleh dilihat admin. Duplikat di luar wilayah tetap ditolak constraint tanpa membuka detail anggota tersebut.
- Penyimpanan database, dokumentasi privat (JPG/PNG/WebP maksimum 5 MB per foto, batas ukuran dan tipe di bucket + UI; belum ada pemeriksaan malware/kompresi), unggah susulan jika foto gagal, daftar anggota 25 per halaman dengan NIK disamarkan saat ditampilkan.
- RLS berdasarkan scope, audit pencatatan perubahan row, konfirmasi persetujuan. Jangan menyimpan data yang tidak diperlukan; atur kebijakan retensi serta prosedur koreksi/penghapusan sebelum penggunaan nyata. Audit log tidak menyimpan NIK atau foto.
- Unggahan bersifat tambahan setelah penyimpanan identitas; foto gagal tidak menyebabkan pendaftaran ulang. Belum mendukung penggantian/penghapusan dokumen.

## Pengujian lokal

`npm ci`, `npx tsc --noEmit`, `node --test tests/membership-validation.test.mjs`, `npm run build` dengan konfigurasi proyek yang benar. Pengujian RLS dan upload terhadap Supabase staging tetap wajib.

Untuk mengulang simulasi PostgreSQL lokal (tanpa kredensial atau akses jaringan ke Supabase), jalankan `npm install --no-save --package-lock=false @electric-sql/pglite@0.6.3`, lalu `node tests/membership-rls.local.mjs`. Skrip menggunakan database in-memory, pengguna dan wilayah sintetis, serta tiruan minimal fungsi Auth/Storage; menguji pembatasan wilayah, penolakan non-admin/anonim, constraint, audit, dan akses dokumen. Ini bukan pengganti uji Supabase staging.

## Tahap berikutnya

Setelah dasar di-review: edit/penghapusan terkontrol dan kebijakan retensi, validasi isi file/kompresi, target resmi Excel per kabupaten/kota dan perhitungan kontribusi kecamatan, pencarian/filter, impor/ekspor terbatas dengan audit, dashboard agregat. Jangan tampilkan target atau progres bila target belum diimpor. Jangan mengekspos data pribadi kepada halaman publik.
