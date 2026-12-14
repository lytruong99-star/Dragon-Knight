import { useState } from 'react';
import { DB } from '../../data';
import { type StatKey } from '../../core/stats';
import { heroSkills, skillUpgradeCost } from '../../characters/hero';
import { emblemStatPct, teamEffectValue, upgradeCost, EMBLEM_ESSENCE } from '../../emblems/emblems';
import { countItem } from '../../inventory/inventory';
import { ACHIEVEMENTS } from '../../progression/leveling';
import { objectiveProgress, questState } from '../../quests/quests';
import * as A from '../../game/actions';
import { Btn, Empty, fmt, Panel, Portrait, StatGrid, Tabs, useGame, statText } from '../common';
import { ItemIcon, UiIcon } from '../icons';

const KIND_LABEL: Record<string, string> = { basic: 'Đánh thường', active: 'Chủ động', ultimate: 'Tuyệt kỹ', passive: 'Nội tại' };
const PATTERN: Record<string, string> = { single: 'Đơn', row: 'Hàng ngang', column: 'Hàng dọc', area: 'Vùng 3×3', all: 'Toàn bộ' };

export function SkillsPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const list = heroSkills(save);
  return (
    <Panel title={`Sách Kỹ Năng · ${save.player.skillPoints} điểm`} icon="skills" onClose={onClose} wide>
      <p className="muted small">Mỗi cấp nhân vật nhận {1} điểm kỹ năng. Cấp kỹ năng không vượt quá cấp nhân vật. Nâng cấp tại đây hoặc ở Học viện (Merlin).</p>
      <div className="skill-book">
        {list.map(({ def, level, unlocked }) => {
          const cost = skillUpgradeCost(level);
          const canUp = unlocked && level < def.maxLevel && level < save.player.level && def.kind !== 'basic';
          return (
            <div key={def.id} className={`skill-card k-${def.kind} ${unlocked ? '' : 'locked'}`}>
              <div className="sk-head">
                <span className={`sk-gem k-${def.kind}`}>{def.name.slice(0, 1)}</span>
                <div>
                  <b>{def.name}</b>
                  <small>{KIND_LABEL[def.kind]}{def.kind !== 'passive' ? ` · ${PATTERN[def.pattern]}` : ''}{def.cooldown ? ` · Hồi ${def.cooldown} lượt` : ''}</small>
                </div>
                <span className="lvl">{unlocked ? `Cấp ${level}/${def.maxLevel}` : `Mở ở cấp ${def.unlockLevel}`}</span>
              </div>
              <p>{def.desc}</p>
              {def.kind !== 'passive' && def.power > 0 && <p className="small muted">Uy lực {Math.round((def.power + def.powerPerLevel * (level - 1)) * 100)}% {def.damageType === 'magical' ? 'công phép' : def.damageType === 'physical' ? 'công vật lý' : ''}{def.hits > 1 ? ` × ${def.hits} đòn` : ''}</p>}
              {def.kind !== 'basic' && (
                <Btn small kind="primary" disabled={!canUp || save.player.skillPoints < 1 || save.player.gold < cost.gold} onClick={() => s.upgradeSkill(def.id)}>
                  Nâng cấp · 1 điểm · {fmt(cost.gold)} vàng
                </Btn>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

const TEAM_EFFECT_LABEL: Record<string, (v: number) => string> = {
  burnOnCrit: (v) => `Chí mạng có ${v}% gây Bỏng`,
  healBonus: (v) => `Hồi máu/lá chắn +${v}%`,
  startShield: (v) => `Lá chắn đầu trận ${v}% HP`,
  periodicCleanse: (v) => `Thanh tẩy mỗi ${v} hiệp`,
  dodgeAura: (v) => `Né tránh toàn đội +${v}%`,
};

export function EmblemPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const ess = countItem(save.inventory, EMBLEM_ESSENCE);
  return (
    <Panel title="Long Ấn" icon="emblem" onClose={onClose} wide>
      <p className="muted small">Chỉ một Long Ấn được kích hoạt. Long Ấn cường hóa anh hùng và toàn đội. Nâng cấp bằng {DB.items.get(EMBLEM_ESSENCE).name} (đang có {ess}).</p>
      <div className="emblem-grid">
        {DB.emblems.all().map((e) => {
          const owned = save.emblems.unlocked.includes(e.id);
          const lvl = save.emblems.levels[e.id] ?? 1;
          const active = save.emblems.active === e.id;
          const c = upgradeCost(lvl);
          const pct = emblemStatPct(e, lvl);
          return (
            <div key={e.id} className={`emblem-card ${owned ? '' : 'locked'} ${active ? 'active' : ''}`} style={{ ['--ec' as string]: e.color }}>
              <div className="emblem-seal"><UiIcon name="emblem" size={54} color={owned ? e.color : '#555'} /></div>
              <h3>{e.name}</h3>
              <small>{owned ? `Cấp ${lvl}/${e.maxLevel}` : 'Chưa sở hữu'}</small>
              <p className="small">{e.desc}</p>
              <p className="small">{Object.entries(pct).map(([k, v]) => statText(k as StatKey, v as number) + (k === 'crit' || k === 'dodge' ? '' : '%')).join(' · ')}</p>
              <p className="small good">{TEAM_EFFECT_LABEL[e.teamEffect.type]?.(Math.round(teamEffectValue(e, lvl) * 10) / 10)}</p>
              {owned ? (
                <div className="row gap center">
                  <Btn small kind={active ? 'ghost' : 'primary'} onClick={() => s.activateEmblem(active ? null : e.id)}>{active ? 'Tắt' : 'Kích hoạt'}</Btn>
                  <Btn small disabled={lvl >= e.maxLevel} onClick={() => s.upgradeEmblem(e.id)}>↑ {c.essence} <ItemIcon itemId={EMBLEM_ESSENCE} size={14} /> · {fmt(c.gold)}v</Btn>
                </div>
              ) : <p className="muted small">Nhận qua cốt truyện chính (boss khu vực).</p>}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function MountPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const [sel, setSel] = useState(save.mounts.active ?? DB.mounts.all()[0].id);
  const m = DB.mounts.get(sel);
  const owned = save.mounts.owned.includes(m.id);
  const hasModel = !!m.modelId && m.available;
  return (
    <Panel title="Thú Cưỡi" icon="mount" onClose={onClose} wide>
      <div className="split">
        <div className="pet-list">
          {DB.mounts.all().map((x) => (
            <button key={x.id} className={`pet-row ${sel === x.id ? 'sel' : ''} ${x.modelId ? '' : 'dim'}`} onClick={() => setSel(x.id)}>
              {x.modelId ? <Portrait thumbKey={`asset:${x.modelId}`} size={44} /> : <span className="silhouette small">?</span>}
              <span><b>{x.name}</b><small>{x.kind === 'flying' ? 'Bay' : 'Mặt đất'} · Cấp {x.unlockLevel}</small></span>
              {save.mounts.owned.includes(x.id) && <i className="tag-team">{save.mounts.active === x.id ? 'Đang dùng' : 'Sở hữu'}</i>}
            </button>
          ))}
        </div>
        <div className="detail-col">
          <div className="pd-head">
            {hasModel ? <Portrait thumbKey={`asset:${m.modelId}`} size={130} /> : <span className="silhouette big">?</span>}
            <div>
              <h3>{m.name}</h3>
              <p className="small">{m.desc}</p>
              <p className="muted small">Tốc độ di chuyển ×{m.speed} · Mở ở cấp {m.unlockLevel}{m.kind === 'flying' ? ' · Bay (hiện mô phỏng trên mặt đất)' : ''}</p>
              <StatGrid stats={m.stats} />
            </div>
          </div>
          {!hasModel && <p className="note">Chưa có model 3D đạt yêu cầu giấy phép — chưa mở bán (xem ROADMAP).</p>}
          <div className="row gap">
            {owned ? (
              <>
                <Btn kind="primary" disabled={save.mounts.active === m.id} onClick={() => void s.setActiveMount(m.id)}>Chọn làm thú cưỡi</Btn>
                {save.mounts.active === m.id && <Btn onClick={() => void s.toggleMount()}>{save.mounts.mounted ? 'Xuống' : 'Cưỡi ngay'}</Btn>}
              </>
            ) : hasModel && (
              <Btn kind="primary" disabled={save.player.level < m.unlockLevel || save.player.gold < m.price} onClick={() => s.act(() => A.buyMount(save, m.id), `Đã mua ${m.name}!`, 'coin')}>Mua · {fmt(m.price)} vàng</Btn>
            )}
          </div>
          <p className="muted small">Chỉ số thú cưỡi đang chọn được cộng vào anh hùng. Thú cưỡi đầu tiên có thể nhận miễn phí từ nhiệm vụ của Finn (Chuồng ngựa).</p>
        </div>
      </div>
    </Panel>
  );
}

type QTab = 'active' | 'available' | 'done';
export function QuestsPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const [tab, setTab] = useState<QTab>('active');
  const all = DB.quests.all();
  const list = all.filter((q) => {
    const st = questState(save, q);
    return tab === 'active' ? st === 'active' || st === 'ready' : tab === 'available' ? st === 'available' : st === 'completed';
  });
  const [sel, setSel] = useState<string | null>(null);
  const q = sel ? DB.quests.find(sel) : list[0];
  const act = q ? save.quests.active.find((a) => a.id === q.id) : undefined;
  return (
    <Panel title="Nhật Ký Nhiệm Vụ" icon="quests" onClose={onClose} wide>
      <Tabs<QTab> value={tab} onChange={(t) => { setTab(t); setSel(null); }} tabs={[{ id: 'active', label: 'Đang làm' }, { id: 'available', label: 'Có thể nhận' }, { id: 'done', label: 'Đã xong' }]} />
      <div className="split">
        <div className="pet-list">
          {list.map((x) => <button key={x.id} className={`pet-row ${q?.id === x.id ? 'sel' : ''}`} onClick={() => setSel(x.id)}><span><b>{x.type === 'main' ? '【Chính】' : x.type === 'daily' ? '【Ngày】' : '【Phụ】'} {x.name}</b><small>{questState(save, x) === 'ready' ? '✔ Sẵn sàng trả' : `Cấp ${x.levelReq}`}</small></span></button>)}
          {!list.length && <Empty>Trống.</Empty>}
        </div>
        <div className="detail-col">
          {q && list.includes(q) ? (
            <>
              <h3 className="title-font">{q.name}</h3>
              <p>{q.desc}</p>
              <p className="muted small">Giao: {DB.npcs.get(q.giver).name} · Trả: {DB.npcs.get(q.turnIn).name}</p>
              <ul className="objs">
                {q.objectives.map((o, i) => { const p = act ? objectiveProgress(save, q, act.progress)[i] : 0; return <li key={i} className={p >= o.count ? 'ok' : ''}>{o.label} {act ? `(${p}/${o.count})` : ''}</li>; })}
              </ul>
              <p className="small">Thưởng: {q.rewards.exp} EXP · {q.rewards.gold} vàng{q.rewards.items.map((it) => ` · ${DB.items.find(it.itemId.replace('{class}', 'war'))?.name ?? it.itemId} ×${it.qty}`).join('')}{q.rewards.pet ? ` · Pet ${DB.species.get(q.rewards.pet).name}` : ''}{q.rewards.title ? ` · Danh hiệu «${q.rewards.title}»` : ''}</p>
              <div className="row gap">
                {tab !== 'done' && <Btn kind="primary" onClick={() => { s.openPanel(null); s.autoPath(q.id); }}>Tự tìm đường</Btn>}
                {act && <Btn onClick={() => s.trackQuest(q.id)} disabled={save.trackedQuest === q.id}>{save.trackedQuest === q.id ? 'Đang theo dõi' : 'Theo dõi'}</Btn>}
                {act && q.type !== 'main' && <Btn kind="ghost" onClick={() => s.abandonQuest(q.id)}>Huỷ nhiệm vụ</Btn>}
              </div>
            </>
          ) : <Empty>Chọn một nhiệm vụ.</Empty>}
        </div>
      </div>
    </Panel>
  );
}

export function AchievementsPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  return (
    <Panel title={`Thành Tựu · ${save.achievements.length}/${ACHIEVEMENTS.length}`} icon="achievements" onClose={onClose}>
      <div className="ach-list">
        {ACHIEVEMENTS.map((a) => {
          const got = save.achievements.includes(a.id);
          return (
            <div key={a.id} className={`ach ${got ? 'got' : ''}`}>
              <UiIcon name="achievements" size={30} color={got ? '#f0c040' : '#555'} />
              <div><b>{a.name}</b><small>{a.desc}{a.title ? ` · Danh hiệu «${a.title}»` : ''} · +{a.rep} danh vọng</small></div>
              <span>{got ? '✔' : ''}</span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
