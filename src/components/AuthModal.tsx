'use client';

import React, { useEffect, useState } from 'react';
import { NudgeLogoMark } from './NudgeLogo';
import {
  IconCheckCircle,
  IconClose,
  IconLock,
  IconMail,
  IconSparkles,
  IconUser,
  IconArrowLeft,
} from './Icons';
import { NudgeUser, syncUnmockedUserMirror } from '../lib/engine';

export type AuthModalMode = 'login' | 'signup' | 'forgot' | 'reset';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  onClose: () => void;
  onAuthSuccess: (user: NudgeUser) => void;
}

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
  onAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setStatusMessage(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setError(null);
    setStatusMessage(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch('/api/nudge/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not sign in.');
        return;
      }
      syncUnmockedUserMirror(data.user);
      onAuthSuccess(data.user);
      onClose();
    } catch {
      setError('Network error while connecting to Nudge server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/nudge/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create account.');
        return;
      }
      syncUnmockedUserMirror(data.user);
      onAuthSuccess(data.user);
      onClose();
    } catch {
      setError('Network error while creating your account.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setIsLoading(true);
    try {
      const res = await fetch('/api/nudge/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send reset OTP.');
        return;
      }
      setStatusMessage(data.message || '6-digit OTP sent! Check your email inbox.');
      setMode('reset');
    } catch {
      setError('Network error while requesting OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/nudge/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid or expired OTP.');
        return;
      }
      setPassword('');
      setOtp('');
      setNewPassword('');
      setMode('login');
      setStatusMessage(data.message || 'Password updated! Sign in with your new password.');
    } catch {
      setError('Network error while resetting password.');
    } finally {
      setIsLoading(false);
    }
  };

  const titles: Record<AuthModalMode, { heading: string; sub: string }> = {
    login: {
      heading: 'Welcome back to Nudge',
      sub: 'One shared account syncs your streaks, study workspace, and UnMocked Pro tests.',
    },
    signup: {
      heading: 'Create your Nudge account',
      sub: 'Save daily warm-ups, agenda logs, and topic mastery to SQLite.',
    },
    forgot: {
      heading: 'Reset via Email OTP',
      sub: 'We will send a 6-digit verification code via your configured mailbox.',
    },
    reset: {
      heading: 'Verify OTP & set new password',
      sub: 'Enter the 6-digit code sent to your email (valid for 10 minutes).',
    },
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 22, 17, 0.56)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titles[mode].heading}
        className="w-full max-w-md rounded-2xl p-6 sm:p-7 relative transition-all shadow-2xl"
        style={{
          backgroundColor: 'var(--surface)',
          backdropFilter: 'blur(28px) saturate(160%)',
          WebkitBackdropFilter: 'blur(28px) saturate(160%)',
          border: '1px solid var(--border)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer bg-[var(--surface-raised)] text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--sage)]"
        >
          <IconClose size={15} />
        </button>

        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-4 pr-8">
          <NudgeLogoMark size={38} />
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              {titles[mode].heading}
            </h2>
            <p className="text-xs leading-snug mt-0.5 text-[var(--text-secondary)]">
              {titles[mode].sub}
            </p>
          </div>
        </div>

        {/* Mode Switcher Tabs for Login / Sign Up */}
        {(mode === 'login' || mode === 'signup') && (
          <div className="grid grid-cols-2 p-1 rounded-xl mb-4 bg-[var(--surface-raised)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: mode === 'login' ? 'var(--sage)' : 'transparent',
                color: mode === 'login' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: mode === 'signup' ? 'var(--sage)' : 'transparent',
                color: mode === 'signup' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Inline Feedback */}
        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-start gap-2 bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[var(--accent)]">
            <span>{error}</span>
          </div>
        )}

        {statusMessage && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-start gap-2 bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[var(--sage)]">
            <IconCheckCircle size={15} className="mt-0.5 flex-shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* LOGIN FORM */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                  <IconMail size={15} />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm outline-none transition-colors bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-xs font-semibold hover:underline cursor-pointer text-[var(--sage)]"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                  <IconLock size={15} />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm outline-none transition-colors bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 shadow-md"
              style={{
                background: 'linear-gradient(135deg, var(--sage) 0%, #3d5d43 100%)',
              }}
            >
              <IconSparkles size={15} />
              <span>{isLoading ? 'Signing in...' : 'Sign In & Sync Workspace'}</span>
            </button>
          </form>
        )}

        {/* SIGNUP FORM */}
        {mode === 'signup' && (
          <form onSubmit={handleSignup} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                Full Name
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                  <IconUser size={15} />
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm outline-none bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                  <IconMail size={15} />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm outline-none bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                Password (min 6 chars)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                  <IconLock size={15} />
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm outline-none bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 shadow-md"
              style={{
                background: 'linear-gradient(135deg, var(--accent) 0%, #c83d28 100%)',
              }}
            >
              <IconSparkles size={15} />
              <span>{isLoading ? 'Creating account...' : 'Create Nudge + UnMocked Account'}</span>
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD FORM */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                Registered Email Address
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                  <IconMail size={15} />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm outline-none bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, var(--sage) 0%, #3d5d43 100%)',
              }}
            >
              <IconMail size={15} />
              <span>{isLoading ? 'Sending OTP...' : 'Send 6-Digit Email OTP'}</span>
            </button>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer text-[var(--text-secondary)]"
              >
                <IconArrowLeft size={13} />
                <span>Back to Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="text-xs font-semibold hover:underline cursor-pointer text-[var(--sage)]"
              >
                Already have an OTP?
              </button>
            </div>
          </form>
        )}

        {/* RESET PASSWORD WITH OTP FORM */}
        {mode === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                6-Digit Email OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full px-3.5 py-2.5 rounded-xl text-base font-mono font-bold tracking-[0.35em] text-center outline-none bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.length !== 6}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, var(--sage) 0%, #3d5d43 100%)',
              }}
            >
              <IconLock size={15} />
              <span>{isLoading ? 'Verifying OTP...' : 'Update Password'}</span>
            </button>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer text-[var(--text-secondary)]"
              >
                <IconArrowLeft size={13} />
                <span>Resend OTP</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-xs font-semibold hover:underline cursor-pointer text-[var(--sage)]"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
