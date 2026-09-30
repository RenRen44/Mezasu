/** A checkmark that draws itself when its button is pressed (see .tick in app.css). */
export function Tick() {
  return (
    <svg className="tick" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5.5 12.5l4 4L18.5 7.5" pathLength={1} />
    </svg>
  );
}
