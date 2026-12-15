import { useRef, useState } from 'react';
import { DB } from '../../data';
import { zoneAccess } from '../../world/zones';
import { SLOT_COUNT } from '../../persistence/save';
import { Btn, Confirm, Panel, PasteJson, ShowText, useGame, useNow } from '../common';
import { Credits } from '../screens/Credits';
import { offlineSupported, precacheAllAssets, type PrecacheProgress } from '../../platform/pwa';
import { exportText, inEmbeddedFrame } from '../../platform/env';

const MAP_POS: Record<string, [number, number]> = {
  thanh_gio_bac: [500, 250], binh_nguyen_orc: [470, 430], rung_hoa_linh: [230, 370], thung_lung_thanh_quang: [250, 150],
  sa_mac_vinh_hang: [770, 420], den_tho_xa_nu: [690, 560], long_vuc_hac_am: [800, 135],
};

function ZoneGlyph({ id, x, y, color }: { id: string; x: number; y: number; color: string }) {
  const t = `translate(${x} ${y})`;
  switch (id) {
    case 'thanh_gio_bac': return <g transform={t} fill={color} stroke="#3a2410" strokeWidth="2"><path d="M-26 14v-22h8v-8h6v8h8v-16h8v16h8v-8h6v8h8v22z" /><path d="M-4 14v-10h8v10z" fill="#3a2410" /><path d="M0 -34v-10l10 4-10 4" fill="#c0302a" /></g>;
    case 'binh_nguyen_orc': return <g transform={t} stroke="#3a2410" strokeWidth="2"><path d="M-24 12l12-20 10 14 8-10 16 16z" fill="#a8c070" /><path d="M-6 -2l6-12 6 12z" fill="#8a5a2a" /></g>;
    case 'rung_hoa_linh': return <g transform={t} stroke="#1a3a10" strokeWidth="2">{[-16, 0, 16].map((dx, i) => <path key={i} d={`M${dx} ${12 - i % 2 * 4}l-10 0 10 -26 10 26z`} fill={i === 1 ? '#5fae4a' : '#3f8a3a'} />)}<circle cx="-4" cy="-6" r="4" fill="#ff8ad0" /><circle cx="10" cy="2" r="3" fill="#ffd0f0" /></g>;
    case 'thung_lung_thanh_quang': return <g transform={t} stroke="#2a3a5a" strokeWidth="2"><path d="M-28 14l14-26 10 12 12-22 20 36z" fill="#c8d8f0" /><path d="M2 -6l4 -12 4 12-4 6z" fill="#bfe8ff" /></g>;
    case 'sa_mac_vinh_hang': return <g transform={t} stroke="#5a3a10" strokeWidth="2"><path d="M-24 14l20-30 20 30z" fill="#e8c27a" /><path d="M6 14l12-18 12 18z" fill="#d8a85a" /></g>;
    case 'den_tho_xa_nu': return <g transform={t} stroke="#1a2a2a" strokeWidth="2"><path d="M-22 14v-20h44v20z" fill="#7a9a8a" /><path d="M-26 -6l26-14 26 14z" fill="#5a7a6a" /><path d="M-14 14v-14M-4 14v-14M6 14v-14M16 14v-14" stroke="#2a3a3a" /></g>;
    case 'long_vuc_hac_am': return <g transform={t} stroke="#2a0a0a" strokeWidth="2"><path d="M-28 16l18-34h20l18 34z" fill="#4a2a2a" /><path d="M-8 -18l8 -12 8 12" fill="#ff6a2a" /><circle cx="0" cy="-30" r="5" fill="#ffb030" opacity=".8" /></g>;
    default: return null;
  }
}

