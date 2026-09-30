import { useLayoutEffect, useRef, useState } from "react";

interface SegProps<T extends string> {
  value: T;
  options: { id: NoInfer<T>; label: React.ReactNode; disabled?: boolean }[];
  onChange(v: NoInfer<T>): void;
  label: string;
  className?: string;
}

/** Segmented control with a thumb that slides to the selected option. */
export function Seg<T extends string>({ value, options, onChange, label, className = "" }: SegProps<T>) {
  const box = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = box.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      setThumb(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [value, options.length]);
  return (
    <div ref={box} className={`seg ${className}`} role="group" aria-label={label}>
      {thumb && <i className="seg-thumb" style={{ transform: `translateX(${thumb.x - 3}px)`, width: thumb.w }} aria-hidden="true" />}
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} disabled={o.disabled} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}
