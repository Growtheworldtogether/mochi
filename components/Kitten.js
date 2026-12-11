/** A little white long-haired kitten. Moods: happy (tail swish, blinks), hungry (meows), sleepy (all done). hop: just ticked something. */
export default function Kitten({ mood = 'happy', hop = false }) {
  const line = { stroke: '#e2ddd5', strokeWidth: 2.5, strokeLinejoin: 'round' };
  return (
    <div className={`kitten kitten-${mood}${hop ? ' hop' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 160 150" width="132" height="124">
        <g className="k-tail">
          <path d="M104 118 C140 116 150 88 140 64 C136 54 126 54 128 66 C134 88 124 104 100 106 Z" fill="#fff" {...line} />
          <path d="M131 70 c4 6 5 12 4 18" fill="none" stroke="#efeae3" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="k-body">
          <path d="M44 132 C36 104 50 78 80 78 C110 78 124 104 116 132 Z" fill="#fff" {...line} />
          <path d="M66 96 c6 6 22 6 28 0 M62 108 c8 8 28 8 36 0" fill="none" stroke="#f1ece6" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="64" cy="133" rx="13" ry="7" fill="#fff" {...line} />
          <ellipse cx="96" cy="133" rx="13" ry="7" fill="#fff" {...line} />
        </g>
        <g className="k-head">
          <g className="k-ear k-ear-l"><path d="M44 46 L40 10 L72 30 Z" fill="#fff" {...line} /><path d="M47 38 L45 19 L62 30 Z" fill="#f6c6c4" /></g>
          <g className="k-ear k-ear-r"><path d="M116 46 L120 10 L88 30 Z" fill="#fff" {...line} /><path d="M113 38 L115 19 L98 30 Z" fill="#f6c6c4" /></g>
          <path d="M80 22 C112 22 126 40 124 60 C128 64 126 70 120 72 C114 84 98 90 80 90 C62 90 46 84 40 72 C34 70 32 64 36 60 C34 40 48 22 80 22 Z" fill="#fff" {...line} />
          <g className="k-eye-open">
            <ellipse cx="63" cy="56" rx="7.5" ry="8.5" fill="#2b3a4a" /><circle cx="65.5" cy="52.5" r="2.6" fill="#fff" />
            <ellipse cx="97" cy="56" rx="7.5" ry="8.5" fill="#2b3a4a" /><circle cx="99.5" cy="52.5" r="2.6" fill="#fff" />
          </g>
          <g className="k-eye-shut" fill="none" stroke="#2b3a4a" strokeWidth="3" strokeLinecap="round">
            <path d="M56 57 q7 6 14 0" /><path d="M90 57 q7 6 14 0" />
          </g>
          <ellipse cx="52" cy="68" rx="6" ry="3.5" fill="#f9d7d4" opacity=".8" />
          <ellipse cx="108" cy="68" rx="6" ry="3.5" fill="#f9d7d4" opacity=".8" />
          <path d="M76 65 h8 l-4 4.5 Z" fill="#f2a3a6" stroke="#e48d92" strokeWidth="1" strokeLinejoin="round" />
          <path className="k-mouth" d="M80 70 q-4 5 -9 2 M80 70 q4 5 9 2" fill="none" stroke="#6d5f5a" strokeWidth="2" strokeLinecap="round" />
          <ellipse className="k-meow" cx="80" cy="75" rx="4.5" ry="4" fill="#c9636b" />
          <path d="M40 64 l-16 -3 M40 69 l-16 2 M120 64 l16 -3 M120 69 l16 2" stroke="#d9d3cb" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </svg>
      <span className="k-zzz">z<i>z</i><b>z</b></span>
      <span className="k-heart"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21s-7-4.4-9.3-9C1.2 8.8 3.2 5 6.8 5c2 0 3.4 1.1 4.2 2.4h2C13.8 6.1 15.2 5 17.2 5c3.6 0 5.6 3.8 4.1 7-2.3 4.6-9.3 9-9.3 9z" fill="#ff8a3d" /></svg></span>
    </div>
  );
}
