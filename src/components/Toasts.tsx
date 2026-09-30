import { useEffect, useState } from "react";
import { useStore } from "../lib/store";

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone === "default" ? "" : t.tone}${t.leaving ? " leaving" : ""}`}>{t.text}</div>
      ))}
    </div>
  );
}

/** One shared tooltip for charts: any element with data-tip inside `root` gets it on hover and focus. */
export function useTooltip(root: React.RefObject<HTMLElement>) {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const show = (e: Event) => {
      const t = (e.target as Element).closest?.("[data-tip]");
      if (!t) return;
      const r = t.getBoundingClientRect();
      setTip({ text: t.getAttribute("data-tip") ?? "", x: r.left + r.width / 2, y: r.top });
    };
    const hide = () => setTip(null);
    el.addEventListener("pointerover", show);
    el.addEventListener("pointerout", hide);
    el.addEventListener("focusin", show);
    el.addEventListener("focusout", hide);
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      el.removeEventListener("pointerover", show);
      el.removeEventListener("pointerout", hide);
      el.removeEventListener("focusin", show);
      el.removeEventListener("focusout", hide);
      window.removeEventListener("scroll", hide);
    };
  }, [root]);
  return tip ? <div className="tooltip" style={{ left: tip.x, top: tip.y }}>{tip.text}</div> : null;
}
