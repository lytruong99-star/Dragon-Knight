import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { session } from '../game/session';
import { DB } from '../data';
import { QUALITY_INFO, RACE_INFO } from '../data/config';
import { STAT_LABEL, PERCENT_STATS, type StatBlock, type StatKey } from '../core/stats';
import type { ItemInstance } from '../persistence/schema';
import { itemStats } from '../equipment/equipment';
import { ItemIcon, UiIcon, useThumb } from './icons';
import { audio } from '../audio/audio';

/** Đăng ký re-render khi phiên chơi thay đổi. */
export function useGame() {
  useSyncExternalStore(session.subscribe, session.getVersion);
  return session;
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function Panel({ title, icon, onClose, children, wide, className }: { title: ReactNode; icon?: string; onClose?: () => void; children: ReactNode; wide?: boolean; className?: string }) {
  return (
    <div className={`panel-wrap`} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <section className={`panel ornate ${wide ? 'wide' : ''} ${className ?? ''}`} role="dialog" aria-label={typeof title === 'string' ? title : undefined}>
        <header className="panel-head">
          {icon && <span className="panel-icon"><UiIcon name={icon} size={26} /></span>}
          <h2>{title}</h2>
          {onClose && <button className="btn-close" onClick={onClose} aria-label="Đóng"><UiIcon name="close" size={18} /></button>}
        </header>
        <div className="panel-body">{children}</div>
      </section>
    </div>
  );
}

export function Btn({ children, onClick, kind = 'normal', disabled, title, small, className }: { children: ReactNode; onClick?: () => void; kind?: 'normal' | 'primary' | 'danger' | 'ghost'; disabled?: boolean; title?: string; small?: boolean; className?: string }) {
  return (
    <button className={`btn btn-${kind} ${small ? 'btn-sm' : ''} ${className ?? ''}`} disabled={disabled} title={title} onClick={() => { audio.unlock(); onClick?.(); }}>
      {children}
    </button>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={t.id === value} className={`tab ${t.id === value ? 'on' : ''}`} onClick={() => { audio.sfx('click'); onChange(t.id); }}>{t.label}</button>
      ))}
    </div>
  );
}

export function Bar({ value, max, kind, label }: { value: number; max: number; kind: 'hp' | 'exp' | 'rage' | 'time'; label?: ReactNode }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={`bar bar-${kind}`}>
      <i style={{ width: `${pct}%` }} />
      {label != null && <span>{label}</span>}
    </div>
  );
}

export function fmt(n: number) {
  return Math.round(n).toLocaleString('vi-VN');
}

export function fmtTime(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
}

export function statText(k: StatKey, v: number) {
  const val = PERCENT_STATS.has(k) ? `${Math.round(v * 10) / 10}%` : fmt(v);
  return `${STAT_LABEL[k]} ${v >= 0 ? '+' : ''}${val}`;
}

