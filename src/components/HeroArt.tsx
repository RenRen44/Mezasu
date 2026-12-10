/** The Today banner: a hand-inked Mount Fuji with a hatched slope, a printed sun and a postmark stamp. */
export function HeroArt({ days }: { days: number }) {
  return (
    <div className="hero-art" aria-hidden="true">
      <svg className="hero-mountains" viewBox="0 0 600 260" preserveAspectRatio="xMaxYMax meet">
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
            <line x1="0" y1="0" x2="0" y2="6" className="hatch-line" />
          </pattern>
          <pattern id="hatch-dense" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
            <line x1="0" y1="0" x2="0" y2="3.5" className="hatch-line" />
          </pattern>
          <pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1" className="dot" />
          </pattern>
        </defs>
        <circle cx="430" cy="62" r="34" className="sun" />
        <circle cx="430" cy="62" r="34" fill="url(#dots)" />
        <path className="ridge back" d="M140 260 L250 150 L290 170 L360 112 L420 150 L470 128 L600 210 L600 260 Z" />
        <path className="ridge back" d="M140 260 L250 150 L290 170 L360 112 L420 150 L470 128 L600 210 L600 260 Z" fill="url(#hatch)" />
        <path className="fuji" d="M210 260 L360 92 Q380 78 400 92 L560 260 Z" />
        <path d="M210 260 L360 92 Q380 78 400 92 L560 260 Z" fill="url(#hatch-dense)" />
        <path className="snow" d="M335 120 L360 92 Q380 78 400 92 L427 122 L412 116 L402 132 L390 118 L378 136 L367 118 L352 130 Z" />
        <path className="ink" d="M210 260 L360 92 Q380 78 400 92 L560 260" />
        <path className="ink thin" d="M80 238 Q120 222 160 236 M470 238 Q520 226 580 240" />
        <path className="cloud" d="M120 120 q10 -14 26 -6 q10 -12 26 0 q14 -2 14 10 h-70 q-6 -2 4 -4 z" />
      </svg>
      <div className="stamp">
        <svg viewBox="0 0 120 120">
          <defs><path id="stamp-ring" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs>
          <circle cx="60" cy="60" r="56" className="stamp-o" />
          <circle cx="60" cy="60" r="32" className="stamp-i" />
          <text className="stamp-t"><textPath href="#stamp-ring">JLPT N4 · 2027 · SECURITY · 目指す ·</textPath></text>
        </svg>
        <span><b>{days}</b>days</span>
      </div>
      <span className="scribble">kana, kanji,<br />root shells,<br />better days</span>
    </div>
  );
}
