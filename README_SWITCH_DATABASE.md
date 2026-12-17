# Panduan Berganti Database: Lokal (MySQL) & Cloud (TiDB)

Project ini memiliki 2 konfigurasi database yang dapat Anda gunakan kapan saja:

---

## 1. Versi Database Lokal (MySQL) - Aktif Sekarang
- **Host**: `localhost`
- **Port**: `3306`
- **User**: `root`
- **Password**: *(kosong)*
- **Nama Database**: `jadwal_kapal_db`
- **File Konfigurasi**: `.env.local`
- **Branch Git**: `master`

### Cara Mengaktifkan Versi Lokal:
Jalankan di terminal PowerShell:
```powershell
Copy-Item .env.local .env
git checkout master
```
Atau jika file `config/db.js` & `server.js` ingin dipastikan sesuai commit master:
```powershell
git checkout master
git restore config/db.js server.js
Copy-Item .env.local .env
```

---

## 2. Versi TiDB Cloud
- **Host**: `gateway01.ap-southeast-1.prod.aws.tidbcloud.com`
- **Port**: `4000`
- **User**: `yUfxodEQitd6W8n.root`
- **SSL**: Diaktifkan (TLSv1.2, rejectUnauthorized)
- **Nama Database**: `jadwal_kapal_db`
- **File Konfigurasi**: `.env.tidb`
- **Branch Git**: `tidb-cloud`
- **Folder Salinan Cadangan**: `salinan_tidb_backup/`

### Cara Beralih ke Versi TiDB:
Pilihan A (menggunakan Git branch):
```powershell
git checkout tidb-cloud
Copy-Item .env.tidb .env
```

Pilihan B (tanpa ganti branch, cukup salin file dari folder backup):
```powershell
Copy-Item salinan_tidb_backup\config\db.js config\db.js
Copy-Item salinan_tidb_backup\server.js server.js
Copy-Item .env.tidb .env
```
