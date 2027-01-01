import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export default function Settings({ open, onClose, status, apiKey, setApiKey, onRebuild }) {
  const ref = useRef(null);
  const [show, setShow] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const el = ref.current;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
    if (!open) { setConfirming(false); setError(''); setShow(false); }
  }, [open]);

  const job = status?.ingestion || { status: 'idle', progress: 0 };
  const [phase, detail] = job.status.split(/:(.*)/);
  const running = job.progress > 0 && job.progress < 1;

  const rebuild = async () => {
    setConfirming(false);
    setError('');
    try { await onRebuild(); } catch (e) { setError(e.message); }
  };

  return (
    <dialog ref={ref} className="settings" aria-labelledby="settings-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="settings-body">
        <header>
          <h2 id="settings-title">Settings</h2>
          <button type="button" className="icon" onClick={onClose} aria-label="Close settings"><X size={20} /></button>
        </header>

        <section>
          <h3>Groq API key</h3>
          <p>
            {status?.has_api_key
              ? 'The backend already has a key from its .env file. Enter one here only to use a different key.'
              : 'The backend has no key. Add one to its .env file, or enter it here. A key entered here is saved in this browser.'}
          </p>
          <div className="field">
            <input
              type={show ? 'text' : 'password'}
              aria-label="Groq API key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value.trim())}
              placeholder="gsk_…"
              autoComplete="off"
              spellCheck="false"
            />
            <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          </div>
        </section>

        <section>
          <h3>Law database</h3>
          <p>
            {!status ? 'Waiting for the backend.' : status.is_ready ? `${status.doc_count.toLocaleString('en-IN')} entries, ready to search.` : 'The database is empty. Rebuild it to start asking questions.'}
          </p>
          {running && (
            <div className="progress">
              <progress value={job.progress} max={1} />
              <span>{detail || (phase === 'ingesting' ? 'Rebuilding' : phase)}, {Math.round(job.progress * 100)}%</span>
            </div>
          )}
          {phase === 'success' && <p role="status">{detail}</p>}
          {(error || phase === 'failed') && <p className="notice bad" role="alert">{error || detail}</p>}
          {confirming ? (
            <div className="confirm-box">
              <p>This deletes the current database and builds it again. Search will not work until it finishes.</p>
              <button type="button" className="button danger" onClick={rebuild}>Rebuild database</button>
              <button type="button" className="link" onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          ) : (
            <button type="button" className="link" disabled={running || !status} onClick={() => setConfirming(true)}>Rebuild database…</button>
          )}
        </section>
      </div>
    </dialog>
  );
}
