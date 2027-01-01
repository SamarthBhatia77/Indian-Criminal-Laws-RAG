import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, Settings as Gear, Sun } from 'lucide-react';
import Home from './components/Home';
import Ask from './components/Ask';
import Sections from './components/Sections';
import Changes from './components/Changes';
import Settings from './components/Settings';
import * as api from './lib/api';
import { go, href, useRoute } from './lib/useRoute';

const KEY_STORE = 'groq_api_key';
const THEME_STORE = 'theme';

const NAV = [
  ['ask', 'Ask'],
  ['sections', 'Section lookup'],
  ['changes', 'What changed'],
];
const TITLES = { ask: 'Ask', sections: 'Section lookup', changes: 'What changed' };

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_STORE, next);
    setTheme(next);
  };
  return [theme, toggle];
}

export default function App() {
  const { page, params } = useRoute();
  const [theme, toggleTheme] = useTheme();
  const [status, setStatus] = useState(null);
  const [offline, setOffline] = useState('');
  const [sessions, setSessions] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKey, setApiKeyState] = useState(() => localStorage.getItem(KEY_STORE) || '');

  const [draft, setDraft] = useState('');
  const [chat, setChat] = useState({ id: null, messages: [] });
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  // Changes whenever another conversation is opened, so a late answer cannot land in the wrong one
  const conversation = useRef(0);

  const setApiKey = (value) => {
    setApiKeyState(value);
    if (value) localStorage.setItem(KEY_STORE, value);
    else localStorage.removeItem(KEY_STORE);
  };

  const refreshStatus = useCallback(async () => {
    try {
      setStatus(await api.getStatus());
      setOffline('');
    } catch (e) {
      setOffline(e.message);
    }
  }, []);
  const refreshSessions = useCallback(() => api.listSessions().then(setSessions).catch(() => {}), []);

  useEffect(() => { refreshStatus(); refreshSessions(); }, [refreshStatus, refreshSessions]);

  // Keep checking while the backend is down or a rebuild is running
  const progress = status?.ingestion?.progress ?? 0;
  const polling = Boolean(offline) || (progress > 0 && progress < 1);
  useEffect(() => {
    if (!polling) return undefined;
    const id = setInterval(() => { refreshStatus(); if (offline) refreshSessions(); }, 2500);
    return () => clearInterval(id);
  }, [polling, offline, refreshStatus, refreshSessions]);

  useEffect(() => {
    document.title = TITLES[page] ? `${TITLES[page]} | Indian Criminal Laws` : 'Indian Criminal Laws: old sections to new';
    if (page !== 'ask') window.scrollTo(0, 0);
  }, [page]);

  // Open the conversation named in the address
  const routeId = page === 'ask' ? params[0] || null : undefined;
  const openId = useRef(null);
  openId.current = chat.id;
  useEffect(() => {
    // Runs only when the address changes. Reacting to chat.id as well would reopen a chat that was just closed or deleted.
    if (!routeId || routeId === openId.current) return;
    const ticket = ++conversation.current;
    setBusy(false);
    setLoadError('');
    setChat({ id: routeId, messages: [] });
    api.getSession(routeId)
      .then((messages) => ticket === conversation.current && setChat({ id: routeId, messages }))
      .catch((e) => ticket === conversation.current && setLoadError(
        /not found/i.test(e.message) ? 'This conversation no longer exists.' : e.message,
      ));
  }, [routeId]);

  const startNew = () => {
    conversation.current++;
    setBusy(false);
    setLoadError('');
    setChat({ id: null, messages: [] });
    go('ask');
  };

  const send = async (query, base = chat) => {
    const ticket = ++conversation.current;
    const history = base.messages;
    const asked = [...history, { role: 'user', content: query }];
    setLoadError('');
    setDraft('');
    setBusy(true);
    setChat({ id: base.id, messages: asked });
    go('ask', base.id);
    try {
      const data = await api.sendQuestion({ query, history, chatId: base.id, apiKey });
      refreshSessions();
      if (ticket !== conversation.current) return;
      setChat({ id: data.chat_id, messages: [...asked, { role: 'assistant', content: data.response, citations: data.citations }] });
      // Only move the address if the reader is still on this page
      if (window.location.hash.startsWith('#/ask')) window.history.replaceState(null, '', href('ask', data.chat_id));
    } catch (e) {
      if (ticket !== conversation.current) return;
      setChat({ id: base.id, messages: [...asked, { role: 'assistant', content: e.message, failed: true }] });
    } finally {
      if (ticket === conversation.current) setBusy(false);
    }
  };

  const sendFresh = (query) => send(query, { id: null, messages: [] });

  const retry = () => {
    const at = chat.messages.map((m) => m.role).lastIndexOf('user');
    if (at >= 0) send(chat.messages[at].content, { id: chat.id, messages: chat.messages.slice(0, at) });
  };

  const remove = async (id) => {
    try {
      await api.deleteSession(id);
      if (id === chat.id) startNew();
    } catch (e) {
      setLoadError(e.message);
    }
    refreshSessions();
  };

  const rebuild = async () => {
    await api.rebuildIndex();
    await refreshStatus();
  };

  const ready = Boolean(status?.is_ready) && !offline;

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a>
      <header className="bar">
        <a className="brand" href="#/"><span aria-hidden="true">§</span><b>Indian Criminal Laws</b></a>
        <nav aria-label="Main">
          {NAV.map(([id, label]) => (
            <a key={id} href={id === 'ask' ? href('ask', chat.id) : href(id)} aria-current={page === id ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
        <div className="bar-tools">
          <button type="button" className="icon" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button type="button" className="icon" onClick={() => setSettingsOpen(true)} aria-label="Settings"><Gear size={20} /></button>
        </div>
      </header>

      {offline && <p className="banner" role="alert">{offline}</p>}
      {!offline && status && !status.is_ready && (
        <p className="banner">The law database is empty. <button type="button" className="link" onClick={() => setSettingsOpen(true)}>Open settings to build it</button></p>
      )}
      {!offline && status && !status.has_api_key && !apiKey && (
        <p className="banner">Questions need a Groq API key. <button type="button" className="link" onClick={() => setSettingsOpen(true)}>Add a key</button></p>
      )}

      <main id="main" tabIndex={-1}>
        {page === 'ask' ? (
          <Ask
            messages={chat.messages}
            busy={busy}
            loadError={loadError}
            sessions={sessions}
            activeId={chat.id}
            draft={draft}
            setDraft={setDraft}
            ready={ready}
            docCount={status?.doc_count}
            onSend={(q) => send(q)}
            onRetry={retry}
            onDelete={remove}
            onNew={startNew}
          />
        ) : page === 'sections' ? (
          <Sections params={params} onAsk={sendFresh} />
        ) : page === 'changes' ? (
          <Changes />
        ) : (
          <Home theme={theme} draft={draft} setDraft={setDraft} onSend={sendFresh} ready={ready} />
        )}
      </main>

      {page !== 'ask' && (
        <footer className="foot">
          <p>Legal information, not legal advice. Check the official text of the Act before you rely on it.</p>
        </footer>
      )}

      <Settings open={settingsOpen} onClose={() => setSettingsOpen(false)} status={status} apiKey={apiKey} setApiKey={setApiKey} onRebuild={rebuild} />
    </>
  );
}
