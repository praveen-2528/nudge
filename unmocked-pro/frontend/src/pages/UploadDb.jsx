import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function UploadDb() {
  const [statusLoading, setStatusLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [tokenMode, setTokenMode] = useState('none');
  const [targetDbFilename, setTargetDbFilename] = useState('unmocked.db');

  const [token, setToken] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/api/nudge/upload-db', { cache: 'no-store' })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = await res.json().catch(() => ({}));
        setConfigured(Boolean(data.configured));
        setTokenMode(data.tokenMode || 'none');
        setTargetDbFilename(data.targetDbFilename || 'unmocked.db');
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!file) {
      setError('Please select your UnMocked SQLite database file (unmocked.db).');
      return;
    }
    if (!token.trim()) {
      setError('Please enter your Setup Token from .env.');
      return;
    }

    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('token', token.trim());
      formData.append('file', file);

      const res = await fetch('/api/nudge/upload-db', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || `Upload failed (${res.status}).`);
        return;
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error during DB upload.');
    } finally {
      setBusy(false);
    }
  };

  if (statusLoading) {
    return (
      <main className="nudge-app min-h-screen flex items-center justify-center p-6 bg-[var(--background)] text-[var(--text-primary)]">
        <div className="text-sm font-semibold text-[var(--text-secondary)]">Checking setup availability...</div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="nudge-app min-h-screen flex items-center justify-center p-6 bg-[var(--background)] text-[var(--text-primary)]">
        <section className="max-w-md w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl p-8 text-center space-y-4">
          <div className="text-3xl font-extrabold text-[var(--text-primary)]">404</div>
          <p className="text-sm text-[var(--text-secondary)]">
            This one-time DB upload setup page has been permanently completed and removed.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[var(--sage)] text-white text-sm font-bold"
          >
            Go to Nudge Home
          </Link>
        </section>
      </main>
    );
  }

  if (result) {
    return (
      <main className="nudge-app min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[var(--background)] text-[var(--text-primary)]">
        <section className="w-full max-w-xl rounded-3xl border border-[var(--sage-border)] bg-[var(--surface)] shadow-xl p-6 sm:p-8 space-y-5">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)]">
              Database Integrated &amp; Page Deleted
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-2">
              {targetDbFilename} is Live
            </h1>
          </div>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Your UnMocked SQLite database has been validated, upgraded with all Nudge tables, and reopened cleanly on the server. This one-time upload page has been locked and removed from disk.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-raised-soft)] p-3 text-center">
              <div className="text-lg font-extrabold text-[var(--sage)] tabular-nums">{result.stats.users}</div>
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Users</div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-raised-soft)] p-3 text-center">
              <div className="text-lg font-extrabold text-[var(--sage)] tabular-nums">{result.stats.testResults}</div>
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Test Results</div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-raised-soft)] p-3 text-center">
              <div className="text-lg font-extrabold text-[var(--sage)] tabular-nums">{result.stats.blueprints}</div>
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Blueprints</div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-raised-soft)] p-3 text-center">
              <div className="text-lg font-extrabold text-[var(--sage)] uppercase">{result.stats.integrity}</div>
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Integrity</div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-raised-soft)] p-3.5 text-xs text-[var(--text-secondary)] space-y-1.5">
            <div className="font-bold text-[var(--text-primary)]">Cleanup Completed:</div>
            <ul className="list-disc pl-4 space-y-0.5 font-mono text-[11px]">
              {(result.deletedPaths || []).map((p) => (
                <li key={p}>Deleted {p}</li>
              ))}
              <li>Re-visiting /upload-db now returns 404 Not Found</li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[var(--sage)] text-white text-sm font-bold shadow-sm hover:opacity-95 transition-smooth"
            >
              Open Nudge Home →
            </Link>
            <Link
              to="/home"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--sage)] transition-smooth"
            >
              Open UnMocked Pro
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="nudge-app min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[var(--background)] text-[var(--text-primary)]">
      <section className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl p-6 sm:p-8 space-y-5">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--tag-trap-ink)] border border-[var(--accent-border)]">
            One-Time Setup Utility
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-2">
            Upload &amp; Integrate Existing UnMocked DB
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
            Uploads your existing <code className="font-mono">{targetDbFilename}</code>, validates SQLite integrity, initializes Nudge tables in place, and immediately deletes this upload page.
          </p>
        </div>

        {!configured ? (
          <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 text-xs sm:text-sm text-[var(--text-primary)] space-y-2">
            <div className="font-bold text-[var(--tag-trap-ink)]">Setup Token Required in `.env`</div>
            <p className="text-[var(--text-secondary)]">
              Before uploading a database on EC2, set either <code className="font-mono">DB_UPLOAD_TOKEN</code> or a strong{' '}
              <code className="font-mono">NUDGE_AUTH_SECRET</code> (at least 16 characters) in your root <code className="font-mono">.env</code> and restart the server.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-raised-soft)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
              Enter your <code className="font-mono font-bold text-[var(--text-primary)]">{tokenMode}</code> value from{' '}
              <code className="font-mono">.env</code> to authorize replacing <code className="font-mono">{targetDbFilename}</code>.
            </div>

            <div>
              <label
                htmlFor="db-upload-token"
                className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
              >
                Setup Token ({tokenMode})
              </label>
              <input
                id="db-upload-token"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder={`Paste ${tokenMode} from .env`}
                autoComplete="off"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--sage)] focus:ring-2 focus:ring-[var(--sage-muted)]"
                required
              />
            </div>

            <div>
              <label
                htmlFor="db-file-input"
                className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
              >
                SQLite Database File (.db)
              </label>
              <input
                id="db-file-input"
                type="file"
                accept=".db,.sqlite,.sqlite3"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-raised-soft)] border border-dashed border-[var(--sage-border)] text-xs text-[var(--text-primary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[var(--sage)] file:text-white cursor-pointer"
                required
              />
              {file && (
                <p className="mt-1.5 text-[11px] font-mono text-[var(--text-secondary)]">
                  Selected: {file.name} ({Math.round(file.size / 1024)} KB)
                </p>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--tag-trap-ink)]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--sage)] text-white text-sm font-bold shadow-sm hover:opacity-95 disabled:opacity-50 transition-smooth cursor-pointer"
            >
              {busy ? 'Validating, Integrating & Cleaning Up...' : 'Upload, Integrate & Delete This Page'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
