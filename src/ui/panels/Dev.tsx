/**
 * Công cụ nhà phát triển:
 *  - Asset Manager: duyệt manifest, xem trước GLB, chỉnh scale/xoay/độ cao, tải GLB thay thế (lưu IndexedDB),
 *    kiểm tra manifest & giấy phép, xuất/nhập cấu hình.
 *  - Game Data Editor: sửa dữ liệu JSON theo từng bảng, kiểm tra bằng schema zod trước khi áp dụng.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { DATASETS, DB, DB_ISSUES, type DatasetKey } from '../../data';
import { loadDataOverrides, saveDataOverrides, clearDataOverrides } from '../../data/overrides-store';
import { getManifest, loadManifest, type AssetEntry } from '../../assets/manifest';
import { allOverrides, getOverride, putUpload, replaceAllOverrides, setOverride, type AssetOverride } from '../../assets/overrides';
import { instantiate, invalidateAsset } from '../../assets/loader';
import { exportText } from '../../platform/env';
import { FollowCamera } from '../../rendering/camera';
import { Btn, Empty, Panel, Tabs, useGame } from '../common';

export function DevPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'assets' | 'check' | 'data'>('assets');
  return (
    <Panel title="Công cụ nhà phát triển" icon="dev" onClose={onClose} wide className="dev-panel">
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'assets', label: 'Asset Manager' }, { id: 'check', label: 'Kiểm tra manifest' }, { id: 'data', label: 'Game Data Editor' }]} />
      {tab === 'assets' && <AssetManager />}
      {tab === 'check' && <ManifestCheck />}
      {tab === 'data' && <DataEditor />}
    </Panel>
  );
}

function useManifest() {
  const [m, setM] = useState<AssetEntry[] | null>(null);
  useEffect(() => { void loadManifest().then((x) => setM(x.assets)); }, []);
  return m;
}

/** Ô xem trước 3D riêng (renderer nhỏ) — không ảnh hưởng cảnh đang chơi. */
function AssetPreview({ id, version }: { id: string; version: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [info, setInfo] = useState('');
  useEffect(() => {
    const canvas = ref.current!;
    const r = new THREE.WebGLRenderer({ canvas, antialias: true });
    r.setPixelRatio(Math.min(2, devicePixelRatio));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#202838');
    scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 2));
    const d = new THREE.DirectionalLight(0xffffff, 2);
    d.position.set(3, 6, 4);
    scene.add(d);
    const grid = new THREE.GridHelper(10, 20, 0x8899aa, 0x445566);
    scene.add(grid);
    const cam = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
    const fc = new FollowCamera(cam, canvas);
    Object.assign(fc, { pitch: 0.35, distance: 6, minDist: 1, maxDist: 40 });
    fc.target.set(0, 1, 0);
    fc.snap();
    let alive = true, mixer: THREE.AnimationMixer | null = null;
    let obj: THREE.Object3D | null = null;
    const clips: string[] = [];
    void instantiate(id, 1.9).then((inst) => {
      if (!alive) return;
      obj = inst.root;
      scene.add(obj);
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      fc.target.set(0, size.y / 2, 0);
      fc.distance = Math.max(2, size.length() * 1.4);
      mixer = new THREE.AnimationMixer(inst.model);
      for (const c of inst.clips) clips.push(c.name);
      const idle = inst.clips.find((c) => /idle/i.test(c.name)) ?? inst.clips[0];
      if (idle) mixer.clipAction(idle).play();
      setInfo(`Chuẩn hoá cao 1.9 m để xem trước · Hộp ${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)} m · ${inst.clips.length} clip${clips.length ? ': ' + clips.slice(0, 12).join(', ') + (clips.length > 12 ? '…' : '') : ''}`);
    }).catch((e) => setInfo(`Lỗi tải: ${(e as Error).message}`));
    const clock = new THREE.Clock();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * r.getPixelRatio())) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
      const dt = clock.getDelta();
      mixer?.update(dt);
      fc.update(dt);
      r.render(scene, cam);
    };
    loop();
    return () => { alive = false; cancelAnimationFrame(raf); fc.dispose(); r.dispose(); };
  }, [id, version]);
  return <div className="asset-preview"><canvas ref={ref} /><p className="small muted">{info}</p></div>;
}

