import { useEffect, useRef, useState } from 'react';
import { DB } from '../../data';
import type { SkillDef } from '../../data/schema';
import { useGame } from '../common';
import { UiIcon } from '../icons';

const KIND_TITLE: Record<string, string> = { wild: 'Giao chiến', boss: 'Trận Boss', challenge: 'Khiêu Chiến Album', arena: 'Đấu Trường luyện tập (AI)' };

export function BattleHud() {
  const s = useGame();
  const b = s.ui.battle!;
  const bv = s.battleView;
  const save = s.save!;
  const [logOpen, setLogOpen] = useState(true);
  const [pick, setPick] = useState<SkillDef | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const [banner, setBanner] = useState<typeof b.banner>(null);
  const [ult, setUlt] = useState<typeof b.ult>(null);

  // Log bị cắt còn 80 dòng nên độ dài ngừng thay đổi → theo dõi id dòng cuối. Chỉ tự cuộn khi người chơi
  // đang ở cuối danh sách (cho phép kéo lên đọc lại mà không bị giật xuống).
  const logStick = useRef(true);
  const lastLogId = b.log.length ? b.log[b.log.length - 1].id : -1;
  useEffect(() => { if (logStick.current) logRef.current?.scrollTo({ top: 1e6 }); }, [lastLogId, logOpen]);
  useEffect(() => {
    if (!b.banner) return;
    setBanner(b.banner);
    const t = setTimeout(() => setBanner(null), 1300 / Math.max(1, save.settings.battleSpeed * 0.7));
    return () => clearTimeout(t);
  }, [b.banner?.id]);
  useEffect(() => {
    if (!b.ult) return;
    setUlt(b.ult);
    const t = setTimeout(() => setUlt(null), 1500 / Math.max(1, save.settings.battleSpeed * 0.6));
    return () => clearTimeout(t);
  }, [b.ult?.id]);
  useEffect(() => setPick(null), [b.decision]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === '1') s.setBattleSpeed(1);
      if (e.key === '2') s.setBattleSpeed(2);
      if (e.key === '4') s.setBattleSpeed(4);
      if (e.key.toUpperCase() === 'A') s.toggleAuto();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s]);

  if (!bv) return null;
  const battle = bv.battle;
  const title = b.ctx.kind === 'boss' && b.ctx.speciesId ? `Boss: ${DB.species.get(b.ctx.speciesId).name}` : b.ctx.kind === 'challenge' && b.ctx.speciesId ? `Khiêu chiến: ${DB.species.get(b.ctx.speciesId).name}` : KIND_TITLE[b.ctx.kind];
  const actor = b.decision ? battle.get(b.decision) : null;
  const skills = actor ? battle.availableSkills(actor) : [];
  const allSkills = actor ? [DB.skills.get(actor.basicSkill), ...actor.skills.map((r) => DB.skills.get(r.id)).filter((x) => x.kind === 'active'), ...(actor.ultimate ? [DB.skills.get(actor.ultimate.id)] : [])] : [];
  const enemies = battle.alive('B');
  const teamA = battle.units.filter((u) => u.side === 'A' && !u.summoned);

  const choose = (sk: SkillDef) => {
    const needTarget = sk.target === 'enemy' && sk.pattern !== 'all' && enemies.length > 1;
    if (needTarget) setPick(sk);
    else s.chooseManual(sk.id);
  };

  return (
    <div className="bhud">
      <div className="bhud-top">
        <div className="bhud-title"><b>{title}</b><span>Hiệp {Math.max(1, battle.round)}/{battle.maxRounds}</span></div>
      </div>

      {/* Đội ta: chân dung + rage */}
      <div className="bhud-team">
        {teamA.map((u) => (
          <div key={u.uid} className={`bt-unit ${u.alive ? '' : 'dead'} ${b.decision === u.uid ? 'acting' : ''}`}>
            <b>{u.name}</b>
            <div className="bar bar-hp thin"><i style={{ width: `${(u.hp / u.maxHp) * 100}%` }} /></div>
            <div className="bar bar-rage thin"><i style={{ width: `${Math.min(100, (u.rage / u.rageThreshold) * 100)}%` }} /></div>
          </div>
        ))}
      </div>

      <div className="bhud-ctrl">
        <button className="ctrl-btn" onClick={() => s.setBattleSpeed(save.settings.battleSpeed === 1 ? 2 : save.settings.battleSpeed === 2 ? 4 : 1)} title="Tốc độ (1/2/4)">
          <b>×{save.settings.battleSpeed}</b><span>Tốc độ</span>
        </button>
        <button className={`ctrl-btn ${save.settings.autoBattle ? 'on' : ''}`} onClick={() => s.toggleAuto()} title="Tự động / Thủ công (A)">
          <UiIcon name="auto" size={22} /><span>{save.settings.autoBattle ? 'Tự động' : 'Thủ công'}</span>
        </button>
        <button className="ctrl-btn" onClick={() => s.skipBattle()} title="Bỏ qua hoạt cảnh — tính kết quả ngay">
          <UiIcon name="skip" size={22} /><span>Bỏ qua</span>
        </button>
        <button className={`ctrl-btn ${logOpen ? 'on' : ''}`} onClick={() => { logStick.current = true; setLogOpen(!logOpen); }}>
          <UiIcon name="quests" size={22} /><span>Nhật ký</span>
        </button>
        <button className="ctrl-btn" onClick={() => bv.cam.reset()}>
          <UiIcon name="camera" size={22} /><span>Camera</span>
        </button>
      </div>

      {logOpen && (
        <div className="blog" ref={logRef} onScroll={(e) => { const el = e.currentTarget; logStick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}>
          {b.log.map((l) => <div key={l.id} className={`bl ${l.cls ?? ''}`}>{l.text}</div>)}
        </div>
      )}

      {banner && <div key={banner.id} className={`bbanner ${banner.cls ?? ''}`}>{banner.text}</div>}
      {ult && (
        <div key={ult.id} className={`ult-splash side-${ult.side}`}>
          <div className="ult-band">
            <small>TUYỆT KỸ</small>
            <b>{ult.skill}</b>
            <span>{ult.unit}</span>
          </div>
        </div>
      )}

      {actor && !save.settings.autoBattle && (
        <div className="manual-pick ornate">
          <div className="mp-head">Lượt của <b>{actor.name}</b> — chọn kỹ năng{pick ? ` · chọn mục tiêu cho «${pick.name}»` : ''}</div>
          {!pick ? (
            <div className="mp-skills">
              {allSkills.map((sk) => {
                const ok = skills.some((x) => x.id === sk.id);
                const cd = actor.cooldowns[sk.id] ?? sk.initialCooldown;
                return (
                  <button key={sk.id} className={`mp-skill k-${sk.kind}`} disabled={!ok} onClick={() => choose(sk)} title={sk.desc}>
                    <b>{sk.name}</b>
                    <small>{sk.kind === 'ultimate' ? `Rage ${Math.floor(actor.rage)}/${actor.rageThreshold}` : sk.kind === 'basic' ? 'Đánh thường' : ok ? patternLabel(sk) : `Hồi chiêu ${cd}`}</small>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mp-skills">
              {enemies.map((e) => (
                <button key={e.uid} className="mp-skill target" onClick={() => s.chooseManual(pick.id, e.uid)}>
                  <b>{e.name}</b><small>HP {Math.round((e.hp / e.maxHp) * 100)}% · {['Tiền', 'Trung', 'Hậu'][e.slot % 3]} tuyến</small>
                </button>
              ))}
              <button className="mp-skill ghost" onClick={() => setPick(null)}><b>← Quay lại</b></button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function patternLabel(sk: SkillDef) {
  return ({ single: 'Đơn mục tiêu', row: 'Cả hàng ngang', column: 'Cả hàng dọc', area: 'Vùng 3×3', all: 'Toàn bộ' } as Record<string, string>)[sk.pattern] ?? sk.pattern;
}
