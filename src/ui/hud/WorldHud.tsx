import { useEffect, useRef, useState } from 'react';
import { DB } from '../../data';
import { PROGRESSION } from '../../data/config';
import { heroStats } from '../../characters/hero';
import { objectiveProgress, questState } from '../../quests/quests';
import { session, type PanelId } from '../../game/session';
import { Bar, fmt, Portrait, useGame } from '../common';
import { UiIcon } from '../icons';
import { Joystick } from './Joystick';
import { Minimap } from './Minimap';
import { audio } from '../../audio/audio';

const MENU: { id: PanelId; label: string; icon: string; key?: string }[] = [
  { id: 'character', label: 'Nhân vật', icon: 'character', key: 'C' },
  { id: 'bag', label: 'Túi đồ', icon: 'bag', key: 'B' },
  { id: 'pets', label: 'Pet', icon: 'pets', key: 'P' },
  { id: 'album', label: 'Album', icon: 'album', key: 'U' },
  { id: 'formation', label: 'Đội hình', icon: 'formation', key: 'F' },
  { id: 'skills', label: 'Kỹ năng', icon: 'skills', key: 'K' },
  { id: 'emblem', label: 'Long Ấn', icon: 'emblem', key: 'L' },
  { id: 'mount', label: 'Thú cưỡi', icon: 'mount', key: 'H' },
  { id: 'map', label: 'Bản đồ', icon: 'map', key: 'M' },
];

