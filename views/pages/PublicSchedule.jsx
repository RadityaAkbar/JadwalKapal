import React, { useState, useEffect } from 'react';
import api from '../../src/api';
import {
  Ship, Search, Filter, Calendar, Clock, ArrowRight,
  MapPin, RefreshCw, AlertCircle, Sparkles, Navigation,
  Eye, ChevronRight, Radio, ExternalLink, Ticket, LayoutGrid, TableProperties
} from 'lucide-react';
import DetailJadwalModal from '../components/DetailJadwalModal';

export default function PublicSchedule() {
  const [jadwal, setJadwal] = useState([]);
  const [pelabuhanList, setPelabuhanList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [selectedDetailBeliTiket, setSelectedDetailBeliTiket] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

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
        api.get('/api/jadwal'),
        api.get('/api/pelabuhan')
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

  // Filter schedules on client-side — pisahkan kapal HARI INI & BESOK di atas, dan jadwal kapal LAINNYA di bawah
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

  const isSameDay = (d1, d2) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const todayLabel = today.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const tomorrowLabel = tomorrow.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const startOfCurrentMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const filteredAllJadwal = jadwal.filter((item) => {
    // Jangan tampilkan jadwal bulan-bulan sebelumnya
    const depDate = item.waktu_berangkat ? new Date(item.waktu_berangkat) : null;
    if (depDate && depDate < startOfCurrentMonth) return false;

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

    let matchTujuan = !selectedTujuan || String(item.pelabuhan_tujuan_id) === String(selectedTujuan);
    if (selectedTujuan && !matchTujuan && item.rute_tujuan) {
      const selectedPort = pelabuhanList.find((p) => String(p.id) === String(selectedTujuan));
      if (selectedPort) {
        const portShort = selectedPort.nama_pelabuhan
          ?.replace(/^Pelabuhan\s+/i, '')
          .replace(/\s*\([^)]*\)/g, '')
          .trim()
          .toLowerCase();
        const portCity = selectedPort.kota?.split(',')[0].trim().toLowerCase();
        const ruteLower = item.rute_tujuan.toLowerCase();
        if ((portShort && ruteLower.includes(portShort)) || (portCity && ruteLower.includes(portCity))) {
          matchTujuan = true;
        }
      }
    }

    const matchStatus = !selectedStatus || item.status === selectedStatus;

    return matchSearch && matchAsal && matchTujuan && matchStatus;
  });

  const todayJadwal = filteredAllJadwal
    .filter((item) => {
      const depDate = item.waktu_berangkat ? new Date(item.waktu_berangkat) : null;
      return depDate ? (isSameDay(depDate, today) || isSameDay(depDate, tomorrow)) : false;
    })
    .sort((a, b) => new Date(b.waktu_berangkat) - new Date(a.waktu_berangkat));

  const otherJadwal = filteredAllJadwal
    .filter((item) => {
      const depDate = item.waktu_berangkat ? new Date(item.waktu_berangkat) : null;
      return depDate ? (!isSameDay(depDate, today) && !isSameDay(depDate, tomorrow)) : true;
    })
    .sort((a, b) => new Date(b.waktu_berangkat) - new Date(a.waktu_berangkat));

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
            <span>Jadwal Keberangkatan &amp; Keseluruhan Kapal PELNI</span>
          </div>

          <h1 style={{
            fontSize: 'clamp(2rem, 4vw, 2.85rem)',
            fontWeight: 800,
            color: '#0f172a',
            lineHeight: 1.2,
            marginBottom: '10px',
            letterSpacing: '-0.02em'
          }}>
            Jadwal Perjalanan &amp; Keseluruhan Kapal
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
            marginBottom: '16px',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}>
            <Calendar size={15} />
            <span>Hari Ini &amp; Besok: {todayLabel} — {tomorrowLabel}</span>
          </div>

          <p style={{
            fontSize: '1.05rem',
            color: '#475569',
            lineHeight: 1.6,
            maxWidth: '640px',
            margin: '0 auto 24px'
          }}>
            Pantau kapal yang <strong>berangkat hari ini</strong> di bagian atas, serta lihat <strong>jadwal keseluruhan kapal</strong> beserta rute singgahnya untuk pemesanan tiket.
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

        {/* BAGIAN 1: KAPAL BERANGKAT HARI INI */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#059669', display: 'inline-block' }}></span>
            <span>Kapal Berangkat Hari Ini &amp; Besok ({todayJadwal.length})</span>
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
        ) : todayJadwal.length === 0 ? (
          <div style={{
            background: '#ffffff',
            border: '1px dashed #cbd5e1',
            borderRadius: '20px',
            padding: '36px 20px',
            textAlign: 'center',
            color: '#64748b',
            marginBottom: '40px'
          }}>
            <Ship size={36} color="#94a3b8" style={{ margin: '0 auto 12px', display: 'block' }} />
            <h3 style={{ fontSize: '1.1rem', color: '#0f172a', marginBottom: '6px' }}>Tidak Ada Kapal Berangkat Hari Ini &amp; Besok</h3>
            <p style={{ fontSize: '0.88rem', color: '#64748b', maxWidth: '460px', margin: '0 auto' }}>
              Belum ada jadwal keberangkatan kapal PELNI untuk tanggal <strong>{todayLabel}</strong> maupun <strong>{tomorrowLabel}</strong>. Silakan lihat daftar jadwal kapal lainnya di bawah ini.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '44px' }}>
            {todayJadwal.map((j) => (
              <div
                key={j.id}
                onClick={() => {
                  setSelectedDetailBeliTiket(false);
                  setSelectedDetail(j);
                }}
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
                        {j.PelabuhanAsal?.nama_pelabuhan || 'Pelabuhan Tanjung Perak'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {j.PelabuhanAsal?.kota || 'Surabaya, Jatim'}
                        {j.tiba_dari && (
                          <span style={{ marginLeft: '6px', color: '#c2410c', fontWeight: 600 }}>
                            • Tiba dari: {j.tiba_dari}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight size={18} color="#1b449c" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 700, color: '#1b449c' }}>
                        {j.rute_tujuan
                          ? `Pelabuhan ${j.rute_tujuan.split(' - ')[0].trim()}`
                          : (j.PelabuhanTujuan?.nama_pelabuhan || 'Tujuan')}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {j.rute_tujuan ? 'Tujuan Pertama (Singgah Awal)' : j.PelabuhanTujuan?.kota}
                      </div>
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
                    Waktu Operasional di Tanjung Perak
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#c2410c' }}>
                      <Clock size={14} color="#c2410c" />
                      <span>Tiba: <strong>{new Date(j.waktu_tiba).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong> ({new Date(j.waktu_tiba).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })})</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#059669' }}>
                      <Clock size={14} color="#059669" />
                      <span>Berangkat: <strong>{new Date(j.waktu_berangkat).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong> ({new Date(j.waktu_berangkat).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })})</span>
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
                        setSelectedDetailBeliTiket(false);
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

        {/* BAGIAN 2: JADWAL KAPAL LAINNYA (KESELURUHAN) */}
        {!loading && (
          <div style={{ marginTop: '12px' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '18px',
              paddingTop: '24px',
              borderTop: '2px solid #e2e8f0',
              flexWrap: 'wrap',
              gap: '8px'
            }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={20} color="#1b449c" />
                <span>Jadwal Kapal Bulan Ini ({otherJadwal.length})</span>
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Pilih tujuan singgah &amp; pesan tiket resmi PELNI
                </span>
                <div style={{
                  display: 'inline-flex',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '3px',
                  gap: '3px'
                }}>
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 11px',
                      borderRadius: '7px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      background: viewMode === 'cards' ? '#1b449c' : 'transparent',
                      color: viewMode === 'cards' ? '#ffffff' : '#64748b'
                    }}
                  >
                    <LayoutGrid size={14} />
                    <span>Kartu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 11px',
                      borderRadius: '7px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      background: viewMode === 'table' ? '#1b449c' : 'transparent',
                      color: viewMode === 'table' ? '#ffffff' : '#64748b'
                    }}
                  >
                    <TableProperties size={14} />
                    <span>Tabel</span>
                  </button>
                </div>
              </div>
            </div>

            {otherJadwal.length === 0 ? (
              <div style={{
                background: '#ffffff',
                border: '1px dashed #cbd5e1',
                borderRadius: '20px',
                padding: '40px 20px',
                textAlign: 'center',
                color: '#64748b'
              }}>
                <Ship size={36} color="#94a3b8" style={{ margin: '0 auto 12px', display: 'block' }} />
                <h3 style={{ fontSize: '1.1rem', color: '#0f172a', marginBottom: '6px' }}>Tidak Ada Jadwal Kapal Lainnya</h3>
                <p style={{ fontSize: '0.88rem', color: '#64748b', maxWidth: '400px', margin: '0 auto' }}>
                  Tidak ada jadwal kapal lainnya yang cocok dengan filter pencarian Anda saat ini.
                </p>
              </div>
            ) : viewMode === 'cards' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {otherJadwal.map((j) => {
                  const isPast = j.waktu_berangkat ? new Date(j.waktu_berangkat) < new Date() : false;
                  return (
                    <div
                      key={j.id}
                      onClick={() => {
                        setSelectedDetailBeliTiket(!isPast);
                        setSelectedDetail(j);
                      }}
                      title={isPast ? 'Jadwal pelayaran ini sudah terlewat' : 'Klik untuk melihat detail jadwal dan armada kapal'}
                      style={{
                        background: isPast ? '#f1f5f9' : '#ffffff',
                        border: isPast ? '1px solid #cbd5e1' : '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '24px 28px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: '24px',
                        alignItems: 'center',
                        boxShadow: isPast ? 'none' : '0 2px 8px rgba(15, 23, 42, 0.04)',
                        opacity: isPast ? 0.68 : 1,
                        filter: isPast ? 'grayscale(75%)' : 'none',
                        transition: 'all 0.25s ease'
                      }}
                      className="schedule-row"
                    >
                      {/* Ship Name & Type */}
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
                          flexShrink: 0
                        }}>
                          <Ship size={24} color="#1b449c" />
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span>{j.Kapal?.nama_kapal || 'Kapal N/A'}</span>
                            {(j.voy || j.call_number) && (
                              <span style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                color: '#1b449c',
                                background: '#eff6ff',
                                border: '1px solid #bfdbfe',
                                padding: '2px 7px',
                                borderRadius: '6px'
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

                      {/* Route: Origin -> All Destinations */}
                      <div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                          Rute Pelayaran
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>
                              {j.PelabuhanAsal?.nama_pelabuhan || 'Pelabuhan Tanjung Perak'}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                              {j.PelabuhanAsal?.kota || 'Surabaya, Jatim'}
                              {j.tiba_dari && (
                                <span style={{ marginLeft: '6px', color: '#c2410c', fontWeight: 600 }}>
                                  • Tiba dari: {j.tiba_dari}
                                </span>
                              )}
                            </div>
                          </div>
                          <ArrowRight size={18} color="#1b449c" style={{ flexShrink: 0 }} />
                          <div style={{ maxWidth: '340px' }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                              {j.rute_tujuan ? (
                                j.rute_tujuan.split(' - ').map((stop, sIdx) => (
                                  <React.Fragment key={sIdx}>
                                    <span style={{
                                      fontSize: '0.76rem',
                                      fontWeight: 700,
                                      color: sIdx === 0 ? '#ffffff' : '#1b449c',
                                      background: sIdx === 0 ? '#1b449c' : '#eff6ff',
                                      border: '1px solid #bfdbfe',
                                      padding: '2px 7px',
                                      borderRadius: '6px'
                                    }}>
                                      {stop.trim()}
                                    </span>
                                    {sIdx < j.rute_tujuan.split(' - ').length - 1 && (
                                      <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>→</span>
                                    )}
                                  </React.Fragment>
                                ))
                              ) : (
                                <span style={{ fontWeight: 700, color: '#1b449c' }}>
                                  {j.PelabuhanTujuan?.nama_pelabuhan || 'Tujuan'}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                              Daftar Pelabuhan Tujuan (Singgah &amp; Akhir)
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Times: Tiba & Berangkat */}
                      <div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                          Waktu Operasional di Tanjung Perak
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#c2410c' }}>
                            <Clock size={14} color="#c2410c" />
                            <span>Tiba: <strong>{new Date(j.waktu_tiba).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong> ({new Date(j.waktu_tiba).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })})</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#059669' }}>
                            <Clock size={14} color="#059669" />
                            <span>Berangkat: <strong>{new Date(j.waktu_berangkat).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong> ({new Date(j.waktu_berangkat).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })})</span>
                          </div>
                        </div>
                      </div>

                      {/* Beli Tiket & Detail (Tanpa Status Pelayaran) */}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {isPast ? (
                          <span
                            onClick={(e) => e.stopPropagation()}
                            className="btn btn-secondary btn-sm"
                            style={{
                              padding: '6px 12px',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: '#e2e8f0',
                              borderColor: '#cbd5e1',
                              color: '#64748b',
                              fontWeight: 600,
                              cursor: 'not-allowed'
                            }}
                            title="Jadwal keberangkatan sudah terlewat"
                          >
                            <Clock size={13} color="#64748b" />
                            <span>Jadwal Terlewat</span>
                          </span>
                        ) : (
                          <a
                            href="https://www.pelni.co.id/"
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
                            title={`Beli tiket ${j.Kapal?.nama_kapal} di situs resmi PELNI`}
                          >
                            <Ticket size={13} color="#1b449c" />
                            <span>Beli Tiket</span>
                            <ExternalLink size={12} />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDetailBeliTiket(true);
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
                  );
                })}
              </div>
            ) : (
              <div style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '16px',
                overflowX: 'auto',
                boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)'
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', minWidth: '880px' }}>
                  <thead>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a', fontWeight: 800, textAlign: 'center' }}>
                      <th rowSpan="2" style={{ border: '1px solid #94a3b8', padding: '10px 8px' }}>NO</th>
                      <th rowSpan="2" style={{ border: '1px solid #94a3b8', padding: '10px 8px' }}>HARI</th>
                      <th rowSpan="2" style={{ border: '1px solid #94a3b8', padding: '10px 8px' }}>TGL</th>
                      <th rowSpan="2" style={{ border: '1px solid #94a3b8', padding: '10px 12px', textAlign: 'left' }}>NAMA KAPAL</th>
                      <th rowSpan="2" style={{ border: '1px solid #94a3b8', padding: '10px 8px' }}>VOY</th>
                      <th rowSpan="2" style={{ border: '1px solid #94a3b8', padding: '10px 8px' }}>CALL</th>
                      <th colSpan="2" style={{ border: '1px solid #94a3b8', padding: '8px' }}>TIBA</th>
                      <th colSpan="2" style={{ border: '1px solid #94a3b8', padding: '8px' }}>KEBERANGKATAN</th>
                    </tr>
                    <tr style={{ background: '#dbeafe', color: '#0f172a', fontWeight: 800, textAlign: 'center' }}>
                      <th style={{ border: '1px solid #94a3b8', padding: '6px 8px' }}>DARI</th>
                      <th style={{ border: '1px solid #94a3b8', padding: '6px 8px' }}>JAM</th>
                      <th style={{ border: '1px solid #94a3b8', padding: '6px 8px' }}>JAM</th>
                      <th style={{ border: '1px solid #94a3b8', padding: '6px 12px', textAlign: 'left' }}>TUJUAN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {otherJadwal.map((row, idx) => {
                      const hariNames = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
                      const depDate = row.waktu_berangkat ? new Date(row.waktu_berangkat) : new Date();
                      const arrDate = row.waktu_tiba ? new Date(row.waktu_tiba) : null;
                      const hari = hariNames[depDate.getDay()];
                      const tgl = depDate.getDate();
                      const tibaHari = arrDate ? hariNames[arrDate.getDay()] : '';
                      const tibaTgl = arrDate ? arrDate.getDate() : '';
                      const formatJam = (d) => d ? d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.') : '-';
                      const namaKapal = (row.Kapal?.nama_kapal || '-').replace(/^KM\s+/i, '');
                      const isPastRow = row.waktu_berangkat ? depDate < new Date() : false;

                      return (
                        <tr
                          key={row.id}
                          onClick={() => {
                            setSelectedDetailBeliTiket(!isPastRow);
                            setSelectedDetail(row);
                          }}
                          style={{
                            cursor: 'pointer',
                            borderBottom: '1px solid #e2e8f0',
                            background: isPastRow ? '#f1f5f9' : '#ffffff',
                            color: isPastRow ? '#64748b' : 'inherit',
                            opacity: isPastRow ? 0.68 : 1,
                            filter: isPastRow ? 'grayscale(75%)' : 'none'
                          }}
                        >
                          <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '8px 6px', fontWeight: 700 }}>{idx + 1}</td>
                          <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '8px 6px', fontWeight: 700 }}>{hari}</td>
                          <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '8px 6px', fontWeight: 800 }}>{tgl}</td>
                          <td style={{ border: '1px solid #cbd5e1', padding: '8px 10px', fontWeight: 800, color: '#0f172a' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <span>{namaKapal}</span>
                              {isPastRow ? (
                                <span
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    background: '#e2e8f0',
                                    color: '#64748b',
                                    border: '1px solid #cbd5e1',
                                    fontSize: '0.72rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontWeight: 700,
                                    cursor: 'not-allowed'
                                  }}
                                  title="Jadwal keberangkatan sudah terlewat"
                                >
                                  <Clock size={11} color="#64748b" />
                                  <span>Terlewat</span>
                                </span>
                              ) : (
                                <a
                                  href="https://www.pelni.co.id/"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    background: '#eff6ff',
                                    color: '#1b449c',
                                    border: '1px solid #bfdbfe',
                                    fontSize: '0.72rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    textDecoration: 'none',
                                    fontWeight: 700
                                  }}
                                  title={`Beli tiket KM ${namaKapal} di situs resmi PELNI`}
                                >
                                  <Ticket size={11} color="#1b449c" />
                                  <span>Beli Tiket</span>
                                </a>
                              )}
                            </div>
                          </td>
                          <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '8px 6px', fontWeight: 600 }}>{row.voy || '-'}</td>
                          <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '8px 6px', fontWeight: 600 }}>{row.call_number || '-'}</td>
                          <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '8px 8px', fontWeight: 700 }}>{row.tiba_dari || ''}</td>
                          <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '8px 6px', background: '#fed7aa', fontWeight: 800, color: '#7c2d12' }}>
                            {arrDate ? (
                              <div>
                                <div>{formatJam(arrDate)}</div>
                                <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#9a3412' }}>
                                </div>
                              </div>
                            ) : ''}
                          </td>
                          <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '8px 6px', background: '#bae6fd', fontWeight: 800, color: '#0369a1' }}>
                            {formatJam(depDate)}
                          </td>
                          <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px', fontSize: '0.82rem', fontWeight: 600 }}>
                            {row.rute_tujuan || row.PelabuhanTujuan?.nama_pelabuhan || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal Detail Jadwal & Kapal */}
      {selectedDetail && (
        <DetailJadwalModal
          jadwal={selectedDetail}
          showBeliTiket={selectedDetailBeliTiket}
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
