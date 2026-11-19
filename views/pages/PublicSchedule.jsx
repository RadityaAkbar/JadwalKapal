import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Ship, Search, Filter, Calendar, Clock, ArrowRight, 
  MapPin, RefreshCw, AlertCircle, Sparkles, Navigation,
  Eye, ChevronRight, Radio, ExternalLink
} from 'lucide-react';
import DetailJadwalModal from '../components/DetailJadwalModal';

export default function PublicSchedule() {
  const [jadwal, setJadwal] = useState([]);
  const [pelabuhanList, setPelabuhanList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);

  // Helper URL Pelacakan VesselFinder
  const getTrackingUrl = (kapal) => {
    if (kapal?.tracking_url && kapal.tracking_url.trim() !== '') {
      return kapal.tracking_url;
    }
    return `https://www.vesselfinder.com/vessels?name=${encodeURIComponent(kapal?.nama_kapal || '')}`;
  };

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAsal, setSelectedAsal] = useState('');
  const [selectedTujuan, setSelectedTujuan] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resJadwal, resPelabuhan] = await Promise.all([
        axios.get('http://localhost:5000/api/jadwal'),
        axios.get('http://localhost:5000/api/pelabuhan')
      ]);
      setJadwal(resJadwal.data);
      setPelabuhanList(resPelabuhan.data);
    } catch (err) {
      console.error('Error fetching public schedule:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter schedules on client-side — hanya tampilkan kapal yang berangkat HARI INI
  const today = new Date();
  const todayDateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const todayLabel = today.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const filteredJadwal = jadwal.filter((item) => {
    // Filter: hanya kapal yang waktu_berangkat-nya hari ini (lokal)
    const depDate = item.waktu_berangkat ? new Date(item.waktu_berangkat) : null;
    const matchToday = depDate
      ? depDate.getFullYear() === today.getFullYear() &&
        depDate.getMonth() === today.getMonth() &&
        depDate.getDate() === today.getDate()
      : false;

    const term = searchTerm.toLowerCase();
    const matchSearch = !searchTerm || 
      item.Kapal?.nama_kapal?.toLowerCase().includes(term) ||
      item.PelabuhanAsal?.nama_pelabuhan?.toLowerCase().includes(term) ||
      item.PelabuhanAsal?.kota?.toLowerCase().includes(term) ||
      item.PelabuhanTujuan?.nama_pelabuhan?.toLowerCase().includes(term) ||
      item.PelabuhanTujuan?.kota?.toLowerCase().includes(term) ||
      item.rute_tujuan?.toLowerCase().includes(term) ||
      item.voy?.toLowerCase().includes(term);

    const matchAsal = !selectedAsal || String(item.pelabuhan_asal_id) === String(selectedAsal);
    const matchTujuan = !selectedTujuan || String(item.pelabuhan_tujuan_id) === String(selectedTujuan);
    const matchStatus = !selectedStatus || item.status === selectedStatus;

    return matchToday && matchSearch && matchAsal && matchTujuan && matchStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Berangkat':
        return <span className="badge badge-berangkat">● Berangkat</span>;
      case 'Tiba':
        return <span className="badge badge-tiba">✓ Tiba</span>;
      case 'Tertunda':
        return <span className="badge badge-tertunda">⚠ Tertunda</span>;
      case 'Batal':
        return <span className="badge badge-batal">✕ Dibatalkan</span>;
      case 'Terjadwal':
      default:
        return <span className="badge badge-terjadwal">⏱ Terjadwal</span>;
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      {/* Hero Header */}
      <section style={{
        padding: '50px 24px 40px',
        textAlign: 'center',
        background: 'linear-gradient(180deg, #eff6ff 0%, #ffffff 100%)',
        borderBottom: '1px solid #e2e8f0',
        position: 'relative'
      }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          {/* Logo Brand PELNI */}
          <div style={{
            background: '#ffffff',
            padding: '8px 22px',
            borderRadius: '16px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '18px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 14px rgba(27, 68, 156, 0.08)'
          }}>
            <img 
              src="/pelni-logo.png" 
              alt="Logo PELNI" 
              style={{ height: '38px', width: 'auto', objectFit: 'contain' }} 
            />
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '6px 16px',
            borderRadius: '9999px',
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1b449c',
            fontSize: '0.82rem',
            fontWeight: 700,
            marginBottom: '18px',
            width: 'fit-content',
            margin: '0 auto 18px'
          }}>
            <Sparkles size={14} color="#0284c7" />
            <span>Jadwal Keberangkatan Kapal Hari Ini</span>
          </div>

          <h1 style={{
            fontSize: 'clamp(2rem, 4vw, 2.85rem)',
            fontWeight: 800,
            color: '#0f172a',
            lineHeight: 1.2,
            marginBottom: '10px',
            letterSpacing: '-0.02em'
          }}>
            Jadwal Perjalanan Kapal PELNI
          </h1>

          {/* Tanggal Hari Ini */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            background: '#1b449c',
            color: '#ffffff',
            padding: '6px 18px',
            borderRadius: '9999px',
            fontSize: '0.9rem',
            fontWeight: 600,
            marginBottom: '16px'
          }}>
            <Calendar size={15} />
            <span>{todayLabel}</span>
          </div>

          <p style={{
            fontSize: '1.05rem',
            color: '#475569',
            lineHeight: 1.6,
            maxWidth: '620px',
            margin: '0 auto 24px'
          }}>
            Menampilkan kapal yang <strong>berangkat hari ini</strong> — status operasional, pelabuhan asal &amp; tujuan secara real-time.
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <main style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 24px', width: '100%', flex: 1 }}>
        {/* Search & Filter Bar */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '24px',
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
          marginBottom: '32px'
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            alignItems: 'flex-end'
          }}>
            {/* Search Input */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Pencarian Cepat</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="form-input"
                  style={{ width: '100%', paddingLeft: '38px' }}
                  placeholder="Cari nama kapal..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <Search size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '13px' }} />
              </div>
            </div>

            {/* Asal Filter */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Pelabuhan Asal</label>
              <select
                className="form-select"
                style={{ width: '100%' }}
                value={selectedAsal}
                onChange={(e) => setSelectedAsal(e.target.value)}
              >
                <option value="">Semua Asal</option>
                {pelabuhanList.map(p => (
                  <option key={p.id} value={p.id}>{p.nama_pelabuhan}</option>
                ))}
              </select>
            </div>

            {/* Tujuan Filter */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Pelabuhan Tujuan</label>
              <select
                className="form-select"
                style={{ width: '100%' }}
                value={selectedTujuan}
                onChange={(e) => setSelectedTujuan(e.target.value)}
              >
                <option value="">Semua Tujuan</option>
                {pelabuhanList.map(p => (
                  <option key={p.id} value={p.id}>{p.nama_pelabuhan}</option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Status Pelayaran</label>
              <select
                className="form-select"
                style={{ width: '100%' }}
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="">Semua Status</option>
                <option value="Terjadwal">Terjadwal</option>
                <option value="Berangkat">Berangkat</option>
                <option value="Tiba">Tiba</option>
                <option value="Tertunda">Tertunda</option>
                <option value="Batal">Batal</option>
              </select>
            </div>

            {/* Reset / Refresh Button */}
            <div>
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedAsal('');
                  setSelectedTujuan('');
                  setSelectedStatus('');
                  fetchData();
                }}
                className="btn btn-secondary"
                style={{ width: '100%', height: '42px' }}
              >
                <RefreshCw size={15} />
                <span>Reset Filter</span>
              </button>
            </div>
          </div>
        </div>

        {/* Timetable / Cards */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Kapal Berangkat Hari Ini ({filteredJadwal.length})
          </h2>
          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
            Waktu ditampilkan dalam zona WIB lokal
          </span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
            <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 12px', display: 'block', color: '#1b449c' }} />
            <p>Memuat jadwal pelayaran terkini...</p>
          </div>
        ) : filteredJadwal.length === 0 ? (
          <div style={{
            background: '#ffffff',
            border: '1px dashed #cbd5e1',
            borderRadius: '20px',
            padding: '60px 20px',
            textAlign: 'center',
            color: '#64748b'
          }}>
            <Ship size={42} color="#94a3b8" style={{ margin: '0 auto 16px', display: 'block' }} />
            <h3 style={{ fontSize: '1.2rem', color: '#0f172a', marginBottom: '8px' }}>Tidak Ada Kapal Berangkat Hari Ini</h3>
            <p style={{ fontSize: '0.9rem', color: '#64748b', maxWidth: '420px', margin: '0 auto 6px' }}>
              Belum ada jadwal keberangkatan kapal PELNI untuk tanggal <strong>{todayLabel}</strong>.
            </p>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', maxWidth: '380px', margin: '0 auto' }}>
              Coba ubah filter pencarian, atau cek <strong>Jadwal Keseluruhan</strong> untuk jadwal bulan ini.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {filteredJadwal.map((j) => (
              <div 
                key={j.id}
                onClick={() => setSelectedDetail(j)}
                title="Klik untuk melihat detail jadwal dan armada kapal"
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '24px 28px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '24px',
                  alignItems: 'center',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                  transition: 'all 0.25s ease'
                }}
                className="schedule-row"
              >
                {/* Ship Info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '14px',
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#1b449c',
                    flexShrink: 0
                  }}>
                    <Ship size={24} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        {j.Kapal?.nama_kapal || 'Kapal Armada'}
                      </h3>
                      {(j.voy || j.call_number) && (
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: '#1b449c',
                          background: '#eff6ff',
                          padding: '1px 7px',
                          borderRadius: '6px',
                          border: '1px solid #bfdbfe'
                        }}>
                          VOY {j.voy || '1'} / CALL {j.call_number || '1'}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px', fontWeight: 500 }}>
                      {j.Kapal?.jenis_kapal || 'Reguler'} • Kapasitas {j.Kapal?.kapasitas || 0} pax
                    </div>
                  </div>
                </div>

                {/* Route: Origin -> Destination */}
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Rute Pelayaran
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>
                        {j.PelabuhanAsal?.nama_pelabuhan || 'Asal'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{j.PelabuhanAsal?.kota}</div>
                    </div>
                    <ArrowRight size={18} color="#1b449c" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 700, color: '#1b449c' }}>
                        {j.PelabuhanTujuan?.nama_pelabuhan || 'Tujuan'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{j.PelabuhanTujuan?.kota}</div>
                    </div>
                  </div>
                  {j.rute_tujuan && (
                    <div style={{
                      marginTop: '6px',
                      fontSize: '0.74rem',
                      color: '#475569',
                      background: '#f8fafc',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      maxWidth: '320px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }} title={j.rute_tujuan}>
                      <strong>Trayek:</strong> {j.rute_tujuan}
                    </div>
                  )}
                </div>

                {/* Times: Departure & Arrival */}
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Waktu Keberangkatan & Estimasi Tiba
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#0f172a' }}>
                      <Clock size={14} color="#059669" />
                      <span>Berangkat: <strong>{new Date(j.waktu_berangkat).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong> ({new Date(j.waktu_berangkat).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })})</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#475569' }}>
                      <Clock size={14} color="#4338ca" />
                      <span>Est. Tiba: <strong>{new Date(j.waktu_tiba).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong> ({new Date(j.waktu_tiba).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })})</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div>{getStatusBadge(j.status)}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <a
                      href={getTrackingUrl(j.Kapal)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="btn btn-secondary btn-sm"
                      style={{
                        padding: '6px 12px',
                        fontSize: '0.8rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#eff6ff',
                        borderColor: '#bfdbfe',
                        color: '#1b449c',
                        fontWeight: 600
                      }}
                      title={`Lacak posisi ${j.Kapal?.nama_kapal} di VesselFinder (Buka Tab Baru)`}
                    >
                      <Radio size={13} color="#0284c7" />
                      <span>Lacak Kapal</span>
                      <ExternalLink size={12} />
                    </a>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDetail(j);
                      }}
                      className="btn btn-primary btn-sm"
                      style={{
                        padding: '6px 12px',
                        fontSize: '0.8rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                      title="Lihat detail lengkap jadwal dan kapal"
                    >
                      <Eye size={13} />
                      <span>Detail</span>
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Detail Jadwal & Kapal */}
      {selectedDetail && (
        <DetailJadwalModal
          jadwal={selectedDetail}
          onClose={() => setSelectedDetail(null)}
        />
      )}

      {/* Footer */}
      <footer style={{
        padding: '24px',
        textAlign: 'center',
        borderTop: '1px solid #e2e8f0',
        fontSize: '0.85rem',
        color: '#64748b',
        background: '#ffffff'
      }}>
        © {new Date().getFullYear()} Sistem Informasi Jadwal Kapal Laut (SI-KAPAL) - PT Pelayaran Nasional Indonesia (PELNI).
      </footer>
    </div>
  );
}