export function WorldHud() {
  const s = useGame();
  const save = s.save!;
  const p = save.player;
  const zone = DB.zones.get(save.world.zoneId);
  const hs = heroStats(save);
  const need = PROGRESSION.expToNext(p.level);
  const [questsOpen, setQuestsOpen] = useState(true);

  // Phím tắt menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName) || e.repeat) return;
      if (e.key === 'Escape') { if (session.ui.dialog) session.closeDialog(); else if (session.ui.panel) session.openPanel(null); else session.openPanel('settings'); return; }
      const m = MENU.find((x) => x.key && e.key.toUpperCase() === x.key);
      if (m) session.openPanel(m.id);
      if (e.key.toUpperCase() === 'J') session.openPanel('quests');
      if (e.key.toUpperCase() === 'R') void session.toggleMount();
      if (e.key === 'Home') session.world?.cam.reset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const tracked = [...save.quests.active].sort((a, b) => (a.id === save.trackedQuest ? -1 : b.id === save.trackedQuest ? 1 : (DB.quests.find(a.id)?.type === 'main' ? -1 : 1)));
  const nextMain = DB.quests.all().find((q) => q.type === 'main' && questState(save, q) === 'available');

  return (
    <div className="hud">
      {/* Trên-trái: chân dung */}
      <div className="hud-tl">
        <button className="hud-portrait" onClick={() => s.openPanel('character')} aria-label="Nhân vật">
          <Portrait thumbKey={`hero:${p.classId}:${p.gender}`} size={76} />
          <span className="lv">{p.level}</span>
        </button>
        <div className="hud-bars">
          <div className="hud-name">{p.name}{p.title && <em> «{p.title}»</em>}</div>
          <Bar kind="hp" value={hs.total.hp} max={hs.total.hp} label={`HP ${fmt(hs.total.hp)}`} />
          <Bar kind="exp" value={p.exp} max={need} label={p.level >= PROGRESSION.levelCap ? 'Cấp tối đa' : `EXP ${fmt(p.exp)}/${fmt(need)}`} />
          <div className="hud-gold"><UiIcon name="gold" size={16} color="#f0c040" /> {fmt(p.gold)}{p.skillPoints > 0 && <button className="sp-badge" onClick={() => s.openPanel('skills')}>+{p.skillPoints} điểm kỹ năng</button>}</div>
        </div>
      </div>

      {/* Trên-phải: minimap */}
      <div className="hud-tr">
        <div className="zone-name">
          <b>{zone.name}</b>
          <span className={`zbadge ${zone.type === 'SAFE' ? 'safe' : 'combat'}`}>{zone.type === 'SAFE' ? 'An toàn' : `Chiến đấu · Lv ${zone.levelRange[0]}–${zone.levelRange[1]}`}</span>
        </div>
        <Minimap onClick={() => s.openPanel('map')} />
        <div className="hud-tr-btns">
          <button className="ico-btn" onClick={() => s.openPanel('quests')} title="Nhật ký nhiệm vụ (J)"><UiIcon name="quests" size={22} /></button>
          <button className="ico-btn" onClick={() => s.openPanel('achievements')} title="Thành tựu"><UiIcon name="achievements" size={22} /></button>
          <button className="ico-btn" onClick={() => s.openPanel('settings')} title="Cài đặt (Esc)"><UiIcon name="settings" size={22} /></button>
        </div>
      </div>

      {/* Trái: theo dõi nhiệm vụ */}
      <div className={`hud-quests ${questsOpen ? '' : 'closed'}`}>
        <button className="hq-head" onClick={() => { audio.sfx('click'); setQuestsOpen(!questsOpen); }}>
          <UiIcon name="quests" size={16} /> Nhiệm vụ <span>{questsOpen ? '▾' : '▸'}</span>
        </button>
        {questsOpen && (
          <div className="hq-list">
            {tracked.slice(0, 4).map((a) => {
              const q = DB.quests.find(a.id);
              if (!q) return null;
              const st = questState(save, q);
              const prog = objectiveProgress(save, q, a.progress);
              return (
                <button key={a.id} className={`hq-item t-${q.type} ${st}`} onClick={() => s.autoPath(q.id)} title="Chạm để tự tìm đường">
                  <b>{q.type === 'main' ? '【Chính】' : q.type === 'daily' ? '【Ngày】' : '【Phụ】'} {q.name}</b>
                  {st === 'ready' ? <span className="ok">✔ Trả cho {DB.npcs.get(q.turnIn).name}</span> :
                    q.objectives.map((o, i) => <span key={i} className={prog[i] >= o.count ? 'ok' : ''}>• {o.label} ({prog[i]}/{o.count})</span>)}
                  <i className="go"><UiIcon name="path" size={14} /></i>
                </button>
              );
            })}
            {!tracked.length && nextMain && (
              <button className="hq-item avail" onClick={() => s.autoPath(nextMain.id)}>
                <b>【Chính】 {nextMain.name}</b><span>Gặp {DB.npcs.get(nextMain.giver).name} để nhận</span>
                <i className="go"><UiIcon name="path" size={14} /></i>
              </button>
            )}
            {!tracked.length && !nextMain && <span className="muted small">Không có nhiệm vụ. Khám phá thành phố!</span>}
          </div>
        )}
      </div>

      <Joystick />

      {/* Dưới-phải: nút hành động */}
      <div className="hud-actions">
        <button className={`act-btn big ${s.ui.interact ? 'hot' : ''}`} onClick={() => { if (!s.world?.interactNearest()) s.toast('Không có gì để tương tác gần đây'); }}>
          <UiIcon name="interact" size={34} />
          <span>{s.ui.interact ?? 'Tương tác'}</span>
        </button>
        <button className={`act-btn ${save.mounts.mounted ? 'on' : ''}`} onClick={() => void s.toggleMount()} title="Cưỡi/xuống thú (R)">
          <UiIcon name="mount" size={26} /><span>{save.mounts.mounted ? 'Xuống' : 'Cưỡi'}</span>
        </button>
        <button className="act-btn" onClick={() => s.world?.cam.reset()} title="Đặt lại camera (Home)">
          <UiIcon name="camera" size={26} /><span>Camera</span>
        </button>
        {zone.type === 'COMBAT' && (
          <button className="act-btn" onClick={() => void s.travelTo('thanh_gio_bac')} title="Về thành">
            <UiIcon name="home" size={26} /><span>Về thành</span>
          </button>
        )}
      </div>

      {/* Thanh menu dưới */}
      <nav className="hud-menu">
        {MENU.map((m) => (
          <button key={m.id} className={s.ui.panel === m.id ? 'on' : ''} onClick={() => s.openPanel(m.id)} title={m.key ? `${m.label} (${m.key})` : m.label}>
            <UiIcon name={m.icon} size={26} />
            <span>{m.label}</span>
            {m.id === 'album' && hasReadySummon() && <i className="dot" />}
          </button>
        ))}
      </nav>
    </div>
  );
}

function hasReadySummon() {
  const save = session.save!;
  const now = Date.now();
  return Object.values(save.album).some((e) => e.summoning && now >= e.summoning.endsAt);
}

export function useRaf(fn: () => void, fps = 15) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    let raf = 0, last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / fps) return;
      last = t;
      ref.current();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fps]);
}
