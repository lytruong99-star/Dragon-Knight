import { useEffect, useMemo, useState } from 'react';
import { DB } from '../../data';
import { PROGRESSION, QUALITY_INFO, RACE_INFO } from '../../data/config';
import { STAT_LABEL, type StatKey } from '../../core/stats';
import { APT_KEYS, aptitudeScore, petDisplayName, petSkillUpgradeCost, petStats, speciesStats } from '../../pets/pets';
import { canChallenge, entry, summonCheck, albumCompletion } from '../../album/album';
import { HERO, rearrange, unlockedFormations, validateFormation, formationMul } from '../../formation/formation';
import { petSlotsForLevel } from '../../progression/leveling';
import { countItem } from '../../inventory/inventory';
import * as A from '../../game/actions';
import { Bar, Btn, Confirm, Empty, fmt, fmtTime, ItemDetail, ItemSlot, Panel, Portrait, QualityTag, RaceTag, Stars, StatGrid, Tabs, useGame, useNow, statText } from '../common';

// ------------------------------------------------------------------ Pet
export function PetsPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const [sel, setSel] = useState<string | null>(save.pets[0]?.uid ?? null);
  const [rename, setRename] = useState<string | null>(null);
  const [release, setRelease] = useState(false);
  const [seal, setSeal] = useState(false);
  const [sigilPick, setSigilPick] = useState(false);
  const pet = save.pets.find((p) => p.uid === sel);
  const sp = pet ? DB.species.get(pet.speciesId) : null;
  const inTeam = (uid: string) => save.formation.slots.includes(uid);
  return (
    <Panel title={`Pet (${save.pets.length}/${A.PET_CAPACITY})`} icon="pets" onClose={onClose} wide>
      {!save.pets.length ? <Empty>Chưa có pet. Hoàn thành nhiệm vụ đầu tiên của Aldric hoặc triệu hồi tại Album.</Empty> : (
        <div className="split">
          <div className="pet-list">
            {save.pets.map((p) => {
              const d = DB.species.get(p.speciesId);
              return (
                <button key={p.uid} className={`pet-row ${sel === p.uid ? 'sel' : ''}`} onClick={() => { setSel(p.uid); setSigilPick(false); }}>
                  <Portrait thumbKey={`species:${p.speciesId}`} size={48} />
                  <span><b style={{ color: QUALITY_INFO[d.quality].color }}>{petDisplayName(p)}</b><small>Cấp {p.level} · {RACE_INFO[d.race].name}</small></span>
                  {inTeam(p.uid) && <i className="tag-team">Ra trận</i>}
                  {p.training && <i className="tag-train">Huấn luyện</i>}
                </button>
              );
            })}
          </div>
          {pet && sp && (
            <div className="pet-detail">
              <div className="pd-head">
                <Portrait thumbKey={`species:${pet.speciesId}`} size={120} />
                <div>
                  {rename === null ? <h3 style={{ color: QUALITY_INFO[sp.quality].color }}>{petDisplayName(pet)} <button className="link" onClick={() => setRename(pet.nickname ?? '')}>✎</button></h3> : (
                    <div className="row gap"><input value={rename} maxLength={16} onChange={(e) => setRename(e.target.value)} /><Btn small onClick={() => { s.act(() => A.renamePet(save, pet.uid, rename)); setRename(null); }}>Lưu</Btn></div>
                  )}
                  <div className="row gap wrap"><QualityTag q={sp.quality} /><RaceTag race={sp.race} /><span className="muted">{sp.role}</span></div>
                  <Bar kind="exp" value={pet.exp} max={PROGRESSION.petExpToNext(pet.level)} label={`Cấp ${pet.level} · EXP ${fmt(pet.exp)}/${fmt(PROGRESSION.petExpToNext(pet.level))}`} />
                  <p className="muted small">Giới hạn cấp pet = cấp nhân vật + 5 ({Math.min(60, save.player.level + 5)}). Tư chất <Stars n={Math.round((aptitudeScore(pet) - 75) / 10)} /> {aptitudeScore(pet)} · Trưởng thành ×{pet.growth}</p>
                  {sp.placeholderModel && <p className="note">Model tạm thời — chưa có model riêng có giấy phép phù hợp.</p>}
                </div>
              </div>
              <div className="cols2">
                <div>
                  <h4>Chỉ số</h4>
                  <StatGrid stats={petStats(pet, save.inventory)} keys={['hp', 'patk', 'matk', 'pdef', 'mdef', 'spd', 'crit', 'dodge', 'block']} />
                  <h4>Tư chất</h4>
                  <div className="apt">
                    {APT_KEYS.map((k) => <div key={k}><span>{STAT_LABEL[k as StatKey]}</span><Bar kind="time" value={pet.aptitude[k] - 0.75} max={0.5} label={pet.aptitude[k].toFixed(2)} /></div>)}
                  </div>
                </div>
                <div>
                  <h4>Kỹ năng</h4>
                  {[sp.basicSkill, ...Object.keys(pet.skillLevels)].map((id) => {
                    const sk = DB.skills.get(id);
                    const lv = pet.skillLevels[id];
                    return (
                      <div key={id} className={`skill-row k-${sk.kind}`}>
                        <div><b>{sk.name}</b>{lv != null && <span className="lvl">Cấp {lv}</span>}<p className="small muted">{sk.desc}</p></div>
                        {lv != null && <Btn small disabled={lv >= Math.min(sk.maxLevel, pet.level)} onClick={() => s.act(() => A.upgradePetSkill(save, pet.uid, id), `${sk.name} lên cấp ${lv + 1}`, 'levelup')}>↑ {fmt(petSkillUpgradeCost(lv).gold)}v</Btn>}
                      </div>
                    );
                  })}
                  {sp.passives.length > 0 && <p className="small muted">Nội tại: {sp.passives.map((x) => x.desc ?? x.type).join(' · ')}</p>}
                  <h4>Ấn Thú</h4>
                  {pet.sigil ? (() => { const it = save.inventory.find((i) => i.uid === pet.sigil); return it ? <div className="row gap"><ItemSlot inst={it} small /><span>{DB.items.get(it.itemId).name}</span><Btn small kind="ghost" onClick={() => s.act(() => A.equipSigil(save, pet.uid, null))}>Gỡ</Btn></div> : null; })() : (
                    <Btn small onClick={() => setSigilPick(!sigilPick)}>Gắn Ấn Thú</Btn>
                  )}
                  {sigilPick && (
                    <div className="pick-list">
                      {save.inventory.filter((i) => DB.items.get(i.itemId).type === 'sigil').map((i) => (
                        <button key={i.uid} className="pick-row" onClick={() => { s.act(() => A.equipSigil(save, pet.uid, i.uid), 'Đã gắn Ấn Thú'); setSigilPick(false); }}>
                          <ItemSlot inst={i} small /> {DB.items.get(i.itemId).name} {save.pets.some((p) => p.sigil === i.uid) ? '(đang gắn pet khác)' : ''}
                        </button>
                      ))}
                      {!save.inventory.some((i) => DB.items.get(i.itemId).type === 'sigil') && <Empty>Không có Ấn Thú — mua tại Cửa Hàng.</Empty>}
                    </div>
                  )}
                </div>
              </div>
              <div className="row gap">
                <Btn onClick={() => s.openPanel('formation')}>Đội hình…</Btn>
                <Btn onClick={() => setSeal(true)} disabled={inTeam(pet.uid) || !A.SEAL_SIGIL_BY_RACE[sp.race] || !!sp.isBoss}>Phong ấn ({fmt(A.sealCost(pet.level))}v)</Btn>
                <Btn kind="danger" onClick={() => setRelease(true)} disabled={inTeam(pet.uid)}>Phóng thích</Btn>
              </div>
              {sp.lore && <p className="lore">{sp.lore}</p>}
            </div>
          )}
        </div>
      )}
      {seal && pet && (
        <Confirm
          text={`Phong ấn ${petDisplayName(pet)} thành «${DB.items.get(A.SEAL_SIGIL_BY_RACE[DB.species.get(pet.speciesId).race] ?? 'sigil_wolf').name}»? Pet sẽ biến mất (tốn ${fmt(A.sealCost(pet.level))} vàng).`}
          yes="Phong ấn"
          onNo={() => setSeal(false)}
          onYes={() => {
            const r = A.sealPet(save, pet.uid, s.rng);
            if (typeof r === 'string') s.toast(r, 'bad');
            else { s.toast(`Nhận ${DB.items.get(r.itemId).name}`, 'good'); s.afterChange(); setSel(save.pets[0]?.uid ?? null); }
            setSeal(false);
          }}
        />
      )}
      {release && pet && <Confirm text={`Phóng thích ${petDisplayName(pet)}? Không thể hoàn tác.`} yes="Phóng thích" onNo={() => setRelease(false)} onYes={() => { s.act(() => A.releasePet(save, pet.uid)); setRelease(false); setSel(save.pets[0]?.uid ?? null); }} />}
    </Panel>
  );
}

