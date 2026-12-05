import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Trophy, User, Settings, ArrowLeft, Sun, Moon, BookOpen, Zap } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';

export default function Navbar() {
  const currentUser = useAuthStore(state => state.user);
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem('nudge_theme') === 'deepsage';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (isDark) {
        document.documentElement.setAttribute('data-theme', 'deepsage');
        localStorage.setItem('nudge_theme', 'deepsage');
      } else {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('nudge_theme', 'offwhite');
      }
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const handleAvatarClick = () => {
    navigate('/profile');
  };

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      background: 'var(--surface-header-glass)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border)',
      height: '62px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      gap: '16px',
    }}>
      {/* Left Brand + Back to Nudge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <a
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            textDecoration: 'none',
            color: 'var(--text-primary)',
            fontWeight: 700,
            fontSize: '0.82rem',
            padding: '7px 12px',
            borderRadius: '12px',
            border: '1px solid var(--border)',
            background: 'var(--surface-raised)',
            transition: 'all 0.2s',
          }}
          title="Back to Nudge Timer & Cold Start"
        >
          <ArrowLeft size={14} style={{ color: 'var(--sage)' }} />
          <span>Nudge</span>
        </a>

        <div
          style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
          onClick={() => navigate('/home')}
        >
          <span
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '10px',
              background: 'var(--sage-soft)',
              border: '1px solid var(--sage-border)',
              color: 'var(--sage)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BookOpen size={15} />
          </span>
          <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            UnMocked Pro
          </span>
        </div>
      </div>

      {/* Center Navigation Links */}
      <div style={{ display: 'flex', gap: '24px', height: '100%', alignItems: 'center' }}>
        <NavLink
          to="/home"
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            textDecoration: 'none',
            fontSize: '0.88rem',
            color: isActive ? 'var(--sage)' : 'var(--text-secondary)',
            fontWeight: isActive ? 700 : 600,
            borderBottom: isActive ? '2px solid var(--sage)' : '2px solid transparent',
            height: '100%',
            transition: 'all 0.2s',
          })}
        >
          <Home size={16} /> Home
        </NavLink>
        <NavLink
          to="/leaderboard"
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            textDecoration: 'none',
            fontSize: '0.88rem',
            color: isActive ? 'var(--sage)' : 'var(--text-secondary)',
            fontWeight: isActive ? 700 : 600,
            borderBottom: isActive ? '2px solid var(--sage)' : '2px solid transparent',
            height: '100%',
            transition: 'all 0.2s',
          })}
        >
          <Trophy size={16} /> Leaderboard
        </NavLink>
        <NavLink
          to="/profile"
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            textDecoration: 'none',
            fontSize: '0.88rem',
            color: isActive ? 'var(--sage)' : 'var(--text-secondary)',
            fontWeight: isActive ? 700 : 600,
            borderBottom: isActive ? '2px solid var(--sage)' : '2px solid transparent',
            height: '100%',
            transition: 'all 0.2s',
          })}
        >
          <User size={16} /> Profile
        </NavLink>
        <NavLink
          to="/settings"
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            textDecoration: 'none',
            fontSize: '0.88rem',
            color: isActive ? 'var(--sage)' : 'var(--text-secondary)',
            fontWeight: isActive ? 700 : 600,
            borderBottom: isActive ? '2px solid var(--sage)' : '2px solid transparent',
            height: '100%',
            transition: 'all 0.2s',
          })}
        >
          <Settings size={16} /> Settings
        </NavLink>
      </div>

      {/* Right User & Quick Actions */}
      {currentUser?.name && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setIsDark(prev => !prev)}
            className="btn btn-glass"
            style={{ padding: '7px 10px', fontSize: '0.8rem', borderRadius: '10px' }}
            title={isDark ? 'Switch to Off-White light mode' : 'Switch to Deep Sage mode'}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            onClick={() => navigate('/chess')}
            className="btn btn-glass"
            style={{ padding: '7px 12px', fontSize: '0.8rem', borderRadius: '10px' }}
          >
            Chess
          </button>
          <button
            onClick={() => navigate('/home?step=8')}
            className="btn btn-glass"
            style={{ padding: '7px 12px', fontSize: '0.8rem', borderRadius: '10px' }}
          >
            <Zap size={14} style={{ color: 'var(--tomato)' }} />
            <span>Quiz Duel</span>
          </button>

          <div
            onClick={handleAvatarClick}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 10px 4px 4px',
              borderRadius: '999px',
              background: 'var(--surface-raised)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: 'var(--sage)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.82rem',
              }}
            >
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.84rem' }}>
              {currentUser.name}
            </span>
          </div>
        </div>
      )}
    </nav>
  );
}
