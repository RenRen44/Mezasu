import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { BarChart3, BookOpen, Map, NotebookPen, Sun, type LucideIcon } from "lucide-react";
import { useStore } from "./lib/store";
import { diffDays, parseIso } from "./lib/dates";
import { START } from "./lib/plan";
import { rankOf } from "./lib/points";
import { useInAppReminders, usePushQueue } from "./lib/reminders";
import meFace from "./assets/me-face.webp";
import { AvatarRing } from "./components/Ring";
import { CountUp } from "./components/CountUp";
import { FocusMode, MiniTimer } from "./components/FocusMode";
import { Celebration } from "./components/Celebration";
import { Toasts } from "./components/Toasts";
import Today from "./pages/Today";
import Journey from "./pages/Journey";
import Shelf from "./pages/Shelf";
import Progress from "./pages/Progress";
import Notebook from "./pages/Notebook";
import Settings from "./pages/Settings";

export type Route = "today" | "journey" | "shelf" | "progress" | "notebook" | "settings";

const NAV: { id: Route; label: string; jp: string; icon: LucideIcon }[] = [
  { id: "today", label: "Today", jp: "今日", icon: Sun },
  { id: "journey", label: "Journey", jp: "道", icon: Map },
  { id: "shelf", label: "Shelf", jp: "本棚", icon: BookOpen },
  { id: "progress", label: "Progress", jp: "記録", icon: BarChart3 },
  { id: "notebook", label: "Notebook", jp: "帳", icon: NotebookPen },
];
const ROUTES: Route[] = ["today", "journey", "shelf", "progress", "notebook", "settings"];

function readRoute(): Route {
  const h = window.location.hash.replace("#", "");
  if (h === "library") return "shelf";
  return ROUTES.includes(h as Route) ? (h as Route) : "today";
}

/** A pill that slides to whichever nav item is current. */
function useIndicator(route: Route, axis: "x" | "y") {
  const ref = useRef<HTMLElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({ opacity: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const el = ref.current?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!el) { setStyle({ opacity: 0 }); return; }
      setStyle(axis === "y"
        ? { transform: `translateY(${el.offsetTop}px)`, height: el.offsetHeight, opacity: 1 }
        : { transform: `translateX(${el.offsetLeft}px)`, width: el.offsetWidth, opacity: 1 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [route, axis]);
  return [ref, style] as const;
}

export default function App() {
  const { state, ledger, today, backend } = useStore();
  const [route, setRoute] = useState<Route>(readRoute);
  const [sideRef, sideStyle] = useIndicator(route, "y");
  const [tabRef, tabStyle] = useIndicator(route, "x");
  useInAppReminders(state);
  usePushQueue(state, backend === "Supabase");

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (r: Route) => {
    setRoute(r);
    try { history.replaceState(null, "", "#" + r); } catch { /* sandboxed */ }
    window.scrollTo({ top: 0 });
  };

  const rank = rankOf(ledger.total);
  const exam = parseIso(state.examDate);
  const daysLeft = Math.max(0, diffDays(exam, today));
  const elapsed = Math.min(1, Math.max(0, diffDays(today, START) / Math.max(1, diffDays(exam, START))));

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Sidebar">
        <div className="wordmark"><b>目指す</b><span>Mezasu · N3</span></div>
        <button className="profile" type="button" onClick={() => go("settings")} aria-label="Open settings">
          <AvatarRing src={meFace} progress={rank.progress} />
          <span className="profile-text">
            <b>{state.name}</b>
            <span><span className="jp">{rank.rank.jp}</span> {rank.rank.en}{rank.next ? ` · ${rank.toNext.toLocaleString()} to go` : ""}</span>
          </span>
        </button>
        <nav className="nav" aria-label="Sections" ref={sideRef as React.RefObject<HTMLElement>}>
          <i className="nav-ind" style={sideStyle} aria-hidden="true" />
          {NAV.map((n) => (
            <button key={n.id} type="button" onClick={() => go(n.id)} aria-current={route === n.id ? "page" : undefined}>
              <n.icon aria-hidden="true" /> {n.label} <span className="jp-label">{n.jp}</span>
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <div className="countdown">
            <span className="eyebrow">JLPT N3</span>
            <b><CountUp value={daysLeft} /></b>
            <span>days left</span>
            <div className="countdown-bar" aria-hidden="true"><i style={{ width: `${elapsed * 100}%` }} /></div>
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div className="wordmark"><b>目指す</b><span>{daysLeft} days</span></div>
          <button className="avatar-btn" type="button" onClick={() => go("settings")} aria-label="Open settings">
            <img src={meFace} alt="" />
          </button>
        </div>
        <div className="route" key={route}>
          {route === "today" && <Today go={go} />}
          {route === "journey" && <Journey />}
          {route === "shelf" && <Shelf />}
          {route === "progress" && <Progress />}
          {route === "notebook" && <Notebook />}
          {route === "settings" && <Settings />}
        </div>
      </main>

      <nav className="tabbar" aria-label="Sections" ref={tabRef as React.RefObject<HTMLElement>}>
        <i className="tab-ind" style={tabStyle} aria-hidden="true" />
        {NAV.map((n) => (
          <button key={n.id} type="button" onClick={() => go(n.id)} aria-current={route === n.id ? "page" : undefined}>
            <n.icon aria-hidden="true" />
            {n.label}
          </button>
        ))}
      </nav>

      <FocusMode />
      <MiniTimer />
      <Celebration />
      <Toasts />
    </div>
  );
}
