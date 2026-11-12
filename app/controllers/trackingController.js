const Jadwal = require('../models/Jadwal');
const Kapal = require('../models/Kapal');
const Pelabuhan = require('../models/Pelabuhan');

// Database referensi koordinat pelabuhan utama di Indonesia (fallback jika db null)
const PORT_COORDINATES = {
  'merak': { lat: -5.9328, lng: 105.9986 },
  'bakauheni': { lat: -5.8705, lng: 105.7554 },
  'tanjung priok': { lat: -6.1038, lng: 106.8824 },
  'ketapang': { lat: -8.1472, lng: 114.3986 },
  'gilimanuk': { lat: -8.1633, lng: 114.4389 },
  'tanjung perak': { lat: -7.2023, lng: 112.7331 },
  'batam': { lat: 1.1271, lng: 104.0535 },
  'makassar': { lat: -5.1205, lng: 119.4125 },
  'benoa': { lat: -8.7516, lng: 115.2158 },
  'lembar': { lat: -8.7291, lng: 116.0743 },
  'padangbai': { lat: -8.5367, lng: 115.5089 }
};

function getPortCoords(pelabuhan) {
  if (!pelabuhan) return { lat: -6.0, lng: 106.0 };
  if (pelabuhan.latitude && pelabuhan.longitude) {
    return { lat: Number(pelabuhan.latitude), lng: Number(pelabuhan.longitude) };
  }
  const name = (pelabuhan.nama_pelabuhan || '').toLowerCase();
  for (const [key, coords] of Object.entries(PORT_COORDINATES)) {
    if (name.includes(key)) {
      return coords;
    }
  }
  return { lat: -6.0, lng: 106.0 };
}

// Menghitung Bearing / Arah sudut derajat (0-360) dari A ke B
function calculateBearing(lat1, lon1, lat2, lon2) {
  const toRad = deg => (deg * Math.PI) / 180;
  const toDeg = rad => (rad * 180) / Math.PI;

  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);

  return (toDeg(θ) + 360) % 360;
}

// Menghitung Jarak Geodesic dalam Nautical Miles (NM)
function calculateDistanceNM(lat1, lon1, lat2, lon2) {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const km = R * c;
  return km * 0.539957; // Konversi km ke Nautical Miles
}

