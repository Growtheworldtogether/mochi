import Link from 'next/link';

const TABS = [
  ['/', 'today', 'Today', <path key="i" d="M4 7h16M4 12h16M4 17h10" />],
  ['/health', 'health', 'Health', <path key="i" d="M3 12h4l3-7 4 14 3-7h4" />],
  ['/dates', 'dates', 'Vet', <g key="i"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></g>],
  ['/diary', 'diary', 'Diary', <g key="i"><rect x="3" y="6" width="18" height="14" rx="3" /><circle cx="12" cy="13" r="3.5" /><path d="M8 6l1.5-2.5h5L16 6" /></g>],
  ['/settings', 'settings', 'Settings', <g key="i"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></g>],
];

/** Page frame with the tab bar. ok / error: one-line messages after a save. */
export default function Shell({ active, ok, error, night = false, children }) {
  return (
    <div className={`app${night ? ' night' : ''}`}>
      {night ? <style>{'html,body{background:#121A33}'}</style> : null}
      <main className="page" id="main">
        {ok ? <div className="flash flash-ok" role="status">{ok}</div> : null}
        {error ? <div className="flash flash-bad" role="alert">{error}</div> : null}
        {children}
      </main>
      <nav className="tabs" aria-label="Main">
        {TABS.map(([href, id, text, icon]) => (
          <Link key={id} href={href} className={active === id ? 'on' : undefined} aria-current={active === id ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
            {text}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function Chevron() {
  return <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="#9a9b9f" strokeWidth="2.5" strokeLinecap="round" /></svg>;
}
