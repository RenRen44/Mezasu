/**
 * Sensei's face: a daruma. You paint one eye when you set a goal and the second when you reach it,
 * so the right eye only fills in on a full day. Brows drop when Sensei is roasting you.
 */
export function Daruma({ mood = "calm", size = 56, className = "" }: { mood?: "calm" | "roast" | "praise"; size?: number; className?: string }) {
  const brow = mood === "roast" ? ["M31 37 L41 41", "M59 41 L69 37"] : mood === "praise" ? ["M31 39 Q36 34 41 38", "M59 38 Q64 34 69 39"] : ["M31 38 Q36 36 41 38", "M59 38 Q64 36 69 38"];
  const mouth = mood === "roast" ? "M44 62 Q50 58 56 62" : mood === "praise" ? "M42 59 Q50 67 58 59" : "M44 60 Q50 63 56 60";
  return (
    <svg className={`daruma ${mood} ${className}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="94" rx="30" ry="4" className="d-shadow" />
      <path className="d-body" d="M50 6 C78 6 90 30 90 56 C90 80 74 94 50 94 C26 94 10 80 10 56 C10 30 22 6 50 6 Z" />
      <path className="d-gold" d="M24 74 Q50 88 76 74" />
      <path className="d-face" d="M50 20 C68 20 76 32 76 46 C76 60 66 70 50 70 C34 70 24 60 24 46 C24 32 32 20 50 20 Z" />
      <path className="d-line" d={brow[0]} /><path className="d-line" d={brow[1]} />
      <circle className="d-eye filled" cx="38" cy="47" r="5.5" />
      <circle className={`d-eye${mood === "praise" ? " filled" : ""}`} cx="62" cy="47" r="5.5" />
      <path className="d-line thin" d="M30 64 Q34 68 40 66 M70 64 Q66 68 60 66" />
      <path className="d-line" d={mouth} />
      <text className="d-kanji" x="50" y="86" textAnchor="middle">目</text>
    </svg>
  );
}
