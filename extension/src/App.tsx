import { useEffect, useMemo, useState } from 'react';
import browser from 'webextension-polyfill';
import './App.css';
import { generateFlashcards, verifyLicense } from './lib/api';
import { getHistory, setHistory, getLicense, setLicense, getUserId } from './lib/storage';
import type { Flashcard, HistoryItem, LicenseState } from './lib/types';

const HISTORY_LIMIT = 12;
const FREE_LIMIT = 5;

function App() {
  const [notes, setNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [history, setHistoryState] = useState<HistoryItem[]>([]);
  const [license, setLicenseState] = useState<LicenseState>({ tier: 'free' });
  const [licenseInput, setLicenseInput] = useState('');
  const [licenseStatus, setLicenseStatus] = useState<'idle' | 'verifying' | 'error'>(
    'idle',
  );
  const [selectionMeta, setSelectionMeta] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>(
    'idle',
  );
  const [error, setError] = useState<string | null>(null);
  const [licenseError, setLicenseError] = useState<string | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  const [userId, setUserId] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedHistory, storedLicense] = await Promise.all([
        getHistory(),
        getLicense(),
      ]);
      if (!cancelled) {
        setHistoryState(storedHistory);
        setLicenseState(storedLicense);
        if (storedLicense.licenseKey) {
          setLicenseInput(storedLicense.licenseKey);
        }
      }
      const id = await getUserId();
      if (!cancelled) {
        setUserId(id);
      }
      const pending = await browser.storage.local.get('ffPendingSelection');
      if (!cancelled && pending.ffPendingSelection?.text) {
        setNotes(pending.ffPendingSelection.text);
        setSelectionMeta(pending.ffPendingSelection.source ?? null);
        await browser.storage.local.remove('ffPendingSelection');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const characters = useMemo(() => notes.trim().length, [notes]);
  const historyToday = useMemo(
    () =>
      history.filter(
        (item) => new Date(item.createdAt).toDateString() === new Date().toDateString(),
      ).length,
    [history],
  );

  const persistHistory = async (items: HistoryItem[]) => {
    setHistoryState(items);
    await setHistory(items);
  };

  const handleGenerate = async () => {
    if (!notes.trim()) {
      setError('Add some notes or a selection to generate flashcards.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setError(null);
    setFlashcards([]);
    setSummary('');
    setLatency(null);

    try {
      const data = await generateFlashcards({
        notes,
        userId,
        meta: {
          source: selectionMeta,
          tier: license.tier,
          licenseKey: license.licenseKey,
        },
      });

      setSummary(data.summary);
      setFlashcards(data.flashcards ?? []);
      setLatency(data.latencyMs ?? null);

      const entry: HistoryItem = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        source: selectionMeta ?? (license.tier === 'pro' ? 'Pro' : 'Notes'),
        summary: data.summary,
        flashcards: data.flashcards ?? [],
      };

      await persistHistory([entry, ...history].slice(0, HISTORY_LIMIT));
      setStatus('success');
      window.dispatchEvent(
        new CustomEvent('ff:flashcard-ready', {
          detail: 'Flashcards are ready',
        }),
      );
    } catch (err) {
      setStatus('error');
      setError(
        err instanceof Error
          ? err.message
          : 'Unexpected error. Please try again.',
      );
    }
  };

  const handleClearHistory = async () => {
    await persistHistory([]);
  };

  const handleVerifyLicense = async () => {
    if (!licenseInput.trim()) {
      setLicenseStatus('error');
      setLicenseError('Enter your Gumroad license key.');
      setError(null);
      return;
    }
    setLicenseError(null);
    setLicenseStatus('verifying');
    const result = await verifyLicense(licenseInput.trim());
    if (!result.valid) {
      setLicenseStatus('error');
      setLicenseError(result.error ?? 'License is invalid');
      return;
    }
    const next: LicenseState = {
      tier: result.tier,
      licenseKey: licenseInput.trim(),
      email: result.subscription?.email ?? null,
      status: result.subscription?.status as LicenseState['status'],
      verifiedAt: Date.now(),
    };
    setLicenseState(next);
    await setLicense(next);
    setLicenseStatus('idle');
  };

  const handleResetLicense = async () => {
    const next: LicenseState = { tier: 'free' };
    setLicenseState(next);
    setLicenseInput('');
    await setLicense(next);
  };

  return (
    <div className="shell">
      <header className="hero">
        <div>
          <p className="badge">FluentFlash · {license.tier === 'pro' ? 'Pro' : 'Free'}</p>
          <h1>AI flashcards for instant study refreshers</h1>
          <p className="subtitle">
            Paste notes or use the context menu to instantly receive a summary and flashcards.
          </p>
        </div>
        <div className="meta">
          <div>
            <span className="label">Characters</span>
            <strong>{' '}{characters}</strong>
          </div>
          <div>
            <span className="label">License</span>
            <strong>{' '}{license.tier === 'pro' ? 'Pro (unlimited)' : 'Free (5/day)'}</strong>
          </div>
          <div>
            <span className="label">Sessions today</span>
            <strong>{' '}{license.tier === 'pro' ? '∞' : `${historyToday}/${FREE_LIMIT}`}</strong>
          </div>
          <div>
            <span className="label">Latency</span>
            <strong>{' '}{latency ? `${latency} ms` : '-'}</strong>
          </div>
        </div>
      </header>

      <section className="panel license">
        <div className="license-head">
          <div>
            <p className="label">Gumroad license</p>
            <h2>{license.tier === 'pro' ? 'Pro plan active' : 'Free plan'}</h2>
          </div>
          {license.tier === 'pro' && (
            <button className="ghost" onClick={handleResetLicense}>
              Sign out
            </button>
          )}
        </div>
        <p className="muted">
          Enter the Gumroad license key to remove limits, unlock export, and use priority prompts.
        </p>
        <div className="license-form">
          <input
            type="text"
            placeholder="gumroad_XXXXXX"
            value={licenseInput}
            onChange={(event) => setLicenseInput(event.target.value)}
            disabled={license.tier === 'pro'}
          />
          <button
            className="primary"
            onClick={handleVerifyLicense}
            disabled={license.tier === 'pro' || licenseStatus === 'verifying'}
          >
            {licenseStatus === 'verifying' ? 'Verifying…' : 'Activate'}
          </button>
        </div>
        {licenseError && <p className="error">{licenseError}</p>}
      </section>

      <section className="panel">
        <textarea
          className="notes"
          placeholder="Paste lecture notes or use the “Create flashcards” context menu on any page."
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        {error && <p className="error">{error}</p>}
        <button
          className="primary"
          onClick={handleGenerate}
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Generating…' : 'Generate'}
        </button>
      </section>

      {(summary || flashcards.length > 0) && (
        <section className="panel results">
          <div className="results-head">
            <h2>Result</h2>
            {latency && <span className="pill">~{latency} ms</span>}
          </div>
          {summary && <p className="summary">{summary}</p>}

          <div className="cards-grid">
            {flashcards.map((card) => (
              <article key={card.id} className="card">
                <h3>{card.front}</h3>
                <p>{card.back}</p>
                {card.hint && <span className="hint">{card.hint}</span>}
              </article>
            ))}
            {flashcards.length === 0 && (
              <p className="muted">
                Generated flashcards will appear here.
              </p>
            )}
          </div>
        </section>
      )}

      <section className="panel history">
        <div className="history-head">
          <h2>History</h2>
          {history.length > 0 && (
            <button className="ghost" onClick={handleClearHistory}>
              Clear
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="muted">No saved generations yet.</p>
        ) : (
          <ul>
            {history.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.source}</strong>
                  <p>{new Date(item.createdAt).toLocaleString('en-US')}</p>
                </div>
                <p className="muted">{item.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default App;