// ------------------------------------------------------------------ Album
const STAGE_LABEL: Record<string, string> = { unknown: 'Chưa gặp', seen: 'Đã gặp', defeated: 'Đã đánh bại', summonable: 'Có thể triệu hồi', summoning: 'Đang triệu hồi', ready: 'Sẵn sàng nhận' };

export function AlbumPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const now = useNow(500);
  const zones = DB.zones.all().filter((z) => z.type === 'COMBAT');
  const [zoneId, setZoneId] = useState(save.world.zoneId !== 'thanh_gio_bac' ? save.world.zoneId : 'binh_nguyen_orc');
  const list = DB.species.all().filter((sp) => sp.zone === zoneId);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { setSel(list[0]?.id ?? null); }, [zoneId]);
  const sp = sel ? DB.species.find(sel) : undefined;
  const comp = albumCompletion(save);
  return (
    <Panel title={`Album Quái Vật · ${comp.unlocked}/${comp.total}`} icon="album" onClose={onClose} wide>
      <Tabs value={zoneId} onChange={setZoneId} tabs={zones.map((z) => ({ id: z.id, label: z.name }))} />
      <div className="split">
        <div className="album-grid">
          {list.map((x) => {
            const st = s.albumStage(x.id);
            const known = st !== 'unknown';
            return (
              <button key={x.id} className={`album-card st-${st} ${sel === x.id ? 'sel' : ''}`} onClick={() => setSel(x.id)}>
                {known ? <Portrait thumbKey={`species:${x.id}`} size={72} /> : <span className="silhouette">?</span>}
                <b style={{ color: known ? QUALITY_INFO[x.quality].color : undefined }}>{known ? x.name : '???'}</b>
                <small>{STAGE_LABEL[st]}</small>
                {x.isBoss && <i className="boss-tag">BOSS</i>}
              </button>
            );
          })}
          {!DB.zones.get(zoneId).implemented && <p className="note full">Khu vực này đang được xây dựng (Phase 3) — quái vật đã có dữ liệu nhưng chưa xuất hiện trong thế giới.</p>}
        </div>
        <div className="detail-col">
          {sp ? <AlbumDetail id={sp.id} now={now} /> : <Empty>Chọn một mục.</Empty>}
        </div>
      </div>
    </Panel>
  );
}

