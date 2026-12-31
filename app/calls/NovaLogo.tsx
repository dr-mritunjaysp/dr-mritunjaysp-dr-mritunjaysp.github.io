/** The small bursting star of ScholarNova, for menus. Its rays reach out one after the other. */
export function NovaLogo({ size = 24 }: { size?: number }) {
  return (
    <svg className="nova-logo" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="5" strokeLinecap="round">
        <path d="M40 4V9" /><path d="M63 17L58.500 21.500" /><path d="M76 40H71" /><path d="M63 63L58.500 58.500" />
        <path d="M40 76V71" /><path d="M17 63L21.500 58.500" /><path d="M4 40H9" /><path d="M17 17L21.500 21.500" />
      </g>
      <path className="nova-star" d="M40 14L46.500 33.500L66 40L46.500 46.500L40 66L33.500 46.500L14 40L33.500 33.500Z" strokeLinejoin="round" />
    </svg>
  );
}

const turns = (count: number) => Array.from({ length: count }, (_, place) => (place * 360) / count);
const ORBIT = "M17 128A90 31 -18.600 0 1 183 72A90 31 -18.600 0 1 17 128";

/** The large emblem: a cut golden star bursts open, throws sparks, and a small planet circles it. */
export function NovaEmblem() {
  return (
    <svg className="nova-emblem" viewBox="0 0 200 200" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="nova-glow"><stop stopColor="#fff3c4" /><stop offset=".25" stopColor="#ffb93d" stopOpacity=".7" /><stop offset=".6" stopColor="#7a5cff" stopOpacity=".22" /><stop offset="1" stopColor="#4b7bff" stopOpacity="0" /></radialGradient>
        <linearGradient id="nova-ray-ink" x1="0" x2="0" y1="1" y2="0"><stop stopColor="#ffe08a" /><stop offset="1" stopColor="#8fb8ff" stopOpacity="0" /></linearGradient>
        <linearGradient id="nova-ring" x1="0" x2="1"><stop stopColor="#6fd0ff" /><stop offset=".55" stopColor="#c4a4ff" /><stop offset="1" stopColor="#ff9ad0" /></linearGradient>
        <linearGradient id="nova-bright" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#fffbe6" /><stop offset="1" stopColor="#ffd259" /></linearGradient>
        <linearGradient id="nova-deep" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#ffb52e" /><stop offset="1" stopColor="#e07a12" /></linearGradient>
        <radialGradient id="nova-planet" cx=".35" cy=".3"><stop stopColor="#e6fbff" /><stop offset="1" stopColor="#2f8fe0" /></radialGradient>
      </defs>
      <circle className="nova-halo" cx="100" cy="100" r="96" fill="url(#nova-glow)" />
      <g className="nova-rays">
        {turns(16).map((turn, place) => (
          <path key={turn} transform={`rotate(${turn} 100 100)`} d={place % 2 ? "M98.500 70L100 32L101.500 70Z" : "M98 70L100 8L102 70Z"} fill="url(#nova-ray-ink)" />
        ))}
      </g>
      <path d="M17 128A90 31 -18.600 0 1 183 72" stroke="url(#nova-ring)" strokeWidth="2.500" opacity=".55" />
      <circle className="nova-planet is-far" r="7" fill="url(#nova-planet)" style={{ offsetPath: `path("${ORBIT}")` }} />
      <g className="nova-sparks" fill="#ffe9a8">
        {turns(10).map((turn, place) => (
          <g key={turn} transform={`rotate(${turn + 11} 100 100)`}><circle cx="100" cy="72" r={place % 2 ? 1.6 : 2.4} style={{ animationDelay: `${(place * 7 % 10) * -0.36}s` }} /></g>
        ))}
      </g>
      <g className="nova-core">
        <path d="M100 100L128 72L108 100L128 128L100 108L72 128L92 100L72 72L100 92Z" fill="#a9c8ff" />
        {[0, 90, 180, 270].map((turn) => (
          <g key={turn} transform={`rotate(${turn} 100 100)`}>
            <path d="M100 100V34L110 90Z" fill="url(#nova-deep)" />
            <path d="M100 100V34L90 90Z" fill="url(#nova-bright)" />
          </g>
        ))}
        <circle cx="100" cy="100" r="7" fill="#fff" />
      </g>
      <path d="M183 72A90 31 -18.600 0 1 17 128" stroke="url(#nova-ring)" strokeWidth="3" />
      <circle className="nova-planet is-near" r="8" fill="url(#nova-planet)" style={{ offsetPath: `path("${ORBIT}")` }} />
    </svg>
  );
}
