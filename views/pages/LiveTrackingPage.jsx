import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import L from 'leaflet';
import { 
  Ship, Radio, RefreshCw, Compass, Gauge, 
  MapPin, Clock, ArrowRight, Sparkles, AlertCircle, Eye
} from 'lucide-react';
import DetailJadwalModal from '../components/DetailJadwalModal';

export default function LiveTrackingPage() {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});

  const [ships, setShips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedShipId, setSelectedShipId] = useState(null);
  const [selectedJadwalDetail, setSelectedJadwalDetail] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'BERANGKAT' | 'BERSANDAR'

  const fetchLiveShips = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const res = await axios.get('http://localhost:5000/api/tracking/live');
      setShips(res.data);
    } catch (err) {
      console.error('Gagal memuat radar kapal:', err);
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveShips();
  }, []);

  // Polling radar kapal setiap 10 detik
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchLiveShips(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  // Inisialisasi peta perairan Indonesia
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Fokus awal perairan Indonesia (Selat Sunda / Jawa / Bali)
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: false
      }).setView([-6.0, 107.0], 7);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 18,
        subdomains: 'abcd'
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Bersihkan marker lama
    Object.values(markersRef.current).forEach(layer => map.removeLayer(layer));
    markersRef.current = {};

    // Render setiap kapal ke peta
    ships.forEach(ship => {
      const shipPos = [ship.position.lat, ship.position.lng];
      const isSailing = ship.status === 'Berangkat';

      // Rute polyline tipis
      const routeLine = L.polyline([[ship.origin.lat, ship.origin.lng], [ship.destination.lat, ship.destination.lng]], {
        color: isSailing ? '#0284c7' : '#334155',
        weight: 2,
        opacity: isSailing ? 0.6 : 0.25,
        dashArray: '4, 6'
      }).addTo(map);
      markersRef.current[`route_${ship.jadwalId}`] = routeLine;

      // Marker Kapal
      const shipIcon = L.divIcon({
        className: 'custom-radar-ship',
        html: `
          <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
            ${isSailing ? `
              <div style="
                position: absolute;
                inset: -4px;
                border-radius: 50%;
                background: rgba(14, 165, 233, 0.4);
                animation: pulseGlow 1.8s infinite;
              "></div>
            ` : ''}
            <div style="
              width: 30px;
              height: 30px;
              background: #08111e;
              border: 2px solid ${isSailing ? '#38bdf8' : '#64748b'};
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 0 12px ${isSailing ? 'rgba(14, 165, 233, 0.8)' : 'rgba(0,0,0,0.5)'};
              transform: rotate(${ship.bearing}deg);
            ">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${isSailing ? '#38bdf8' : '#94a3b8'}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 19 21 12 17 5 21 12 2"></polygon>
              </svg>
            </div>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      const marker = L.marker(shipPos, { icon: shipIcon })
        .bindPopup(`
          <div style="font-family: sans-serif; color: #0f172a; padding: 4px; min-width: 170px;">
            <b style="font-size: 14px; color: #0284c7;">${ship.namaKapal}</b><br/>
            <span>Rute: <b>${ship.origin.name} → ${ship.destination.name}</b></span><br/>
            <span>Kecepatan: <b>${ship.speedKnots} Knot</b></span><br/>
            <span>Status: <b>${ship.status}</b></span>
          </div>
        `)
        .addTo(map);

      marker.on('click', () => {
        setSelectedShipId(ship.jadwalId);
      });

      markersRef.current[`ship_${ship.jadwalId}`] = marker;
    });

  }, [ships]);

  // Fungsi saat card di panel samping diklik untuk zoom ke kapal
  const handleFocusShip = (ship) => {
    setSelectedShipId(ship.jadwalId);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([ship.position.lat, ship.position.lng], 11, {
        duration: 1.2
      });
      const marker = markersRef.current[`ship_${ship.jadwalId}`];
      if (marker) marker.openPopup();
    }
  };

  // Membuka modal detail
  const handleOpenDetail = async (jadwalId) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/jadwal`);
      const target = res.data.find(j => j.id === jadwalId);
      if (target) setSelectedJadwalDetail(target);
    } catch (e) {
      console.error(e);
    }
  };

  // Filter kapal
  const filteredShips = ships.filter(s => {
    if (filterStatus === 'BERANGKAT') return s.status === 'Berangkat';
    if (filterStatus === 'BERSANDAR') return s.status !== 'Berangkat';
    return true;
  });

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      {/* Top Banner */}
      <section style={{
        padding: '32px 24px 24px',
        background: 'linear-gradient(180deg, rgba(14, 165, 233, 0.1) 0%, rgba(7, 13, 24, 0) 100%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '9999px',
              background: 'rgba(2, 132, 199, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#38bdf8',
              fontSize: '0.78rem',
              fontWeight: 700,
              marginBottom: '10px'
            }}>
              <Radio size={14} className="animate-spin" />
              <span>Sistem Pemantauan Maritim Satelit AIS Real-Time</span>
            </div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
              Radar Pelacakan Posisi Kapal Langsung
            </h1>
            <p style={{ fontSize: '0.9rem', color: '#94a3b8', margin: '4px 0 0' }}>
              Pantau koordinat GPS, haluan, dan kecepatan armada kapal di perairan secara interaktif.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button onClick={() => fetchLiveShips()} className="btn btn-secondary btn-sm">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Segarkan Radar</span>
            </button>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#94a3b8', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                style={{ accentColor: '#0284c7' }}
              />
              <span>Live Update (10s)</span>
            </label>
          </div>
        </div>
      </section>

      {/* Main Radar Layout: Peta + Panel Armada Samping */}
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '24px',
        width: '100%',
        flex: 1,
        display: 'grid',
        gridTemplateColumns: '1fr 360px',
        gap: '20px'
      }} className="radar-layout-grid">
        
        {/* Peta Radar Container */}
        <div style={{
          position: 'relative',
          background: '#070d18',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          borderRadius: '20px',
          overflow: 'hidden',
          minHeight: '520px',
          boxShadow: '0 12px 30px rgba(0,0,0,0.6)'
        }}>
          <div ref={mapContainerRef} style={{ width: '100%', height: '100%', minHeight: '520px' }} />

          {/* Radar HUD Overlay */}
          <div style={{
            position: 'absolute',
            top: '16px',
            left: '16px',
            zIndex: 400,
            background: 'rgba(7, 13, 24, 0.85)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '0.8rem',
            color: '#f8fafc'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
              <span><strong>{ships.filter(s => s.status === 'Berangkat').length}</strong> Kapal Sedang Berlayar</span>
            </div>
            <div style={{ height: '14px', width: '1px', background: 'rgba(255,255,255,0.2)' }} />
            <div style={{ color: '#94a3b8' }}>
              Total <strong>{ships.length}</strong> Armada Terhubung
            </div>
          </div>
        </div>

        {/* Panel Samping Daftar Armada */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Filter Tab */}
          <div style={{
            display: 'flex',
            background: 'rgba(15, 29, 49, 0.6)',
            padding: '4px',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <button
              onClick={() => setFilterStatus('ALL')}
              style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: '8px',
                border: 'none',
                background: filterStatus === 'ALL' ? '#0284c7' : 'transparent',
                color: filterStatus === 'ALL' ? '#ffffff' : '#94a3b8',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer'
              }}
            >
              Semua ({ships.length})
            </button>
            <button
              onClick={() => setFilterStatus('BERANGKAT')}
              style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: '8px',
                border: 'none',
                background: filterStatus === 'BERANGKAT' ? '#0284c7' : 'transparent',
                color: filterStatus === 'BERANGKAT' ? '#ffffff' : '#94a3b8',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer'
              }}
            >
              Berlayar ({ships.filter(s => s.status === 'Berangkat').length})
            </button>
            <button
              onClick={() => setFilterStatus('BERSANDAR')}
              style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: '8px',
                border: 'none',
                background: filterStatus === 'BERSANDAR' ? '#0284c7' : 'transparent',
                color: filterStatus === 'BERSANDAR' ? '#ffffff' : '#94a3b8',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer'
              }}
            >
              Bersandar
            </button>
          </div>

          {/* List Kapal Card */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            maxHeight: '480px',
            overflowY: 'auto',
            paddingRight: '4px'
          }}>
            {filteredShips.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                Tidak ada armada kapal dengan filter ini.
              </div>
            ) : (
              filteredShips.map(s => {
                const isSelected = selectedShipId === s.jadwalId;
                const isSailing = s.status === 'Berangkat';

                return (
                  <div
                    key={s.jadwalId}
                    onClick={() => handleFocusShip(s)}
                    style={{
                      background: isSelected ? 'rgba(18, 36, 61, 0.95)' : 'rgba(13, 27, 45, 0.75)',
                      border: isSelected ? '1.5px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: '14px',
                      padding: '14px 16px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      boxShadow: isSelected ? '0 4px 18px rgba(14, 165, 233, 0.25)' : 'none'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc' }}>
                          {s.namaKapal}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                          {s.jenisKapal}
                        </div>
                      </div>

                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        background: isSailing ? 'rgba(16, 185, 129, 0.15)' : 'rgba(14, 165, 233, 0.15)',
                        color: isSailing ? '#34d399' : '#38bdf8',
                        border: `1px solid ${isSailing ? 'rgba(52, 211, 153, 0.3)' : 'rgba(56, 189, 248, 0.3)'}`
                      }}>
                        {isSailing ? '● Berlayar' : 'Bersandar'}
                      </span>
                    </div>

                    {/* Rute Singkat */}
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ color: '#94a3b8' }}>{s.origin.name}</span>
                      <ArrowRight size={12} color="#38bdf8" />
                      <span style={{ color: '#38bdf8', fontWeight: 600 }}>{s.destination.name}</span>
                    </div>

                    {/* Telemetry info */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.75rem',
                      color: '#64748b',
                      paddingTop: '8px',
                      borderTop: '1px solid rgba(255, 255, 255, 0.05)'
                    }}>
                      <span>Kecepatan: <strong style={{ color: '#e2e8f0' }}>{s.speedKnots} Knot</strong></span>
                      
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDetail(s.jadwalId);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#38bdf8',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 600
                        }}
                      >
                        <Eye size={12} />
                        <span>Detail</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Detail jika dipanggil dari radar */}
      {selectedJadwalDetail && (
        <DetailJadwalModal
          jadwal={selectedJadwalDetail}
          onClose={() => setSelectedJadwalDetail(null)}
        />
      )}
    </div>
  );
}
