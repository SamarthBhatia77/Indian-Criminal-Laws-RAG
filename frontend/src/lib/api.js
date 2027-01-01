async function request(path, options) {
  let res;
  try {
    res = await fetch(path, options);
  } catch {
    throw new Error('The backend is not responding. Start it with "python api.py", then try again.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    // Vite's proxy answers with an empty 500 when nothing is listening on port 8000
    const detail = typeof body?.detail === 'string' ? body.detail : null;
    throw new Error(detail || 'The backend is not responding. Start it with "python api.py", then try again.');
  }
  return body;
}

const post = (path, body) =>
  request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const getStatus = () => request('/api/db-status');
export const listSessions = () => request('/api/sessions');
export const getSession = (id) => request(`/api/sessions/${encodeURIComponent(id)}`);
export const deleteSession = (id) =>
  request(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const rebuildIndex = () => request('/api/ingest', { method: 'POST' });
export const lookupSection = (lawType, section) =>
  post('/api/translate', { law_type: lawType, section_number: section }).then((d) => d.result);
export const sendQuestion = ({ query, history, chatId, apiKey }) =>
  post('/api/chat', {
    query,
    chat_history: history.map(({ role, content }) => ({ role, content })),
    chat_id: chatId,
    api_key: apiKey || null,
  });
