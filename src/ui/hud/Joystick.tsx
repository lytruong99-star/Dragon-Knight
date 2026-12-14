import { useRef, useState } from 'react';
import { session } from '../../game/session';

/** Joystick ảo (cảm ứng/chuột). Ghi vector vào WorldView.joy: x phải, y lên (tiến về phía camera nhìn). */
export function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const pid = useRef<number | null>(null);
  const R = 52;

  const update = (cx: number, cy: number) => {
    const r = base.current!.getBoundingClientRect();
    let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    setKnob({ x: dx, y: dy, active: true });
    const w = session.world;
    if (w) {
      const m = Math.hypot(dx, dy) / R;
      // vùng chết nhỏ
      if (m < 0.12) w.joy.set(0, 0);
      else w.joy.set(dx / R, -dy / R);
    }
  };
  const end = () => {
    pid.current = null;
    setKnob({ x: 0, y: 0, active: false });
    session.world?.joy.set(0, 0);
  };

  return (
    <div className="joystick" ref={base}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); pid.current = e.pointerId; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); update(e.clientX, e.clientY); }}
      onPointerMove={(e) => { if (pid.current === e.pointerId) update(e.clientX, e.clientY); }}
      onPointerUp={(e) => { if (pid.current === e.pointerId) end(); }}
      onPointerCancel={end}
      aria-label="Joystick di chuyển"
    >
      <div className="joy-ring" />
      <div className={`joy-knob ${knob.active ? 'on' : ''}`} style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
