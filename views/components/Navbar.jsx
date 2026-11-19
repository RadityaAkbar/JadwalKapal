import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Ship, Shield, LogOut, LayoutDashboard, Clock, Radio, ExternalLink, TableProperties, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { admin, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '14px 32px',
      background: '#ffffff',
      borderBottom: '1px solid #e2e8f0',
      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      {/* Brand */}
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{
          background: '#ffffff',
          padding: '6px 10px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)'
        }}>
          <img 
            src="/pelni-logo.png" 
            alt="Logo PELNI" 
            style={{ height: '28px', width: 'auto', objectFit: 'contain', display: 'block' }} 
          />
        </div>
        <div>
          <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a' }}>
            Jadwal<span style={{ color: '#1b449c' }}>Kapal</span>
          </span>
          <p style={{ fontSize: '0.74rem', color: '#64748b', margin: 0, lineHeight: 1.1, fontWeight: 500 }}>
            Sistem Informasi Pelayaran PELNI
          </p>
        </div>
      </Link>

      {/* Navigation actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Link to="/" style={{
          fontSize: '0.9rem',
          fontWeight: 700,
          color: location.pathname === '/' ? '#1b449c' : '#475569',
          background: location.pathname === '/' ? '#eff6ff' : 'transparent',
          border: location.pathname === '/' ? '1px solid #bfdbfe' : '1px solid transparent',
          padding: '7px 14px',
          borderRadius: '8px',
          transition: 'all 0.2s',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <Compass size={15} color={location.pathname === '/' ? '#1b449c' : '#64748b'} />
          <span>Jadwal Perjalanan</span>
        </Link>

        <Link to="/jadwal-keseluruhan" style={{
          fontSize: '0.9rem',
          fontWeight: 700,
          color: location.pathname === '/jadwal-keseluruhan' ? '#1b449c' : '#475569',
          background: location.pathname === '/jadwal-keseluruhan' ? '#eff6ff' : 'transparent',
          border: location.pathname === '/jadwal-keseluruhan' ? '1px solid #bfdbfe' : '1px solid transparent',
          padding: '7px 14px',
          borderRadius: '8px',
          transition: 'all 0.2s',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <TableProperties size={15} color={location.pathname === '/jadwal-keseluruhan' ? '#1b449c' : '#64748b'} />
          <span>Jadwal Keseluruhan Kapal</span>
        </Link>

        <a
          href="https://www.vesselfinder.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: '0.88rem',
            fontWeight: 700,
            color: '#0284c7',
            padding: '7px 14px',
            borderRadius: '8px',
            background: '#f0f9ff',
            border: '1px solid #bae6fd',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.2s',
            textDecoration: 'none'
          }}
          title="Buka Peta Radar Laut VesselFinder di Tab Baru"
        >
          <Radio size={14} color="#0284c7" />
          <span>Radar VesselFinder</span>
          <ExternalLink size={12} />
        </a>

        {isAuthenticated ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: '6px' }}>
            <Link to="/admin" className="btn btn-primary btn-sm">
              <LayoutDashboard size={16} />
              <span>Dashboard Admin</span>
            </Link>
            <button 
              onClick={handleLogout} 
              className="btn btn-secondary btn-sm"
              title="Keluar dari akun admin"
            >
              <LogOut size={15} />
              <span>Keluar ({admin?.username || 'Admin'})</span>
            </button>
          </div>
        ) : (
          <Link to="/login" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '6px' }}>
            <Shield size={16} color="#1b449c" />
            <span>Login Admin</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
