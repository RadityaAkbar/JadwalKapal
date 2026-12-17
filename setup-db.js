const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createDatabase() {
  try {
    console.log("Menghubungkan ke MySQL...");
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
    });
    
    const dbName = process.env.DB_NAME || 'jadwal_kapal_db';
    console.log(`Membuat database '${dbName}' jika belum ada...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    console.log("Database siap!");
    await connection.end();
    
    console.log("Melakukan sinkronisasi tabel via Sequelize...");
    const sequelize = require('./config/db');
    const Admin = require('./app/models/Admin');
    const Kapal = require('./app/models/Kapal');
    const Pelabuhan = require('./app/models/Pelabuhan');
    const Jadwal = require('./app/models/Jadwal');
    
    await sequelize.sync({ alter: true });
    console.log("Tabel berhasil disinkronisasi!");

    // 1. Seed Admin Default
    const existingAdmin = await Admin.findOne({ where: { username: 'admin' } });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await Admin.create({
        username: 'admin',
        password: hashedPassword,
        nama: 'Administrator Pelabuhan PELNI',
        role: 'admin'
      });
      console.log("-> Admin default dibuat (user: admin, pass: admin123)");
    } else {
      console.log("-> Admin default sudah ada.");
    }

    // 2. Seed Pelabuhan Nusantara Lengkap
    console.log("-> Melakukan sinkronisasi data Pelabuhan...");
    const pelabuhanData = [
      { nama_pelabuhan: 'Pelabuhan Tanjung Priok', kota: 'Jakarta Utara', latitude: -6.1038, longitude: 106.8824 },
      { nama_pelabuhan: 'Pelabuhan Tanjung Perak', kota: 'Surabaya, Jatim', latitude: -7.1982, longitude: 112.7329 },
      { nama_pelabuhan: 'Pelabuhan Makassar (Soekarno-Hatta)', kota: 'Makassar, Sulsel', latitude: -5.1228, longitude: 119.4101 },
      { nama_pelabuhan: 'Pelabuhan Benoa', kota: 'Denpasar, Bali', latitude: -8.7492, longitude: 115.2155 },
      { nama_pelabuhan: 'Pelabuhan Masalembo', kota: 'Kep. Masalembo, Jatim', latitude: -5.5492, longitude: 114.4428 },
      { nama_pelabuhan: 'Pelabuhan Kumai', kota: 'Kotawaringin Barat, Kalteng', latitude: -2.7326, longitude: 111.7288 },
      { nama_pelabuhan: 'Pelabuhan Batulicin', kota: 'Tanah Bumbu, Kalsel', latitude: -3.4542, longitude: 116.0028 },
      { nama_pelabuhan: 'Pelabuhan Pontianak (Dwikora)', kota: 'Pontianak, Kalbar', latitude: -0.0242, longitude: 109.3364 },
      { nama_pelabuhan: 'Pelabuhan Lembar', kota: 'Lombok Barat, NTB', latitude: -8.7292, longitude: 116.0711 },
      { nama_pelabuhan: 'Pelabuhan Balikpapan (Semayang)', kota: 'Balikpapan, Kaltim', latitude: -1.2789, longitude: 116.8189 },
      { nama_pelabuhan: 'Pelabuhan Ambon (Yos Sudarso)', kota: 'Ambon, Maluku', latitude: -3.6961, longitude: 128.1814 },
      { nama_pelabuhan: 'Pelabuhan Bau-Bau (Murhum)', kota: 'Bau-Bau, Sultra', latitude: -5.4628, longitude: 122.5978 },
      { nama_pelabuhan: 'Pelabuhan Bitung', kota: 'Bitung, Sulut', latitude: 1.4428, longitude: 125.1889 },
      { nama_pelabuhan: 'Pelabuhan Sorong', kota: 'Sorong, Papua Barat Daya', latitude: -0.8789, longitude: 131.2522 },
      { nama_pelabuhan: 'Pelabuhan Jayapura', kota: 'Jayapura, Papua', latitude: -2.5361, longitude: 140.7061 },
      { nama_pelabuhan: 'Pelabuhan Semarang (Tanjung Emas)', kota: 'Semarang, Jateng', latitude: -6.9539, longitude: 110.4244 },
      { nama_pelabuhan: 'Pelabuhan Bima', kota: 'Bima, NTB', latitude: -8.4556, longitude: 118.7189 },
      { nama_pelabuhan: 'Pelabuhan Kupang (Tenau)', kota: 'Kupang, NTT', latitude: -10.1856, longitude: 123.5389 },
      { nama_pelabuhan: 'Pelabuhan Parepare (Nusantara)', kota: 'Parepare, Sulsel', latitude: -4.0156, longitude: 119.6239 },
      { nama_pelabuhan: 'Pelabuhan Bontang (Loktuan)', kota: 'Bontang, Kaltim', latitude: 0.1756, longitude: 117.4922 },
      { nama_pelabuhan: 'Pelabuhan Merak', kota: 'Cilegon, Banten', latitude: -5.9328, longitude: 105.9986 },
      { nama_pelabuhan: 'Pelabuhan Bakauheni', kota: 'Lampung Selatan', latitude: -5.8705, longitude: 105.7554 }
    ];

    const portMap = {};
    for (const p of pelabuhanData) {
      let port = await Pelabuhan.findOne({ where: { nama_pelabuhan: p.nama_pelabuhan } });
      if (!port) {
        port = await Pelabuhan.create(p);
      } else {
        await port.update(p);
      }
      portMap[p.nama_pelabuhan] = port;
    }
    console.log(`-> Berhasil menyinkronkan ${Object.keys(portMap).length} Pelabuhan.`);

    // 3. Seed Armada Kapal PELNI Sesuai Papan Master
    console.log("-> Melakukan sinkronisasi armada Kapal PELNI...");
    const kapalData = [
      { nama_kapal: 'KM AWU', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 2000, tracking_url: 'https://www.vesselfinder.com/vessels?name=AWU' },
      { nama_kapal: 'KM NGGAPULU', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 2130, tracking_url: 'https://www.vesselfinder.com/vessels?name=NGGAPULU' },
      { nama_kapal: 'KM SABUK NUSANTARA 92', jenis_kapal: 'Kapal Perintis Tol Laut', kapasitas: 500, tracking_url: 'https://www.vesselfinder.com/vessels?name=SABUK+NUSANTARA+92' },
      { nama_kapal: 'KM KELIMUTU', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 1000, tracking_url: 'https://www.vesselfinder.com/vessels?name=KELIMUTU' },
      { nama_kapal: 'KM CIREMAI', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 1973, tracking_url: 'https://www.vesselfinder.com/vessels?name=CIREMAI' },
      { nama_kapal: 'KM BUKIT RAYA', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 970, tracking_url: 'https://www.vesselfinder.com/vessels?name=BUKIT+RAYA' },
      { nama_kapal: 'KM EGON', jenis_kapal: 'Ro-Ro Eksekutif Pelni', kapasitas: 520, tracking_url: 'https://www.vesselfinder.com/vessels?name=EGON' },
      { nama_kapal: 'KM GUNUNG DEMPO', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 1583, tracking_url: 'https://www.vesselfinder.com/vessels?name=GUNUNG+DEMPO' },
      { nama_kapal: 'KM DOBONSOLO', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 1974, tracking_url: 'https://www.vesselfinder.com/vessels?name=DOBONSOLO' },
      { nama_kapal: 'KM SINABUNG', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 1906, tracking_url: 'https://www.vesselfinder.com/vessels?name=SINABUNG' },
      { nama_kapal: 'KM LABOBAR', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 3084, tracking_url: 'https://www.vesselfinder.com/vessels?name=LABOBAR' },
      { nama_kapal: 'KM DOROLONDA', jenis_kapal: 'Kapal Penumpang Pelni', kapasitas: 2130, tracking_url: 'https://www.vesselfinder.com/vessels?name=DOROLONDA' }
    ];

    const shipMap = {};
    for (const k of kapalData) {
      let ship = await Kapal.findOne({ where: { nama_kapal: k.nama_kapal } });
      if (!ship) {
        ship = await Kapal.create(k);
      } else {
        await ship.update(k);
      }
      shipMap[k.nama_kapal] = ship;
    }
    console.log(`-> Berhasil menyinkronkan ${Object.keys(shipMap).length} Armada Kapal PELNI.`);

    // 4. Sinkronisasi Data Jadwal Keseluruhan (24 Jadwal Pelayaran Master)
    console.log("-> Mengosongkan jadwal lama dan mengisi 24 jadwal operasional keseluruhan...");
    await Jadwal.destroy({ where: {}, truncate: false });

    const year = 2026;
    const month = 10; // November (0-indexed: 10 = Nov)

    const masterScheduleSeed = [
      {
        kapal: 'KM AWU',
        voy: '20',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: null,
        tujuan: 'Pelabuhan Kupang (Tenau)',
        rute_tujuan: 'BENOA - BIMA - WAINGAPU - ENDE - KUPANG - KALABAHI',
        tgl_berangkat: 1, jam_berangkat: '01:00',
        tgl_tiba: 1, jam_tiba: '00:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM NGGAPULU',
        voy: '21',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'PRIOK',
        tujuan: 'Pelabuhan Bitung',
        rute_tujuan: 'MAKASSAR - BAU-BAU - NAMLEA - AMBON - TERNATE - BITUNG',
        tgl_berangkat: 1, jam_berangkat: '08:00',
        tgl_tiba: 1, jam_tiba: '04:00',
        status: 'Berangkat'
      },
      {
        kapal: 'KM SABUK NUSANTARA 92',
        voy: '37',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'MASALEMBO',
        tujuan: 'Pelabuhan Tanjung Perak',
        rute_tujuan: 'MASALEMBO - SURABAYA (DOCKING)',
        tgl_berangkat: 1, jam_berangkat: '14:00',
        tgl_tiba: 1, jam_tiba: '11:00',
        status: 'Tiba'
      },
      {
        kapal: 'KM KELIMUTU',
        voy: '21',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'KUMAI',
        tujuan: 'Pelabuhan Batulicin',
        rute_tujuan: 'BATULICIN',
        tgl_berangkat: 3, jam_berangkat: '05:00',
        tgl_tiba: 3, jam_tiba: '02:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM CIREMAI',
        voy: '20',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'PRIOK',
        tujuan: 'Pelabuhan Jayapura',
        rute_tujuan: 'MAKASSAR - BAU-BAU - AMBON - SORONG - SERUI - JAYAPURA',
        tgl_berangkat: 3, jam_berangkat: '08:00',
        tgl_tiba: 3, jam_tiba: '05:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM SABUK NUSANTARA 92',
        voy: '38',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: null,
        tujuan: 'Pelabuhan Masalembo',
        rute_tujuan: 'MASALEMBO - KERAMAIAN',
        tgl_berangkat: 3, jam_berangkat: '14:00',
        tgl_tiba: 3, jam_tiba: '11:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM BUKIT RAYA',
        voy: '22',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'PONTIANAK',
        tujuan: 'Pelabuhan Tanjung Priok',
        rute_tujuan: 'PONTIANAK - SERASAN - MIDAI - NATUNA - TAREMPA - LETUNG - KIJANG - BLINYU - PRIOK',
        tgl_berangkat: 4, jam_berangkat: '17:00',
        tgl_tiba: 4, jam_tiba: '13:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM EGON',
        voy: '19',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'LEMBAR',
        tujuan: 'Pelabuhan Batulicin',
        rute_tujuan: 'LEMBAR - BATULICIN',
        tgl_berangkat: 4, jam_berangkat: '23:00',
        tgl_tiba: 4, jam_tiba: '21:00',
        status: 'Tiba'
      },
      {
        kapal: 'KM EGON',
        voy: '19',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'BATULICIN',
        tujuan: 'Pelabuhan Bontang (Loktuan)',
        rute_tujuan: 'BATULICIN - PARE PARE - BONTANG',
        tgl_berangkat: 5, jam_berangkat: '06:00',
        tgl_tiba: 5, jam_tiba: '04:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM GUNUNG DEMPO',
        voy: '19',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'MAKASSAR',
        tujuan: 'Pelabuhan Tanjung Priok',
        rute_tujuan: 'MAKASSAR - SURABAYA - TANJUNG PRIOK',
        tgl_berangkat: 5, jam_berangkat: '11:00',
        tgl_tiba: 5, jam_tiba: '09:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM KELIMUTU',
        voy: '21',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'BATULICIN',
        tujuan: 'Pelabuhan Semarang (Tanjung Emas)',
        rute_tujuan: 'KUMAI - SEMARANG',
        tgl_berangkat: 5, jam_berangkat: '22:00',
        tgl_tiba: 5, jam_tiba: '19:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM DOBONSOLO',
        voy: '18',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'MAKASSAR',
        tujuan: 'Pelabuhan Tanjung Priok',
        rute_tujuan: 'MAKASSAR - SURABAYA - TANJUNG PRIOK',
        tgl_berangkat: 7, jam_berangkat: '03:00',
        tgl_tiba: 7, jam_tiba: '01:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM SINABUNG',
        voy: '19',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'MAKASSAR',
        tujuan: 'Pelabuhan Jayapura',
        rute_tujuan: 'MAKASSAR - BAU-BAU - BANGGAI - BITUNG - TERNATE - BACAN - SORONG - MANOKWARI - BIAK - JAYAPURA',
        tgl_berangkat: 7, jam_berangkat: '19:00',
        tgl_tiba: 7, jam_tiba: '11:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM SABUK NUSANTARA 92',
        voy: '38',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'MASALEMBO',
        tujuan: 'Pelabuhan Tanjung Perak',
        rute_tujuan: 'MASALEMBO - SURABAYA (DOCKING / DERMAGA)',
        tgl_berangkat: 8, jam_berangkat: '16:00',
        tgl_tiba: 8, jam_tiba: '11:00',
        status: 'Tiba'
      },
      {
        kapal: 'KM GUNUNG DEMPO',
        voy: '20',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'PRIOK',
        tujuan: 'Pelabuhan Jayapura',
        rute_tujuan: 'MAKASSAR - SORONG - MANOKWARI - WASIOR - NABIRE - JAYAPURA',
        tgl_berangkat: 8, jam_berangkat: '09:00',
        tgl_tiba: 8, jam_tiba: '05:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM DOBONSOLO',
        voy: '20',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'PRIOK',
        tujuan: 'Pelabuhan Jayapura',
        rute_tujuan: 'MAKASSAR - BAU-BAU - SORONG - MANOKWARI - BIAK - JAYAPURA',
        tgl_berangkat: 10, jam_berangkat: '09:00',
        tgl_tiba: 10, jam_tiba: '05:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM SABUK NUSANTARA 92',
        voy: '39',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: null,
        tujuan: 'Pelabuhan Masalembo',
        rute_tujuan: 'MASALEMBO - KERAMAIAN',
        tgl_berangkat: 10, jam_berangkat: '14:00',
        tgl_tiba: 10, jam_tiba: '10:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM LABOBAR',
        voy: '20',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'MAKASSAR',
        tujuan: 'Pelabuhan Tanjung Priok',
        rute_tujuan: 'MAKASSAR - SURABAYA - TANJUNG PRIOK',
        tgl_berangkat: 10, jam_berangkat: '18:00',
        tgl_tiba: 10, jam_tiba: '15:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM AWU',
        voy: '20',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'BENOA',
        tujuan: 'Pelabuhan Kumai',
        rute_tujuan: 'BENOA - SURABAYA - KUMAI',
        tgl_berangkat: 10, jam_berangkat: '19:00',
        tgl_tiba: 10, jam_tiba: '16:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM NGGAPULU',
        voy: '21',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'MAKASSAR',
        tujuan: 'Pelabuhan Tanjung Priok',
        rute_tujuan: 'MAKASSAR - SURABAYA - TANJUNG PRIOK',
        tgl_berangkat: 11, jam_berangkat: '14:00',
        tgl_tiba: 11, jam_tiba: '12:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM DOROLONDA',
        voy: '21',
        call_number: '2',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'BALIKPAPAN',
        tujuan: 'Pelabuhan Tanjung Priok',
        rute_tujuan: 'BALIKPAPAN - SURABAYA - TANJUNG PRIOK',
        tgl_berangkat: 12, jam_berangkat: '06:00',
        tgl_tiba: 12, jam_tiba: '04:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM LABOBAR',
        voy: '21',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'PRIOK',
        tujuan: 'Pelabuhan Sorong',
        rute_tujuan: 'MAKASSAR - BAU-BAU - AMBON - BANDA - TUAL - DOBO - KAIMANA - FAK-FAK',
        tgl_berangkat: 13, jam_berangkat: '19:00',
        tgl_tiba: 13, jam_tiba: '15:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM NGGAPULU',
        voy: '22',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'PRIOK',
        tujuan: 'Pelabuhan Bitung',
        rute_tujuan: 'MAKASSAR - BAU-BAU - NAMLEA - AMBON - TERNATE - BITUNG',
        tgl_berangkat: 14, jam_berangkat: '05:00',
        tgl_tiba: 14, jam_tiba: '01:00',
        status: 'Terjadwal'
      },
      {
        kapal: 'KM DOROLONDA',
        voy: '22',
        call_number: '1',
        asal: 'Pelabuhan Tanjung Perak',
        tiba_dari: 'PRIOK',
        tujuan: 'Pelabuhan Jayapura',
        rute_tujuan: 'MAKASSAR - BAU-BAU - NAMLEA - AMBON - SORONG - MANOKWARI - NABIRE - WAREN - JAYAPURA',
        tgl_berangkat: 14, jam_berangkat: '19:00',
        tgl_tiba: 14, jam_tiba: '11:00',
        status: 'Terjadwal'
      }
    ];

    for (const item of masterScheduleSeed) {
      const ship = shipMap[item.kapal];
      const pAsal = portMap[item.asal];
      const pTujuan = portMap[item.tujuan];

      if (!ship || !pAsal || !pTujuan) {
        console.warn(`Peringatan: Relasi tidak ditemukan untuk ${item.kapal} (${item.asal} -> ${item.tujuan})`);
        continue;
      }

      const [bHour, bMin] = item.jam_berangkat.split(':').map(Number);
      const [tHour, tMin] = item.jam_tiba.split(':').map(Number);

      const tBerangkat = new Date(year, month, item.tgl_berangkat, bHour, bMin);
      const tTiba = new Date(year, month, item.tgl_tiba, tHour, tMin);

      await Jadwal.create({
        kapal_id: ship.id,
        pelabuhan_asal_id: pAsal.id,
        pelabuhan_tujuan_id: pTujuan.id,
        waktu_berangkat: tBerangkat,
        waktu_tiba: tTiba,
        voy: item.voy,
        call_number: item.call_number,
        rute_tujuan: item.rute_tujuan,
        tiba_dari: item.tiba_dari || null,
        status: item.status
      });
    }

    console.log(`-> Berhasil menyimpan ${masterScheduleSeed.length} jadwal pelayaran ke MySQL!`);
    console.log("SINKRONISASI DATABASE SELESAI DENGAN SUKSES! ✨");
    process.exit(0);
  } catch (error) {
    console.error("Gagal sinkronisasi database:", error);
    process.exit(1);
  }
}

createDatabase();
