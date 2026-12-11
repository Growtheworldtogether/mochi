/** A little cream long-haired kitten with blue eyes. Moods: happy, hungry (meows), sleepy. hop: just ticked something. */
export default function Kitten({ mood = 'happy', hop = false, size = 140 }) {
  const fur = '#FFFAF3';
  const line = { stroke: '#E6D6C3', strokeWidth: 2.5, strokeLinejoin: 'round' };
  return (
    <div className={`kitten kitten-${mood}${hop ? ' hop' : ''}`} style={{ width: size, height: Math.round(size * 150 / 160) }} aria-hidden="true">
      <svg viewBox="0 0 160 150" width={size} height={Math.round(size * 150 / 160)}>
        <ellipse cx="80" cy="141" rx="46" ry="6" fill="#000" opacity=".08" />
        <g className="k-tail">
          <path d="M104 120 C142 118 152 88 141 62 C137 51 125 52 127 65 C133 88 123 104 99 107 Z" fill={fur} {...line} />
          <path d="M128 66 c5 8 6 18 2 26" fill="none" stroke="#F3E4D2" strokeWidth="5" strokeLinecap="round" />
        </g>
        <g className="k-body">
          <path d="M44 134 C36 104 50 78 80 78 C110 78 124 104 116 134 Z" fill={fur} {...line} />
          <path d="M60 96 c10 10 30 10 40 0 c-4 16 -36 16 -40 0z" fill="#FFFFFF" />
          <ellipse cx="64" cy="135" rx="13" ry="7" fill={fur} {...line} />
          <ellipse cx="96" cy="135" rx="13" ry="7" fill={fur} {...line} />
        </g>
        <g className="k-head">
          <g className="k-ear k-ear-l"><path d="M44 46 L39 9 L73 30 Z" fill={fur} {...line} /><path d="M47 38 L44 18 L62 30 Z" fill="#F7B9B6" /></g>
          <g className="k-ear k-ear-r"><path d="M116 46 L121 9 L87 30 Z" fill={fur} {...line} /><path d="M113 38 L116 18 L98 30 Z" fill="#F7B9B6" /></g>
          <path d="M80 22 C112 22 126 40 124 60 C129 64 127 71 120 73 C114 85 98 91 80 91 C62 91 46 85 40 73 C33 71 31 64 36 60 C34 40 48 22 80 22 Z" fill={fur} {...line} />
          <path d="M62 26 c6 6 30 6 36 0" fill="none" stroke="#F3E4D2" strokeWidth="4" strokeLinecap="round" />
          <g className="k-eye-open">
            <ellipse cx="63" cy="57" rx="8" ry="9" fill="#5B8FD6" /><ellipse cx="63" cy="58" rx="4.2" ry="6" fill="#1F2A3A" /><circle cx="66" cy="53" r="2.6" fill="#fff" />
            <ellipse cx="97" cy="57" rx="8" ry="9" fill="#5B8FD6" /><ellipse cx="97" cy="58" rx="4.2" ry="6" fill="#1F2A3A" /><circle cx="100" cy="53" r="2.6" fill="#fff" />
          </g>
          <g className="k-eye-shut" fill="none" stroke="#3A3330" strokeWidth="3" strokeLinecap="round"><path d="M55 58 q8 7 16 0" /><path d="M89 58 q8 7 16 0" /></g>
          <ellipse cx="51" cy="70" rx="7" ry="4" fill="#F9C9C4" opacity=".9" />
          <ellipse cx="109" cy="70" rx="7" ry="4" fill="#F9C9C4" opacity=".9" />
          <path d="M76 66 h8 l-4 4.5 Z" fill="#F29AA0" />
          <path d="M80 71 q-4 5 -9 2 M80 71 q4 5 9 2" fill="none" stroke="#7A5F57" strokeWidth="2" strokeLinecap="round" />
          <ellipse className="k-meow" cx="80" cy="78" rx="5" ry="4.5" fill="#D9707A" />
          <path d="M38 65 l-17 -4 M38 70 l-17 2 M122 65 l17 -4 M122 70 l17 2" stroke="#D6C9BA" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </svg>
      <span className="k-zzz">z<i>z</i><b>z</b></span>
      <span className="k-heart"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 21s-7-4.4-9.3-9C1.2 8.8 3.2 5 6.8 5c2 0 3.4 1.1 4.2 2.4h2C13.8 6.1 15.2 5 17.2 5c3.6 0 5.6 3.8 4.1 7-2.3 4.6-9.3 9-9.3 9z" fill="#ff8a3d" /></svg></span>
    </div>
  );
}