export function MapPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const [sel, setSel] = useState(save.world.zoneId);
  const z = DB.zones.get(sel);
  const acc = zoneAccess(save, sel);
  const cur = save.world.zoneId;
  const boss = z.boss ? DB.species.find(z.boss.species) : undefined;
  return (
    <Panel title="Bản Đồ Thế Giới" icon="map" onClose={onClose} wide className="map-panel">
      <div className="map-layout">
        <svg className="world-map" viewBox="0 0 1000 660" role="img" aria-label="Bản đồ thế giới">
          <defs>
            <radialGradient id="mpSea" cx=".5" cy=".5" r=".7"><stop offset="0" stopColor="#5a8aa8" /><stop offset="1" stopColor="#2a4a68" /></radialGradient>
            <linearGradient id="mpLand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e8dcb0" /><stop offset="1" stopColor="#c8b480" /></linearGradient>
            <filter id="mpRough"><feTurbulence baseFrequency=".02" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="14" /></filter>
          </defs>
          <rect width="1000" height="660" fill="url(#mpSea)" />
          <path filter="url(#mpRough)" d="M120 120C200 50 360 60 470 80s300-40 420 30c70 60 80 180 40 260s-30 170-120 220-260 20-380 10-240 0-300-80S40 380 70 280 60 170 120 120z" fill="url(#mpLand)" stroke="#6a5030" strokeWidth="4" />
          <path d="M620 300c60 40 120 60 200 70M560 470c40 40 80 60 140 80" stroke="#8ab0c8" strokeWidth="6" fill="none" opacity=".7" />
          {Object.entries(MAP_POS).filter(([id]) => id !== 'thanh_gio_bac').map(([id, [x, y]]) => <path key={id} d={`M500 250Q${(500 + x) / 2 + 30} ${(250 + y) / 2 - 20} ${x} ${y}`} stroke="#7a5a30" strokeWidth="3" strokeDasharray="8 8" fill="none" />)}
          {DB.zones.all().map((zz) => {
            const [x, y] = MAP_POS[zz.id] ?? [0, 0];
            const a = zoneAccess(save, zz.id);
            return (
              <g key={zz.id} className={`map-node ${sel === zz.id ? 'sel' : ''} ${a.ok ? '' : 'locked'}`} onClick={() => setSel(zz.id)} style={{ cursor: 'pointer' }}>
                <circle cx={x} cy={y} r="46" fill={sel === zz.id ? 'rgba(255,230,150,.35)' : 'rgba(0,0,0,.08)'} stroke={zz.type === 'SAFE' ? '#4fbf72' : '#c0302a'} strokeWidth="3" />
                <ZoneGlyph id={zz.id} x={x} y={y} color="#e8c170" />
                {!a.ok && <text x={x + 26} y={y - 24} fontSize="22">🔒</text>}
                {cur === zz.id && <circle cx={x} cy={y - 52} r="8" fill="#7fe0ff" stroke="#003" strokeWidth="2" />}
                <text x={x} y={y + 66} textAnchor="middle" className="map-label">{zz.name}</text>
                <text x={x} y={y + 84} textAnchor="middle" className="map-sub">{zz.type === 'SAFE' ? 'An toàn' : `Lv ${zz.levelRange[0]}–${zz.levelRange[1]}`}</text>
              </g>
            );
          })}
          <g transform="translate(930 590)" fill="#3a2410"><path d="M0 -30l8 22-8-6-8 6z" /><text y="14" textAnchor="middle" fontSize="16" fontWeight="700">B</text></g>
        </svg>
        <div className="map-info ornate">
          <h3>{z.name}</h3>
          <p><span className={`zbadge ${z.type === 'SAFE' ? 'safe' : 'combat'}`}>{z.type === 'SAFE' ? 'Khu an toàn' : 'Khu chiến đấu'}</span> {z.type === 'COMBAT' && `Cấp ${z.levelRange[0]}–${z.levelRange[1]}`}</p>
          <p className="small">{z.desc}</p>
          {boss && <p className="small">Boss: <b>{boss.name}</b> (Lv {z.boss!.level})</p>}
          {z.encounters.length > 0 && <p className="small muted">Quái: {[...new Set(z.encounters.map((e) => DB.species.get(e.species).name))].join(', ')}</p>}
          {!acc.ok && <p className="warn small">{acc.reason}</p>}
          {cur === z.id ? <p className="good">Bạn đang ở đây.</p> : (
            <Btn kind="primary" disabled={!acc.ok || s.ui.screen !== 'world'} onClick={() => void s.travelTo(z.id)}>Dịch chuyển</Btn>
          )}
        </div>
      </div>
    </Panel>
  );
}

