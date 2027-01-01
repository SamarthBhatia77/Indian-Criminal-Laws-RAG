import { useEffect, useState } from 'react';

// Hash routes, so links and the back button work without server configuration:
//   #/            home
//   #/ask[/id]    conversation
//   #/sections[/act[/number]]
//   #/changes
const read = () => {
  const [page = '', ...rest] = window.location.hash.replace(/^#\/?/, '').split('/');
  const safe = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
  return { page, params: rest.map(safe) };
};

export const href = (...parts) => `#/${parts.filter(Boolean).map(encodeURIComponent).join('/')}`;
export const go = (...parts) => { window.location.hash = href(...parts); };

export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