export function StatGrid({ stats, keys, diff }: { stats: StatBlock | Partial<StatBlock>; keys?: StatKey[]; diff?: Partial<Record<StatKey, number>> }) {
  const ks = keys ?? (Object.keys(stats) as StatKey[]).filter((k) => (stats as StatBlock)[k]);
  return (
    <dl className="stat-grid">
      {ks.map((k) => (
        <div key={k}>
          <dt>{STAT_LABEL[k]}</dt>
          <dd>
            {PERCENT_STATS.has(k) ? `${Math.round(((stats as StatBlock)[k] ?? 0) * 10) / 10}%` : fmt((stats as StatBlock)[k] ?? 0)}
            {diff?.[k] ? <em className={diff[k]! > 0 ? 'up' : 'down'}>{diff[k]! > 0 ? '▲' : '▼'}{Math.abs(diff[k]!)}</em> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function QualityTag({ q }: { q: keyof typeof QUALITY_INFO }) {
  return <span className="qtag" style={{ color: QUALITY_INFO[q].color, borderColor: QUALITY_INFO[q].color }}>{QUALITY_INFO[q].name}</span>;
}

export function RaceTag({ race }: { race: keyof typeof RACE_INFO }) {
  return <span className="rtag" style={{ background: RACE_INFO[race].color }}>{RACE_INFO[race].name}</span>;
}

export function ItemSlot({ inst, itemId, qty, onClick, selected, equipped, small, dim }: { inst?: ItemInstance; itemId?: string; qty?: number; onClick?: () => void; selected?: boolean; equipped?: boolean; small?: boolean; dim?: boolean }) {
  const id = inst?.itemId ?? itemId ?? '';
  const def = DB.items.find(id);
  const q = def?.quality ?? 'white';
  const n = qty ?? inst?.qty ?? 1;
  const cls = `islot q-${q} ${selected ? 'sel' : ''} ${small ? 'small' : ''} ${dim ? 'dim' : ''}`;
  const body = (
    <>
      {def && <ItemIcon itemId={id} size={small ? 34 : 46} />}
      {n > 1 && <b className="qty">{n}</b>}
      {inst && inst.enhance > 0 && <b className="enh">+{inst.enhance}</b>}
      {equipped && <i className="eqmark">E</i>}
    </>
  );
  // Không có onClick → dùng div để có thể lồng trong một nút khác (hàng cửa hàng, danh sách chọn).
  return onClick
    ? <button className={cls} onClick={onClick} title={def?.name}>{body}</button>
    : <div className={cls} title={def?.name}>{body}</div>;
}

export function ItemDetail({ inst, itemId, compareWith, actions }: { inst?: ItemInstance; itemId?: string; compareWith?: ItemInstance; actions?: ReactNode }) {
  const id = inst?.itemId ?? itemId!;
  const def = DB.items.get(id);
  const stats = inst ? itemStats(inst) : (def.stats as StatBlock);
  const cmp = compareWith ? itemStats(compareWith) : null;
  const diff: Partial<Record<StatKey, number>> = {};
  if (cmp) for (const k of Object.keys({ ...stats, ...cmp }) as StatKey[]) { const d = Math.round(((stats[k] ?? 0) - (cmp[k] ?? 0)) * 10) / 10; if (d) diff[k] = d; }
  const set = def.setId ? DB.sets.find((s) => s.id === def.setId) : undefined;
  return (
    <div className="idetail">
      <div className="idetail-head">
        <ItemSlot inst={inst} itemId={id} />
        <div>
          <h3 style={{ color: QUALITY_INFO[def.quality].color }}>{def.name}{inst && inst.enhance > 0 ? ` +${inst.enhance}` : ''}</h3>
          <div className="muted">
            <QualityTag q={def.quality} /> {typeLabel(def.type)}{def.slot ? ` · ${SLOT_LABEL[def.slot]}` : ''} · Cấp {def.levelReq}
            {def.classReq ? ` · ${def.classReq.map((c) => DB.classes.find(c)?.name).join(', ')}` : ''}
          </div>
        </div>
      </div>
      {def.desc && <p className="desc">{def.desc}</p>}
      {(def.type === 'equipment' || def.type === 'gem' || def.type === 'sigil') && (
        <StatGrid stats={stats} keys={(Object.keys(stats) as StatKey[]).filter((k) => stats[k] || diff[k])} diff={cmp ? diff : undefined} />
      )}
      {inst && inst.affixes.length > 0 && <div className="affix">{inst.affixes.map((a, i) => <span key={i}>✦ {statText(a.stat, a.value)}</span>)}</div>}
      {inst?.enchant && <div className="affix ench">✧ Phù phép: {statText(inst.enchant.stat, inst.enchant.value)}</div>}
      {inst && inst.gems.length > 0 && <div className="gems">{inst.gems.map((g, i) => <span key={i} className="gem-slot">{g ? <ItemIcon itemId={g} size={22} /> : <i />}</span>)}</div>}
      {set && <div className="setinfo"><b>{set.name}</b>{set.bonuses.map((b) => <span key={b.pieces}>({b.pieces}) {Object.entries(b.stats).map(([k, v]) => statText(k as StatKey, v as number)).join(', ')}</span>)}</div>}
      {actions && <div className="row gap">{actions}</div>}
    </div>
  );
}

export const SLOT_LABEL: Record<string, string> = { weapon: 'Vũ khí', helm: 'Mũ', armor: 'Áo giáp', gloves: 'Găng tay', boots: 'Giày', legs: 'Quần', necklace: 'Dây chuyền', ring: 'Nhẫn', accessory: 'Phụ kiện', cloak: 'Áo choàng' };

export function typeLabel(t: string) {
  return ({ equipment: 'Trang bị', consumable: 'Tiêu hao', material: 'Nguyên liệu', gem: 'Ngọc khảm', sigil: 'Ấn Thú', costume: 'Thời trang', quest: 'Nhiệm vụ' } as Record<string, string>)[t] ?? t;
}

export function Portrait({ thumbKey, size = 64, className, fallback }: { thumbKey: string; size?: number; className?: string; fallback?: ReactNode }) {
  const url = useThumb(thumbKey);
  return (
    <span className={`portrait ${className ?? ''}`} style={{ width: size, height: size }}>
      {url ? <img src={url} alt="" draggable={false} /> : fallback ?? <span className="icon-wait" />}
    </span>
  );
}

export function Stars({ n, max = 5 }: { n: number; max?: number }) {
  return <span className="stars">{Array.from({ length: max }, (_, i) => <i key={i} className={i < n ? 'on' : ''}>★</i>)}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

/** Hộp dán nội dung JSON (dùng khi không tiện chọn file, vd. sau khi "Xuất JSON" đã sao chép vào bộ nhớ tạm). */
export function PasteJson({ title, onSubmit, onClose }: { title: string; onSubmit: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  return (
    <div className="modal-wrap">
      <div className="modal ornate paste-json">
        <p>{title}</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Dán nội dung JSON vào đây" spellCheck={false} autoFocus />
        <div className="row gap end">
          <Btn kind="ghost" onClick={onClose}>Huỷ</Btn>
          <Btn kind="primary" disabled={!text.trim()} onClick={() => onSubmit(text)}>Nhập</Btn>
        </div>
      </div>
    </div>
  );
}

/** Hiện văn bản để người chơi tự chọn và sao chép (phương án cuối khi không tải file và không ghi clipboard được). */
export function ShowText({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  return (
    <div className="modal-wrap">
      <div className="modal ornate paste-json">
        <p>{title}</p>
        <textarea readOnly value={text} onFocus={(e) => e.currentTarget.select()} autoFocus spellCheck={false} />
        <div className="row gap end"><Btn kind="primary" onClick={onClose}>Đóng</Btn></div>
      </div>
    </div>
  );
}

export function Confirm({ text, onYes, onNo, yes = 'Đồng ý', no = 'Huỷ' }: { text: ReactNode; onYes: () => void; onNo: () => void; yes?: string; no?: string }) {
  return (
    <div className="modal-wrap">
      <div className="modal ornate">
        <p>{text}</p>
        <div className="row gap end">
          <Btn kind="ghost" onClick={onNo}>{no}</Btn>
          <Btn kind="primary" onClick={onYes}>{yes}</Btn>
        </div>
      </div>
    </div>
  );
}
