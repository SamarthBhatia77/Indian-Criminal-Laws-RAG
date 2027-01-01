import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, PanelLeft, Plus, Trash2, X } from 'lucide-react';
import Composer from './Composer';
import Markdown, { splitFollowUps } from './Markdown';
import { describeSource } from '../lib/laws';
import { href } from '../lib/useRoute';

function Source({ cite }) {
  const s = describeSource(cite);
  return (
    <li>
      <details>
        <summary>
          <span className="pair">
            {s.oldNo && <span className="old">{s.from} {s.oldNo}</span>}
            {s.oldNo && <ArrowRight size={14} aria-hidden="true" />}
            <span className="new">{s.repealed ? 'Repealed' : `${s.to} ${s.newNo || ''}`}</span>
          </span>
          <span className="source-title">{s.heading || 'Section text'}</span>
        </summary>
        <div className="source-text">{s.text}</div>
        {!s.isQa && s.act && (s.oldNo || s.newNo) && (
          <a href={href('sections', s.act.id, s.oldNo || s.newNo)}>Compare both texts</a>
        )}
      </details>
    </li>
  );
}

function Answer({ message, onAsk, onRetry, isLast, busy }) {
  const [copied, setCopied] = useState(false);
  const { body, followUps } = useMemo(() => splitFollowUps(message.content), [message.content]);
  const sources = message.citations || [];
  const failed = message.failed || /^Error communicating with Groq/i.test(message.content);

  if (failed) {
    return (
      <div className="answer">
        <div className="notice bad" role="alert">
          <p><b>This question was not answered.</b></p>
          <p className="break">{message.content}</p>
          {isLast && <button type="button" className="link" onClick={onRetry} disabled={busy}>Ask again</button>}
        </div>
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard blocked by the browser */ }
  };

  return (
    <div className="answer">
      <div className="answer-main">
        <Markdown text={body} />
        <button type="button" className="tool" onClick={copy}>
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy answer'}
        </button>
        {isLast && followUps.length > 0 && (
          <div className="follow">
            <h3>Ask next</h3>
            <ul>
              {followUps.map((q) => (
                <li key={q}><button type="button" disabled={busy} onClick={() => onAsk(q)}>{q}</button></li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {sources.length > 0 && (
        <aside className="sources" aria-label="Sources for this answer">
          <h3>Retrieved from the database</h3>
          <ul>{sources.map((c, i) => <Source key={c.id || i} cite={c} />)}</ul>
        </aside>
      )}
    </div>
  );
}

function Waiting({ count }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="waiting">
      <span className="dots" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 90}ms` }} />)}</span>
      <p role="status">Searching {count ? count.toLocaleString('en-IN') : 'the'} entries and writing an answer.{seconds >= 15 && ' This can take about a minute.'}</p>
      <span className="seconds" aria-hidden="true">{seconds}s</span>
    </div>
  );
}

function History({ sessions, activeId, onDelete, onNew, onClose }) {
  const [confirming, setConfirming] = useState(null);
  return (
    <>
      <div className="rail-head">
        <button type="button" className="button quiet-button" onClick={onNew}><Plus size={17} aria-hidden="true" /> New question</button>
        <button type="button" className="icon rail-close" onClick={onClose} aria-label="Close history"><X size={20} /></button>
      </div>
      <h2>History</h2>
      {sessions.length === 0 && <p className="quiet">Your past questions will appear here.</p>}
      <ul>
        {sessions.map((s) => (
          <li key={s.id} className={s.id === activeId ? 'active' : undefined}>
            {confirming === s.id ? (
              <div className="confirm">
                <span>Delete this?</span>
                <button type="button" className="link bad" autoFocus onClick={() => { setConfirming(null); onDelete(s.id); }}>Delete</button>
                <button type="button" className="link" onClick={() => setConfirming(null)}>Keep</button>
              </div>
            ) : (
              <>
                <a href={href('ask', s.id)} onClick={onClose} aria-current={s.id === activeId ? 'page' : undefined}>{s.title}</a>
                <button type="button" className="icon" aria-label={`Delete “${s.title}”`} onClick={() => setConfirming(s.id)}><Trash2 size={16} /></button>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Ask({
  messages, busy, loadError, sessions, activeId, draft, setDraft, ready, docCount, onSend, onRetry, onDelete, onNew,
}) {
  const [railOpen, setRailOpen] = useState(false);
  const lastQuestion = useRef(null);
  const questions = messages.filter((m) => m.role === 'user').length;

  // Bring the newest question to the top, so a long answer is read from its start
  useEffect(() => {
    if (questions > 0) lastQuestion.current?.scrollIntoView({ block: 'start' });
  }, [questions, activeId]);

  useEffect(() => {
    if (!railOpen) return undefined;
    const close = (e) => e.key === 'Escape' && setRailOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [railOpen]);

  const lastUser = messages.map((m) => m.role).lastIndexOf('user');

  return (
    <div className="ask">
      {railOpen && <div className="scrim" onClick={() => setRailOpen(false)} />}
      <aside className={`rail ${railOpen ? 'open' : ''}`} aria-label="Question history">
        <History
          sessions={sessions}
          activeId={activeId}
          onDelete={onDelete}
          onNew={() => { setRailOpen(false); onNew(); }}
          onClose={() => setRailOpen(false)}
        />
      </aside>

      <div className="thread">
        <button type="button" className="tool rail-open" onClick={() => setRailOpen(true)}><PanelLeft size={17} aria-hidden="true" /> History</button>

        {loadError && <p className="notice bad" role="alert">{loadError}</p>}

        {messages.length === 0 && !busy && !loadError && (
          <div className="empty">
            <h1>Ask about the change in law</h1>
            <p>Name a section, an offence or a procedure. Answers list the database entries they were given.</p>
          </div>
        )}

        {messages.map((m, i) => (m.role === 'user' ? (
          <h2 key={i} className="question" ref={i === lastUser ? lastQuestion : null}>{m.content}</h2>
        ) : (
          <Answer key={i} message={m} isLast={i === messages.length - 1} busy={busy} onAsk={onSend} onRetry={onRetry} />
        )))}
        {busy && <Waiting count={docCount} />}

        <div className="dock">
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={onSend}
            busy={busy}
            disabled={!ready}
            autoFocus={messages.length === 0}
            placeholder={messages.length ? 'Ask a follow-up' : 'Ask about the old or new law'}
          />
          <p>AI can get the law wrong. Check the official text before you rely on it.</p>
        </div>
      </div>
    </div>
  );
}
