import { useRef } from 'react';
import { session } from '../../game/session';
import { useRaf } from './WorldHud';

const COLORS: Record<string, string> = { npc: '#f3ead6', quest: '#ffd84a', monster: '#ff6a50', boss: '#ff2a2a', gate: '#6fd3ff', arena: '#e8c170' };

/** Minimap tròn, hướng Bắc ở trên. Vẽ bằng canvas 2D ~12 fps. */
export function Minimap({ onClick }: { onClick: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const SIZE = 150;
  const VIEW = 46; // bán kính hiển thị (m)
  useRaf(() => {
    const c = ref.current, w = session.world;
    if (!c || !w || !w.terrain) return;
    const g = c.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== SIZE * dpr) { c.width = c.height = SIZE * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { canvas: base, half } = w.minimapBase();
    const [px, pz] = w.heroPos;
    const k = SIZE / (2 * VIEW);
    g.save();
    g.beginPath();
    g.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 2, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = '#2b3a22';
    g.fillRect(0, 0, SIZE, SIZE);
    // nền: vùng [px-VIEW, px+VIEW] của ảnh base (bao [-half, half])
    const bs = base.width / (2 * half);
    g.imageSmoothingEnabled = true;
    g.drawImage(base, (px - VIEW + half) * bs, (pz - VIEW + half) * bs, 2 * VIEW * bs, 2 * VIEW * bs, 0, 0, SIZE, SIZE);
    for (const pt of w.minimapPoints()) {
      const x = SIZE / 2 + (pt.x - px) * k, y = SIZE / 2 + (pt.z - pz) * k;
      if (x < -6 || y < -6 || x > SIZE + 6 || y > SIZE + 6) continue;
      g.fillStyle = COLORS[pt.kind] ?? '#fff';
      g.strokeStyle = '#000';
      g.lineWidth = 1;
      g.beginPath();
      const r = pt.kind === 'boss' ? 5 : pt.kind === 'gate' || pt.kind === 'arena' ? 4.5 : pt.kind === 'quest' ? 4 : 3;
      if (pt.kind === 'gate') { g.rect(x - r, y - r, r * 2, r * 2); } else g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    // Người chơi: mũi tên theo hướng nhìn
    const yaw = w.heroYaw;
    g.translate(SIZE / 2, SIZE / 2);
    g.rotate(-yaw + Math.PI);
    g.fillStyle = '#7fe0ff';
    g.strokeStyle = '#002';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath();
    g.fill(); g.stroke();
    g.restore();
    // Hướng camera (nón nhìn)
    g.save();
    g.translate(SIZE / 2, SIZE / 2);
    g.rotate(-w.cameraYaw);
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, 40);
    grd.addColorStop(0, 'rgba(255,255,255,.25)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 40, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = '#ffe7a8';
    g.font = '700 11px "Be Vietnam Pro"';
    g.textAlign = 'center';
    g.fillText('B', SIZE / 2, 12);
  }, 12);
  return (
    <button className="minimap" onClick={onClick} aria-label="Mở bản đồ">
      <canvas ref={ref} style={{ width: SIZE, height: SIZE }} />
    </button>
  );
}