function AlbumDetail({ id, now }: { id: string; now: number }) {
  const s = useGame();
  const save = s.save!;
  const sp = DB.species.get(id);
  const st = s.albumStage(id);
  const e = entry(save, id);
  const known = st !== 'unknown';
  const steps = ['Gặp', 'Đánh bại', 'Khiêu chiến', 'Triệu hồi', 'Nhận pet'];
  const stepIdx = { unknown: -1, seen: 0, defeated: 1, summonable: 2, summoning: 3, ready: 3 }[st];
  const chErr = canChallenge(save, id);
  const sumErr = summonCheck(save, id);
  const charm = save.inventory.find((i) => i.itemId === 'con_summon_charm');
  if (!known) return <Empty>Chưa gặp loài này. Hãy khám phá {DB.zones.find(sp.zone)?.name ?? 'thế giới'}.</Empty>;
  return (
    <div className="album-detail">
      <div className="pd-head">
        <Portrait thumbKey={`species:${id}`} size={110} />
        <div>
          <h3 style={{ color: QUALITY_INFO[sp.quality].color }}>{sp.name}</h3>
          <div className="row gap wrap"><QualityTag q={sp.quality} /><RaceTag race={sp.race} /><span className="muted">{sp.role}</span></div>
          <p className="small">{sp.desc}</p>
          {sp.placeholderModel && <p className="note">Model tạm thời (chưa có model riêng hợp lệ).</p>}
        </div>
      </div>
      <ol className="stepper">{steps.map((t, i) => <li key={t} className={i <= stepIdx ? 'done' : i === stepIdx + 1 ? 'next' : ''}>{t}</li>)}</ol>
      {e.defeated > 0 ? (
        <>
          <p className="muted small">Đã đánh bại {e.defeated} lần · Triệu hồi {e.summons} lần · Cấp khiêu chiến {sp.challengeLevel}</p>
          <StatGrid stats={speciesStats(sp, sp.challengeLevel)} keys={['hp', 'patk', 'matk', 'pdef', 'mdef', 'spd']} />
          <div className="skill-chips">{[sp.basicSkill, ...sp.skills, ...(sp.ultimate ? [sp.ultimate] : [])].map((k) => { const sk = DB.skills.get(k); return <span key={k} className={`chip k-${sk.kind}`} title={sk.desc}>{sk.name}</span>; })}</div>
          {sp.drops.length > 0 && <p className="small muted">Rơi: {sp.drops.map((d) => `${DB.items.get(d.itemId).name} (${Math.round(d.chance)}%)`).join(', ')}</p>}
          {sp.lore && <p className="lore">{sp.lore}</p>}
        </>
      ) : <p className="muted">Đánh bại {sp.name} một lần để mở thông tin chi tiết.</p>}
      {!sp.capturable && <p className="note">Loài này không thể khế ước.</p>}
      {sp.capturable && (st === 'defeated') && (
        <div className="row gap"><Btn kind="primary" disabled={!!chErr} onClick={() => s.challenge(id)}>Khiêu chiến (Lv {sp.challengeLevel})</Btn>{chErr && <span className="muted small">{chErr}</span>}</div>
      )}
      {st === 'summonable' && (
        <div className="summon-box">
          <p>Chi phí: <b>{fmt(sp.summonCost.gold)} vàng</b>{sp.summonCost.items.map((it) => <span key={it.itemId}> · {DB.items.get(it.itemId).name} {countItem(save.inventory, it.itemId)}/{it.qty}</span>)} · Thời gian {fmtTime((save.settings.devFastTimers ? 3 : sp.summonTimeSec) * 1000)}</p>
          <Btn kind="primary" disabled={!!sumErr} onClick={() => s.summon(id)}>Bắt đầu triệu hồi</Btn>{sumErr && <span className="muted small"> {sumErr}</span>}
        </div>
      )}
      {st === 'summoning' && e.summoning && (
        <div className="summon-box">
          <Bar kind="time" value={now - e.summoning.startedAt} max={e.summoning.endsAt - e.summoning.startedAt} label={`Còn ${fmtTime(e.summoning.endsAt - now)}`} />
          {charm && <Btn small onClick={() => { const r = A.consumeItem(save, charm.uid, { speciesId: id }, Date.now()); if (typeof r === 'string') s.toast(r, 'bad'); else { s.toast(r.message, 'good'); s.afterChange(); } }}>Dùng Bùa Triệu Hồi Tốc ({charm.qty})</Btn>}
        </div>
      )}
      {st === 'ready' && <Btn kind="primary" onClick={() => s.claimPet(id)}>Nhận pet!</Btn>}
      {e.summons > 0 && st !== 'summoning' && st !== 'ready' && <p className="muted small">Có thể khiêu chiến/triệu hồi lại để có bản tư chất khác.</p>}
    </div>
  );
}

