import React, { useState, useEffect } from 'react';
import {
  Ship, Calendar, Clock, ArrowRight, MapPin,
  Users, CheckCircle2, AlertTriangle, X, Copy,
  Check, Info, ShieldCheck, Waves, Radio, ExternalLink, Ticket
} from 'lucide-react';

export default function DetailJadwalModal({ jadwal, onClose, showBeliTiket = false }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!jadwal) return null;

  // Hitung durasi operasional / perjalanan (dibulatkan ke jam, tanpa menit)
  const tBerangkat = new Date(jadwal.waktu_berangkat);
  const tTiba = new Date(jadwal.waktu_tiba);
  const rawDiffHours = Math.round(Math.abs(tBerangkat - tTiba) / (1000 * 60 * 60));
  const stopCount = jadwal.rute_tujuan ? jadwal.rute_tujuan.split(' - ').filter(Boolean).length : 1;
  const estHours = rawDiffHours > 0 ? rawDiffHours : Math.max(1, stopCount * 12);
  const durasiText = `${estHours} Jam`;

  const kodeJadwal = `JK-${String(jadwal.id).padStart(4, '0')}`;

  // Link pelacak VesselFinder (menggunakan tracking_url dari admin atau pencarian otomatis VesselFinder)
  const trackingUrl = jadwal.Kapal?.tracking_url && jadwal.Kapal.tracking_url.trim() !== ''
    ? jadwal.Kapal.tracking_url
    : `https://www.vesselfinder.com/vessels?name=${encodeURIComponent(jadwal.Kapal?.nama_kapal || '')}`;

  const getStatusInfo = (status) => {
    switch (status) {
      case 'Berangkat':
        return {
          badge: <span className="badge badge-berangkat">● Sedang Berlayar</span>,
          desc: 'Kapal telah bertolak dari pelabuhan asal dan saat ini sedang dalam perjalanan laut menuju destinasi.',
          color: '#34d399',
          bg: 'rgba(16, 185, 129, 0.1)'
        };
      case 'Tiba':
        return {
          badge: <span className="badge badge-tiba">✓ Sudah Tiba</span>,
          desc: 'Kapal telah berhasil bersandar di pelabuhan tujuan dengan aman.',
          color: '#818cf8',
          bg: 'rgba(99, 102, 241, 0.1)'
        };
      case 'Tertunda':
        return {
          badge: <span className="badge badge-tertunda">⚠ Jadwal Tertunda</span>,
          desc: 'Keberangkatan mengalami penundaan sementara karena faktor cuaca laut atau antrean dermaga.',
          color: '#fbbf24',
          bg: 'rgba(245, 158, 11, 0.1)'
        };
      case 'Batal':
        return {
          badge: <span className="badge badge-batal">✕ Dibatalkan</span>,
          desc: 'Pelayaran ini dibatalkan oleh pihak syahbandar/operator. Silakan hubungi layanan informasi pelabuhan.',
          color: '#f87171',
          bg: 'rgba(239, 68, 68, 0.1)'
        };
      case 'Terjadwal':
      default:
        return {
          badge: <span className="badge badge-terjadwal">⏱ Tepat Waktu</span>,
          desc: 'Pelayaran berjalan sesuai jadwal rencana. Disarankan tiba di pelabuhan 3 jam sebelum keberangkatan.',
          color: '#38bdf8',
          bg: 'rgba(14, 165, 233, 0.1)'
        };
    }
  };

  const statusInfo = getStatusInfo(jadwal.status);

  const handleCopy = () => {
    const text = `INFORMASI JADWAL KAPAL LAUT (${kodeJadwal})
Armada: ${jadwal.Kapal?.nama_kapal || '-'} (${jadwal.Kapal?.jenis_kapal || '-'})
Rute: ${jadwal.PelabuhanAsal?.nama_pelabuhan || '-'} -> ${jadwal.PelabuhanTujuan?.nama_pelabuhan || '-'}
Waktu Berangkat: ${tBerangkat.toLocaleString('id-ID')} WIB
Estimasi Tiba: ${tTiba.toLocaleString('id-ID')} WIB
Status: ${jadwal.status}
${showBeliTiket ? 'Beli Tiket Resmi: https://www.pelni.co.id/' : `Lacak Kapal: ${trackingUrl}`}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(3, 7, 18, 0.8)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #1b449c',
          borderRadius: '24px',
          width: '100%',
          maxWidth: '720px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 25px 60px rgba(15, 23, 42, 0.25)',
          position: 'relative',
          color: '#0f172a'
        }}
        onClick={(e) => e.stopPropagation()}
        className="animate-fade"
      >
        {/* Header Modal */}
        <div style={{
          padding: '24px 28px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 16px rgba(14, 165, 233, 0.4)'
            }}>
              <Ship size={24} color="#ffffff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Detail Jadwal & Kapal
                </h3>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#1b449c',
                  background: '#eff6ff',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  border: '1px solid #bfdbfe'
                }}>
                  {kodeJadwal}
                </span>
                {(jadwal.voy || jadwal.call_number) && (
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#1b449c',
                    background: '#dbeafe',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    border: '1px solid #93c5fd'
                  }}>
                    VOY: {jadwal.voy || '-'} / CALL: {jadwal.call_number || '-'}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: '2px 0 0' }}>
                Informasi pelayaran lengkap dan pelacakan posisi kapal
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              color: '#475569',
              cursor: 'pointer',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s'
            }}
            title="Tutup (Esc)"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '22px' }}>

          {/* Banner Aksi: Beli Tiket Resmi PELNI vs Lacak Kapal Live */}
          {showBeliTiket ? (
            <div style={{
              background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
              border: '1px solid #93c5fd',
              borderRadius: '18px',
              padding: '20px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              boxShadow: '0 4px 12px rgba(27, 68, 156, 0.08)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 280px' }}>
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '14px',
                  background: '#1b449c',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  flexShrink: 0
                }}>
                  <Ticket size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>Pemesanan Tiket Resmi PT PELNI</span>
                    <span style={{ fontSize: '0.72rem', background: '#1b449c', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                      Portal Tiket Resmi
                    </span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#334155', margin: '4px 0 0' }}>
                    Pesan tiket kapal resmi <strong>{jadwal.Kapal?.nama_kapal}</strong> langsung melalui web reservasi resmi PT PELNI secara online.
                  </p>
                </div>
              </div>

              <a
                href="https://www.pelni.co.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 22px',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  background: '#1b449c',
                  borderColor: '#3b82f6',
                  boxShadow: '0 4px 16px rgba(27, 68, 156, 0.5)'
                }}
              >
                <Ticket size={16} />
                <span>Beli Tiket Resmi PELNI</span>
                <ExternalLink size={16} />
              </a>
            </div>
          ) : (
            <div style={{
              background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
              border: '1px solid #93c5fd',
              borderRadius: '18px',
              padding: '20px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              boxShadow: '0 4px 12px rgba(27, 68, 156, 0.08)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 280px' }}>
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '14px',
                  background: 'rgba(2, 132, 199, 0.25)',
                  border: '1px solid rgba(56, 189, 248, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#38bdf8',
                  flexShrink: 0
                }}>
                  <Radio size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>Pelacakan Posisi Kapal Langsung</span>
                    <span style={{ fontSize: '0.72rem', background: '#0284c7', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                      VesselFinder
                    </span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: '4px 0 0' }}>
                    Buka radar live satelit untuk memantau posisi, koordinat GPS, dan kecepatan kapal <strong>{jadwal.Kapal?.nama_kapal}</strong>.
                  </p>
                </div>
              </div>

              <a
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 20px',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 4px 16px rgba(2, 132, 199, 0.4)'
                }}
              >
                <Radio size={16} />
                <span>Lacak Posisi Kapal</span>
                <ExternalLink size={16} />
              </a>
            </div>
          )}

          {/* Rute Visual Card (Simetris Sempurna) */}
          <div style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '18px',
            padding: '20px 24px',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#1b449c',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span>Jalur Pelayaran Antar Pelabuhan</span>
              <span style={{ color: '#0284c7', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Waves size={14} /> Estimasi: {durasiText}
              </span>
            </div>

            <div className="modal-route-grid">
              {/* Asal */}
              <div className="modal-route-origin" style={{ minWidth: 0, textAlign: 'left' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', fontSize: '0.8rem', marginBottom: '6px' }}>
                  <MapPin size={14} color="#34d399" />
                  <span>Pelabuhan Asal</span>
                </div>
                <div style={{
                  fontSize: '1.2rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  wordBreak: 'break-word',
                  lineHeight: 1.3
                }}>
                  {jadwal.PelabuhanAsal?.nama_pelabuhan || 'Pelabuhan Asal'}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#1b449c', marginTop: '4px' }}>
                  {jadwal.PelabuhanAsal?.kota || 'Surabaya, Jatim'}
                  {jadwal.tiba_dari && (
                    <span style={{ marginLeft: '6px', color: '#fb923c', fontWeight: 600 }}>
                      • Tiba dari {jadwal.tiba_dari}
                    </span>
                  )}
                </div>
              </div>

              {/* Rute Connector (Tengah Simetris) */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                padding: '0 4px'
              }}>
                {/* Durasi Badge */}
                <div style={{
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  background: 'rgba(2, 132, 199, 0.2)',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  color: '#38bdf8',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  marginBottom: '8px',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  <Clock size={12} />
                  <span>{durasiText}</span>
                </div>

                {/* Garis maritim dengan icon kapal */}
                <div style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  position: 'relative'
                }}>
                  <div style={{
                    flex: 1,
                    height: '2px',
                    background: 'linear-gradient(90deg, rgba(52, 211, 153, 0.5), rgba(56, 189, 248, 0.5))'
                  }} />
                  <div style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    background: '#091524',
                    border: '1.5px solid #38bdf8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#38bdf8',
                    boxShadow: '0 0 12px rgba(56, 189, 248, 0.3)',
                    margin: '0 4px',
                    flexShrink: 0
                  }}>
                    <Ship size={15} />
                  </div>
                  <div style={{
                    flex: 1,
                    height: '2px',
                    background: 'linear-gradient(90deg, rgba(56, 189, 248, 0.5), rgba(129, 140, 248, 0.5))'
                  }} />
                  <ArrowRight size={14} color="#818cf8" style={{ marginLeft: '2px', flexShrink: 0 }} />
                </div>

                <span style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '6px', whiteSpace: 'nowrap' }}>
                  Jalur Penyeberangan
                </span>
              </div>

              {/* Tujuan */}
              <div className="modal-route-dest" style={{ minWidth: 0, textAlign: 'right' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', color: '#94a3b8', fontSize: '0.8rem', marginBottom: '6px' }}>
                  <MapPin size={14} color="#38bdf8" />
                  <span>Pelabuhan Tujuan</span>
                </div>
                <div style={{
                  fontSize: '1.2rem',
                  fontWeight: 800,
                  color: '#1b449c',
                  wordBreak: 'break-word',
                  lineHeight: 1.3
                }}>
                  {jadwal.rute_tujuan
                    ? `Pelabuhan ${jadwal.rute_tujuan.split(' - ')[0].trim()}`
                    : (jadwal.PelabuhanTujuan?.nama_pelabuhan || 'Pelabuhan Tujuan')}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '4px' }}>
                  {jadwal.rute_tujuan
                    ? 'Tujuan Pertama (Singgah Awal)'
                    : (jadwal.PelabuhanTujuan?.kota || '-')}
                </div>
              </div>
            </div>
          </div>

          {/* Rute Singgah / Multi-stop Trayek Lengkap */}
          {jadwal.rute_tujuan && (
            <div style={{
              background: '#ffffff',
              border: '1px solid #bfdbfe',
              borderRadius: '16px',
              padding: '16px 20px',
              boxShadow: '0 2px 10px rgba(27, 68, 156, 0.06)'
            }}>
              <div style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#1b449c',
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <MapPin size={14} color="#1b449c" />
                <span>Trayek & Rute Singgah Pelabuhan Lengkap:</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                {jadwal.rute_tujuan.split(' - ').map((stop, idx, arr) => (
                  <React.Fragment key={idx}>
                    <span style={{
                      padding: '4px 10px',
                      background: idx === 0 ? '#1b449c' : '#eff6ff',
                      border: idx === 0 ? '1px solid #1b449c' : '1px solid #bfdbfe',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: idx === 0 ? '#ffffff' : '#1b449c'
                    }}>
                      {stop}
                    </span>
                    {idx < arr.length - 1 && (
                      <ArrowRight size={13} color="#64748b" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {/* Grid Informasi Waktu & Estimasi */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '16px'
          }}>
            {/* Waktu Kedatangan (Tiba di Tj. Perak) */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '18px 20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c2410c', fontSize: '0.82rem', fontWeight: 700, marginBottom: '8px' }}>
                <Clock size={16} />
                <span>WAKTU TIBA DI TJ. PERAK</span>
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
                {tTiba.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={14} />
                <span>
                  {tTiba.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
            </div>

            {/* Waktu Keberangkatan (dari Tj. Perak) */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '18px 20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#059669', fontSize: '0.82rem', fontWeight: 700, marginBottom: '8px' }}>
                <Clock size={16} />
                <span>WAKTU BERANGKAT DARI TJ. PERAK</span>
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
                {tBerangkat.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={14} />
                <span>
                  {tBerangkat.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
            </div>
          </div>

          {/* Status Box */}
          <div style={{
            background: statusInfo.bg,
            border: `1px solid ${statusInfo.color}40`,
            borderRadius: '16px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '14px'
          }}>
            <div style={{ marginTop: '2px' }}>{statusInfo.badge}</div>
            <div style={{ flex: 1, fontSize: '0.86rem', color: '#0f172a', lineHeight: 1.5 }}>
              {statusInfo.desc}
            </div>
          </div>

          {/* Spesifikasi Kapal & Fasilitas */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '16px',
            padding: '20px 22px'
          }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Ship size={18} color="#1b449c" />
              <span>Spesifikasi Armada Kapal</span>
            </h4>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              marginBottom: '18px'
            }}>
              <div>
                <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>Nama Kapal</span>
                <span style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                  {jadwal.Kapal?.nama_kapal || '-'}
                </span>
              </div>

              <div>
                <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>Kategori / Jenis</span>
                <span style={{ fontSize: '1rem', fontWeight: 700, color: '#38bdf8' }}>
                  {jadwal.Kapal?.jenis_kapal || '-'}
                </span>
              </div>

              <div>
                <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>Daya Tampung Maksimal</span>
                <span style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Users size={16} color="#34d399" />
                  {jadwal.Kapal?.kapasitas || 0} Penumpang
                </span>
              </div>
            </div>

            {/* Fasilitas Badge list */}
            <div style={{
              paddingTop: '14px',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px'
            }}>
              <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', background: '#eff6ff', color: '#1b449c', border: '1px solid #bfdbfe', fontWeight: 600 }}>
                ✓ Ruang Duduk Ber-AC
              </span>
              <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', background: '#eff6ff', color: '#1b449c', border: '1px solid #bfdbfe', fontWeight: 600 }}>
                ✓ Kantin & Kafetaria Kapal
              </span>
              <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', background: '#eff6ff', color: '#1b449c', border: '1px solid #bfdbfe', fontWeight: 600 }}>
                ✓ Peralatan Keselamatan / Sekoci
              </span>
              <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', background: '#eff6ff', color: '#1b449c', border: '1px solid #bfdbfe', fontWeight: 600 }}>
                ✓ Dek Pemandangan Laut
              </span>
              {jadwal.Kapal?.jenis_kapal?.toLowerCase().includes('ro-ro') && (
                <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', background: '#dbeafe', color: '#1b449c', border: '1px solid #93c5fd', fontWeight: 600 }}>
                  ✓ Dek Angkutan Kendaraan
                </span>
              )}
            </div>
          </div>

          {/* Catatan Perjalanan */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '0.8rem',
            color: '#334155',
            background: '#eff6ff',
            padding: '12px 16px',
            borderRadius: '12px',
            border: '1px dashed #93c5fd'
          }}>
            <Info size={16} color="#1b449c" style={{ flexShrink: 0 }} />
            <span>
              Waktu keberangkatan dan kedatangan dapat disesuaikan dengan kondisi cuaca serta arahan otoritas pelabuhan.
            </span>
          </div>

        </div>

        {/* Footer Actions */}
        <div style={{
          padding: '20px 28px',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#eff6ff',
          gap: '12px',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={handleCopy}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              {copied ? <Check size={16} color="#34d399" /> : <Copy size={16} />}
              <span>{copied ? 'Informasi Disalin!' : 'Salin Info Jadwal'}</span>
            </button>

            {showBeliTiket ? (
              <a
                href="https://www.pelni.co.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#1b449c',
                  borderColor: '#3b82f6',
                  fontWeight: 700
                }}
              >
                <Ticket size={14} />
                <span>Beli Tiket Resmi</span>
                <ExternalLink size={13} />
              </a>
            ) : (
              <a
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: '#38bdf8',
                  borderColor: 'rgba(56, 189, 248, 0.3)'
                }}
              >
                <Radio size={14} />
                <span>VesselFinder</span>
                <ExternalLink size={13} />
              </a>
            )}
          </div>

          <button
            onClick={onClose}
            className="btn btn-primary"
            style={{ padding: '8px 24px' }}
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
}
