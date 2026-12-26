import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Home, Trophy, User, Settings, ArrowLeft, Sun, Moon, BookOpen, Zap, Mic } from 'lucide-react';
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
    <nav className="unmocked-navbar" style={{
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
      padding: '0 10px',
      gap: '8px',
      overflowX: 'auto',
      scrollbarWidth: 'none',
    }}>
      {/* Left Brand + Back to Nudge */}
      <div className="unmocked-nav-left" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, whiteSpace: 'nowrap' }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            textDecoration: 'none',
            color: 'var(--text-primary)',
            fontWeight: 700,
            fontSize: '0.78rem',
            padding: '5px 8px',
            borderRadius: '10px',
            border: '1px solid var(--border)',
            background: 'var(--surface-raised)',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s',
          }}
          title="Back to Nudge Timer & Cold Start"
        >
          <ArrowLeft size={14} style={{ color: 'var(--sage)', flexShrink: 0 }} />
          <span>Nudge</span>
        </Link>

        <div
          style={{ display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', whiteSpace: 'nowrap' }}
          onClick={() => navigate('/home')}
        >
          <span
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '9px',
              background: 'var(--sage-soft)',
              border: '1px solid var(--sage-border)',
              color: 'var(--sage)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <BookOpen size={14} />
          </span>
          <span className="unmocked-nav-brand-text" style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
            UnMocked Pro
          </span>
        </div>
      </div>

      {/* Center Navigation Links */}
      <div className="unmocked-nav-links" style={{ display: 'flex', gap: '10px', height: '100%', alignItems: 'center', flexShrink: 0, whiteSpace: 'nowrap' }}>
        <NavLink
          to="/home"
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            textDecoration: 'none',
            fontSize: '0.84rem',
            color: isActive ? 'var(--sage)' : 'var(--text-secondary)',
            fontWeight: isActive ? 700 : 600,
            borderBottom: isActive ? '2px solid var(--sage)' : '2px solid transparent',
            height: '100%',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s',
          })}
        >
          <Home size={15} /> Home
        </NavLink>
        <NavLink
          to="/leaderboard"
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            textDecoration: 'none',
            fontSize: '0.84rem',
            color: isActive ? 'var(--sage)' : 'var(--text-secondary)',
            fontWeight: isActive ? 700 : 600,
            borderBottom: isActive ? '2px solid var(--sage)' : '2px solid transparent',
            height: '100%',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s',
          })}
        >
          <Trophy size={15} /> Leaderboard
        </NavLink>
        <NavLink
          to="/profile"
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            textDecoration: 'none',
            fontSize: '0.84rem',
            color: isActive ? 'var(--sage)' : 'var(--text-secondary)',
            fontWeight: isActive ? 700 : 600,
            borderBottom: isActive ? '2px solid var(--sage)' : '2px solid transparent',
            height: '100%',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s',
          })}
        >
          <User size={15} /> Profile
        </NavLink>
        <NavLink
          to="/settings"
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            textDecoration: 'none',
            fontSize: '0.84rem',
            color: isActive ? 'var(--sage)' : 'var(--text-secondary)',
            fontWeight: isActive ? 700 : 600,
            borderBottom: isActive ? '2px solid var(--sage)' : '2px solid transparent',
            height: '100%',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s',
          })}
        >
          <Settings size={15} /> Settings
        </NavLink>
      </div>

      {/* Right User & Quick Actions */}
      {currentUser?.name && (
        <div className="unmocked-nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, whiteSpace: 'nowrap' }}>
          <button
            type="button"
            onClick={() => setIsDark(prev => !prev)}
            className="btn btn-glass"
            style={{ padding: '6px 9px', fontSize: '0.78rem', borderRadius: '10px', flexShrink: 0 }}
            title={isDark ? 'Switch to Off-White light mode' : 'Switch to Deep Sage mode'}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            onClick={() => navigate('/steno')}
            className="btn btn-glass"
            style={{ padding: '6px 10px', fontSize: '0.78rem', borderRadius: '10px', whiteSpace: 'nowrap', flexShrink: 0 }}
            title="SSC Steno Skill Studio (Dictation & Evaluation)"
          >
            <Mic size={14} style={{ color: 'var(--sage)', flexShrink: 0 }} />
            <span>Steno</span>
          </button>
          <button
            onClick={() => navigate('/chess')}
            className="btn btn-glass"
            style={{ padding: '6px 10px', fontSize: '0.78rem', borderRadius: '10px', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Chess
          </button>
          <button
            onClick={() => navigate('/home?step=8')}
            className="btn btn-glass"
            style={{ padding: '6px 10px', fontSize: '0.78rem', borderRadius: '10px', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            <Zap size={14} style={{ color: 'var(--tomato)', flexShrink: 0 }} />
            <span>Quiz Duel</span>
          </button>

          <div
            onClick={handleAvatarClick}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              padding: '3px 10px 3px 3px',
              borderRadius: '999px',
              background: 'var(--surface-raised)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
            title={currentUser.name}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'var(--sage)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.8rem',
                flexShrink: 0,
              }}
            >
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <span className="unmocked-nav-user-name" style={{
              color: 'var(--text-primary)',
              fontWeight: 600,
              fontSize: '0.78rem',
              maxWidth: '96px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {currentUser.name}
            </span>
          </div>
        </div>
      )}
    </nav>
  );
}
