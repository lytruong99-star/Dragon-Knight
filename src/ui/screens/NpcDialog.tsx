import { DB } from '../../data';
import { npcQuests, objectiveProgress } from '../../quests/quests';
import { Btn, Portrait, useGame } from '../common';
import { SERVICE_LABEL } from '../../game/session';
import { useState } from 'react';

export function NpcDialog() {
  const s = useGame();
  const save = s.save!;
  const npc = DB.npcs.get(s.ui.dialog!.npcId);
  const quests = npcQuests(save, npc.id);
  const [open, setOpen] = useState<string | null>(null);
  const service = s.npcService(npc.id);
  const q = open ? DB.quests.get(open) : null;
  const act = q ? save.quests.active.find((a) => a.id === q.id) : null;
  const st = q ? quests.find((x) => x.q.id === q.id)?.st : null;
  return (
    <div className="dialog-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) s.closeDialog(); }}>
      <div className="dialog ornate">
        <div className="dlg-portrait"><Portrait thumbKey={`npc:${npc.id}`} size={120} /></div>
        <div className="dlg-body">
          <h3>{npc.name} <small>— {npc.title}</small></h3>
          {!q ? (
            <>
              <p className="dlg-line">“{npc.greeting}”</p>
              <div className="dlg-options">
                {quests.map(({ q: qq, st: s2 }) => (
                  <button key={qq.id} className={`dlg-opt q-${s2}`} onClick={() => setOpen(qq.id)}>
                    <i>{s2 === 'available' ? '!' : s2 === 'ready' ? '?' : '…'}</i> {qq.type === 'main' ? '【Chính】' : qq.type === 'daily' ? '【Ngày】' : '【Phụ】'} {qq.name}
                    {qq.levelReq > save.player.level && <em> (cần cấp {qq.levelReq})</em>}
                  </button>
                ))}
                {service && <button className="dlg-opt svc" onClick={() => s.openService(npc.id)}>➤ {SERVICE_LABEL[service]}</button>}
                <button className="dlg-opt bye" onClick={() => s.closeDialog()}>Tạm biệt</button>
              </div>
            </>
          ) : (
            <>
              <h4 className="title-font">{q.name}</h4>
              {st === 'available' && q.dialog.start.map((l, i) => <p key={i} className="dlg-line">“{l}”</p>)}
              {st === 'active' && <p className="dlg-line">“{q.dialog.progress}”</p>}
              {st === 'ready' && <p className="dlg-line">“{q.dialog.complete[0] ?? 'Làm tốt lắm!'}”</p>}
              <p className="muted">{q.desc}</p>
              <ul className="objs">
                {q.objectives.map((o, i) => {
                  const p = act ? objectiveProgress(save, q, act.progress)[i] : 0;
                  return <li key={i} className={p >= o.count ? 'ok' : ''}>{o.label} {act ? `(${p}/${o.count})` : `×${o.count}`}</li>;
                })}
              </ul>
              <div className="qrewards muted">Thưởng: {q.rewards.exp} EXP · {q.rewards.gold} vàng{q.rewards.items.length ? ` · ${q.rewards.items.length} vật phẩm` : ''}{q.rewards.pet ? ` · Pet ${DB.species.get(q.rewards.pet).name}` : ''}{q.rewards.title ? ` · Danh hiệu «${q.rewards.title}»` : ''}</div>
              <div className="row gap">
                <Btn kind="ghost" onClick={() => setOpen(null)}>Quay lại</Btn>
                {st === 'available' && <Btn kind="primary" disabled={q.levelReq > save.player.level} onClick={() => { s.acceptQuest(q.id); setOpen(null); }}>Nhận nhiệm vụ</Btn>}
                {st === 'ready' && q.turnIn === npc.id && <Btn kind="primary" onClick={() => s.turnInQuest(q.id)}>Trả nhiệm vụ</Btn>}
                {st === 'active' && <Btn onClick={() => { s.closeDialog(); s.autoPath(q.id); }}>Tự tìm đường</Btn>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
