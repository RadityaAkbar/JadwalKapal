import React, { useState, useEffect, useMemo } from 'react';
import api from '../../src/api';
import {
  Ship, Calendar, Clock, Search, Filter, Printer,
  ExternalLink, RefreshCw, Info, ArrowRight, Anchor,
  CheckCircle2, AlertCircle, Eye, Sparkles, ChevronRight,
  LayoutGrid, TableProperties, MapPin, Database, Ticket
} from 'lucide-react';
import DetailJadwalModal from '../components/DetailJadwalModal';

export default function JadwalKeseluruhan() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTanggal, setSelectedTanggal] = useState('');
  const [selectedKapal, setSelectedKapal] = useState('');
  const [selectedAsal, setSelectedAsal] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' (seperti jadwal perjalanan) | 'table'
  const [selectedDetail, setSelectedDetail] = useState(null);

  // Database state
  const [dbJadwal, setDbJadwal] = useState([]);
  const [loadingDb, setLoadingDb] = useState(true);
  const [isDbSynced, setIsDbSynced] = useState(false);

  const fetchJadwalFromDb = async () => {
    setLoadingDb(true);
    try {
      const res = await api.get('/api/jadwal');
      if (Array.isArray(res.data) && res.data.length > 0) {
        setDbJadwal(res.data);
        setIsDbSynced(true);
      }
    } catch (err) {
      console.warn('Gagal memuat jadwal dari database, menggunakan data cadangan offline:', err);
      setIsDbSynced(false);
    } finally {
      setLoadingDb(false);
    }
  };

  useEffect(() => {
    fetchJadwalFromDb();
  }, []);

  // Sinkronisasi data dari MySQL database
  const scheduleData = useMemo(() => {

    const hariNames = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

    const mapped = dbJadwal.map((item, idx) => {
      const depDate = item.waktu_berangkat ? new Date(item.waktu_berangkat) : new Date();
      const arrDate = item.waktu_tiba ? new Date(item.waktu_tiba) : null;

      const hari = hariNames[depDate.getDay()];
      const tgl = depDate.getDate();
      const tiba_hari = arrDate ? hariNames[arrDate.getDay()] : hari;
      const tiba_tgl = arrDate ? arrDate.getDate() : tgl;

      const namaKapalClean = item.Kapal?.nama_kapal?.replace(/^KM\s+/i, '') || item.Kapal?.nama_kapal || '-';
      const trackingUrl = item.Kapal?.tracking_url || `https://www.vesselfinder.com/vessels?name=${encodeURIComponent(item.Kapal?.nama_kapal || '')}`;

      const formatJam = (d) => {
        if (!d) return '-';
        return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
      };

      const tibaDari = item.tiba_dari || (
        item.PelabuhanAsal && !item.PelabuhanAsal.nama_pelabuhan?.toLowerCase().includes('perak')
          ? (item.PelabuhanAsal.kota ? item.PelabuhanAsal.kota.split(',')[0].trim().toUpperCase() : item.PelabuhanAsal.nama_pelabuhan.toUpperCase())
          : '-'
      );

      return {
        id: item.id,
        no: idx + 1,
        hari,
        tgl,
        nama_kapal: namaKapalClean,
        nama_lengkap: item.Kapal?.nama_kapal || `KM ${namaKapalClean}`,
        jenis_kapal: item.Kapal?.jenis_kapal || 'Kapal Penumpang Pelni',
        kapasitas: item.Kapal?.kapasitas || 2000,
        voy: item.voy || '1',
        call: item.call_number || '1',
        pelabuhan_asal: item.PelabuhanAsal?.nama_pelabuhan || 'Pelabuhan Tanjung Perak',
        pelabuhan_asal_kota: item.PelabuhanAsal?.kota || 'Surabaya, Jatim',
        tiba_dari: tibaDari,
        tiba_hari,
        tiba_tgl,
        tiba_jam: arrDate ? formatJam(arrDate) : '-',
        berangkat_jam: formatJam(depDate),
        tujuan: item.rute_tujuan || item.PelabuhanTujuan?.nama_pelabuhan || '-',
        status: item.status || 'Terjadwal',
        tracking_url: trackingUrl,
        raw_db: item
      };
    });

    // Menjaga baris jeda operasional (hari tanpa keberangkatan) agar tabel papan lengkap
    const datesPresent = new Set(mapped.map(m => m.tgl));
    const emptyDays = [
      { id: 'empty-2', no: '-', hari: 'SENIN', tgl: 2, nama_kapal: '-', voy: '-', call: '-', tiba_dari: '-', tiba_jam: '-', berangkat_jam: '-', tujuan: 'TIDAK ADA JADWAL KEBERANGKATAN / KEDATANGAN', status: 'Terjadwal', is_empty_day: true },
      { id: 'empty-6', no: '-', hari: 'JUMAT', tgl: 6, nama_kapal: '-', voy: '-', call: '-', tiba_dari: '-', tiba_jam: '-', berangkat_jam: '-', tujuan: 'TIDAK ADA JADWAL KEBERANGKATAN / KEDATANGAN', status: 'Terjadwal', is_empty_day: true },
      { id: 'empty-9', no: '-', hari: 'SENIN', tgl: 9, nama_kapal: '-', voy: '-', call: '-', tiba_dari: '-', tiba_jam: '-', berangkat_jam: '-', tujuan: 'TIDAK ADA JADWAL KEBERANGKATAN / KEDATANGAN', status: 'Terjadwal', is_empty_day: true },
    ].filter(e => !datesPresent.has(e.tgl));

    const combined = [...mapped, ...emptyDays].sort((a, b) => {
      if (a.tgl !== b.tgl) return (a.tgl || 0) - (b.tgl || 0);
      return (a.no === '-' ? 999 : a.no) - (b.no === '-' ? 999 : b.no);
    });

    return combined;
  }, [dbJadwal]);

  // List unik tanggal keberangkatan untuk filter dropdown
  const tanggalOptions = useMemo(() => {
    const map = new Map();
    scheduleData.forEach(item => {
      if (item.tgl && !item.is_empty_day) {
        if (!map.has(item.tgl)) {
          map.set(item.tgl, {
            tgl: item.tgl,
            hari: item.hari,
            label: `Tgl ${item.tgl} (${item.hari})`
          });
        }
      }
    });
    return Array.from(map.values()).sort((a, b) => a.tgl - b.tgl);
  }, [scheduleData]);

  // List unik nama kapal untuk filter dropdown
  const kapalOptions = useMemo(() => {
    const set = new Set();
    scheduleData.forEach(item => {
      if (item.nama_kapal && item.nama_kapal !== '-') {
        set.add(item.nama_kapal);
      }
    });
    return Array.from(set).sort();
  }, [scheduleData]);

  // List unik asal untuk filter
  const asalOptions = useMemo(() => {
    const set = new Set();
    scheduleData.forEach(item => {
      if (item.tiba_dari && item.tiba_dari !== '-') {
        set.add(item.tiba_dari);
      }
    });
    return Array.from(set).sort();
  }, [scheduleData]);

  // Filter items
  const filteredData = useMemo(() => {
    return scheduleData.filter(item => {
      if (item.is_empty_day) {
        if (selectedKapal || selectedAsal || searchTerm) return false;
        if (selectedTanggal && String(item.tgl) !== String(selectedTanggal)) return false;
        return true;
      }

      const matchSearch = !searchTerm ||
        item.nama_kapal?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.tujuan?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.tiba_dari?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.voy?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchTanggal = !selectedTanggal || String(item.tgl) === String(selectedTanggal);
      const matchKapal = !selectedKapal || item.nama_kapal === selectedKapal;
      const matchAsal = !selectedAsal || item.tiba_dari === selectedAsal;

      return matchSearch && matchTanggal && matchKapal && matchAsal;
    });
  }, [scheduleData, searchTerm, selectedTanggal, selectedKapal, selectedAsal]);

  // Helper buka detail jadwal format modal
  const openDetail = (item) => {
    if (item.is_empty_day) return;

    // Jika ada raw database item, gunakan langsung agar data 100% presisi dari database
    if (item.raw_db) {
      setSelectedDetail(item.raw_db);
      return;
    }

    // Format fallback object to compatible DetailJadwalModal structure
    const modalPayload = {
      id: item.id,
      voy: item.voy,
      call_number: item.call,
      rute_tujuan: item.tujuan,
      Kapal: {
        nama_kapal: item.nama_kapal.startsWith('KM ') ? item.nama_kapal : `KM ${item.nama_kapal}`,
        jenis_kapal: item.nama_kapal.includes('SABUK')
          ? 'Kapal Perintis Tol Laut'
          : `Kapal Penumpang Nusantara (Voyage ${item.voy || '1'}, Call ${item.call || '1'})`,
        kapasitas: item.nama_kapal.includes('SABUK') ? 500 : 2000,
        tracking_url: item.tracking_url
      },
      PelabuhanAsal: {
        nama_pelabuhan: item.tiba_dari && item.tiba_dari !== '-' ? `Pelabuhan ${item.tiba_dari}` : 'Pelabuhan Asal',
        kota: item.tiba_dari !== '-' ? item.tiba_dari : 'Indonesia'
      },
      PelabuhanTujuan: {
        nama_pelabuhan: item.tujuan && item.tujuan !== '-' ? item.tujuan.split(' - ')[0] : 'Pelabuhan Tujuan',
        kota: item.tujuan !== '-' ? item.tujuan : 'Indonesia'
      },
      waktu_berangkat: new Date(2026, 10, item.tgl || 1, parseInt(item.berangkat_jam?.split('.')[0] || 8), parseInt(item.berangkat_jam?.split('.')[1] || 0)),
      waktu_tiba: new Date(2026, 10, item.tgl || 1, parseInt(item.tiba_jam?.split('.')[0] || 16), parseInt(item.tiba_jam?.split('.')[1] || 0)),
      status: item.status || 'Terjadwal'
    };
    setSelectedDetail(modalPayload);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Berangkat':
        return <span className="badge badge-berangkat">● Sedang Berlayar</span>;
      case 'Tiba':
        return <span className="badge badge-tiba">✓ Selesai Sandar</span>;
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
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>

      {/* Hero Header (Identik dengan format Halaman Jadwal Perjalanan) */}
      <section style={{
        padding: '50px 24px 40px',
        textAlign: 'center',
        background: 'linear-gradient(180deg, #eff6ff 0%, #ffffff 100%)',
        borderBottom: '1px solid #e2e8f0',
        position: 'relative'
      }} className="no-print">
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
            <span>Papan Rekapitulasi Jadwal Operasional Keseluruhan Armada PELNI</span>
          </div>

          <h1 style={{
            fontSize: 'clamp(2rem, 4vw, 2.85rem)',
            fontWeight: 800,
            color: '#0f172a',
            lineHeight: 1.2,
            marginBottom: '14px',
            letterSpacing: '-0.02em'
          }}>
            Jadwal Keseluruhan Kapal Operasional
          </h1>

          <p style={{
            fontSize: '1.05rem',
            color: '#475569',
            lineHeight: 1.6,
            maxWidth: '680px',
            margin: '0 auto 24px'
          }}>
            Rekapitulasi jadwal operasional kapal penumpang dan perintis nusantara dalam 1 bulan kalender: waktu kedatangan (sandar dermaga), jam keberangkatan, nomor voyage, rute trayek singgah, dan pemesanan tiket resmi PT PELNI.
          </p>

          {/* Quick Metrics Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '14px',
            flexWrap: 'wrap'
          }}>
            <div style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)'
            }}>
              <Ship size={18} color="#1b449c" />
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', fontWeight: 600 }}>ARMADA KAPAL</span>
                <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>{kapalOptions.length} Kapal Beroperasi</strong>
              </div>
            </div>

            <div style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)'
            }}>
              <Calendar size={18} color="#059669" />
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', fontWeight: 600 }}>JADWAL SEBULAN</span>
                <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>
                  {filteredData.filter(d => !d.is_empty_day).length} Jadwal Pelayaran
                </strong>
              </div>
            </div>

            <div style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)'
            }}>
              <Ticket size={18} color="#1b449c" />
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', fontWeight: 600 }}>RESERVASI TIKET</span>
                <strong style={{ fontSize: '0.95rem', color: '#1b449c' }}>Tiket Resmi PELNI</strong>
              </div>
            </div>

            <div style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)'
            }}>
              <Database size={18} color={isDbSynced ? '#059669' : '#0284c7'} />
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', fontWeight: 600 }}>SINKRONISASI DATABASE</span>
                <strong style={{ fontSize: '0.95rem', color: isDbSynced ? '#059669' : '#0284c7' }}>
                  {isDbSynced ? 'MySQL Terhubung (Aktif)' : 'PELNI Master Ready'}
                </strong>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Main Content Area */}
      <main style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 24px 60px', width: '100%', flex: 1 }}>

        {/* Search & Filter Bar (Identik dengan format Halaman Jadwal Perjalanan) */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '24px',
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
          marginBottom: '32px'
        }} className="no-print">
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
                  placeholder="Cari kapal, rute, pelabuhan..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <Search size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '13px' }} />
              </div>
            </div>

            {/* Pelabuhan Asal / Tiba Dari */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Pelabuhan Asal (Tiba Dari)</label>
              <select
                className="form-select"
                style={{ width: '100%' }}
                value={selectedAsal}
                onChange={(e) => setSelectedAsal(e.target.value)}
              >
                <option value="">Semua Pelabuhan Asal</option>
                {asalOptions.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* Filter Tanggal */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Tanggal Keberangkatan</label>
              <select
                className="form-select"
                style={{ width: '100%' }}
                value={selectedTanggal}
                onChange={(e) => setSelectedTanggal(e.target.value)}
              >
                <option value="">Semua Tanggal (Bulan Ini)</option>
                {tanggalOptions.map(t => (
                  <option key={t.tgl} value={t.tgl}>{t.label}</option>
                ))}
              </select>
            </div>

            {/* Filter Armada Kapal */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Armada Kapal</label>
              <select
                className="form-select"
                style={{ width: '100%' }}
                value={selectedKapal}
                onChange={(e) => setSelectedKapal(e.target.value)}
              >
                <option value="">Semua Kapal</option>
                {kapalOptions.map(k => (
                  <option key={k} value={k}>KM {k}</option>
                ))}
              </select>
            </div>

            {/* Reset / Refresh Button */}
            <div>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedTanggal('');
                  setSelectedKapal('');
                  setSelectedAsal('');
                  fetchJadwalFromDb();
                }}
                className="btn btn-secondary"
                style={{ width: '100%', height: '42px' }}
                title="Reset semua filter dan refresh data dari database"
              >
                <RefreshCw size={15} className={loadingDb ? 'animate-spin' : ''} />
                <span>Reset Filter</span>
              </button>
            </div>
          </div>
        </div>

        {/* List Title Bar & View Toggle */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Daftar Jadwal Keseluruhan Kapal ({filteredData.filter(d => !d.is_empty_day).length})
            </h2>
            <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
              Waktu operasional ditampilkan dalam zona WIB lokal
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }} className="no-print">
            {/* View Switcher: Card View (Default) vs Table View */}
            <div style={{
              display: 'flex',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              padding: '3px'
            }}>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  background: viewMode === 'cards' ? '#1b449c' : 'transparent',
                  color: viewMode === 'cards' ? '#ffffff' : '#64748b',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.2s'
                }}
                title="Tampilan Kartu Elegan (Sesuai Halaman Jadwal Perjalanan)"
              >
                <LayoutGrid size={14} />
                <span>Kartu Jadwal</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('table')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  background: viewMode === 'table' ? '#1b449c' : 'transparent',
                  color: viewMode === 'table' ? '#ffffff' : '#64748b',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.2s'
                }}
                title="Tampilan Papan Tabel Master"
              >
                <TableProperties size={14} />
                <span>Papan Tabel</span>
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================
            TAMPILAN 1: KARTU JADWAL (IDENTIK DENGAN JADWAL PERJALANAN)
           ======================================================== */}
        {viewMode === 'cards' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {filteredData.length === 0 ? (
              <div style={{
                background: '#ffffff',
                border: '1px dashed #cbd5e1',
                borderRadius: '20px',
                padding: '60px 20px',
                textAlign: 'center',
                color: '#64748b'
              }}>
                <Ship size={42} color="#94a3b8" style={{ margin: '0 auto 16px', display: 'block' }} />
                <h3 style={{ fontSize: '1.2rem', color: '#0f172a', marginBottom: '8px' }}>Tidak Ada Jadwal Ditemukan</h3>
                <p style={{ fontSize: '0.9rem', color: '#64748b', maxWidth: '400px', margin: '0 auto' }}>
                  Tidak ada jadwal yang cocok dengan kata kunci atau filter pencarian Anda saat ini.
                </p>
              </div>
            ) : (
              filteredData.map((j) => {
                // Baris pemisah untuk tanggal tanpa keberangkatan
                if (j.is_empty_day) {
                  return (
                    <div
                      key={j.id}
                      style={{
                        background: '#ffffff',
                        border: '1px dashed #cbd5e1',
                        borderRadius: '14px',
                        padding: '14px 22px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        color: '#64748b'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Calendar size={18} color="#94a3b8" />
                        <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#334155' }}>
                          Hari {j.hari}, Tanggal {j.tgl}
                        </span>
                        <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>• Tidak ada jadwal pelayaran kapal pada tanggal ini</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', background: '#f1f5f9', padding: '3px 10px', borderRadius: '6px', fontWeight: 600 }}>
                        Libur Sandar
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={j.id}
                    onClick={() => openDetail(j)}
                    title="Klik untuk melihat detail lengkap jadwal dan armada kapal"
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
                    {/* Ship Info Column (Sesuai PublicSchedule) */}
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                            KM {j.nama_kapal}
                          </h3>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '3px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: '#1b449c',
                            background: '#eff6ff',
                            border: '1px solid #bfdbfe',
                            padding: '1px 6px',
                            borderRadius: '4px'
                          }}>
                            VOY {j.voy} • CALL {j.call}
                          </span>
                          <span>{j.nama_kapal.includes('SABUK') ? 'Perintis Tol Laut' : 'Penumpang PELNI'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Route Column (Sesuai PublicSchedule) */}
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Rute Pelayaran
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            {j.pelabuhan_asal || 'Pelabuhan Tanjung Perak'}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            {j.pelabuhan_asal_kota || 'Surabaya, Jatim'}
                            {j.tiba_dari && j.tiba_dari !== '-' && (
                              <span style={{ marginLeft: '6px', color: '#c2410c', fontWeight: 600 }}>
                                • Tiba dari: {j.tiba_dari}
                              </span>
                            )}
                          </div>
                        </div>
                        <ArrowRight size={18} color="#1b449c" style={{ flexShrink: 0 }} />
                        <div style={{ maxWidth: '340px' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                            {j.tujuan && j.tujuan !== '-' ? (
                              j.tujuan.split(' - ').map((stop, sIdx, sArr) => (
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
                                  {sIdx < sArr.length - 1 && (
                                    <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>→</span>
                                  )}
                                </React.Fragment>
                              ))
                            ) : (
                              <span style={{ fontWeight: 700, color: '#1b449c' }}>Tujuan</span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                            Daftar Pelabuhan Tujuan
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Times Column (Sesuai PublicSchedule) */}
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Waktu Operasional Kapal (Tj. Perak)
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {/* Waktu Kedatangan (Tiba) */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#c2410c' }}>
                          <Clock size={14} color="#c2410c" />
                          <span>
                            Tiba: <strong>{j.tiba_jam !== '-' ? `${j.tiba_jam} WIB` : 'Pangkalan Awal'}</strong>
                            {j.tiba_jam !== '-' && j.tiba_hari && j.tiba_tgl ? ` (${j.tiba_hari}, Tgl ${j.tiba_tgl})` : ''}
                          </span>
                        </div>
                        {/* Waktu Keberangkatan */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#0f172a' }}>
                          <Clock size={14} color="#059669" />
                          <span>
                            Berangkat: <strong>{j.berangkat_jam !== '-' ? `${j.berangkat_jam} WIB` : 'Dalam Docking'}</strong> ({j.hari}, Tgl {j.tgl})
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions & Status Column (Sesuai PublicSchedule) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <div>{getStatusBadge(j.status)}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <a
                          href="https://www.pelni.co.id/"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="btn btn-secondary btn-sm"
                          style={{
                            padding: '6px 14px',
                            fontSize: '0.8rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: '#eff6ff',
                            borderColor: '#bfdbfe',
                            color: '#1b449c',
                            fontWeight: 700
                          }}
                          title={`Beli tiket kapal KM ${j.nama_kapal} di situs resmi PELNI (Buka Tab Baru)`}
                        >
                          <Ticket size={14} color="#1b449c" />
                          <span>Beli Tiket</span>
                          <ExternalLink size={12} />
                        </a>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetail(j);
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
                );
              })
            )}
          </div>
        )}

        {/* ========================================================
            TAMPILAN 2: PAPAN TABEL (ALTERNATIF JIKA USER INGIN FORMAT TABEL)
           ======================================================== */}
        {viewMode === 'table' && (
          <div style={{
            background: '#ffffff',
            border: '1px solid #94a3b8',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
            overflowX: 'auto',
            borderRadius: '8px'
          }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.83rem',
              fontFamily: '"Plus Jakarta Sans", Arial, Helvetica, sans-serif',
              color: '#0f172a'
            }}>
              <thead>
                <tr style={{
                  background: 'linear-gradient(180deg, #a3c9ec 0%, #8dbbe5 100%)',
                  color: '#00294d',
                  textAlign: 'center',
                  fontWeight: 800
                }}>
                  <th rowSpan="2" style={{ border: '1px solid #7eaed9', padding: '10px 6px', width: '42px' }}>NO</th>
                  <th rowSpan="2" style={{ border: '1px solid #7eaed9', padding: '10px 8px', width: '80px' }}>HARI</th>
                  <th rowSpan="2" style={{ border: '1px solid #7eaed9', padding: '10px 6px', width: '45px' }}>TGL</th>
                  <th rowSpan="2" style={{ border: '1px solid #7eaed9', padding: '10px 14px', textAlign: 'left', minWidth: '170px' }}>NAMA KAPAL</th>
                  <th rowSpan="2" style={{ border: '1px solid #7eaed9', padding: '10px 6px', width: '52px' }}>VOY</th>
                  <th rowSpan="2" style={{ border: '1px solid #7eaed9', padding: '10px 6px', width: '52px' }}>CALL</th>
                  <th colSpan="2" style={{ border: '1px solid #7eaed9', padding: '6px 10px', background: '#93bfe6' }}>TIBA</th>
                  <th colSpan="2" style={{ border: '1px solid #7eaed9', padding: '6px 10px', background: '#93bfe6' }}>KEBERANGKATAN</th>
                </tr>
                <tr style={{
                  background: 'linear-gradient(180deg, #93bfe6 0%, #83b3de 100%)',
                  color: '#00294d',
                  textAlign: 'center',
                  fontWeight: 800
                }}>
                  <th style={{ border: '1px solid #7eaed9', padding: '6px 8px', width: '100px' }}>DARI</th>
                  <th style={{ border: '1px solid #7eaed9', padding: '6px 8px', width: '65px', background: '#fed7aa', color: '#7c2d12' }}>JAM</th>
                  <th style={{ border: '1px solid #7eaed9', padding: '6px 8px', width: '65px', background: '#bae6fd', color: '#0369a1' }}>JAM</th>
                  <th style={{ border: '1px solid #7eaed9', padding: '6px 14px', textAlign: 'left' }}>TUJUAN</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((row, index) => {
                  if (row.is_empty_day) {
                    return (
                      <tr key={row.id || index} style={{ background: '#f8fafc', height: '28px' }}>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', color: '#94a3b8' }}>-</td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 700, color: '#334155' }}>{row.hari}</td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 600 }}>{row.tgl}</td>
                        <td colSpan="7" style={{ border: '1px solid #cbd5e1', padding: '4px 14px', color: '#94a3b8', fontStyle: 'italic', fontSize: '0.78rem' }}>
                          (Tidak ada jadwal kapal pada hari ini)
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={row.id || index} style={{ background: index % 2 === 0 ? '#ffffff' : '#fafafa' }} className="master-table-row">
                      <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '6px 4px', fontWeight: 600 }}>{row.no !== '-' ? row.no : ''}</td>
                      <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '6px 8px', fontWeight: 700 }}>{row.hari}</td>
                      <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '6px 4px', fontWeight: 700 }}>{row.tgl}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px 12px', fontWeight: 800, color: '#1b449c' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <span onClick={() => openDetail(row)} style={{ cursor: 'pointer' }} className="ship-name-link">
                            KM {row.nama_kapal}
                          </span>
                          <a
                            href="https://tiket.pelni.co.id"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              color: '#1b449c',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              background: '#eff6ff',
                              border: '1px solid #bfdbfe',
                              fontSize: '0.72rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              textDecoration: 'none',
                              fontWeight: 700
                            }}
                            className="no-print"
                            title={`Beli tiket KM ${row.nama_kapal} di situs resmi PELNI`}
                          >
                            <Ticket size={11} color="#1b449c" />
                            <span>Beli Tiket</span>
                          </a>
                        </div>
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '6px 4px', fontWeight: 600 }}>{row.voy}</td>
                      <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '6px 4px', fontWeight: 600 }}>{row.call}</td>
                      <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '6px 8px', fontWeight: 700 }}>{row.tiba_dari !== '-' ? row.tiba_dari : ''}</td>
                      <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '6px 6px', background: '#fed7aa', fontWeight: 800, color: '#7c2d12' }}>
                        {row.tiba_jam !== '-' ? (
                          <div>
                            <div>{row.tiba_jam}</div>
                          </div>
                        ) : ''}
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '6px 6px', background: '#bae6fd', fontWeight: 800, color: '#0369a1' }}>{row.berangkat_jam !== '-' ? row.berangkat_jam : ''}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px 12px', fontSize: '0.82rem', fontWeight: 600 }}>{row.tujuan !== '-' ? row.tujuan : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Note */}
        <div style={{
          marginTop: '28px',
          padding: '16px 20px',
          borderRadius: '12px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          fontSize: '0.82rem',
          color: '#64748b'
        }} className="no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={16} color="#1b449c" />
            <span>
              Waktu operasional pelayaran dapat berubah menyesuaikan faktor cuaca laut, pasang surut air, dan arahan Kantor Kesyahbandaran dan Otoritas Pelabuhan (KSOP).
            </span>
          </div>
          <div style={{ fontWeight: 600, color: '#1b449c' }}>
            PT Pelayaran Nasional Indonesia (Persero)
          </div>
        </div>

      </main>

      {/* Modal Detail Jadwal & Kapal (Saat Nama Kapal atau Tombol Detail Diklik) */}
      {selectedDetail && (
        <DetailJadwalModal
          jadwal={selectedDetail}
          showBeliTiket={true}
          onClose={() => setSelectedDetail(null)}
        />
      )}

      {/* Footer Hak Cipta */}
      <footer style={{
        padding: '24px',
        textAlign: 'center',
        borderTop: '1px solid #e2e8f0',
        fontSize: '0.85rem',
        color: '#64748b',
        background: '#ffffff'
      }} className="no-print">
        © {new Date().getFullYear()} Sistem Informasi Jadwal Kapal Laut (SI-KAPAL) - PT Pelayaran Nasional Indonesia (PELNI).
      </footer>

      {/* CSS Print & Hover */}
      <style>{`
        .master-table-row:hover {
          background-color: #f1f5f9 !important;
        }
        .ship-name-link:hover {
          color: #0284c7 !important;
          text-decoration: underline !important;
        }
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          table {
            font-size: 10px !important;
            width: 100% !important;
          }
          th, td {
            padding: 4px !important;
          }
        }
      `}</style>

    </div>
  );
}