function AssetManager() {
  const s = useGame();
  const list = useManifest();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [ver, setVer] = useState(0);
  const [ov, setOv] = useState<AssetOverride>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const cfgRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (sel) setOv(getOverride(sel)); }, [sel]);
  const filtered = useMemo(() => (list ?? []).filter((a) => !q || a.id.includes(q) || a.category.includes(q) || a.pack.toLowerCase().includes(q.toLowerCase())), [list, q]);
  const entry = sel ? list?.find((a) => a.id === sel) : undefined;
  const usedBy = sel ? [
    ...DB.species.all().filter((x) => x.modelId === sel).map((x) => `Quái/Pet: ${x.name}`),
    ...DB.npcs.all().filter((x) => x.modelId === sel).map((x) => `NPC: ${x.name}`),
    ...DB.mounts.all().filter((x) => x.modelId === sel).map((x) => `Thú cưỡi: ${x.name}`),
    ...DB.classes.all().filter((x) => x.models.male === sel || x.models.female === sel).map((x) => `Nghề: ${x.name}`),
  ] : [];
  const apply = (o: AssetOverride) => {
    if (!sel) return;
    const clean = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(typeof v === 'number' && Number.isNaN(v)))) as AssetOverride;
    setOverride(sel, Object.keys(clean).length ? clean : null);
    invalidateAsset(sel);
    setOv(clean);
    setVer((v) => v + 1);
    s.toast('Đã lưu điều chỉnh — áp dụng khi cảnh được tải lại (đổi khu vực)', 'good');
  };
  const exportCfg = () => {
    exportText('asset-overrides.json', JSON.stringify({ format: 'tllv-asset-overrides', overrides: allOverrides() }, null, 1))
      .then((how) => s.toast(how === 'declined' ? 'Đã huỷ lưu file' : how === 'copied' ? 'Đã sao chép cấu hình asset vào bộ nhớ tạm' : 'Đã xuất asset-overrides.json', how === 'declined' ? 'info' : 'good'))
      .catch((e: Error) => s.toast(`Không xuất được: ${e.message}`, 'bad'));
  };
  return (
    <div className="split dev-split">
      <div className="dev-list">
        <input placeholder="Tìm id / loại / gói…" value={q} onChange={(e) => setQ(e.target.value)} />
        {!list && <Empty>Đang tải manifest…</Empty>}
        {filtered.map((a) => (
          <button key={a.id} className={`dev-row ${sel === a.id ? 'sel' : ''} ${getOverride(a.id).replace ? 'ovr' : ''}`} onClick={() => setSel(a.id)}>
            <b>{a.id}</b><small>{a.category} · {(a.bytes / 1024).toFixed(0)} KB · {a.triangles} tam giác · {a.license}</small>
          </button>
        ))}
        <div className="row gap wrap">
          <Btn small onClick={exportCfg}>Xuất cấu hình</Btn>
          <Btn small kind="ghost" onClick={() => cfgRef.current?.click()}>Nhập cấu hình</Btn>
        </div>
        <input ref={cfgRef} type="file" accept=".json" hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const j = JSON.parse(await f.text());
            if (j.format !== 'tllv-asset-overrides') throw new Error('Sai định dạng');
            replaceAllOverrides(j.overrides ?? {});
            s.toast('Đã nhập cấu hình asset', 'good');
          } catch (err) { s.toast(`Nhập lỗi: ${(err as Error).message}`, 'bad'); }
          e.target.value = '';
        }} />
      </div>
      <div className="detail-col">
        {entry ? (
          <>
            <AssetPreview id={entry.id} version={ver} />
            <p className="small"><b>{entry.id}</b> — {entry.pack} · {entry.author} · <b>{entry.license}</b>{entry.attribution ? ` · Ghi công: ${entry.attribution}` : ''}</p>
            <p className="small muted">Dùng bởi: {usedBy.length ? usedBy.join(', ') : 'không có tham chiếu dữ liệu trực tiếp'}</p>
            <div className="dev-form">
              <label>Hệ số scale <input type="number" step="0.05" value={ov.scale ?? ''} placeholder="1" onChange={(e) => setOv({ ...ov, scale: e.target.value === '' ? undefined : Number(e.target.value) })} /></label>
              <label>Xoay Y (độ) <input type="number" step="5" value={ov.rotY != null ? Math.round((ov.rotY * 180) / Math.PI) : ''} placeholder="0" onChange={(e) => setOv({ ...ov, rotY: e.target.value === '' ? undefined : (Number(e.target.value) * Math.PI) / 180 })} /></label>
              <label>Nâng Y (m) <input type="number" step="0.05" value={ov.offsetY ?? ''} placeholder="0" onChange={(e) => setOv({ ...ov, offsetY: e.target.value === '' ? undefined : Number(e.target.value) })} /></label>
              <label>File thay thế <input value={ov.replace ?? ''} placeholder="(mặc định)" onChange={(e) => setOv({ ...ov, replace: e.target.value || undefined })} /></label>
            </div>
            <div className="row gap wrap">
              <Btn kind="primary" onClick={() => apply(ov)}>Lưu điều chỉnh</Btn>
              <Btn onClick={() => fileRef.current?.click()}>Tải lên GLB thay thế…</Btn>
              <Btn kind="ghost" onClick={() => apply({})}>Khôi phục mặc định</Btn>
            </div>
            <p className="muted small">GLB tải lên được lưu trong IndexedDB của trình duyệt này (không gửi đi đâu). Chỉ dùng file bạn có quyền sử dụng và ghi rõ giấy phép trong CREDITS.md khi đưa vào dự án.</p>
            <input ref={fileRef} type="file" accept=".glb,model/gltf-binary" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f || !sel) return;
              const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
              if (String.fromCharCode(...head) !== 'glTF') { s.toast('File không phải GLB hợp lệ (thiếu header glTF)', 'bad'); return; }
              const key = `${sel}-${Date.now()}`;
              await putUpload(key, f);
              apply({ ...ov, replace: `idb:${key}` });
              e.target.value = '';
            }} />
          </>
        ) : <Empty>Chọn một asset để xem trước và điều chỉnh.</Empty>}
      </div>
    </div>
  );
}