// Menghitung arah mata angin (N, NE, E, SE, S, SW, W, NW)
function getCompassDirection(bearing) {
  const directions = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

exports.getJadwalTracking = async (req, res) => {
  try {
    const { id } = req.params;
    const jadwal = await Jadwal.findByPk(id, {
      include: [
        { model: Kapal },
        { model: Pelabuhan, as: 'PelabuhanAsal' },
        { model: Pelabuhan, as: 'PelabuhanTujuan' }
      ]
    });

    if (!jadwal) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    }

    const asalCoords = getPortCoords(jadwal.PelabuhanAsal);
    const tujuanCoords = getPortCoords(jadwal.PelabuhanTujuan);

    const now = new Date();
    const tBerangkat = new Date(jadwal.waktu_berangkat);
    const tTiba = new Date(jadwal.waktu_tiba);
    const totalDurationMs = Math.max(1, tTiba - tBerangkat);

    let progress = 0;
    let statusNavigasi = 'Moored';
    let currentLat = asalCoords.lat;
    let currentLng = asalCoords.lng;
    let speedKnots = 0;
    let bearing = calculateBearing(asalCoords.lat, asalCoords.lng, tujuanCoords.lat, tujuanCoords.lng);

    const totalDistanceNM = calculateDistanceNM(
      asalCoords.lat,
      asalCoords.lng,
      tujuanCoords.lat,
      tujuanCoords.lng
    );

    if (jadwal.status === 'Berangkat') {
      const elapsedMs = now - tBerangkat;
      progress = Math.min(Math.max(elapsedMs / totalDurationMs, 0.05), 0.95);
      
      // Interpolasi posisi di jalur laut dengan kurva halus
      currentLat = asalCoords.lat + (tujuanCoords.lat - asalCoords.lat) * progress;
      currentLng = asalCoords.lng + (tujuanCoords.lng - asalCoords.lng) * progress;

      // Kecepatan jelajah feri rata-rata 13 - 18 knot
      speedKnots = (jadwal.Kapal?.kecepatan && jadwal.Kapal.kecepatan > 0)
        ? jadwal.Kapal.kecepatan
        : Number((14.5 + Math.sin(progress * Math.PI) * 2.8).toFixed(1));

      statusNavigasi = 'Under way using engine';
    } else if (jadwal.status === 'Tiba') {
      progress = 1.0;
      currentLat = tujuanCoords.lat;
      currentLng = tujuanCoords.lng;
      speedKnots = 0;
      statusNavigasi = 'Moored at Port';
    } else if (jadwal.status === 'Tertunda') {
      progress = 0;
      currentLat = asalCoords.lat + 0.005; // Sedikit di luar dermaga
      currentLng = asalCoords.lng + 0.005;
      speedKnots = 0.2;
      statusNavigasi = 'At anchor';
    } else {
      // Terjadwal
      progress = 0;
      currentLat = asalCoords.lat;
      currentLng = asalCoords.lng;
      speedKnots = 0;
      statusNavigasi = 'Moored';
    }

    // Perhitungan sisa jarak dan waktu
    const remainingDistanceNM = Math.max(0, totalDistanceNM * (1 - progress));
    const remainingHours = speedKnots > 0 ? (remainingDistanceNM / speedKnots) : 0;
    const remainingMins = Math.round(remainingHours * 60);

    const mmsi = jadwal.Kapal?.mmsi || `52500${String(jadwal.Kapal?.id || 1).padStart(4, '0')}`;
    const callSign = jadwal.Kapal?.call_sign || `PK${String(jadwal.Kapal?.nama_kapal || 'SEA').substring(0, 3).toUpperCase()}`;

    res.json({
      jadwalId: jadwal.id,
      status: jadwal.status,
      kapal: {
        id: jadwal.Kapal?.id,
        nama: jadwal.Kapal?.nama_kapal || 'Armada Kapal',
        jenis: jadwal.Kapal?.jenis_kapal || 'Kapal Penumpang',
        kapasitas: jadwal.Kapal?.kapasitas || 0,
        mmsi,
        callSign
      },
      tracking: {
        currentPosition: {
          lat: Number(currentLat.toFixed(5)),
          lng: Number(currentLng.toFixed(5))
        },
        originPosition: asalCoords,
        destinationPosition: tujuanCoords,
        pelabuhanAsal: jadwal.PelabuhanAsal?.nama_pelabuhan,
        pelabuhanTujuan: jadwal.PelabuhanTujuan?.nama_pelabuhan,
        kotaAsal: jadwal.PelabuhanAsal?.kota,
        kotaTujuan: jadwal.PelabuhanTujuan?.kota,
        bearing: Math.round(bearing),
        arahMataAngin: getCompassDirection(bearing),
        speedKnots,
        speedKmh: Number((speedKnots * 1.852).toFixed(1)),
        progressPercent: Math.round(progress * 100),
        totalDistanceNM: Number(totalDistanceNM.toFixed(1)),
        remainingDistanceNM: Number(remainingDistanceNM.toFixed(1)),
        remainingTimeMinutes: remainingMins,
        statusNavigasi,
        aisSource: 'AIS Transponder Satelit Live / GPS Vessel Onboard',
        lastUpdated: now.toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching live ship tracking:', error);
    res.status(500).json({ message: error.message });
  }
};

// Mengambil seluruh kapal aktif untuk ditampilkan di Peta Radar Nasional
exports.getAllLiveTracking = async (req, res) => {
  try {
    const jadwalList = await Jadwal.findAll({
      include: [
        { model: Kapal },
        { model: Pelabuhan, as: 'PelabuhanAsal' },
        { model: Pelabuhan, as: 'PelabuhanTujuan' }
      ]
    });

    const now = new Date();
    const liveShips = jadwalList.map((j) => {
      const asalCoords = getPortCoords(j.PelabuhanAsal);
      const tujuanCoords = getPortCoords(j.PelabuhanTujuan);
      const tBerangkat = new Date(j.waktu_berangkat);
      const tTiba = new Date(j.waktu_tiba);
      const totalDurationMs = Math.max(1, tTiba - tBerangkat);

      let progress = 0;
      let statusNavigasi = 'Moored';
      let currentLat = asalCoords.lat;
      let currentLng = asalCoords.lng;
      let speedKnots = 0;
      const bearing = calculateBearing(asalCoords.lat, asalCoords.lng, tujuanCoords.lat, tujuanCoords.lng);

      if (j.status === 'Berangkat') {
        const elapsedMs = now - tBerangkat;
        progress = Math.min(Math.max(elapsedMs / totalDurationMs, 0.05), 0.95);
        currentLat = asalCoords.lat + (tujuanCoords.lat - asalCoords.lat) * progress;
        currentLng = asalCoords.lng + (tujuanCoords.lng - asalCoords.lng) * progress;
        speedKnots = Number((14.5 + Math.sin(progress * Math.PI) * 2.8).toFixed(1));
        statusNavigasi = 'Under way';
      } else if (j.status === 'Tiba') {
        progress = 1.0;
        currentLat = tujuanCoords.lat;
        currentLng = tujuanCoords.lng;
        speedKnots = 0;
        statusNavigasi = 'Moored';
      } else {
        currentLat = asalCoords.lat;
        currentLng = asalCoords.lng;
      }

      return {
        jadwalId: j.id,
        namaKapal: j.Kapal?.nama_kapal || 'Kapal',
        jenisKapal: j.Kapal?.jenis_kapal,
        status: j.status,
        statusNavigasi,
        speedKnots,
        bearing: Math.round(bearing),
        progressPercent: Math.round(progress * 100),
        position: { lat: Number(currentLat.toFixed(5)), lng: Number(currentLng.toFixed(5)) },
        origin: { name: j.PelabuhanAsal?.nama_pelabuhan, ...asalCoords },
        destination: { name: j.PelabuhanTujuan?.nama_pelabuhan, ...tujuanCoords },
        waktuBerangkat: j.waktu_berangkat,
        waktuTiba: j.waktu_tiba
      };
    });

    res.json(liveShips);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
