# Pendaftaran mandiri
Rute publik /pendaftaran menggantikan tautan pendaftaran eksternal dan /admin/pengajuan menjadi kotak masuk admin. Data pengajuan dipisahkan dari anggota aktif. Tidak ada otomatisasi persetujuan atau penerbitan KTA. Pengajuan bukan bukti identitas terverifikasi.

Sebelum deployment:
- Terapkan SQL supabase/setup/membership_applications.sql melalui migration Supabase MCP/CLI pada proyek khusus. Jangan terapkan ulang. Bucket privat, RLS, satu pengajuan per akun email; tidak ada SELECT publik, update/delete dari browser.
- Atur Auth email confirmation, URL redirect https://www.gerakanrakyatbms.com/pendaftaran/konfirmasi dan domain preview yang digunakan; magic link PKCE harus dibuka di browser yang sama. Konfigurasi SMTP untuk pendaftar eksternal dan proteksi abuse/rate limit (CAPTCHA jika dipakai, integrasikan token dengan UI sebelum aktivasi). Jangan buka pengajuan sungguhan sebelum konfigurasi tersebut teruji.
- Jalankan TypeScript, build, uji login email, validasi, upload file sintetis, akses admin dan pembatasan akun lain. Tidak mengandalkan data test asli.
- Tetapkan prosedur koreksi/penghapusan, retensi, hak akses petugas, pemberitahuan privasi yang ditinjau organisasi, dan penanganan permintaan calon anggota sebelum mengumpulkan dokumen sungguhan.
- Belum ada antivirus/validasi isi gambar di server, atau workflow persetujuan pemindahan ke tabel anggota aktif. Data hanya dapat diunduh oleh pihak berwenang; pengajuan dan foto tidak dipublikasikan.
