'use client';

import React, { useState } from 'react';
import NudgeLogo, { NudgeLogoMark } from './NudgeLogo';
import {
  IconArrowLeft,
  IconBolt,
  IconCheckCircle,
  IconClipboardCheck,
  IconLock,
  IconMail,
  IconSparkles,
  IconTimer,
  IconUser,
} from './Icons';
import { NudgeUser, syncUnmockedUserMirror } from '../lib/engine';

export type LoginScreenMode = 'login' | 'signup' | 'forgot' | 'reset';

interface LoginScreenProps {
  onAuthSuccess: (user: NudgeUser) => void;
}

export default function LoginScreen({ onAuthSuccess }: LoginScreenProps) {
  const [mode, setMode] = useState<LoginScreenMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const switchMode = (next: LoginScreenMode) => {
    setMode(next);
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
        setError(data.error || 'Invalid email or password.');
        return;
      }
      syncUnmockedUserMirror(data.user);
      onAuthSuccess(data.user);
    } catch {
      setError('Could not connect to Nudge server.');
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
        setError(data.error || 'Could not send OTP.');
        return;
      }
      setStatusMessage(data.message || '6-digit OTP sent! Check your email inbox.');
      setMode('reset');
    } catch {
      setError('Network error while sending OTP.');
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
      setError('Network error while updating password.');
    } finally {
      setIsLoading(false);
    }
  };

  const headings: Record<LoginScreenMode, { title: string; subtitle: string }> = {
    login: {
      title: 'Sign in to Nudge',
      subtitle: 'Unified login for your study timer, cold-start warm-ups, and UnMocked Pro mocks.',
    },
    signup: {
      title: 'Create your account',
      subtitle: 'Saves all study sessions, streaks, and syllabus progress into shared unmocked.db.',
    },
    forgot: {
      title: 'Reset password via Email OTP',
      subtitle: 'Enter your email to receive a 6-digit verification code.',
    },
    reset: {
      title: 'Verify OTP & set new password',
      subtitle: 'Enter the 6-digit OTP code from your inbox (valid 10 minutes).',
    },
  };

  return (
    <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-8 py-6 max-w-5xl mx-auto w-full">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 items-stretch">
        {/* LEFT BRAND / OVERVIEW COLUMN */}
        <div className="md:col-span-6 flex flex-col justify-between rounded-3xl bg-[var(--surface-glass)] backdrop-blur-[4px] border border-[var(--border)] p-6 lg:p-9 shadow-sm">
          <div>
            <div className="mb-7">
              <NudgeLogo size={42} showWordmark subtitle="Study Activation · Layer 1" />
            </div>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight text-[var(--text-primary)] mb-3">
              Zero-Friction Study Launchpad
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-7">
              Sign in once to start your live study timer, ignite working memory with quick cold-start questions, and launch directly into targeted mocks on UnMocked Pro.
            </p>

            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)]">
                <span className="w-8 h-8 rounded-xl bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)] flex items-center justify-center flex-shrink-0">
                  <IconTimer size={16} />
                </span>
                <div>
                  <h2 className="text-xs font-bold text-[var(--text-primary)]">Focus Timer & Daily Log</h2>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Pomodoro and Flow stopwatch anchored on your left workspace, synced live to SQLite.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)]">
                <span className="w-8 h-8 rounded-xl bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)] flex items-center justify-center flex-shrink-0">
                  <IconBolt size={16} />
                </span>
                <div>
                  <h2 className="text-xs font-bold text-[var(--text-primary)]">Cold Start + Exam Syllabus Tray</h2>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Quick 60-second recall starters plus a collapsible topic checklist for SSC, Banking, GATE & Semester.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)]">
                <span className="w-8 h-8 rounded-xl bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)] flex items-center justify-center flex-shrink-0">
                  <IconClipboardCheck size={16} />
                </span>
                <div>
                  <h2 className="text-xs font-bold text-[var(--text-primary)]">One-Click UnMocked Pro Handoff</h2>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Shared user session lets you jump straight from any topic checkbox into UnMocked Pro tests.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 mt-6 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
            <span>Shared SQLite Auth (`unmocked.db`)</span>
            <span>Email OTP Recovery Ready</span>
          </div>
        </div>

        {/* RIGHT LOGIN / SIGNUP / OTP FORM CARD */}
        <div
          className="md:col-span-6 flex flex-col justify-center rounded-3xl p-6 lg:p-9 shadow-xl border border-[var(--border)]"
          style={{
            backgroundColor: 'var(--surface-glass-strong)',
            backdropFilter: 'blur(24px) saturate(150%)',
            WebkitBackdropFilter: 'blur(24px) saturate(150%)',
          }}
        >
          <div className="flex items-center gap-3 mb-5">
            <NudgeLogoMark size={36} />
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {headings[mode].title}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                {headings[mode].subtitle}
              </p>
            </div>
          </div>

          {(mode === 'login' || mode === 'signup') && (
            <div className="grid grid-cols-2 p-1 rounded-xl mb-5 bg-[var(--surface-raised)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="py-2 rounded-lg text-xs font-bold transition-all cursor-pointer"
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
                className="py-2 rounded-lg text-xs font-bold transition-all cursor-pointer"
                style={{
                  backgroundColor: mode === 'signup' ? 'var(--sage)' : 'transparent',
                  color: mode === 'signup' ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[var(--accent)]">
              {error}
            </div>
          )}

          {statusMessage && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[var(--sage)] flex items-start gap-2">
              <IconCheckCircle size={15} className="mt-0.5 flex-shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                    <IconMail size={15} />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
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
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                    <IconLock size={15} />
                  </span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 shadow-md hover:opacity-95"
                style={{
                  background: 'linear-gradient(135deg, var(--sage) 0%, #3d5d43 100%)',
                }}
              >
                <IconSparkles size={16} />
                <span>{isLoading ? 'Signing in...' : 'Enter Workspace'}</span>
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                  Full Name
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                    <IconUser size={15} />
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                    <IconMail size={15} />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                  Password (min 6 characters)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                    <IconLock size={15} />
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 shadow-md hover:opacity-95"
                style={{
                  background: 'linear-gradient(135deg, var(--accent) 0%, #c83d28 100%)',
                }}
              >
                <IconSparkles size={16} />
                <span>{isLoading ? 'Creating account...' : 'Create Nudge + UnMocked Account'}</span>
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                  Registered Email Address
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]">
                    <IconMail size={15} />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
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

          {mode === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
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
                  className="w-full px-4 py-3 rounded-xl text-base font-mono font-bold tracking-[0.35em] text-center outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[var(--text-tertiary)]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] focus:border-[var(--sage)]"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || otp.length !== 6}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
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
    </div>
  );
}
