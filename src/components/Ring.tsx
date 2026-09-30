import { useEffect, useState } from "react";

interface RingProps {
  size: number;
  stroke: number;
  progress: number; // 0..1
  children?: React.ReactNode;
  className?: string;
}

/** A progress ring that sweeps in from zero the first time it appears. */
export function Ring({ size, stroke, progress, children, className = "ring" }: RingProps) {
  const [shown, setShown] = useState(0);
  const p = Math.max(0, Math.min(1, progress));
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(p)));
    return () => cancelAnimationFrame(id);
  }, [p]);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={className} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle className="arc" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - shown)} style={{ opacity: shown > 0.001 ? 1 : 0 }} />
      </svg>
      {children}
    </div>
  );
}

export function AvatarRing({ src, progress }: { src: string; progress: number }) {
  return (
    <Ring size={52} stroke={2.5} progress={progress} className="avatar">
      <img src={src} alt="" style={{ position: "absolute", inset: 0 }} />
    </Ring>
  );
}
