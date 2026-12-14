import { useMemo, useState } from 'react';
import { DB } from '../../data';
import { EQUIP_SLOTS, type EquipSlot, type ItemDef } from '../../data/schema';
import { STAT_KEYS } from '../../core/stats';
import { heroStats, isEquipped, heroClass } from '../../characters/hero';
import { setBonuses } from '../../equipment/equipment';
import { INVENTORY_CAPACITY, sortInventory } from '../../inventory/inventory';
import * as A from '../../game/actions';
import { petDisplayName } from '../../pets/pets';
import { Btn, Confirm, Empty, fmt, ItemDetail, ItemSlot, Panel, Portrait, SLOT_LABEL, StatGrid, Tabs, useGame } from '../common';
import { ItemGlyph } from '../icons';

const SLOT_GLYPH: Record<EquipSlot, string> = { weapon: 'sigil', helm: 'helm', armor: 'armor', gloves: 'gloves', boots: 'boots', legs: 'legs', necklace: 'necklace', ring: 'ring', accessory: 'charm', cloak: 'cloak' };

export function CharacterPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const p = save.player;
  const cls = heroClass(save);
  const hs = heroStats(save);
  const [sel, setSel] = useState<string | null>(null);
  const eqIds = Object.values(p.equipment).map((u) => save.inventory.find((i) => i.uid === u)?.itemId).filter(Boolean) as string[];
  const sets = setBonuses(eqIds);
  const selInst = sel ? save.inventory.find((i) => i.uid === sel) : undefined;
  const costume = p.costume ? save.inventory.find((i) => i.uid === p.costume) : undefined;
  const left = EQUIP_SLOTS.slice(0, 5), right = EQUIP_SLOTS.slice(5);
  const slotBtn = (slot: EquipSlot) => {
    const inst = save.inventory.find((i) => i.uid === p.equipment[slot]);
    return (
      <div key={slot} className="eq-slot">
        {inst ? <ItemSlot inst={inst} onClick={() => setSel(inst.uid)} selected={sel === inst.uid} /> : <button className="islot empty" onClick={() => s.openPanel('bag')} title={SLOT_LABEL[slot]}><span className="ghost-glyph"><ItemGlyph name={SLOT_GLYPH[slot]} size={36} /></span></button>}
        <small>{SLOT_LABEL[slot]}</small>
      </div>
    );
  };
  return (
    <Panel title="Nhân Vật" icon="character" onClose={onClose} wide>
      <div className="char-layout">
        <div className="char-doll">
          <div className="eq-col">{left.map(slotBtn)}</div>
          <div className="char-center">
            <Portrait thumbKey={`hero:${p.classId}:${p.gender}`} size={170} />
            <h3>{p.name}</h3>
            <p className="muted">{cls.name} · Cấp {p.level}{p.title ? ` · «${p.title}»` : ''}</p>
            <div className="eq-slot costume">
              {costume ? <ItemSlot inst={costume} onClick={() => setSel(costume.uid)} selected={sel === costume.uid} /> : <div className="islot empty"><span className="ghost-glyph"><ItemGlyph name="costume" size={36} /></span></div>}
              <small>Thời trang</small>
            </div>
            {costume && <Btn small kind="ghost" onClick={() => s.toggleCostume()}>{p.costumeVisible ? 'Ẩn thời trang' : 'Hiện thời trang'}</Btn>}
          </div>
          <div className="eq-col">{right.map(slotBtn)}</div>
        </div>
        <div className="char-info">
          {selInst ? (
            <ItemDetail inst={selInst} actions={<>
              <Btn onClick={() => { const def = DB.items.get(selInst.itemId); s.unequip(def.type === 'costume' ? 'costume' : def.slot!); setSel(null); }}>Tháo</Btn>
              <Btn kind="ghost" onClick={() => setSel(null)}>Đóng</Btn>
            </>} />
          ) : (
            <>
              <h4>Chỉ số tổng</h4>
              <StatGrid stats={hs.total} keys={STAT_KEYS} />
              <p className="muted small">Gốc nghề + trang bị + bộ + thời trang + thú cưỡi + Long Ấn. Thưởng đội hình tính khi vào trận.</p>
              {sets.length > 0 && <div className="setinfo">{sets.map((b) => <span key={b.setId + b.need} className={b.active ? 'on' : ''}>{b.name} ({b.pieces}/{b.need})</span>)}</div>}
              <h4>Danh hiệu</h4>
              <div className="row gap wrap">
                <button className={`chip ${!p.title ? 'on' : ''}`} onClick={() => s.act(() => A.setTitle(save, undefined))}>Không</button>
                {p.titles.map((t) => <button key={t} className={`chip ${p.title === t ? 'on' : ''}`} onClick={() => s.act(() => A.setTitle(save, t))}>{t}</button>)}
                {!p.titles.length && <span className="muted small">Hoàn thành nhiệm vụ/thành tựu để nhận danh hiệu.</span>}
              </div>
              <p className="muted small">Danh vọng {p.reputation} · Trận {save.stats.battles} (thắng {save.stats.wins}) · Hạ {save.stats.totalKills} quái · Boss {save.stats.bossKills}</p>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

type BagTab = 'all' | 'equipment' | 'consumable' | 'material' | 'gem' | 'sigil';
const TYPE_OF: Record<BagTab, (d: ItemDef) => boolean> = {
  all: () => true, equipment: (d) => d.type === 'equipment' || d.type === 'costume', consumable: (d) => d.type === 'consumable', material: (d) => d.type === 'material' || d.type === 'quest', gem: (d) => d.type === 'gem', sigil: (d) => d.type === 'sigil',
};

export function BagPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const [tab, setTab] = useState<BagTab>('all');
  const [sel, setSel] = useState<string | null>(null);
  const [petPick, setPetPick] = useState(false);
  const [sellAsk, setSellAsk] = useState<string | null>(null);
  const list = useMemo(() => sortInventory(save.inventory).filter((i) => TYPE_OF[tab](DB.items.get(i.itemId))), [save.inventory, tab, s.getVersion()]);
  const inst = sel ? save.inventory.find((i) => i.uid === sel) : undefined;
  const def = inst ? DB.items.get(inst.itemId) : undefined;
  const cur = def?.slot ? save.inventory.find((i) => i.uid === save.player.equipment[def.slot!]) : undefined;

  const use = (petUid?: string) => {
    if (!inst) return;
    const r = A.consumeItem(save, inst.uid, { petUid }, Date.now());
    if (typeof r === 'string') s.toast(r, 'bad');
    else { s.toast(r.message, 'good'); s.afterChange(); }
    setPetPick(false);
  };

  return (
    <Panel title={`Túi Đồ (${save.inventory.length}/${INVENTORY_CAPACITY})`} icon="bag" onClose={onClose} wide>
      <Tabs<BagTab> value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'Tất cả' }, { id: 'equipment', label: 'Trang bị' }, { id: 'consumable', label: 'Tiêu hao' }, { id: 'material', label: 'Nguyên liệu' }, { id: 'gem', label: 'Ngọc' }, { id: 'sigil', label: 'Ấn Thú' }]} />
      <div className="split">
        <div className="grid-items">
          {list.map((i) => <ItemSlot key={i.uid} inst={i} onClick={() => setSel(i.uid)} selected={sel === i.uid} equipped={isEquipped(save, i.uid) || save.pets.some((p) => p.sigil === i.uid)} />)}
          {!list.length && <Empty>Không có vật phẩm.</Empty>}
        </div>
        <div className="detail-col">
          {inst && def ? (
            <ItemDetail inst={inst} compareWith={cur && cur.uid !== inst.uid ? cur : undefined} actions={<>
              {(def.type === 'equipment' || def.type === 'costume') && !isEquipped(save, inst.uid) && <Btn kind="primary" onClick={() => s.equip(inst.uid)}>Trang bị</Btn>}
              {(def.type === 'equipment' || def.type === 'costume') && isEquipped(save, inst.uid) && <Btn onClick={() => s.unequip(def.type === 'costume' ? 'costume' : def.slot!)}>Tháo</Btn>}
              {def.use && <Btn kind="primary" onClick={() => def.use!.type === 'petExp' ? setPetPick(true) : use()}>Dùng</Btn>}
              {def.type === 'sigil' && <Btn onClick={() => s.openPanel('pets')}>Gắn cho pet…</Btn>}
              {def.type !== 'quest' && def.type !== 'costume' && <Btn kind="ghost" onClick={() => setSellAsk(inst.uid)}>Bán ({fmt(A.sellPrice(def) * inst.qty)})</Btn>}
            </>} />
          ) : <Empty>Chọn vật phẩm để xem chi tiết.</Empty>}
          {petPick && (
            <div className="pick-list">
              <h4>Chọn pet để cho ăn</h4>
              {save.pets.map((p) => <button key={p.uid} className="pick-row" onClick={() => use(p.uid)}><Portrait thumbKey={`species:${p.speciesId}`} size={36} /> {petDisplayName(p)} · Cấp {p.level}</button>)}
              {!save.pets.length && <Empty>Chưa có pet.</Empty>}
            </div>
          )}
        </div>
      </div>
      {sellAsk && (() => { const it = save.inventory.find((i) => i.uid === sellAsk); if (!it) return null; const d = DB.items.get(it.itemId); return (
        <Confirm text={`Bán ${d.name} ×${it.qty} lấy ${fmt(A.sellPrice(d) * it.qty)} vàng?`} yes="Bán" onNo={() => setSellAsk(null)} onYes={() => { s.act(() => A.sell(save, it.uid, it.qty), 'Đã bán', 'coin'); setSellAsk(null); setSel(null); }} />
      ); })()}
    </Panel>
  );
}