// ------------------------------------------------------------------ Đội hình
export function FormationPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const [fid, setFid] = useState(save.formation.id);
  const [slots, setSlots] = useState<(string | null)[]>(() => [...save.formation.slots]);
  const [selUnit, setSelUnit] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ uid: string; x: number; y: number } | null>(null);
  const def = DB.formations.get(fid);
  const unlocked = unlockedFormations(save.player.level).map((f) => f.id);
  const maxPets = petSlotsForLevel(save.player.level);
  const errs = useMemo(() => validateFormation(save, fid, slots), [save, fid, slots]);
  const dirty = fid !== save.formation.id || slots.some((v, i) => v !== save.formation.slots[i]);
  const lvl = save.formation.levels[fid] ?? 1;

  const label = (uid: string) => uid === HERO ? save.player.name : petDisplayName(save.pets.find((p) => p.uid === uid)!);
  const thumb = (uid: string) => uid === HERO ? `hero:${save.player.classId}:${save.player.gender}` : `species:${save.pets.find((p) => p.uid === uid)?.speciesId}`;
  const place = (uid: string, slot: number) => {
    if (!def.slots.includes(slot)) { s.toast('Ô này không thuộc đội hình', 'bad'); return; }
    const next = [...slots];
    const from = next.indexOf(uid);
    const occupant = next[slot];
    if (from < 0 && uid !== HERO && occupant !== uid && next.filter((v) => v && v !== HERO).length - (occupant && occupant !== HERO ? 1 : 0) >= maxPets) { s.toast(`Cấp ${save.player.level} chỉ cho ${maxPets} pet ra trận`, 'bad'); return; }
    if (from >= 0) next[from] = occupant ?? null;
    else if (occupant === HERO) { s.toast('Không thể thay thế anh hùng — hãy di chuyển anh hùng trước', 'bad'); return; }
    next[slot] = uid;
    setSlots(next);
    setSelUnit(null);
  };
  const removeUnit = (uid: string) => {
    if (uid === HERO) { s.toast('Anh hùng luôn phải ra trận', 'bad'); return; }
    setSlots(slots.map((v) => (v === uid ? null : v)));
    setSelUnit(null);
  };

  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY });
    const up = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]') as HTMLElement | null;
      const moved = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 10;
      if (el && moved) place(drag.uid, Number(el.dataset.slot));
      else if (!moved) setSelUnit((u) => (u === drag.uid ? null : drag.uid));
      else if (el === null && document.elementFromPoint(e.clientX, e.clientY)?.closest('.roster')) removeUnit(drag.uid);
      setDrag(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  });
  const startDrag = (uid: string, e: React.PointerEvent) => { e.preventDefault(); dragStart = { x: e.clientX, y: e.clientY }; setDrag({ uid, x: e.clientX, y: e.clientY }); };

  const bonusText = Object.entries(def.bonus).map(([k, v]) => statText(k as StatKey, Math.round((v as number) * formationMul(def, lvl) * 10) / 10).replace('+', '+') + '%').join(', ');
  const coreText = Object.entries(def.coreBonus).map(([k, v]) => statText(k as StatKey, Math.round((v as number) * formationMul(def, lvl) * 10) / 10) + '%').join(', ');
  const roster = [HERO, ...save.pets.filter((p) => !p.training).map((p) => p.uid)];

  return (
    <Panel title="Đội Hình" icon="formation" onClose={onClose} wide>
      <div className="form-types">
        {DB.formations.all().map((f) => (
          <button key={f.id} className={`chip ${f.id === fid ? 'on' : ''}`} disabled={!unlocked.includes(f.id)} onClick={() => { setFid(f.id); setSlots(rearrange(save, f.id, slots)); }}>
            {f.name}{!unlocked.includes(f.id) && ` (Cấp ${f.unlockLevel})`}
          </button>
        ))}
      </div>
      <div className="split">
        <div className="form-board">
          <p className="small muted">{def.desc} Thưởng toàn đội: {bonusText}. Trận nhãn ★: {coreText}.</p>
          <div className="board-wrap">
            <div className="board-labels"><span>Hậu tuyến</span><span>Trung tuyến</span><span>Tiền tuyến</span></div>
            <div className="board">
              {[0, 1, 2].map((lane) => [2, 1, 0].map((depth) => {
                const slot = lane * 3 + depth;
                const uid = slots[slot];
                const allowed = def.slots.includes(slot);
                return (
                  <div key={slot} data-slot={slot} className={`cell ${allowed ? 'ok' : 'no'} ${slot === def.coreSlot ? 'core' : ''} ${selUnit && allowed ? 'target' : ''}`}
                    onClick={() => { if (selUnit) place(selUnit, slot); }}>
                    {slot === def.coreSlot && <i className="core-star">★</i>}
                    {uid && (
                      <div className={`unit ${uid === HERO ? 'hero' : ''} ${selUnit === uid ? 'sel' : ''}`} onPointerDown={(e) => startDrag(uid, e)}>
                        <Portrait thumbKey={thumb(uid)} size={58} />
                        <small>{label(uid)}</small>
                      </div>
                    )}
                  </div>
                );
              }))}
            </div>
            <div className="enemy-arrow">ĐỊCH ➜</div>
          </div>
          {errs.length > 0 && <p className="warn small">{errs[0]}</p>}
        </div>
        <div className="detail-col">
          <h4>Đơn vị ({slots.filter((v) => v && v !== HERO).length}/{maxPets} pet)</h4>
          <div className="roster">
            {roster.map((uid) => {
              const placed = slots.includes(uid);
              const p = save.pets.find((x) => x.uid === uid);
              return (
                <div key={uid} className={`roster-unit ${placed ? 'placed' : ''} ${selUnit === uid ? 'sel' : ''}`} onPointerDown={(e) => startDrag(uid, e)}>
                  <Portrait thumbKey={thumb(uid)} size={44} />
                  <span><b>{label(uid)}</b><small>{uid === HERO ? `Anh hùng · Cấp ${save.player.level}` : `Cấp ${p!.level} · ${DB.species.get(p!.speciesId).role}`}</small></span>
                  {placed && uid !== HERO && <button className="link" onPointerDown={(e) => e.stopPropagation()} onClick={() => removeUnit(uid)}>Rút</button>}
                </div>
              );
            })}
          </div>
          <p className="small muted">Kéo thả vào ô, hoặc chạm đơn vị rồi chạm ô. Hàng gần địch (tiền tuyến) chịu đòn trước.</p>
          <div className="row gap wrap">
            <Btn onClick={() => { s.autoFormation(fid); setSlots([...s.save!.formation.slots]); setFid(s.save!.formation.id); }}>Tự sắp xếp</Btn>
            <Btn kind="ghost" onClick={() => { setFid(save.formation.id); setSlots([...save.formation.slots]); }} disabled={!dirty}>Hoàn tác</Btn>
            <Btn kind="primary" disabled={!!errs.length || !dirty} onClick={() => s.setFormation(fid, slots)}>Lưu đội hình</Btn>
          </div>
        </div>
      </div>
      {drag && <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}><Portrait thumbKey={thumb(drag.uid)} size={56} /></div>}
    </Panel>
  );
}
let dragStart = { x: 0, y: 0 };

export { ItemDetail };