function ManifestCheck() {
  const list = useManifest();
  const [results, setResults] = useState<{ level: 'ok' | 'warn' | 'err'; text: string }[] | null>(null);
  const run = () => {
    const m = getManifest();
    const out: { level: 'ok' | 'warn' | 'err'; text: string }[] = [];
    const ids = new Set(m.assets.map((a) => a.id));
    const okLic = new Set(['CC0-1.0', 'CC-BY-4.0', 'MIT', 'OFL-1.1']);
    for (const a of m.assets) {
      if (!okLic.has(a.license)) out.push({ level: 'err', text: `${a.id}: giấy phép "${a.license}" chưa được duyệt` });
      if (a.license.startsWith('CC-BY') && !a.attribution) out.push({ level: 'err', text: `${a.id}: CC-BY nhưng thiếu dòng ghi công` });
      if (a.bytes > 2_500_000) out.push({ level: 'warn', text: `${a.id}: file lớn ${(a.bytes / 1e6).toFixed(1)} MB` });
      if (a.triangles > 40000) out.push({ level: 'warn', text: `${a.id}: ${a.triangles} tam giác — nặng cho iPad` });
      if (a.animLibrary && !ids.has(a.animLibrary)) out.push({ level: 'err', text: `${a.id}: thư viện animation ${a.animLibrary} không có trong manifest` });
    }
    const need: [string, string][] = [
      ...DB.species.all().map((x) => [x.modelId, `species ${x.id}`] as [string, string]),
      ...DB.npcs.all().map((x) => [x.modelId, `npc ${x.id}`] as [string, string]),
      ...DB.mounts.all().filter((x) => x.modelId).map((x) => [x.modelId, `mount ${x.id}`] as [string, string]),
      ...DB.classes.all().flatMap((c) => [[c.models.male, `class ${c.id}`], [c.models.female, `class ${c.id}`]] as [string, string][]),
    ];
    for (const [id, who] of need) if (!ids.has(id)) out.push({ level: 'err', text: `${who}: model "${id}" không có trong manifest` });
    for (const sp of DB.species.all()) if (sp.placeholderModel) out.push({ level: 'warn', text: `${sp.name}: đang dùng model tạm thời` });
    for (const mt of DB.mounts.all()) if (!mt.modelId) out.push({ level: 'warn', text: `${mt.name}: chưa có model (chưa mở bán)` });
    for (const i of DB_ISSUES) out.push({ level: 'err', text: `Dữ liệu ${i.dataset}/${i.id}: ${i.message}` });
    if (!out.some((x) => x.level === 'err')) out.unshift({ level: 'ok', text: `${m.assets.length} asset — không có lỗi giấy phép/tham chiếu` });
    setResults(out);
  };
  return (
    <div>
      <p className="small muted">Kiểm tra giấy phép, ghi công CC-BY, kích thước, số tam giác, tham chiếu model trong dữ liệu game. (Bản dòng lệnh: npm run assets:validate)</p>
      <Btn kind="primary" disabled={!list} onClick={run}>Chạy kiểm tra</Btn>
      {results && <ul className="check-list">{results.map((r, i) => <li key={i} className={r.level}>{r.level === 'ok' ? '✔' : r.level === 'warn' ? '⚠' : '✖'} {r.text}</li>)}</ul>}
    </div>
  );
}

