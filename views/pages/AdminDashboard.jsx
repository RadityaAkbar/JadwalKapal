import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../src/api';
import {
  Ship, Anchor, Calendar, Clock, Plus, Trash2, Edit3, CheckCircle2,
  AlertTriangle, ArrowRight, RefreshCw, X, Shield, Users, MapPin, Eye,
  Radio, ExternalLink, Search, Filter, FileSpreadsheet
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DetailJadwalModal from '../components/DetailJadwalModal';

export default function AdminDashboard() {
  const { admin, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Active tab: 'jadwal' | 'kapal' | 'pelabuhan'
  const [activeTab, setActiveTab] = useState('jadwal');

  // Data states
  const [jadwalList, setJadwalList] = useState([]);
  const [kapalList, setKapalList] = useState([]);
  const [pelabuhanList, setPelabuhanList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [editingKapal, setEditingKapal] = useState(null);
  const [editingJadwal, setEditingJadwal] = useState(null);
  const [editingPelabuhan, setEditingPelabuhan] = useState(null);

  // Modal states
  const [showJadwalModal, setShowJadwalModal] = useState(false);
  const [showKapalModal, setShowKapalModal] = useState(false);
  const [showPelabuhanModal, setShowPelabuhanModal] = useState(false);

  // Filter & Search states
  const [jadwalSearch, setJadwalSearch] = useState('');
  const [jadwalFilterStatus, setJadwalFilterStatus] = useState('');
  const [jadwalFilterKapal, setJadwalFilterKapal] = useState('');
  const [jadwalFilterTujuan, setJadwalFilterTujuan] = useState('');
  const [jadwalFilterTanggal, setJadwalFilterTanggal] = useState('');
  const [jadwalFilterBulan, setJadwalFilterBulan] = useState('');
  const [jadwalSortBy, setJadwalSortBy] = useState('waktu_berangkat'); // 'waktu_berangkat' | 'waktu_tiba'
  const [jadwalSortOrder, setJadwalSortOrder] = useState('desc'); // 'desc' | 'asc'

  const [kapalSearch, setKapalSearch] = useState('');
  const [kapalFilterJenis, setKapalFilterJenis] = useState('');

  const [pelabuhanSearch, setPelabuhanSearch] = useState('');
  const [tujuanSearch, setTujuanSearch] = useState('');

  // Form states
  const [newJadwal, setNewJadwal] = useState({
    kapal_id: '',
    pelabuhan_asal_id: '',
    pelabuhan_tujuan_id: '',
    waktu_berangkat: '',
    waktu_tiba: '',
    status: 'Terjadwal',
    voy: '',
    call_number: '',
    rute_tujuan: '',
    tiba_dari: ''
  });

  const [newKapal, setNewKapal] = useState({
    nama_kapal: '',
    jenis_kapal: 'Kapal Feri',
    kapasitas: '',
    tracking_url: ''
  });

  const [newPelabuhan, setNewPelabuhan] = useState({
    nama_pelabuhan: '',
    kota: ''
  });

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Fetch all data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [resJadwal, resKapal, resPelabuhan] = await Promise.all([
        api.get('/api/jadwal'),
        api.get('/api/kapal'),
        api.get('/api/pelabuhan')
      ]);
      setJadwalList(resJadwal.data);
      setKapalList(resKapal.data);
      setPelabuhanList(resPelabuhan.data);

      const perakPort = resPelabuhan.data.find(p => p.nama_pelabuhan?.toLowerCase().includes('perak'));
      if (perakPort) {
        setNewJadwal(prev => ({ ...prev, pelabuhan_asal_id: prev.pelabuhan_asal_id || perakPort.id }));
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      showFeedback('error', 'Gagal memuat data dari server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: '', message: '' }), 4000);
  };

  // Helper komponen dropdown yang bisa diketik (searchable select)
  const SearchableSelect = ({ label, value, options, onChange, placeholder = 'Ketik untuk mencari...', required = false }) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const selectedOption = options.find((o) => String(o.value) === String(value));

    const filteredOpts = options.filter((o) =>
      o.label.toLowerCase().includes(query.toLowerCase())
    );

    return (
      <div className="form-group" style={{ position: 'relative' }}>
        <label className="form-label">{label}</label>
        <input
          type="text"
          required={required && !value}
          className="form-input"
          placeholder={selectedOption ? selectedOption.label : placeholder}
          value={open ? query : (selectedOption ? selectedOption.label : query)}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
        />
        {open && (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            maxHeight: '180px',
            overflowY: 'auto',
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.15)',
            zIndex: 200,
            marginTop: '4px'
          }}>
            {filteredOpts.length === 0 ? (
              <div style={{ padding: '10px 12px', fontSize: '0.82rem', color: '#64748b' }}>
                Tidak ditemukan
              </div>
            ) : (
              filteredOpts.map((opt) => (
                <div
                  key={opt.value}
                  onMouseDown={() => {
                    onChange(opt.value);
                    setQuery(opt.label);
                    setOpen(false);
                  }}
                  style={{
                    padding: '8px 12px',
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    background: String(opt.value) === String(value) ? '#eff6ff' : '#ffffff',
                    color: String(opt.value) === String(value) ? '#1b449c' : '#0f172a',
                    fontWeight: String(opt.value) === String(value) ? 700 : 500,
                    borderBottom: '1px solid #f1f5f9'
                  }}
                >
                  {opt.label}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  };

  // Helper input tanggal & waktu 24 jam (tanpa AM/PM)
  const renderDateTime24h = (label, value, onChange) => {
    const [datePart, timePart] = (value || '').split('T');
    const [hourPart = '00', minPart = '00'] = (timePart || '').split(':');

    const updateVal = (newDate, newHour, newMin) => {
      if (!newDate) {
        onChange('');
        return;
      }
      onChange(`${newDate}T${newHour}:${newMin}`);
    };

    return (
      <div className="form-group">
        <label className="form-label">{label} (24 Jam)</label>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <input
            type="date"
            required
            className="form-input"
            style={{ flex: 1, minWidth: '130px' }}
            value={datePart || ''}
            onChange={(e) => updateVal(e.target.value, hourPart || '00', minPart || '00')}
          />
          <select
            className="form-select"
            style={{ width: '68px', padding: '8px 6px' }}
            value={hourPart || '00'}
            onChange={(e) => updateVal(datePart || new Date().toISOString().slice(0, 10), e.target.value, minPart || '00')}
            title="Jam (00-23)"
          >
            {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')).map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
          <span style={{ fontWeight: 700, color: '#64748b' }}>:</span>
          <select
            className="form-select"
            style={{ width: '68px', padding: '8px 6px' }}
            value={minPart || '00'}
            onChange={(e) => updateVal(datePart || new Date().toISOString().slice(0, 10), hourPart || '00', e.target.value)}
            title="Menit (00-59)"
          >
            {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  // Helper format tanggal ke format YYYY-MM-DDTHH:mm untuk input datetime-local
  const formatDateTimeLocal = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  // Helper format nama pelabuhan singkat untuk rute_tujuan
  const formatPortShort = (nama) =>
    (nama || '').replace(/^Pelabuhan\s+/i, '').replace(/\s*\([^)]*\)/g, '').trim().toUpperCase();

  // Helper toggle multi-select pelabuhan tujuan
  const handleToggleTujuan = (stateSetter, currentData, portId) => {
    const currentIds = Array.isArray(currentData.selected_tujuan_ids)
      ? currentData.selected_tujuan_ids
      : (currentData.pelabuhan_tujuan_id ? [String(currentData.pelabuhan_tujuan_id)] : []);

    const idStr = String(portId);
    const exists = currentIds.includes(idStr);
    const nextIds = exists ? currentIds.filter((id) => id !== idStr) : [...currentIds, idStr];

    const nextRute = nextIds
      .map((id) => {
        const found = pelabuhanList.find((p) => String(p.id) === id);
        return found ? formatPortShort(found.nama_pelabuhan) : '';
      })
      .filter(Boolean)
      .join(' - ');

    stateSetter({
      ...currentData,
      selected_tujuan_ids: nextIds,
      pelabuhan_tujuan_id: nextIds.length > 0 ? nextIds[0] : '',
      rute_tujuan: nextRute
    });
  };

  // Helper buka edit jadwal
  const handleOpenEditJadwal = (item) => {
    // Coba cocokkan rute_tujuan dengan pelabuhanList agar multi-select terisi otomatis
    let matchedIds = [];
    if (item.rute_tujuan) {
      const stops = item.rute_tujuan.split(' - ').map((s) => s.trim().toUpperCase());
      matchedIds = stops
        .map((stop) => {
          const found = pelabuhanList.find((p) => {
            const short = formatPortShort(p.nama_pelabuhan);
            return short === stop || p.nama_pelabuhan.toUpperCase().includes(stop) || stop.includes(short);
          });
          return found ? String(found.id) : null;
        })
        .filter(Boolean);
    }
    if (matchedIds.length === 0 && item.pelabuhan_tujuan_id) {
      matchedIds = [String(item.pelabuhan_tujuan_id)];
    }

    setEditingJadwal({
      id: item.id,
      kapal_id: item.kapal_id || '',
      pelabuhan_asal_id: item.pelabuhan_asal_id || '',
      pelabuhan_tujuan_id: item.pelabuhan_tujuan_id || '',
      selected_tujuan_ids: matchedIds,
      waktu_berangkat: formatDateTimeLocal(item.waktu_berangkat),
      waktu_tiba: formatDateTimeLocal(item.waktu_tiba),
      status: item.status || 'Terjadwal',
      voy: item.voy || '',
      call_number: item.call_number || '',
      rute_tujuan: item.rute_tujuan || '',
      tiba_dari: item.tiba_dari || ''
    });
  };

  const handleUpdateJadwal = async (e) => {
    e.preventDefault();
    if (!editingJadwal) return;
    if (editingJadwal.waktu_tiba && editingJadwal.waktu_berangkat && new Date(editingJadwal.waktu_tiba) >= new Date(editingJadwal.waktu_berangkat)) {
      showFeedback('error', 'Waktu tiba di pelabuhan harus lebih dulu daripada waktu berangkat!');
      return;
    }
    try {
      await api.put(`/api/jadwal/${editingJadwal.id}`, editingJadwal);
      showFeedback('success', 'Data jadwal berhasil diperbarui!');
      setEditingJadwal(null);
      fetchData();
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Gagal memperbarui jadwal');
    }
  };

  // Helper buka edit pelabuhan
  const handleOpenEditPelabuhan = (p) => {
    setEditingPelabuhan({
      id: p.id,
      nama_pelabuhan: p.nama_pelabuhan,
      kota: p.kota
    });
  };

  const handleUpdatePelabuhan = async (e) => {
    e.preventDefault();
    if (!editingPelabuhan) return;
    try {
      await api.put(`/api/pelabuhan/${editingPelabuhan.id}`, editingPelabuhan);
      showFeedback('success', 'Data pelabuhan berhasil diperbarui!');
      setEditingPelabuhan(null);
      fetchData();
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Gagal memperbarui pelabuhan');
    }
  };

  // Filter & Search computation
  const filteredJadwalList = useMemo(() => {
    return jadwalList.filter((j) => {
      const term = jadwalSearch.toLowerCase();
      const matchSearch = !jadwalSearch ||
        (j.Kapal?.nama_kapal && j.Kapal.nama_kapal.toLowerCase().includes(term)) ||
        (j.PelabuhanAsal?.nama_pelabuhan && j.PelabuhanAsal.nama_pelabuhan.toLowerCase().includes(term)) ||
        (j.PelabuhanTujuan?.nama_pelabuhan && j.PelabuhanTujuan.nama_pelabuhan.toLowerCase().includes(term)) ||
        (j.rute_tujuan && j.rute_tujuan.toLowerCase().includes(term)) ||
        (j.voy && j.voy.toLowerCase().includes(term)) ||
        (j.tiba_dari && j.tiba_dari.toLowerCase().includes(term));

      const matchStatus = !jadwalFilterStatus || j.status === jadwalFilterStatus;
      const matchKapal = !jadwalFilterKapal || String(j.kapal_id) === String(jadwalFilterKapal);
      const matchTujuan = !jadwalFilterTujuan || String(j.pelabuhan_tujuan_id) === String(jadwalFilterTujuan);

      const matchTanggal = !jadwalFilterTanggal || (() => {
        if (!j.waktu_berangkat) return false;
        const d = new Date(j.waktu_berangkat);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}` === jadwalFilterTanggal;
      })();

      const matchBulan = !jadwalFilterBulan || (() => {
        if (!j.waktu_berangkat) return false;
        const d = new Date(j.waktu_berangkat);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        return `${yyyy}-${mm}` === jadwalFilterBulan;
      })();

      return matchSearch && matchStatus && matchKapal && matchTujuan && matchTanggal && matchBulan;
    }).sort((a, b) => {
      const dateA = a[jadwalSortBy] ? new Date(a[jadwalSortBy]).getTime() : 0;
      const dateB = b[jadwalSortBy] ? new Date(b[jadwalSortBy]).getTime() : 0;
      return jadwalSortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });
  }, [jadwalList, jadwalSearch, jadwalFilterStatus, jadwalFilterKapal, jadwalFilterTujuan, jadwalFilterTanggal, jadwalFilterBulan, jadwalSortBy, jadwalSortOrder]);

  // Export jadwal ke file Excel (.xls) sesuai format Papan Master PELNI
  const handleExportExcel = () => {
    if (filteredJadwalList.length === 0) {
      showFeedback('error', 'Tidak ada data jadwal untuk diekspor.');
      return;
    }

    const hariNames = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
    const bulanNames = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];

    let bulanTitle = '';
    if (jadwalFilterBulan) {
      const [y, m] = jadwalFilterBulan.split('-').map(Number);
      bulanTitle = `BULAN ${bulanNames[m - 1]} ${y}`;
    } else {
      const firstDate = filteredJadwalList[0]?.waktu_berangkat ? new Date(filteredJadwalList[0].waktu_berangkat) : new Date();
      bulanTitle = `BULAN ${bulanNames[firstDate.getMonth()]} ${firstDate.getFullYear()}`;
    }

    const formatJamDot = (dateStr) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return `${hh}.${mm}`;
    };

    const escapeHtml = (val) =>
      String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const sortedList = [...filteredJadwalList].sort(
      (a, b) => new Date(a.waktu_berangkat) - new Date(b.waktu_berangkat)
    );

    const rowsHtml = sortedList.map((j, idx) => {
      const depDate = j.waktu_berangkat ? new Date(j.waktu_berangkat) : new Date();
      const hari = hariNames[depDate.getDay()];
      const tgl = depDate.getDate();
      const namaKapal = (j.Kapal?.nama_kapal || '-').replace(/^KM\s+/i, '').toUpperCase();
      const voy = j.voy || '';
      const call = j.call_number || '';
      const tibaDari = (j.tiba_dari || '').toUpperCase();
      const tibaJam = formatJamDot(j.waktu_tiba);
      const berangkatJam = formatJamDot(j.waktu_berangkat);
      const tujuan = (j.rute_tujuan || j.PelabuhanTujuan?.nama_pelabuhan || '').toUpperCase();

      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td style="text-align:center;">${escapeHtml(hari)}</td>
          <td style="text-align:center;">${tgl}</td>
          <td style="text-align:left;">${escapeHtml(namaKapal)}</td>
          <td style="text-align:center;">${escapeHtml(voy)}</td>
          <td style="text-align:center;">${escapeHtml(call)}</td>
          <td style="text-align:center;">${escapeHtml(tibaDari)}</td>
          <td style="text-align:center;background:#fce4d6;mso-number-format:'\\@';">${escapeHtml(tibaJam)}</td>
          <td style="text-align:center;background:#d9e1f2;mso-number-format:'\\@';">${escapeHtml(berangkatJam)}</td>
          <td style="text-align:left;">${escapeHtml(tujuan)}</td>
        </tr>
      `;
    }).join('');

    const tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <style>
          table { border-collapse: collapse; font-family: Arial, sans-serif; font-size: 10pt; }
          th, td { border: 1px solid #000000; padding: 4px 6px; vertical-align: middle; }
        </style>
      </head>
      <body>
        <table>
          <tr>
            <td colspan="10" style="border:none;text-align:center;font-weight:bold;font-size:13pt;">JADWAL KAPAL PENUMPANG DAN PERINTIS CABANG SURABAYA</td>
          </tr>
          <tr>
            <td colspan="10" style="border:none;text-align:center;font-weight:bold;font-size:12pt;padding-bottom:10px;">${escapeHtml(bulanTitle)}</td>
          </tr>
          <thead>
            <tr style="background:#b4c6e7;font-weight:bold;text-align:center;">
              <th rowspan="2">NO</th>
              <th rowspan="2">HARI</th>
              <th rowspan="2">TGL</th>
              <th rowspan="2">NAMA KAPAL</th>
              <th rowspan="2">VOY</th>
              <th rowspan="2">CALL</th>
              <th colspan="2">TIBA</th>
              <th colspan="2">KEBERANGKATAN</th>
            </tr>
            <tr style="background:#b4c6e7;font-weight:bold;text-align:center;">
              <th>DARI</th>
              <th>JAM</th>
              <th>JAM</th>
              <th>TUJUAN</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const suffix = jadwalFilterBulan || jadwalFilterTanggal || new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `JADWAL_KAPAL_PELNI_${suffix}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showFeedback('success', `Berhasil mengekspor ${sortedList.length} jadwal ke Excel!`);
  };

  const filteredKapalList = useMemo(() => {
    return kapalList.filter((k) => {
      const term = kapalSearch.toLowerCase();
      const matchSearch = !kapalSearch ||
        (k.nama_kapal && k.nama_kapal.toLowerCase().includes(term)) ||
        (k.jenis_kapal && k.jenis_kapal.toLowerCase().includes(term));

      const matchJenis = !kapalFilterJenis || k.jenis_kapal === kapalFilterJenis;
      return matchSearch && matchJenis;
    });
  }, [kapalList, kapalSearch, kapalFilterJenis]);

  const filteredPelabuhanList = useMemo(() => {
    return pelabuhanList.filter((p) => {
      const term = pelabuhanSearch.toLowerCase();
      return !pelabuhanSearch ||
        (p.nama_pelabuhan && p.nama_pelabuhan.toLowerCase().includes(term)) ||
        (p.kota && p.kota.toLowerCase().includes(term));
    });
  }, [pelabuhanList, pelabuhanSearch]);

  // Handler CRUD Jadwal
  const handleCreateJadwal = async (e) => {
    e.preventDefault();
    if (newJadwal.waktu_tiba && newJadwal.waktu_berangkat && new Date(newJadwal.waktu_tiba) >= new Date(newJadwal.waktu_berangkat)) {
      showFeedback('error', 'Waktu tiba di pelabuhan harus lebih dulu daripada waktu berangkat!');
      return;
    }
    try {
      await api.post('/api/jadwal', newJadwal);
      showFeedback('success', 'Jadwal kapal berhasil ditambahkan!');
      setShowJadwalModal(false);
      setNewJadwal({
        kapal_id: '',
        pelabuhan_asal_id: '',
        pelabuhan_tujuan_id: '',
        waktu_berangkat: '',
        waktu_tiba: '',
        status: 'Terjadwal',
        voy: '',
        call_number: '',
        rute_tujuan: ''
      });
      fetchData();
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Gagal menambah jadwal');
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.put(`/api/jadwal/${id}`, { status });
      showFeedback('success', `Status jadwal berhasil diubah ke ${status}`);
      fetchData();
    } catch (err) {
      showFeedback('error', 'Gagal memperbarui status');
    }
  };

  const handleDeleteJadwal = async (id) => {
    if (!window.confirm('Yakin ingin menghapus jadwal ini?')) return;
    try {
      await api.delete(`/api/jadwal/${id}`);
      showFeedback('success', 'Jadwal berhasil dihapus');
      fetchData();
    } catch (err) {
      showFeedback('error', 'Gagal menghapus jadwal');
    }
  };

  // Handler CRUD Kapal
  const handleCreateKapal = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/kapal', newKapal);
      showFeedback('success', 'Kapal baru berhasil didaftarkan!');
      setShowKapalModal(false);
      setNewKapal({ nama_kapal: '', jenis_kapal: 'Kapal Feri', kapasitas: '', tracking_url: '' });
      fetchData();
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Gagal menambah kapal');
    }
  };

  const handleUpdateKapal = async (e) => {
    e.preventDefault();
    if (!editingKapal) return;
    try {
      await api.put(`/api/kapal/${editingKapal.id}`, editingKapal);
      showFeedback('success', 'Data kapal & link pelacak berhasil diperbarui!');
      setEditingKapal(null);
      fetchData();
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Gagal memperbarui kapal');
    }
  };

  const handleDeleteKapal = async (id) => {
    if (!window.confirm('Hapus data kapal ini?')) return;
    try {
      await api.delete(`/api/kapal/${id}`);
      showFeedback('success', 'Kapal berhasil dihapus');
      fetchData();
    } catch (err) {
      showFeedback('error', 'Gagal menghapus kapal');
    }
  };

  // Handler CRUD Pelabuhan
  const handleCreatePelabuhan = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/pelabuhan', newPelabuhan);
      showFeedback('success', 'Pelabuhan baru berhasil ditambahkan!');
      setShowPelabuhanModal(false);
      setNewPelabuhan({ nama_pelabuhan: '', kota: '' });
      fetchData();
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Gagal menambah pelabuhan');
    }
  };

  const handleDeletePelabuhan = async (id) => {
    if (!window.confirm('Hapus pelabuhan ini?')) return;
    try {
      await api.delete(`/api/pelabuhan/${id}`);
      showFeedback('success', 'Pelabuhan berhasil dihapus');
      fetchData();
    } catch (err) {
      showFeedback('error', 'Gagal menghapus pelabuhan');
    }
  };

  if (authLoading || (!isAuthenticated && !admin)) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <p style={{ color: '#94a3b8' }}>Memuat autentikasi...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 24px', width: '100%' }}>
      {/* Feedback Toast */}
      {feedback.message && (
        <div style={{
          position: 'fixed',
          top: '90px',
          right: '24px',
          zIndex: 999,
          padding: '14px 20px',
          borderRadius: '12px',
          background: feedback.type === 'success' ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)',
          color: '#ffffff',
          fontWeight: 600,
          boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }} className="animate-fade">
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Top Banner / Welcome */}
      <div style={{
        background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)',
        border: '1px solid #bfdbfe',
        borderRadius: '20px',
        padding: '28px 32px',
        marginBottom: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '20px',
        boxShadow: '0 4px 16px rgba(27, 68, 156, 0.06)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <div style={{
            background: '#ffffff',
            padding: '8px 18px',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            flexShrink: 0
          }}>
            <img
              src="/pelni-logo.png"
              alt="Logo PELNI"
              style={{ height: '32px', width: 'auto', objectFit: 'contain' }}
            />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span className="badge badge-terjadwal">
                <Shield size={12} /> Administrator Sistem
              </span>
            </div>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
              Dashboard Manajemen Pelayaran
            </h1>
            <p style={{ color: '#475569', fontSize: '0.95rem', margin: '4px 0 0' }}>
              Selamat datang, <strong style={{ color: '#1b449c' }}>{admin?.nama || admin?.username}</strong>. Kelola jadwal keberangkatan kapal secara real-time.
            </p>
          </div>
        </div>

        <button onClick={fetchData} className="btn btn-secondary btn-sm" style={{ fontWeight: 600 }}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} color="#1b449c" />
          <span>Segarkan Data</span>
        </button>
      </div>

      {/* Metrics Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '20px',
        marginBottom: '32px'
      }}>
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px 24px',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.04em' }}>TOTAL JADWAL</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: '#eff6ff', color: '#1b449c' }}>
              <Calendar size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a' }}>{jadwalList.length}</div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px' }}>Terjadwal & Aktif</div>
        </div>

        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px 24px',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.04em' }}>ARMADA KAPAL</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: '#ecfdf5', color: '#059669' }}>
              <Ship size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a' }}>{kapalList.length}</div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px' }}>Kapal Siap Operasi</div>
        </div>

        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px 24px',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.04em' }}>PELABUHAN</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: '#eef2ff', color: '#4338ca' }}>
              <MapPin size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a' }}>{pelabuhanList.length}</div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px' }}>Titik Singgah & Sandar</div>
        </div>

        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px 24px',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 700, letterSpacing: '0.04em' }}>STATUS OPERASIONAL</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: '#ecfdf5', color: '#059669' }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#059669', marginTop: '6px' }}>Sistem Normal</div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '6px' }}>Database Terhubung</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        borderBottom: '1px solid #e2e8f0',
        paddingBottom: '14px',
        marginBottom: '24px'
      }}>
        <button
          onClick={() => setActiveTab('jadwal')}
          style={{
            padding: '10px 20px',
            borderRadius: '10px',
            border: 'none',
            background: activeTab === 'jadwal' ? '#1b449c' : '#ffffff',
            color: activeTab === 'jadwal' ? '#ffffff' : '#64748b',
            boxShadow: activeTab === 'jadwal' ? '0 4px 12px rgba(27, 68, 156, 0.25)' : 'none',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s'
          }}
        >
          <Calendar size={18} />
          <span>Kelola Jadwal ({jadwalList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('kapal')}
          style={{
            padding: '10px 20px',
            borderRadius: '10px',
            border: 'none',
            background: activeTab === 'kapal' ? '#1b449c' : '#ffffff',
            color: activeTab === 'kapal' ? '#ffffff' : '#64748b',
            boxShadow: activeTab === 'kapal' ? '0 4px 12px rgba(27, 68, 156, 0.25)' : 'none',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s'
          }}
        >
          <Ship size={18} />
          <span>Armada Kapal ({kapalList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('pelabuhan')}
          style={{
            padding: '10px 20px',
            borderRadius: '10px',
            border: 'none',
            background: activeTab === 'pelabuhan' ? '#1b449c' : '#ffffff',
            color: activeTab === 'pelabuhan' ? '#ffffff' : '#64748b',
            boxShadow: activeTab === 'pelabuhan' ? '0 4px 12px rgba(27, 68, 156, 0.25)' : 'none',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s'
          }}
        >
          <Anchor size={18} />
          <span>Pelabuhan ({pelabuhanList.length})</span>
        </button>
      </div>

      {/* TAB CONTENT: 1. JADWAL */}
      {activeTab === 'jadwal' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Daftar Jadwal Keberangkatan & Kedatangan ({filteredJadwalList.length})
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleExportExcel}
                className="btn btn-secondary btn-sm"
                style={{ background: '#ecfdf5', borderColor: '#6ee7b7', color: '#047857', fontWeight: 700 }}
              >
                <FileSpreadsheet size={16} color="#059669" />
                <span>Export Excel</span>
              </button>
              <button onClick={() => setShowJadwalModal(true)} className="btn btn-primary btn-sm">
                <Plus size={16} />
                <span>Tambah Jadwal Baru</span>
              </button>
            </div>
          </div>

          {/* Search & Filter Bar Jadwal */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '18px 20px',
            marginBottom: '20px',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '14px',
              alignItems: 'flex-end'
            }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Cari Jadwal</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ width: '100%', paddingLeft: '36px', height: '38px', fontSize: '0.88rem' }}
                    placeholder="Nama kapal, rute, voy, tiba..."
                    value={jadwalSearch}
                    onChange={(e) => setJadwalSearch(e.target.value)}
                  />
                  <Search size={15} color="#64748b" style={{ position: 'absolute', left: '12px', top: '11px' }} />
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Filter Status</label>
                <select
                  className="form-select"
                  style={{ width: '100%', height: '38px', fontSize: '0.88rem' }}
                  value={jadwalFilterStatus}
                  onChange={(e) => setJadwalFilterStatus(e.target.value)}
                >
                  <option value="">Semua Status</option>
                  <option value="Terjadwal">Terjadwal</option>
                  <option value="Berangkat">Berangkat</option>
                  <option value="Tiba">Tiba</option>
                  <option value="Tertunda">Tertunda</option>
                  <option value="Batal">Batal</option>
                </select>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Filter Kapal</label>
                <select
                  className="form-select"
                  style={{ width: '100%', height: '38px', fontSize: '0.88rem' }}
                  value={jadwalFilterKapal}
                  onChange={(e) => setJadwalFilterKapal(e.target.value)}
                >
                  <option value="">Semua Kapal</option>
                  {kapalList.map((k) => (
                    <option key={k.id} value={k.id}>{k.nama_kapal}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Pelabuhan Tujuan</label>
                <select
                  className="form-select"
                  style={{ width: '100%', height: '38px', fontSize: '0.88rem' }}
                  value={jadwalFilterTujuan}
                  onChange={(e) => setJadwalFilterTujuan(e.target.value)}
                >
                  <option value="">Semua Tujuan</option>
                  {pelabuhanList.map((p) => (
                    <option key={p.id} value={p.id}>{p.nama_pelabuhan}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Filter Bulan</label>
                <input
                  type="month"
                  className="form-input"
                  style={{ width: '100%', height: '38px', fontSize: '0.88rem' }}
                  value={jadwalFilterBulan}
                  onChange={(e) => setJadwalFilterBulan(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Tanggal Berangkat</label>
                <input
                  type="date"
                  className="form-input"
                  style={{ width: '100%', height: '38px', fontSize: '0.88rem' }}
                  value={jadwalFilterTanggal}
                  onChange={(e) => setJadwalFilterTanggal(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Urutkan Berdasarkan</label>
                <select
                  className="form-select"
                  style={{ width: '100%', height: '38px', fontSize: '0.88rem' }}
                  value={jadwalSortBy}
                  onChange={(e) => setJadwalSortBy(e.target.value)}
                >
                  <option value="waktu_berangkat">Tanggal Berangkat</option>
                  <option value="waktu_tiba">Tanggal Tiba</option>
                </select>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Urutan</label>
                <select
                  className="form-select"
                  style={{ width: '100%', height: '38px', fontSize: '0.88rem' }}
                  value={jadwalSortOrder}
                  onChange={(e) => setJadwalSortOrder(e.target.value)}
                >
                  <option value="desc">Terakhir / Terbaru (Desc)</option>
                  <option value="asc">Terawal / Terlama (Asc)</option>
                </select>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    setJadwalSearch('');
                    setJadwalFilterStatus('');
                    setJadwalFilterKapal('');
                    setJadwalFilterTujuan('');
                    setJadwalFilterTanggal('');
                    setJadwalFilterBulan('');
                    setJadwalSortBy('waktu_berangkat');
                    setJadwalSortOrder('desc');
                  }}
                  className="btn btn-secondary"
                  style={{ width: '100%', height: '38px', fontSize: '0.85rem' }}
                >
                  <RefreshCw size={14} />
                  <span>Reset Filter</span>
                </button>
              </div>
            </div>
          </div>

          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
            overflow: 'hidden'
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                    <th style={{ padding: '16px' }}>Kapal</th>
                    <th style={{ padding: '16px' }}>Rute Perjalanan</th>
                    <th style={{ padding: '16px' }}>Waktu Berangkat</th>
                    <th style={{ padding: '16px' }}>Waktu Tiba</th>
                    <th style={{ padding: '16px' }}>Status Saat Ini</th>
                    <th style={{ padding: '16px', textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJadwalList.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>
                        Tidak ada data jadwal kapal yang sesuai dengan pencarian atau filter Anda.
                      </td>
                    </tr>
                  ) : (
                    filteredJadwalList.map((j) => (
                      <tr key={j.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '16px' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{j.Kapal?.nama_kapal || 'N/A'}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            {j.Kapal?.jenis_kapal}
                            {(j.voy || j.call_number) && (
                              <span style={{ marginLeft: '6px', color: '#1b449c', fontWeight: 600 }}>
                                • Voy {j.voy || '-'}/{j.call_number || '-'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ color: '#0f172a', fontWeight: 600 }}>{j.PelabuhanAsal?.nama_pelabuhan}</span>
                            <ArrowRight size={14} color="#1b449c" />
                            <span style={{ color: '#1b449c', fontWeight: 700 }}>
                              {j.rute_tujuan ? `Pelabuhan ${j.rute_tujuan.split(' - ')[0].trim()}` : j.PelabuhanTujuan?.nama_pelabuhan}
                            </span>
                          </div>
                          {j.rute_tujuan && (
                            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={j.rute_tujuan}>
                              <strong>Trayek:</strong> {j.rute_tujuan}
                            </div>
                          )}
                          {j.tiba_dari && (
                            <div style={{ fontSize: '0.72rem', color: '#c2410c', marginTop: '2px', fontWeight: 600 }}>
                              Tiba dari: {j.tiba_dari}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '16px', color: '#334155' }}>
                          {new Date(j.waktu_berangkat).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                        </td>
                        <td style={{ padding: '16px', color: '#334155' }}>
                          {new Date(j.waktu_tiba).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                        </td>
                        <td style={{ padding: '16px' }}>
                          <select
                            value={j.status}
                            onChange={(e) => handleUpdateStatus(j.id, e.target.value)}
                            className="form-select"
                            style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                          >
                            <option value="Terjadwal">Terjadwal</option>
                            <option value="Berangkat">Berangkat</option>
                            <option value="Tiba">Tiba</option>
                            <option value="Tertunda">Tertunda</option>
                            <option value="Batal">Batal</option>
                          </select>
                        </td>
                        <td style={{ padding: '16px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              onClick={() => handleOpenEditJadwal(j)}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '6px 9px' }}
                              title="Edit Jadwal Pelayaran"
                            >
                              <Edit3 size={14} color="#1b449c" />
                            </button>
                            <button
                              onClick={() => setSelectedDetail(j)}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '6px 9px' }}
                              title="Lihat Detail Jadwal & Kapal"
                            >
                              <Eye size={14} color="#0284c7" />
                            </button>
                            <button
                              onClick={() => handleDeleteJadwal(j.id)}
                              className="btn btn-danger btn-sm"
                              style={{ padding: '6px 9px' }}
                              title="Hapus Jadwal"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 2. KAPAL */}
      {activeTab === 'kapal' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Daftar Armada Kapal ({filteredKapalList.length})
            </h2>
            <button onClick={() => setShowKapalModal(true)} className="btn btn-primary btn-sm">
              <Plus size={16} />
              <span>Daftarkan Kapal Baru</span>
            </button>
          </div>

          {/* Search & Filter Bar Kapal */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '20px',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
              alignItems: 'flex-end'
            }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Cari Nama Kapal</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ width: '100%', paddingLeft: '36px', height: '38px', fontSize: '0.88rem' }}
                    placeholder="Ketik nama kapal..."
                    value={kapalSearch}
                    onChange={(e) => setKapalSearch(e.target.value)}
                  />
                  <Search size={15} color="#64748b" style={{ position: 'absolute', left: '12px', top: '11px' }} />
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', marginBottom: '6px' }}>Jenis Kapal</label>
                <select
                  className="form-select"
                  style={{ width: '100%', height: '38px', fontSize: '0.88rem' }}
                  value={kapalFilterJenis}
                  onChange={(e) => setKapalFilterJenis(e.target.value)}
                >
                  <option value="">Semua Jenis Kapal</option>
                  <option value="Kapal Penumpang Pelni">Kapal Penumpang Pelni</option>
                  <option value="Kapal Perintis Tol Laut">Kapal Perintis Tol Laut</option>
                  <option value="Ro-Ro Eksekutif Pelni">Ro-Ro Eksekutif Pelni</option>
                  <option value="Kapal Feri">Kapal Feri</option>
                  <option value="Kapal Cepat">Kapal Cepat</option>
                </select>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    setKapalSearch('');
                    setKapalFilterJenis('');
                  }}
                  className="btn btn-secondary"
                  style={{ width: '100%', height: '38px', fontSize: '0.85rem' }}
                >
                  <RefreshCw size={14} />
                  <span>Reset Filter</span>
                </button>
              </div>
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '18px'
          }}>
            {filteredKapalList.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', padding: '36px', textAlign: 'center', color: '#64748b', background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                Tidak ada data kapal yang cocok dengan pencarian.
              </div>
            ) : (
              filteredKapalList.map((k) => (
                <div key={k.id} style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div style={{
                        padding: '8px',
                        borderRadius: '10px',
                        background: '#eff6ff',
                        color: '#1b449c'
                      }}>
                        <Ship size={20} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => setEditingKapal(k)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '5px 8px' }}
                          title="Edit Data & Link Pelacak Kapal"
                        >
                          <Edit3 size={14} color="#1b449c" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKapal(k.id)}
                          className="btn btn-danger btn-sm"
                          style={{ padding: '5px 8px' }}
                          title="Hapus Kapal"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>
                      {k.nama_kapal}
                    </h3>
                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{k.jenis_kapal}</div>

                    {/* Info Link Tracking VesselFinder */}
                    <div style={{ marginTop: '12px', fontSize: '0.78rem' }}>
                      <span style={{ color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: 600 }}>Pelacak Langsung:</span>
                      <a
                        href={k.tracking_url || `https://www.vesselfinder.com/vessels?name=${encodeURIComponent(k.nama_kapal)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: '#1b449c',
                          background: '#eff6ff',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #bfdbfe',
                          textDecoration: 'none',
                          fontWeight: 600
                        }}
                        title="Klik untuk menguji buka link pelacak di tab baru"
                      >
                        <Radio size={12} color="#0284c7" />
                        <span>Uji Link VesselFinder</span>
                        <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>

                  <div style={{
                    marginTop: '18px',
                    paddingTop: '12px',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                    color: '#64748b'
                  }}>
                    <span>Kapasitas Muatan:</span>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{k.kapasitas} Penumpang</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 3. PELABUHAN */}
      {activeTab === 'pelabuhan' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Daftar Pelabuhan Sandar ({filteredPelabuhanList.length})
            </h2>
            <button onClick={() => setShowPelabuhanModal(true)} className="btn btn-primary btn-sm">
              <Plus size={16} />
              <span>Tambah Pelabuhan</span>
            </button>
          </div>

          {/* Search Bar Pelabuhan */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '20px',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)'
          }}>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <input
                  type="text"
                  className="form-input"
                  style={{ width: '100%', paddingLeft: '36px', height: '38px', fontSize: '0.88rem' }}
                  placeholder="Cari nama pelabuhan atau kota/wilayah..."
                  value={pelabuhanSearch}
                  onChange={(e) => setPelabuhanSearch(e.target.value)}
                />
                <Search size={15} color="#64748b" style={{ position: 'absolute', left: '12px', top: '11px' }} />
              </div>
              {pelabuhanSearch && (
                <button
                  type="button"
                  onClick={() => setPelabuhanSearch('')}
                  className="btn btn-secondary"
                  style={{ height: '38px', fontSize: '0.85rem' }}
                >
                  <RefreshCw size={14} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '18px'
          }}>
            {filteredPelabuhanList.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', padding: '36px', textAlign: 'center', color: '#64748b', background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                Tidak ada data pelabuhan yang cocok dengan pencarian.
              </div>
            ) : (
              filteredPelabuhanList.map((p) => (
                <div key={p.id} style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
                }}>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>
                      {p.nama_pelabuhan}
                    </h3>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                      {p.kota}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenEditPelabuhan(p)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '6px 8px' }}
                      title="Edit Data Pelabuhan"
                    >
                      <Edit3 size={14} color="#1b449c" />
                    </button>
                    <button
                      onClick={() => handleDeletePelabuhan(p.id)}
                      className="btn btn-danger btn-sm"
                      style={{ padding: '6px 8px' }}
                      title="Hapus Pelabuhan"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: TAMBAH JADWAL
         ======================================================== */}
      {showJadwalModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '560px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 25px 60px rgba(15, 23, 42, 0.2)'
          }} className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Tambah Jadwal Pelayaran
              </h3>
              <button
                onClick={() => setShowJadwalModal(false)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateJadwal}>
              <SearchableSelect
                label="Pilih Kapal Armada"
                required
                placeholder="-- Ketik nama kapal --"
                value={newJadwal.kapal_id}
                options={kapalList.map((k) => ({ value: k.id, label: `${k.nama_kapal} (${k.jenis_kapal})` }))}
                onChange={(val) => setNewJadwal({ ...newJadwal, kapal_id: val })}
              />

              <SearchableSelect
                label="Pelabuhan Asal"
                required
                placeholder="-- Ketik nama pelabuhan asal --"
                value={newJadwal.pelabuhan_asal_id}
                options={pelabuhanList.map((p) => ({ value: p.id, label: p.nama_pelabuhan }))}
                onChange={(val) => setNewJadwal({ ...newJadwal, pelabuhan_asal_id: val })}
              />

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label className="form-label" style={{ margin: 0 }}>
                    Pelabuhan Tujuan (Bisa Pilih Lebih dari Satu)
                  </label>
                  {(newJadwal.selected_tujuan_ids?.length > 0) && (
                    <button
                      type="button"
                      onClick={() => setNewJadwal({ ...newJadwal, selected_tujuan_ids: [], pelabuhan_tujuan_id: '', rute_tujuan: '' })}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Hapus Pilihan ({newJadwal.selected_tujuan_ids.length})
                    </button>
                  )}
                </div>
                <div style={{ position: 'relative', marginBottom: '8px' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ width: '100%', paddingLeft: '34px', height: '36px', fontSize: '0.84rem' }}
                    placeholder="Ketik nama pelabuhan atau kota untuk mencari..."
                    value={tujuanSearch}
                    onChange={(e) => setTujuanSearch(e.target.value)}
                  />
                  <Search size={14} color="#64748b" style={{ position: 'absolute', left: '11px', top: '11px' }} />
                </div>
                <div style={{
                  maxHeight: '140px',
                  overflowY: 'auto',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '8px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '6px',
                  background: '#f8fafc'
                }}>
                  {pelabuhanList
                    .filter((p) =>
                      !tujuanSearch ||
                      p.nama_pelabuhan?.toLowerCase().includes(tujuanSearch.toLowerCase()) ||
                      p.kota?.toLowerCase().includes(tujuanSearch.toLowerCase())
                    )
                    .map((p) => {
                    const selectedIdx = (newJadwal.selected_tujuan_ids || []).indexOf(String(p.id));
                    const isSelected = selectedIdx !== -1;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleToggleTujuan(setNewJadwal, newJadwal, p.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          border: isSelected ? '1px solid #1b449c' : '1px solid #cbd5e1',
                          background: isSelected ? '#1b449c' : '#ffffff',
                          color: isSelected ? '#ffffff' : '#334155',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          transition: 'all 0.15s'
                        }}
                      >
                        {isSelected && <span style={{ background: 'rgba(255,255,255,0.25)', borderRadius: '4px', padding: '0 4px', fontSize: '0.7rem' }}>{selectedIdx + 1}</span>}
                        <span>{p.nama_pelabuhan}</span>
                      </button>
                    );
                  })}
                </div>
                {!newJadwal.pelabuhan_tujuan_id && (
                  <small style={{ color: '#dc2626', fontSize: '0.74rem', marginTop: '4px', display: 'block' }}>
                    * Pilih minimal 1 pelabuhan tujuan di atas.
                  </small>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '4px' }}>
                {renderDateTime24h('Waktu Tiba di Pelabuhan', newJadwal.waktu_tiba, (val) => setNewJadwal({ ...newJadwal, waktu_tiba: val }))}
                {renderDateTime24h('Waktu Keberangkatan', newJadwal.waktu_berangkat, (val) => setNewJadwal({ ...newJadwal, waktu_berangkat: val }))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Nomor Voyage (VOY)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Contoh: 21"
                    value={newJadwal.voy}
                    onChange={(e) => setNewJadwal({ ...newJadwal, voy: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Call Number (CALL)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Contoh: 1"
                    value={newJadwal.call_number}
                    onChange={(e) => setNewJadwal({ ...newJadwal, call_number: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <SearchableSelect
                  label="Tiba Dari (Pelabuhan Sebelum Sandar)"
                  placeholder="-- Ketik nama pelabuhan --"
                  value={newJadwal.tiba_dari || ''}
                  options={pelabuhanList.map((p) => ({
                    value: formatPortShort(p.nama_pelabuhan),
                    label: p.nama_pelabuhan
                  }))}
                  onChange={(val) => setNewJadwal({ ...newJadwal, tiba_dari: val })}
                />

                <div className="form-group">
                  <label className="form-label">Status Awal</label>
                  <select
                    className="form-select"
                    value={newJadwal.status}
                    onChange={(e) => setNewJadwal({ ...newJadwal, status: e.target.value })}
                  >
                    <option value="Terjadwal">Terjadwal</option>
                    <option value="Berangkat">Berangkat</option>
                    <option value="Tiba">Tiba</option>
                    <option value="Tertunda">Tertunda</option>
                    <option value="Batal">Batal</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Rute Singgah / Trayek Lengkap (Opsional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Contoh: MAKASSAR - BAU-BAU - AMBON - SORONG - JAYAPURA"
                  value={newJadwal.rute_tujuan}
                  onChange={(e) => setNewJadwal({ ...newJadwal, rute_tujuan: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" onClick={() => setShowJadwalModal(false)} className="btn btn-secondary">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: EDIT JADWAL
         ======================================================== */}
      {editingJadwal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '560px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 25px 60px rgba(15, 23, 42, 0.2)'
          }} className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Edit Jadwal Pelayaran
              </h3>
              <button
                onClick={() => setEditingJadwal(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateJadwal}>
              <div className="form-group">
                <label className="form-label">Pilih Kapal Armada</label>
                <select
                  required
                  className="form-select"
                  value={editingJadwal.kapal_id}
                  onChange={(e) => setEditingJadwal({ ...editingJadwal, kapal_id: e.target.value })}
                >
                  <option value="">-- Pilih Kapal --</option>
                  {kapalList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama_kapal} ({k.jenis_kapal})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Pelabuhan Asal</label>
                <select
                  required
                  className="form-select"
                  value={editingJadwal.pelabuhan_asal_id}
                  onChange={(e) => setEditingJadwal({ ...editingJadwal, pelabuhan_asal_id: e.target.value })}
                >
                  <option value="">-- Pelabuhan Asal --</option>
                  {pelabuhanList.map((p) => (
                    <option key={p.id} value={p.id}>{p.nama_pelabuhan}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label className="form-label" style={{ margin: 0 }}>
                    Pelabuhan Tujuan (Bisa Pilih Lebih dari Satu)
                  </label>
                  {(editingJadwal.selected_tujuan_ids?.length > 0) && (
                    <button
                      type="button"
                      onClick={() => setEditingJadwal({ ...editingJadwal, selected_tujuan_ids: [], pelabuhan_tujuan_id: '', rute_tujuan: '' })}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Hapus Pilihan ({editingJadwal.selected_tujuan_ids.length})
                    </button>
                  )}
                </div>
                <div style={{
                  maxHeight: '140px',
                  overflowY: 'auto',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '8px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '6px',
                  background: '#f8fafc'
                }}>
                  {pelabuhanList.map((p) => {
                    const selectedIdx = (editingJadwal.selected_tujuan_ids || []).indexOf(String(p.id));
                    const isSelected = selectedIdx !== -1;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleToggleTujuan(setEditingJadwal, editingJadwal, p.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          border: isSelected ? '1px solid #1b449c' : '1px solid #cbd5e1',
                          background: isSelected ? '#1b449c' : '#ffffff',
                          color: isSelected ? '#ffffff' : '#334155',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          transition: 'all 0.15s'
                        }}
                      >
                        {isSelected && <span style={{ background: 'rgba(255,255,255,0.25)', borderRadius: '4px', padding: '0 4px', fontSize: '0.7rem' }}>{selectedIdx + 1}</span>}
                        <span>{p.nama_pelabuhan}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '4px' }}>
                {renderDateTime24h('Waktu Tiba di Pelabuhan Asal', editingJadwal.waktu_tiba, (val) => setEditingJadwal({ ...editingJadwal, waktu_tiba: val }))}
                {renderDateTime24h('Waktu Keberangkatan', editingJadwal.waktu_berangkat, (val) => setEditingJadwal({ ...editingJadwal, waktu_berangkat: val }))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Nomor Voyage (VOY)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Contoh: 21"
                    value={editingJadwal.voy || ''}
                    onChange={(e) => setEditingJadwal({ ...editingJadwal, voy: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Call Number (CALL)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Contoh: 1"
                    value={editingJadwal.call_number || ''}
                    onChange={(e) => setEditingJadwal({ ...editingJadwal, call_number: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Tiba Dari (Pelabuhan Sebelum Sandar)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Contoh: PRIOK, MAKASSAR"
                    value={editingJadwal.tiba_dari || ''}
                    onChange={(e) => setEditingJadwal({ ...editingJadwal, tiba_dari: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status Pelayaran</label>
                  <select
                    className="form-select"
                    value={editingJadwal.status}
                    onChange={(e) => setEditingJadwal({ ...editingJadwal, status: e.target.value })}
                  >
                    <option value="Terjadwal">Terjadwal</option>
                    <option value="Berangkat">Berangkat</option>
                    <option value="Tiba">Tiba</option>
                    <option value="Tertunda">Tertunda</option>
                    <option value="Batal">Batal</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Rute Singgah / Trayek Lengkap</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Contoh: MAKASSAR - BAU-BAU - AMBON - SORONG - JAYAPURA"
                  value={editingJadwal.rute_tujuan || ''}
                  onChange={(e) => setEditingJadwal({ ...editingJadwal, rute_tujuan: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" onClick={() => setEditingJadwal(null)} className="btn btn-secondary">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan Perubahan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: TAMBAH KAPAL
         ======================================================== */}
      {showKapalModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '440px',
            padding: '28px',
            boxShadow: '0 25px 60px rgba(15, 23, 42, 0.2)'
          }} className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Tambah Armada Kapal
              </h3>
              <button
                onClick={() => setShowKapalModal(false)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateKapal}>
              <div className="form-group">
                <label className="form-label">Nama Kapal</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Contoh: KM Kelud"
                  value={newKapal.nama_kapal}
                  onChange={(e) => setNewKapal({ ...newKapal, nama_kapal: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Jenis Kapal</label>
                <select
                  className="form-select"
                  value={newKapal.jenis_kapal}
                  onChange={(e) => setNewKapal({ ...newKapal, jenis_kapal: e.target.value })}
                >
                  <option value="Kapal Feri">Kapal Feri</option>
                  <option value="Ro-Ro Eksekutif">Ro-Ro Eksekutif</option>
                  <option value="Kapal Cepat">Kapal Cepat / Speedboat</option>
                  <option value="Kapal Penumpang Pelni">Kapal Penumpang Pelni</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Kapasitas (Orang/Penumpang)</label>
                <input
                  type="number"
                  required
                  className="form-input"
                  placeholder="Contoh: 750"
                  value={newKapal.kapasitas}
                  onChange={(e) => setNewKapal({ ...newKapal, kapasitas: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Link Pelacak Kapal (VesselFinder URL)</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://www.vesselfinder.com/vessels/details/..."
                  value={newKapal.tracking_url}
                  onChange={(e) => setNewKapal({ ...newKapal, tracking_url: e.target.value })}
                />
                <small style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px' }}>
                  *Opsional. Jika kosong, sistem otomatis membuat link pencarian nama kapal di VesselFinder.
                </small>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" onClick={() => setShowKapalModal(false)} className="btn btn-secondary">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Daftarkan Kapal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: EDIT KAPAL & LINK TRACKING
         ======================================================== */}
      {editingKapal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '480px',
            padding: '28px',
            boxShadow: '0 25px 60px rgba(15, 23, 42, 0.2)'
          }} className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Edit Kapal & Link Pelacak
              </h3>
              <button
                onClick={() => setEditingKapal(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateKapal}>
              <div className="form-group">
                <label className="form-label">Nama Kapal</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={editingKapal.nama_kapal}
                  onChange={(e) => setEditingKapal({ ...editingKapal, nama_kapal: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Jenis Kapal</label>
                <select
                  className="form-select"
                  value={editingKapal.jenis_kapal}
                  onChange={(e) => setEditingKapal({ ...editingKapal, jenis_kapal: e.target.value })}
                >
                  <option value="Kapal Feri">Kapal Feri</option>
                  <option value="Ro-Ro Eksekutif">Ro-Ro Eksekutif</option>
                  <option value="Kapal Cepat">Kapal Cepat / Speedboat</option>
                  <option value="Kapal Penumpang Pelni">Kapal Penumpang Pelni</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Kapasitas (Orang/Penumpang)</label>
                <input
                  type="number"
                  required
                  className="form-input"
                  value={editingKapal.kapasitas}
                  onChange={(e) => setEditingKapal({ ...editingKapal, kapasitas: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Link Pelacak Kapal (VesselFinder URL)</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://www.vesselfinder.com/vessels/details/..."
                  value={editingKapal.tracking_url || ''}
                  onChange={(e) => setEditingKapal({ ...editingKapal, tracking_url: e.target.value })}
                />
                <small style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px' }}>
                  Link ini akan langsung dibuka saat pengunjung menekan tombol 'Lacak Kapal'.
                </small>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" onClick={() => setEditingKapal(null)} className="btn btn-secondary">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: TAMBAH PELABUHAN
         ======================================================== */}
      {showPelabuhanModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '440px',
            padding: '28px',
            boxShadow: '0 25px 60px rgba(15, 23, 42, 0.2)'
          }} className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Tambah Data Pelabuhan
              </h3>
              <button
                onClick={() => setShowPelabuhanModal(false)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePelabuhan}>
              <div className="form-group">
                <label className="form-label">Nama Pelabuhan</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Contoh: Pelabuhan Tanjung Perak"
                  value={newPelabuhan.nama_pelabuhan}
                  onChange={(e) => setNewPelabuhan({ ...newPelabuhan, nama_pelabuhan: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kota / Wilayah</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Contoh: Surabaya, Jawa Timur"
                  value={newPelabuhan.kota}
                  onChange={(e) => setNewPelabuhan({ ...newPelabuhan, kota: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" onClick={() => setShowPelabuhanModal(false)} className="btn btn-secondary">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan Pelabuhan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: EDIT PELABUHAN
         ======================================================== */}
      {editingPelabuhan && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '440px',
            padding: '28px',
            boxShadow: '0 25px 60px rgba(15, 23, 42, 0.2)'
          }} className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Edit Data Pelabuhan
              </h3>
              <button
                onClick={() => setEditingPelabuhan(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdatePelabuhan}>
              <div className="form-group">
                <label className="form-label">Nama Pelabuhan</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={editingPelabuhan.nama_pelabuhan}
                  onChange={(e) => setEditingPelabuhan({ ...editingPelabuhan, nama_pelabuhan: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kota / Wilayah</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={editingPelabuhan.kota}
                  onChange={(e) => setEditingPelabuhan({ ...editingPelabuhan, kota: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" onClick={() => setEditingPelabuhan(null)} className="btn btn-secondary">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan Perubahan Pelabuhan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Jadwal & Kapal */}
      {selectedDetail && (
        <DetailJadwalModal
          jadwal={selectedDetail}
          onClose={() => setSelectedDetail(null)}
        />
      )}

    </div>
  );
}
