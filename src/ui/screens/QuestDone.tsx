import { DB } from '../../data';
import { Btn, fmt, ItemSlot, useGame } from '../common';

export function QuestDone() {
  const s = useGame();
  const d = s.ui.questDone!;
  const q = DB.quests.get(d.questId);
  const r = d.result;
  return (
    <div className="modal-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) s.closeQuestDone(); }}>
      <div className="modal ornate quest-done">
        <small className="muted">Hoàn thành nhiệm vụ</small>
        <h2 className="title-font">{q.name}</h2>
        {q.dialog.complete.map((line, i) => <p key={i} className="dlg-line">“{line}”</p>)}
        <div className="rewards">
          {r.exp > 0 && <div className="rw"><b>EXP</b><span>+{fmt(r.exp)}</span></div>}
          {r.gold > 0 && <div className="rw"><b>Vàng</b><span>+{fmt(r.gold)}</span></div>}
        </div>
        {r.items.length > 0 && <div className="row gap wrap center">{r.items.map((it) => <div key={it.itemId} className="loot-item"><ItemSlot itemId={it.itemId} qty={it.qty} small /><span>{DB.items.get(it.itemId).name}</span></div>)}</div>}
        {r.pet && <p className="good">Nhận pet: {DB.species.get(r.pet.speciesId).name}! Mở Đội hình để cho pet ra trận.</p>}
        {r.title && <p className="good">Danh hiệu mới: «{r.title}»</p>}
        {r.levelsGained > 0 && <div className="levelup">LÊN CẤP! Cấp {s.save!.player.level}</div>}
        <Btn kind="primary" onClick={() => s.closeQuestDone()}>Nhận thưởng</Btn>
      </div>
    </div>
  );
}