function OfflineSection() {
  const [p, setP] = useState<PrecacheProgress | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const ok = offlineSupported();
  return (
    <section>
      <h4>Chơi offline</h4>
      {ok ? (
        <>
          <p className="muted small">Tải sẵn toàn bộ mô hình 3D (~16 MB) vào bộ nhớ đệm của trình duyệt để chơi không cần mạng. Dữ liệu lưu luôn nằm trên máy (IndexedDB).</p>
          <div className="row gap wrap">
            <Btn disabled={!!p && !p.finished} onClick={() => { setErr(null); precacheAllAssets(setP).catch((e: Error) => setErr(e.message)); }}>Tải toàn bộ tài nguyên</Btn>
            {p && <span className="small">{p.finished ? `Xong: ${p.done}/${p.total} file${p.failed ? `, lỗi ${p.failed}` : ''}` : `Đang tải ${p.done + p.failed}/${p.total}…`}</span>}
          </div>
        </>
      ) : <p className="muted small">{inEmbeddedFrame() ? 'Trang đang chạy trong khung nhúng (vd. artifact trên claude.ai), nơi trình duyệt không cho dùng service worker nên không tải sẵn để chơi offline được. Mở bản build trên trang web riêng để dùng tính năng này.' : 'Chế độ offline (service worker) chỉ hoạt động ở bản build production, không có ở chế độ dev.'}</p>}
      {err && <p className="bad small">{err}</p>}
    </section>
  );
}

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const save = s.save!;
  const st = save.settings;
  useNow(1000);
  const [credits, setCredits] = useState(false);
  const [toTitle, setToTitle] = useState(false);
  const [importAsk, setImportAsk] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const stats = s.engine?.stats;
  const [paste, setPaste] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  const download = () => {
    const json = s.exportSave();
    if (!json) return;
    exportText(`tan-lua-long-vuc_${save.player.name}_lv${save.player.level}_${new Date().toISOString().slice(0, 10)}.json`, json)
      .then((how) => (how === 'declined' ? s.toast('Đã huỷ lưu file', 'info') : s.toast(how === 'copied' ? 'Đã sao chép bản lưu JSON vào bộ nhớ tạm (trang nhúng không cho tải file). Hãy dán vào Ghi chú hoặc tệp để giữ lại.' : 'Đã xuất bản lưu JSON', 'good', 6000)))
      .catch(() => setShown(json)); // không tải file, không ghi clipboard được ⇒ hiện để tự sao chép
  };
  return (
    <Panel title="Cài Đặt" icon="settings" onClose={onClose} wide>
      <div className="settings">
        <section>
          <h4>Đồ họa</h4>
          <div className="seg">
            {(['low', 'medium', 'high'] as const).map((q) => <button key={q} className={st.graphics === q ? 'on' : ''} onClick={() => s.updateSettings({ graphics: q })}>{q === 'low' ? 'Thấp' : q === 'medium' ? 'Trung bình' : 'Cao'}</button>)}
          </div>
          <p className="muted small">Thấp: độ phân giải 1×, tắt bóng đổ. Trung bình: 1.5×, có bóng. Cao: 2×. Áp dụng ngay; mật độ cảnh áp dụng khi vào khu vực mới.</p>
          {stats && <p className="muted small">Đo thực tế trên thiết bị này: {stats.fps} FPS · {stats.drawCalls} draw call · {Math.round(stats.triangles / 1000)}k tam giác</p>}
        </section>
        <section>
          <h4>Âm thanh</h4>
          <label className="slider">Nhạc <input type="range" min={0} max={1} step={0.05} value={st.musicVol} onChange={(e) => s.updateSettings({ musicVol: Number(e.target.value) })} /><b>{Math.round(st.musicVol * 100)}%</b></label>
          <label className="slider">Hiệu ứng <input type="range" min={0} max={1} step={0.05} value={st.sfxVol} onChange={(e) => s.updateSettings({ sfxVol: Number(e.target.value) })} /><b>{Math.round(st.sfxVol * 100)}%</b></label>
        </section>
        <section>
          <h4>Chiến đấu & điều khiển</h4>
          <div className="row gap wrap">
            <span>Tốc độ mặc định</span>
            <div className="seg">{([1, 2, 4] as const).map((v) => <button key={v} className={st.battleSpeed === v ? 'on' : ''} onClick={() => s.updateSettings({ battleSpeed: v })}>×{v}</button>)}</div>
            <label className="check"><input type="checkbox" checked={st.autoBattle} onChange={(e) => s.updateSettings({ autoBattle: e.target.checked })} /> Tự động đánh</label>
          </div>
          <label className="slider">Độ nhạy camera <input type="range" min={0.4} max={2} step={0.1} value={st.cameraSens} onChange={(e) => s.updateSettings({ cameraSens: Number(e.target.value) })} /><b>{st.cameraSens.toFixed(1)}</b></label>
          <p className="muted small">Bàn phím: WASD/mũi tên di chuyển · Q xoay camera · E tương tác · R cưỡi thú · C/B/P/U/F/K/L/H/M/J mở bảng · trong trận: 1/2/4 tốc độ, A tự động.</p>
        </section>
        <section>
          <h4>Dữ liệu lưu (slot {save.slot})</h4>
          <p className="muted small">Tự động lưu vào IndexedDB sau mỗi thay đổi quan trọng và mỗi 30 giây; luôn giữ một bản sao lưu trước mỗi lần ghi.</p>
          <div className="row gap wrap">
            <Btn onClick={() => void s.saveNow().then(() => s.toast('Đã lưu', 'good'))}>Lưu ngay</Btn>
            <Btn onClick={download}>Xuất JSON</Btn>
            <Btn kind="ghost" onClick={() => fileRef.current?.click()}>Nhập JSON…</Btn>
            <Btn kind="ghost" onClick={() => setPaste(true)}>Dán JSON…</Btn>
            <Btn kind="ghost" onClick={() => setToTitle(true)}>Về màn hình chính</Btn>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImportAsk(await f.text()); e.target.value = ''; }} />
        </section>
        <OfflineSection />
        <section>
          <h4>Nhà phát triển</h4>
          <label className="check"><input type="checkbox" checked={st.devFastTimers} onChange={(e) => s.updateSettings({ devFastTimers: e.target.checked })} /> Rút ngắn thời gian triệu hồi/huấn luyện còn 3 giây (dùng để kiểm thử)</label>
          <div className="row gap wrap">
            <Btn onClick={() => s.openPanel('dev')}>Asset Manager & Data Editor</Btn>
            <Btn kind="ghost" onClick={() => setCredits(true)}>Giấy phép & Ghi công</Btn>
          </div>
        </section>
      </div>
      {credits && <Credits onClose={() => setCredits(false)} />}
      {shown && <ShowText title="Trình duyệt chặn tải file và sao chép tự động ở trang này. Hãy chọn toàn bộ nội dung dưới đây, sao chép và lưu lại (Ghi chú, tệp…). Dùng Dán JSON để khôi phục." text={shown} onClose={() => setShown(null)} />}
      {paste && <PasteJson title="Dán bản lưu JSON (đã sao chép bằng Xuất JSON)" onClose={() => setPaste(false)} onSubmit={(t) => { setPaste(false); setImportAsk(t); }} />}
      {toTitle && <Confirm text="Lưu và trở về màn hình chính?" onNo={() => setToTitle(false)} onYes={() => { setToTitle(false); void s.toTitle(); }} />}
      {importAsk && (
        <div className="modal-wrap"><div className="modal ornate">
          <p>Nhập bản lưu vào slot nào? Dữ liệu cũ của slot đó được chuyển thành bản sao lưu.</p>
          <div className="row gap">{Array.from({ length: SLOT_COUNT }, (_, i) => <Btn key={i} onClick={async () => { const t = importAsk; setImportAsk(null); if (await s.importSave(t, i + 1) && i + 1 === save.slot) { await s.loadSlot(i + 1); } }}>Slot {i + 1}{i + 1 === save.slot ? ' (hiện tại)' : ''}</Btn>)}<Btn kind="ghost" onClick={() => setImportAsk(null)}>Huỷ</Btn></div>
        </div></div>
      )}
    </Panel>
  );
}
