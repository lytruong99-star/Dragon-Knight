import { useState } from 'react';
import { DB } from '../../data';
import { ENHANCE } from '../../data/config';
import { isEquipped } from '../../characters/hero';
import { enhanceCost } from '../../equipment/equipment';
import { countItem, sortInventory } from '../../inventory/inventory';
import { petDisplayName } from '../../pets/pets';
import * as A from '../../game/actions';
import { ARENA_DAILY_REWARDS, ARENA_TIERS, arenaState } from '../../game/arena';
import { Bar, Btn, Empty, fmt, fmtTime, ItemDetail, ItemSlot, Panel, Portrait, Tabs, useGame, useNow } from '../common';
import { ItemIcon } from '../icons';
import { audio } from '../../audio/audio';

// ------------------------------------------------------------------ Cửa hàng
export function ShopPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [sel, setSel] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const def = sel && tab === 'buy' ? DB.items.find(sel) : undefined;
  const sellInst = sel && tab === 'sell' ? save.inventory.find((i) => i.uid === sel) : undefined;
  const sellable = sortInventory(save.inventory).filter((i) => { const d = DB.items.get(i.itemId); return d.type !== 'quest' && d.type !== 'costume' && !isEquipped(save, i.uid) && !save.pets.some((p) => p.sigil === i.uid); });
  return (
    <Panel title="Cửa Hàng Rosa" icon="shop" onClose={onClose} wide>
      <Tabs value={tab} onChange={(t) => { setTab(t); setSel(null); setQty(1); }} tabs={[{ id: 'buy', label: 'Mua' }, { id: 'sell', label: 'Bán' }]} />
      <div className="split">
        {tab === 'buy' ? (
          <div className="shop-list">
            {A.SHOP_STOCK.map((st) => {
              const d = DB.items.get(st.itemId);
              const locked = save.player.level < (st.levelReq ?? 1);
              return (
                <button key={st.itemId} className={`shop-row ${sel === st.itemId ? 'sel' : ''} ${locked ? 'dim' : ''}`} onClick={() => { setSel(st.itemId); setQty(1); }}>
                  <ItemSlot itemId={st.itemId} small />
                  <span><b>{d.name}</b><small>{locked ? `Cấp ${st.levelReq}` : d.desc.slice(0, 48)}</small></span>
                  <em>{fmt(d.price)}v</em>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid-items">
            {sellable.map((i) => <ItemSlot key={i.uid} inst={i} onClick={() => { setSel(i.uid); setQty(i.qty); }} selected={sel === i.uid} />)}
            {!sellable.length && <Empty>Không có gì để bán.</Empty>}
          </div>
        )}
        <div className="detail-col">
          {def && (
            <ItemDetail itemId={def.id} actions={<>
              {def.stackable && <div className="qty-pick"><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button><b>{qty}</b><button onClick={() => setQty(qty + 1)}>+</button><button onClick={() => setQty(qty + 10)}>+10</button></div>}
              <Btn kind="primary" disabled={save.player.gold < def.price * qty} onClick={() => s.act(() => A.buy(save, def.id, def.stackable ? qty : 1, s.rng), `Đã mua ${def.name}${qty > 1 ? ` ×${qty}` : ''}`, 'coin')}>Mua · {fmt(def.price * (def.stackable ? qty : 1))} vàng</Btn>
            </>} />
          )}
          {sellInst && (
            <ItemDetail inst={sellInst} actions={<>
              {sellInst.qty > 1 && <div className="qty-pick"><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button><b>{qty}</b><button onClick={() => setQty(Math.min(sellInst.qty, qty + 1))}>+</button><button onClick={() => setQty(sellInst.qty)}>Tất cả</button></div>}
              <Btn kind="primary" onClick={() => { s.act(() => A.sell(save, sellInst.uid, qty), 'Đã bán', 'coin'); setSel(null); }}>Bán · {fmt(A.sellPrice(DB.items.get(sellInst.itemId)) * Math.min(qty, sellInst.qty))} vàng</Btn>
            </>} />
          )}
          {!def && !sellInst && <Empty>Chọn vật phẩm.</Empty>}
          <p className="muted small">Vàng hiện có: {fmt(save.player.gold)}. Không có giao dịch tiền thật.</p>
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------ Lò rèn
export function ForgePanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const [tab, setTab] = useState<'enhance' | 'gem' | 'enchant'>('enhance');
  const gear = sortInventory(save.inventory).filter((i) => DB.items.get(i.itemId).type === 'equipment');
  const [sel, setSel] = useState<string | null>(save.player.equipment.weapon ?? gear[0]?.uid ?? null);
  const [last, setLast] = useState<{ ok: boolean; text: string; id: number } | null>(null);
  const inst = sel ? save.inventory.find((i) => i.uid === sel) : undefined;
  const stones = countItem(save.inventory, A.STONE);
  const scrolls = countItem(save.inventory, A.ENCHANT_SCROLL);
  const gems = save.inventory.filter((i) => DB.items.get(i.itemId).type === 'gem');
  const c = inst ? enhanceCost(inst) : null;
  const doEnhance = () => {
    if (!inst) return;
    const r = A.enhance(save, inst.uid, s.rng);
    if (typeof r === 'string') { s.toast(r, 'bad'); return; }
    setLast({ ok: r.success, text: r.success ? `Thành công! +${r.newLevel}` : 'Thất bại — chỉ mất nguyên liệu, trang bị giữ nguyên cấp.', id: Date.now() });
    audio.sfx(r.success ? 'anvil' : 'fail');
    s.afterChange();
  };
  return (
    <Panel title="Lò Rèn Brom" icon="forge" onClose={onClose} wide>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'enhance', label: 'Cường hóa' }, { id: 'gem', label: 'Khảm ngọc' }, { id: 'enchant', label: 'Phù phép' }]} />
      <div className="split">
        <div className="grid-items">
          {gear.map((i) => <ItemSlot key={i.uid} inst={i} onClick={() => setSel(i.uid)} selected={sel === i.uid} equipped={isEquipped(save, i.uid)} />)}
          {!gear.length && <Empty>Không có trang bị.</Empty>}
        </div>
        <div className="detail-col">
          {inst ? (
            <>
              <ItemDetail inst={inst} />
              {tab === 'enhance' && c && (
                <div className="forge-box">
                  {inst.enhance >= ENHANCE.maxLevel ? <p>Đã đạt cấp tối đa +{ENHANCE.maxLevel}.</p> : (
                    <>
                      <p>+{inst.enhance} → <b>+{inst.enhance + 1}</b> · Tỉ lệ <b>{c.rate}%</b> · Mỗi cấp +{ENHANCE.statPctPerLevel}% chỉ số gốc</p>
                      <p className="small">Cần {c.stones} <ItemIcon itemId={A.STONE} size={16} /> (có {stones}) · {fmt(c.gold)} vàng</p>
                      <Btn kind="primary" disabled={stones < c.stones || save.player.gold < c.gold} onClick={doEnhance}>Cường hóa</Btn>
                    </>
                  )}
                  {last && <p key={last.id} className={`forge-result ${last.ok ? 'good' : 'bad'}`}>{last.text}</p>}
                  <p className="muted small">Thất bại không giảm cấp và không phá hủy trang bị.</p>
                </div>
              )}
              {tab === 'gem' && (
                <div className="forge-box">
                  {!inst.gems.length && <p className="muted">Trang bị phẩm chất Thường không có lỗ khảm.</p>}
                  <div className="row gap">{inst.gems.map((g, i) => (
                    <div key={i} className="gem-socket">
                      {g ? <><ItemIcon itemId={g} size={34} /><Btn small kind="ghost" onClick={() => s.act(() => A.unsocketGem(save, inst.uid, i), 'Đã tháo ngọc')}>Tháo ({A.UNSOCKET_GOLD}v)</Btn></> : <span className="empty-socket">Trống</span>}
                    </div>
                  ))}</div>
                  {inst.gems.includes(null) && (
                    <div className="row gap wrap">
                      {gems.map((g) => <button key={g.uid} className="pick-row" onClick={() => s.act(() => A.socketGem(save, inst.uid, g.itemId), `Đã khảm ${DB.items.get(g.itemId).name}`, 'anvil')}><ItemSlot inst={g} small /> {DB.items.get(g.itemId).name}</button>)}
                      {!gems.length && <p className="muted small">Không có ngọc — mua tại Cửa Hàng (cấp 6).</p>}
                    </div>
                  )}
                </div>
              )}
              {tab === 'enchant' && (
                <div className="forge-box">
                  <p>Phù phép ngẫu nhiên một thuộc tính phụ (ghi đè phù phép cũ).</p>
                  <p className="small">Cần 1 <ItemIcon itemId={A.ENCHANT_SCROLL} size={16} /> (có {scrolls}) · {A.ENCHANT_GOLD} vàng</p>
                  <Btn kind="primary" disabled={!scrolls || save.player.gold < A.ENCHANT_GOLD} onClick={() => s.act(() => A.enchant(save, inst.uid, s.rng), 'Phù phép thành công', 'cast')}>Phù phép</Btn>
                </div>
              )}
            </>
          ) : <Empty>Chọn trang bị.</Empty>}
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------ Kho
export function StoragePanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  return (
    <Panel title={`Kho Đồ · ${save.storage.length}/${A.STORAGE_CAPACITY}`} icon="storage" onClose={onClose} wide>
      <div className="cols2">
        <div>
          <h4>Túi đồ (chạm để gửi)</h4>
          <div className="grid-items">{sortInventory(save.inventory).map((i) => <ItemSlot key={i.uid} inst={i} equipped={isEquipped(save, i.uid)} onClick={() => s.act(() => A.deposit(save, i.uid))} />)}</div>
        </div>
        <div>
          <h4>Kho (chạm để rút)</h4>
          <div className="grid-items">{sortInventory(save.storage).map((i) => <ItemSlot key={i.uid} inst={i} onClick={() => s.act(() => A.withdraw(save, i.uid))} />)}{!save.storage.length && <Empty>Kho trống.</Empty>}</div>
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------ Nông trại
export function FarmPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const now = useNow(500);
  const [plan, setPlan] = useState<string>(A.TRAINING_PLANS[0].id);
  const training = save.pets.filter((p) => p.training);
  const idle = save.pets.filter((p) => !p.training && !save.formation.slots.includes(p.uid));
  const pl = A.TRAINING_PLANS.find((p) => p.id === plan)!;
  return (
    <Panel title="Nông Trại Pet Hilda" icon="farm" onClose={onClose} wide>
      <p className="muted small">Gửi pet không ra trận đi huấn luyện để nhận EXP theo thời gian (kể cả khi đóng game). Tối đa 2 chuồng.</p>
      <div className="cols2">
        <div>
          <h4>Đang huấn luyện ({training.length}/2)</h4>
          {training.map((p) => {
            const t = p.training!;
            const done = now >= t.endsAt;
            return (
              <div key={p.uid} className="train-row">
                <Portrait thumbKey={`species:${p.speciesId}`} size={48} />
                <div className="grow"><b>{petDisplayName(p)}</b> · Cấp {p.level}<Bar kind="time" value={now - t.startedAt} max={t.endsAt - t.startedAt} label={done ? 'Hoàn thành' : `Còn ${fmtTime(t.endsAt - now)} · +${fmt(t.exp)} EXP`} /></div>
                <Btn small kind="primary" disabled={!done} onClick={() => { const r = A.claimTraining(save, p.uid, Date.now()); if (typeof r === 'string') s.toast(r, 'bad'); else { s.toast(`${petDisplayName(p)} +${fmt(r.exp)} EXP${r.levels ? `, lên ${r.levels} cấp` : ''}`, 'good'); s.afterChange(); } }}>Nhận</Btn>
              </div>
            );
          })}
          {!training.length && <Empty>Chưa có pet nào đang huấn luyện.</Empty>}
        </div>
        <div>
          <h4>Gửi huấn luyện</h4>
          <div className="row gap">{A.TRAINING_PLANS.map((p) => <button key={p.id} className={`chip ${plan === p.id ? 'on' : ''}`} onClick={() => setPlan(p.id)}>{p.name} · {save.settings.devFastTimers ? '3 giây (dev)' : `${p.minutes} phút`}</button>)}</div>
          <p className="small">Chi phí {fmt(pl.goldPerLevel * save.player.level)} vàng · Nhận {fmt(pl.expPerLevel * save.player.level)} EXP</p>
          {idle.map((p) => (
            <button key={p.uid} className="pick-row" onClick={() => s.act(() => A.startTraining(save, p.uid, plan, Date.now()), `${petDisplayName(p)} bắt đầu huấn luyện`)}>
              <Portrait thumbKey={`species:${p.speciesId}`} size={36} /> {petDisplayName(p)} · Cấp {p.level}
            </button>
          ))}
          {!idle.length && <Empty>Không có pet rảnh (pet trong đội hình không thể huấn luyện).</Empty>}
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------ Thời trang
export function FashionPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const recipes = A.COSTUME_RECIPES.filter((r) => r.classId === save.player.classId);
  return (
    <Panel title="Tiệm Thời Trang Elise" icon="fashion" onClose={onClose}>
      <p className="muted small">Trang phục Thần Thoại thay đổi ngoại hình nhân vật (màu giáp, hào quang, ánh sáng; Mục Sư có đôi cánh) và cộng chỉ số. May từ chiến lợi phẩm boss — không bán bằng tiền thật.</p>
      {recipes.map((r) => {
        const def = DB.items.get(r.costume);
        const owned = save.inventory.find((i) => i.itemId === r.costume);
        return (
          <div key={r.costume} className="recipe">
            <ItemDetail itemId={r.costume} />
            <p className="small">Nguyên liệu: {r.items.map((it) => `${DB.items.get(it.itemId).name} ${countItem(save.inventory, it.itemId)}/${it.qty}`).join(' · ')} · {fmt(r.gold)} vàng · Cấp {r.levelReq}</p>
            <div className="row gap">
              {!owned && <Btn kind="primary" onClick={() => s.act(() => A.craftCostume(save, r.costume, s.rng), `Đã may ${def.name}!`, 'summon')}>May trang phục</Btn>}
              {owned && save.player.costume !== owned.uid && <Btn kind="primary" onClick={() => s.equip(owned.uid)}>Mặc</Btn>}
              {owned && save.player.costume === owned.uid && <Btn onClick={() => s.toggleCostume()}>{save.player.costumeVisible ? 'Ẩn' : 'Hiện'}</Btn>}
            </div>
          </div>
        );
      })}
    </Panel>
  );
}

// ------------------------------------------------------------------ Bang hội (cần máy chủ)
export function GuildPanel({ onClose }: { onClose: () => void }) {
  return (
    <Panel title="Hội Quán Bastian" icon="guild" onClose={onClose}>
      <div className="prose">
        <p><b>Bang hội cần máy chủ trực tuyến và chưa được triển khai</b> trong bản offline một người chơi này.</p>
        <p>Trò chơi không giả lập thành viên hay người chơi khác. Lớp dữ liệu và lưu trữ đã được tách riêng để bổ sung backend (tài khoản, đồng bộ, bang hội, PvP) ở Phase 5 — xem ROADMAP.md.</p>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------ Đấu trường
export function ArenaPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const a = arenaState(save);
  return (
    <Panel title="Đấu Trường Thorne" icon="arena" onClose={onClose}>
      <p className="muted small">Đấu Trường luyện tập: đối thủ là đội quái do AI điều khiển — <b>không phải người chơi thật</b> (PvP cần máy chủ, chưa triển khai). Trận đấu diễn ra trong cảnh chiến đấu riêng.</p>
      <p>Điểm hạng luyện tập: <b>{a.rating}</b> · Thắng có thưởng hôm nay: {a.wins}/{ARENA_DAILY_REWARDS}</p>
      <div className="arena-tiers">
        {ARENA_TIERS.map((t) => (
          <div key={t.id} className="arena-tier ornate">
            <h3>{t.name}</h3>
            <p className="small">{t.size} đối thủ · Cấp {Math.max(1, save.player.level + t.levelOffset)}±1</p>
            <p className="small good">Thắng: {fmt(t.goldPerLevel * save.player.level)} vàng · +{t.rep} danh vọng</p>
            <Btn kind="primary" onClick={() => s.startArena(t.id)}>Vào trận</Btn>
          </div>
        ))}
      </div>
    </Panel>
  );
}
