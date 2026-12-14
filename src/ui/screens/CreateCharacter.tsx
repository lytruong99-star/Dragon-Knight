import { useEffect, useMemo, useState } from 'react';
import { DB } from '../../data';
import type { ClassDef } from '../../data/schema';
import { STAT_LABEL } from '../../core/stats';
import { Btn, useGame } from '../common';
import type { HeroLook } from '../../rendering/hero-model';

const CAPES = ['#d9a441', '#b8283a', '#2f6fd0', '#3f9a5a', '#7b6cff', '#f2e6b3', '#2a2a2a', '#e46a2a'];
const ARMORS = ['#ffffff', '#ffe2b0', '#c8d8ff', '#d0ffd8', '#ffd0e0', '#b0b0b0'];
const NAMES = ['Aric', 'Lysa', 'Thane', 'Mira', 'Kael', 'Elowen', 'Bran', 'Sera', 'Hạ Phong', 'Lam Nguyệt', 'Thiên Vũ', 'Bạch Dạ'];

export function CreateCharacter() {
  const s = useGame();
  const slot = (typeof s.ui.panelArg === 'number' ? s.ui.panelArg : 1) as number;
  const [classId, setClassId] = useState<ClassDef['id']>('warrior');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const cls = DB.classes.get(classId);
  const [cape, setCape] = useState(cls.color);
  const [armor, setArmor] = useState('#ffffff');
  const [name, setName] = useState(() => NAMES[Math.floor(Math.random() * NAMES.length)]);
  const [busy, setBusy] = useState(false);
  const look: HeroLook = useMemo(() => ({ modelId: cls.models[gender], classId, loadout: cls.loadout, capeColor: cape, armorColor: armor }), [cls, gender, classId, cape, armor]);

  useEffect(() => { setCape(DB.classes.get(classId).color); }, [classId]);
  useEffect(() => {
    void s.showPreview(look);
  }, [look, s]);

  const sharedFemale = cls.models.female === cls.models.male;
  const trimmed = name.trim();
  const valid = trimmed.length >= 2 && trimmed.length <= 16;

  async function start() {
    if (!valid || busy) return;
    setBusy(true);
    await s.createCharacter({ name: trimmed, classId, gender, appearance: { capeColor: cape, armorColor: armor }, slot });
  }

  return (
    <div className="create-screen">
      <aside className="create-left ornate">
        <h2 className="title-font">Chọn Nghề Nghiệp</h2>
        <div className="class-list">
          {DB.classes.all().map((c) => (
            <button key={c.id} className={`class-card ${c.id === classId ? 'on' : ''}`} onClick={() => setClassId(c.id)} style={{ ['--cc' as string]: c.color }}>
              <b>{c.name}</b><small>{c.nameEn} · {c.role}</small>
            </button>
          ))}
        </div>
        <div className="class-info">
          <h3 style={{ color: cls.color }}>{cls.name}</h3>
          <p>{cls.desc}</p>
          <p className="muted">Vũ khí: {cls.weapon} · Rage tuyệt kỹ: {cls.rageThreshold}</p>
          <div className="skill-chips">
            {[cls.basicSkill, ...cls.skills, cls.ultimate, cls.passive].map((id) => { const sk = DB.skills.get(id); return <span key={id} className={`chip k-${sk.kind}`} title={sk.desc}>{sk.name}</span>; })}
          </div>
          <dl className="stat-mini">
            {(['hp', 'patk', 'matk', 'pdef', 'mdef', 'spd'] as const).map((k) => <div key={k}><dt>{STAT_LABEL[k]}</dt><dd>{cls.baseStats[k]}</dd></div>)}
          </dl>
        </div>
      </aside>
      <aside className="create-right ornate">
        <h2 className="title-font">Ngoại Hình</h2>
        <label className="field">Giới tính
          <div className="seg">
            <button className={gender === 'male' ? 'on' : ''} onClick={() => setGender('male')}>Nam</button>
            <button className={gender === 'female' ? 'on' : ''} onClick={() => setGender('female')}>Nữ</button>
          </div>
        </label>
        {gender === 'female' && sharedFemale && <p className="note">Chưa có model nữ riêng (giấy phép phù hợp) cho nghề này — tạm dùng chung model. Xem ROADMAP.</p>}
        <label className="field">Màu áo choàng
          <div className="swatches">{CAPES.map((c) => <button key={c} className={c === cape ? 'on' : ''} style={{ background: c }} onClick={() => setCape(c)} aria-label={c} />)}</div>
        </label>
        <label className="field">Sắc giáp
          <div className="swatches">{ARMORS.map((c) => <button key={c} className={c === armor ? 'on' : ''} style={{ background: c }} onClick={() => setArmor(c)} aria-label={c} />)}</div>
        </label>
        <label className="field">Tên nhân vật
          <input value={name} maxLength={16} onChange={(e) => setName(e.target.value)} placeholder="2–16 ký tự" />
        </label>
        <p className="muted small">Lưu vào slot {slot}. Có thể xuất/nhập JSON trong Cài đặt.</p>
        <div className="row gap">
          <Btn kind="ghost" onClick={() => { s.closePreview(); void s.toTitle(); }}>Quay lại</Btn>
          <Btn kind="primary" disabled={!valid || busy} onClick={start}>{busy ? 'Đang tạo…' : 'Bắt đầu hành trình'}</Btn>
        </div>
      </aside>
      <div className="create-hint">Kéo để xoay · Chụm/cuộn để phóng to</div>
    </div>
  );
}
