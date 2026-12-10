import { Sticker } from "./Sticker";

/** The Today banner art: a sticker pair on a gingham picnic strip, with hand-drawn doodles around them. */
export function HeroArt({ days }: { days: number }) {
  return (
    <div className="hero-art" aria-hidden="true">
      <svg className="doodles" viewBox="0 0 600 300" preserveAspectRatio="xMaxYMin meet">
        <path d="M120 54 l5 12 l12 5 l-12 5 l-5 12 l-5 -12 l-12 -5 l12 -5 z" />
        <path d="M560 160 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" />
        <path d="M250 40 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" />
        <circle cx="200" cy="120" r="4" /><circle cx="520" cy="40" r="3" />
        <path className="apple" d="M470 70 q-14 -2 -14 12 q0 16 14 16 q14 0 14 -16 q0 -14 -14 -12 z M470 70 q2 -8 8 -10" />
        <path className="sakura" d="M330 250 q-6 -12 0 -16 q6 4 0 16 q12 -6 16 0 q-4 6 -16 0 q6 12 0 16 q-6 -4 0 -16 q-12 6 -16 0 q4 -6 16 0" />
      </svg>
      <div className="hero-stickers">
        <Sticker name="study" size={150} className="s1" tilt={-6} />
        <Sticker name="love" size={124} className="s2" tilt={7} />
      </div>
      <div className="ticket">
        <span>JLPT N4</span>
        <b>{days}</b>
        <span>days</span>
      </div>
      <span className="scribble">kana, kanji,<br />root shells ♡</span>
      <div className="gingham" />
    </div>
  );
}