function DataEditor() {
  const s = useGame();
  const keys = Object.keys(DATASETS) as DatasetKey[];
  const [ds, setDs] = useState<DatasetKey>('species');
  const [id, setId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const reg = DB[ds] as unknown as { all(): { id: string; name?: string }[]; find(id: string): unknown };
  const items = reg.all();
  const overrides = loadDataOverrides();
  useEffect(() => { setId(items[0]?.id ?? null); }, [ds]);
  useEffect(() => { if (id) setText(JSON.stringify(reg.find(id), null, 2)); setMsg(null); }, [id, ds]);
  const save = () => {
    let obj: { id?: string };
    try { obj = JSON.parse(text); } catch (e) { setMsg({ ok: false, text: `JSON lỗi: ${(e as Error).message}` }); return; }
    if (!obj.id) { setMsg({ ok: false, text: 'Thiếu trường id' }); return; }
    const next = { ...overrides, [ds]: { ...(overrides[ds] ?? {}), [obj.id]: obj } };
    const issues = saveDataOverrides(next);
    if (issues.length) setMsg({ ok: false, text: issues.map((i) => `${i.dataset}/${i.id}: ${i.message}`).join('\n') });
    else { setMsg({ ok: true, text: 'Hợp lệ — đã áp dụng. Một số thay đổi (bản đồ, model) cần vào lại khu vực.' }); s.afterChange(); }
  };
  const revert = () => {
    if (!id) return;
    const o = { ...overrides, [ds]: { ...(overrides[ds] ?? {}) } };
    delete (o[ds] as Record<string, unknown>)[id];
    saveDataOverrides(o);
    setText(JSON.stringify(reg.find(id), null, 2));
    setMsg({ ok: true, text: 'Đã khôi phục bản gốc cho mục này' });
    s.afterChange();
  };
  const exportAll = () => {
    exportText('data-overrides.json', JSON.stringify({ format: 'tllv-data-overrides', overrides }, null, 1))
      .then((how) => s.toast(how === 'declined' ? 'Đã huỷ lưu file' : how === 'copied' ? 'Đã sao chép dữ liệu ghi đè vào bộ nhớ tạm' : 'Đã xuất data-overrides.json', how === 'declined' ? 'info' : 'good'))
      .catch((e: Error) => s.toast(`Không xuất được: ${e.message}`, 'bad'));
  };
  return (
    <div className="split dev-split">
      <div className="dev-list">
        <select value={ds} onChange={(e) => setDs(e.target.value as DatasetKey)}>{keys.map((k) => <option key={k} value={k}>{DATASETS[k].label} ({k})</option>)}</select>
        {items.map((it) => <button key={it.id} className={`dev-row ${id === it.id ? 'sel' : ''} ${(overrides[ds] as Record<string, unknown> | undefined)?.[it.id] ? 'ovr' : ''}`} onClick={() => setId(it.id)}><b>{it.id}</b><small>{it.name ?? ''}</small></button>)}
        <div className="row gap wrap"><Btn small onClick={exportAll}>Xuất ghi đè</Btn><Btn small kind="danger" onClick={() => { clearDataOverrides(); s.afterChange(); setMsg({ ok: true, text: 'Đã xoá mọi ghi đè' }); }}>Xoá mọi ghi đè</Btn></div>
      </div>
      <div className="detail-col">
        <textarea className="json-edit" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row gap"><Btn kind="primary" onClick={save}>Kiểm tra & áp dụng</Btn><Btn kind="ghost" onClick={revert}>Khôi phục gốc</Btn></div>
        {msg && <pre className={`dev-msg ${msg.ok ? 'good' : 'bad'}`}>{msg.text}</pre>}
        <p className="muted small">Dữ liệu được kiểm tra bằng schema (zod) và tham chiếu chéo trước khi áp dụng. Ghi đè lưu trong trình duyệt; xuất JSON để đưa vào mã nguồn (src/data/*.ts).</p>
      </div>
    </div>
  );
}
