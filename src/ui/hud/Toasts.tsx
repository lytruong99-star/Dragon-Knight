import { useGame } from '../common';

export function Toasts() {
  const s = useGame();
  return (
    <div className="toasts" aria-live="polite">
      {s.ui.toasts.map((t) => <div key={t.id} className={`toast toast-${t.kind}`}>{t.text}</div>)}
    </div>
  );
}
