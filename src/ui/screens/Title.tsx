import { useRef, useState } from 'react';
import { DB } from '../../data';
import { Btn, Confirm, fmtTime, PasteJson, useGame } from '../common';
import { SLOT_COUNT } from '../../persistence/save';
import { Credits } from './Credits';

export function TitleScreen() {
  const s = useGame();
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [credits, setCredits] = useState(false);
  const importSlot = useRef(1);
  const fileRef = useRef<HTMLInputElement>(null);
  const [paste, setPaste] = useState(false);
  const firstFree = s.slots.findIndex((x) => !x) + 1;
  return (
    <div className="title-screen">
      <div className="title-bg" />
      <div className="title-center">
        <div className="logo-wrap">
          <div className="logo-sub">Tamer Saga Reimagined · Fan-made spiritual successor</div>
          <h1 className="logo">Tàn Lửa <span>Long Vực</span></h1>
          <div className="logo-tag">Nhập vai chiến thuật theo lượt · Thuần thú · Long Ấn</div>
        </div>
        <div className="slots">
          {Array.from({ length: SLOT_COUNT }, (_, i) => {
            const m = s.slots[i];
            const slot = i + 1;
            return (
              <div key={slot} className={`slot-card ornate ${m ? '' : 'empty'}`}>
                <div className="slot-no">Slot {slot}</div>
                {m ? (
                  <>
                    <h3>{m.name}</h3>
                    <p>{DB.classes.find(m.classId)?.name} · Cấp {m.level}</p>
                    <p className="muted">{DB.zones.find(m.zoneId)?.name} · {fmtTime(m.playTimeSec * 1000)}</p>
                    <p className="muted small">Lưu lúc {new Date(m.savedAt).toLocaleString('vi-VN')}</p>
                    <div className="row gap">
                      <Btn kind="primary" onClick={() => void s.loadSlot(slot)}>Tiếp tục</Btn>
                      <Btn kind="ghost" small onClick={() => setConfirmDel(slot)}>Xoá</Btn>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="muted">Trống</h3>
                    <div className="row gap col">
                      <Btn onClick={() => { s.ui.panelArg = slot; s.openCreate(); }}>Tạo nhân vật</Btn>
                      <Btn kind="ghost" small onClick={() => void s.restoreSlot(slot)}>Khôi phục bản sao lưu</Btn>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
        <div className="row gap center">
          {firstFree > 0 && <Btn kind="primary" onClick={() => { s.ui.panelArg = firstFree; s.openCreate(); }}>Hành Trình Mới</Btn>}
          <Btn kind="ghost" onClick={() => { importSlot.current = firstFree > 0 ? firstFree : 1; fileRef.current?.click(); }}>Nhập bản lưu (JSON)</Btn>
          <Btn kind="ghost" onClick={() => { importSlot.current = firstFree > 0 ? firstFree : 1; setPaste(true); }}>Dán bản lưu</Btn>
          <Btn kind="ghost" onClick={() => setCredits(true)}>Giấy phép & Ghi công</Btn>
        </div>
        {s.ui.storageWarning && <p className="warn">{s.ui.storageWarning}</p>}
        <p className="fineprint">Bản offline một người chơi. Chưa có máy chủ trực tuyến — không có người chơi khác. Không liên kết với PopPace hay Tamer Saga gốc.</p>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) await s.importSave(await f.text(), importSlot.current);
          e.target.value = '';
        }} />
      </div>
      {confirmDel && <Confirm text={`Xoá slot ${confirmDel}? Bản sao lưu cuối cùng vẫn được giữ để khôi phục.`} yes="Xoá" onYes={() => { void s.deleteSlot(confirmDel); setConfirmDel(null); }} onNo={() => setConfirmDel(null)} />}
      {credits && <Credits onClose={() => setCredits(false)} />}
      {paste && <PasteJson title={`Dán bản lưu JSON vào slot ${importSlot.current}`} onClose={() => setPaste(false)} onSubmit={(t) => { setPaste(false); void s.importSave(t, importSlot.current); }} />}
    </div>
  );
}
