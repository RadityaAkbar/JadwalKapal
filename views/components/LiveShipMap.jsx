import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import L from 'leaflet';
import { 
  Navigation, Compass, Gauge, Clock, Radio, 
  MapPin, RefreshCw, AlertCircle, Ship, Waves
} from 'lucide-react';

export default function LiveShipMap({ jadwalId, initialData }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});

  const [trackingData, setTrackingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Ambil data tracking terbaru dari backend
  const fetchTracking = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const res = await axios.get(`http://localhost:5000/api/tracking/jadwal/${jadwalId}`);
      setTrackingData(res.data);
      setError('');
    } catch (err) {
      console.error('Gagal memuat pelacakan kapal:', err);
      if (!isBackground) setError('Gagal menghubungkan ke satelit AIS pelacakan kapal.');
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  useEffect(() => {
    fetchTracking();
  }, [jadwalId]);

  // Polling pembaruan GPS otomatis setiap 8 detik jika autoRefresh aktif
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchTracking(true);
    }, 8000);
    return () => clearInterval(interval);
  }, [autoRefresh, jadwalId]);

  // Inisialisasi dan pembaruan Peta Leaflet
  useEffect(() => {
    if (!mapContainerRef.current || !trackingData) return;

    const { tracking, kapal } = trackingData;
    const shipPos = [tracking.currentPosition.lat, tracking.currentPosition.lng];
    const originPos = [tracking.originPosition.lat, tracking.originPosition.lng];
    const destPos = [tracking.destinationPosition.lat, tracking.destinationPosition.lng];

    // Inisialisasi peta hanya sekali
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: false
      }).setView(shipPos, 10);

      // Gunakan CartoDB Dark Matter layer untuk tema maritim gelap modern
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd'
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Bersihkan marker dan layer lama
    if (markersRef.current.ship) map.removeLayer(markersRef.current.ship);
    if (markersRef.current.origin) map.removeLayer(markersRef.current.origin);
    if (markersRef.current.dest) map.removeLayer(markersRef.current.dest);
    if (markersRef.current.route) map.removeLayer(markersRef.current.route);

    // 1. Garis Jalur Rute Laut (Polyline)
    const routeLine = L.polyline([originPos, destPos], {
      color: '#0284c7',
      weight: 3,
      opacity: 0.7,
      dashArray: '6, 8'
    }).addTo(map);
    markersRef.current.route = routeLine;

    // 2. Marker Pelabuhan Asal (Hijau)
    const originIcon = L.divIcon({
      className: 'custom-port-marker',
      html: `
        <div style="
          background: #10b981;
          color: white;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #ffffff;
          box-shadow: 0 0 12px rgba(16, 185, 129, 0.8);
          font-weight: bold;
          font-size: 11px;
        ">A</div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const originMarker = L.marker(originPos, { icon: originIcon })
      .bindPopup(`<b>Pelabuhan Asal</b><br/>${tracking.pelabuhanAsal || 'Asal'}<br/><small>${tracking.kotaAsal || ''}</small>`)
      .addTo(map);
    markersRef.current.origin = originMarker;

    // 3. Marker Pelabuhan Tujuan (Biru/Cyan)
    const destIcon = L.divIcon({
      className: 'custom-port-marker',
      html: `
        <div style="
          background: #0ea5e9;
          color: white;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #ffffff;
          box-shadow: 0 0 12px rgba(14, 165, 233, 0.8);
          font-weight: bold;
          font-size: 11px;
        ">B</div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const destMarker = L.marker(destPos, { icon: destIcon })
      .bindPopup(`<b>Pelabuhan Tujuan</b><br/>${tracking.pelabuhanTujuan || 'Tujuan'}<br/><small>${tracking.kotaTujuan || ''}</small>`)
      .addTo(map);
    markersRef.current.dest = destMarker;

    // 4. Marker Kapal Realtime dengan Radar Sonar Pulse & Rotasi Heading
    const shipIcon = L.divIcon({
      className: 'custom-ship-marker',
      html: `
        <div style="position: relative; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center;">
          <!-- Radar Sonar Pulse -->
          <div style="
            position: absolute;
            inset: -4px;
            border-radius: 50%;
            background: rgba(14, 165, 233, 0.35);
            animation: pulseGlow 1.8s infinite;
            pointer-events: none;
          "></div>
          
          <!-- Ship Direction Vessel -->
          <div style="
            width: 36px;
            height: 36px;
            background: #070d18;
            border: 2px solid #38bdf8;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 0 16px rgba(14, 165, 233, 0.7);
            transform: rotate(${tracking.bearing}deg);
            transition: transform 0.8s ease;
          ">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 19 21 12 17 5 21 12 2"></polygon>
            </svg>
          </div>
        </div>
      `,
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });

    const shipMarker = L.marker(shipPos, { icon: shipIcon })
      .bindPopup(`
        <div style="font-family: sans-serif; color: #0f172a; padding: 4px;">
          <b style="font-size: 14px; color: #0369a1;">${kapal.nama}</b><br/>
          <span>Jenis: ${kapal.jenis}</span><br/>
          <span>Kecepatan: <b>${tracking.speedKnots} Knot</b></span><br/>
          <span>Haluan: <b>${tracking.bearing}° (${tracking.arahMataAngin})</b></span><br/>
          <span>Status: <b>${tracking.statusNavigasi}</b></span><br/>
          <small style="color: #64748b;">MMSI: ${kapal.mmsi}</small>
        </div>
      `)
      .addTo(map);

    markersRef.current.ship = shipMarker;

    // Sesuaikan batas peta agar mencakup asal, tujuan, dan posisi kapal
    const bounds = L.latLngBounds([originPos, destPos, shipPos]);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });

  }, [trackingData]);

  // Bersihkan map saat unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  if (loading && !trackingData) {
    return (
      <div style={{
        height: '320px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(7, 13, 24, 0.7)',
        borderRadius: '16px',
        border: '1px solid rgba(56, 189, 248, 0.2)',
        color: '#94a3b8',
        gap: '12px'
      }}>
        <RefreshCw size={28} className="animate-spin" color="#38bdf8" />
        <span style={{ fontSize: '0.9rem' }}>Menghubungkan ke Pemancar AIS & Satelit GPS Kapal...</span>
      </div>
    );
  }

  if (error && !trackingData) {
    return (
      <div style={{
        height: '240px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(239, 68, 68, 0.1)',
        borderRadius: '16px',
        border: '1px solid rgba(239, 68, 68, 0.3)',
        color: '#fca5a5',
        padding: '20px',
        textAlign: 'center',
        gap: '8px'
      }}>
        <AlertCircle size={32} />
        <span style={{ fontWeight: 600 }}>{error}</span>
        <button onClick={() => fetchTracking()} className="btn btn-secondary btn-sm" style={{ marginTop: '8px' }}>
          Coba Sambungkan Ulang
        </button>
      </div>
    );
  }

  const { tracking, kapal } = trackingData;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      {/* Status Bar Telemetri Maritim */}
      <div style={{
        background: 'rgba(11, 22, 38, 0.95)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        borderRadius: '16px',
        padding: '14px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: tracking.speedKnots > 0 ? '#10b981' : '#38bdf8',
            boxShadow: tracking.speedKnots > 0 ? '0 0 10px #10b981' : '0 0 8px #38bdf8'
          }} />
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>{kapal.nama}</span>
              <span style={{ fontSize: '0.72rem', color: '#38bdf8', background: 'rgba(14, 165, 233, 0.15)', padding: '1px 6px', borderRadius: '4px' }}>
                MMSI: {kapal.mmsi}
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
              Status: <strong style={{ color: '#e2e8f0' }}>{tracking.statusNavigasi}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => fetchTracking()}
            className="btn btn-secondary btn-sm"
            style={{ fontSize: '0.78rem', padding: '6px 12px' }}
            title="Perbarui sinyal satelit"
          >
            <RefreshCw size={13} />
            <span>Perbarui Posisi</span>
          </button>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: '#94a3b8', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              style={{ accentColor: '#0284c7' }}
            />
            <span>Auto-Radar (8s)</span>
          </label>
        </div>
      </div>

      {/* Peta Interaktif Leaflet Container */}
      <div style={{
        position: 'relative',
        width: '100%',
        height: '340px',
        borderRadius: '18px',
        overflow: 'hidden',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)'
      }}>
        <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

        {/* Floating Indicator Overlay */}
        <div style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          zIndex: 400,
          background: 'rgba(7, 13, 24, 0.85)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '10px',
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.75rem',
          color: '#cbd5e1'
        }}>
          <Radio size={14} color="#38bdf8" className="animate-spin" />
          <span>Sinyal AIS Terhubung</span>
        </div>
      </div>

      {/* Dashboard Telemetri Kapal Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
        gap: '12px'
      }}>
        {/* Kecepatan */}
        <div style={{
          background: 'rgba(15, 29, 49, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          padding: '12px 14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>
            <Gauge size={14} color="#38bdf8" />
            <span>KECEPATAN</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>
            {tracking.speedKnots} <span style={{ fontSize: '0.8rem', fontWeight: 500, color: '#94a3b8' }}>Knot</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>({tracking.speedKmh} km/jam)</div>
        </div>

        {/* Haluan / Arah */}
        <div style={{
          background: 'rgba(15, 29, 49, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          padding: '12px 14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>
            <Compass size={14} color="#34d399" />
            <span>HALUAN LAUT</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>
            {tracking.bearing}° <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#34d399' }}>{tracking.arahMataAngin}</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Sudut Heading GPS</div>
        </div>

        {/* Sisa Jarak */}
        <div style={{
          background: 'rgba(15, 29, 49, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          padding: '12px 14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>
            <Navigation size={14} color="#818cf8" />
            <span>SISA JARAK</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc', marginTop: '4px' }}>
            {tracking.remainingDistanceNM} <span style={{ fontSize: '0.8rem', fontWeight: 500, color: '#94a3b8' }}>NM</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>dari {tracking.totalDistanceNM} NM</div>
        </div>

        {/* Koordinat GPS */}
        <div style={{
          background: 'rgba(15, 29, 49, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          padding: '12px 14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>
            <MapPin size={14} color="#fbbf24" />
            <span>KOORDINAT GPS</span>
          </div>
          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#f8fafc', marginTop: '6px' }}>
            {tracking.currentPosition.lat}°
          </div>
          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#38bdf8' }}>
            {tracking.currentPosition.lng}°
          </div>
        </div>
      </div>

      {/* Progress Bar Tempuh Pelayaran */}
      <div style={{
        background: 'rgba(15, 29, 49, 0.6)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '12px',
        padding: '14px 18px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '0.8rem' }}>
          <span style={{ color: '#94a3b8', fontWeight: 600 }}>Kemajuan Pelayaran Menuju {tracking.pelabuhanTujuan}</span>
          <span style={{ color: '#38bdf8', fontWeight: 800 }}>{tracking.progressPercent}%</span>
        </div>

        <div style={{ width: '100%', height: '8px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '9999px', overflow: 'hidden' }}>
          <div style={{
            width: `${tracking.progressPercent}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #10b981 0%, #0ea5e9 100%)',
            borderRadius: '9999px',
            transition: 'width 0.8s ease'
          }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', fontSize: '0.74rem', color: '#64748b' }}>
          <span>{tracking.pelabuhanAsal}</span>
          <span>{tracking.remainingTimeMinutes > 0 ? `Est. ${tracking.remainingTimeMinutes} menit lagi` : 'Sudah Bersandar'}</span>
          <span>{tracking.pelabuhanTujuan}</span>
        </div>
      </div>
    </div>
  );
}
