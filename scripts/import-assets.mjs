// Import pipeline: vendor GLB/GLTF -> assets/<category>/<id>.glb (meshopt + dedup + resample)
// Ghi assets/manifest.json với nguồn, tác giả, giấy phép, kích thước, texture, animation, sha256.
// Dùng: VENDOR_ROOT=/home/user node scripts/import-assets.mjs [--only id1,id2]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SOURCES } from './asset-sources.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const VENDOR = process.env.VENDOR_ROOT || '/home/user';
const ASSETS = path.join(ROOT, 'assets');
const MANIFEST = path.join(ASSETS, 'manifest.json');
const onlyArg = process.argv.indexOf('--only');
const only = onlyArg > 0 ? new Set(process.argv[onlyArg + 1].split(',')) : null;

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});

const prev = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { assets: [] };
const byId = new Map(prev.assets.map((a) => [a.id, a]));

for (const s of SOURCES) {
  if (only && !only.has(s.id)) continue;
  const src = path.join(VENDOR, s.src);
  if (!fs.existsSync(src)) { console.warn('MISSING', s.id, src); continue; }
  const doc = await io.read(src);
  const root = doc.getRoot();
  // Bỏ Draco để mã hoá lại thống nhất bằng meshopt (một decoder duy nhất ở runtime)
  for (const ext of root.listExtensionsUsed()) {
    if (ext.extensionName === 'KHR_draco_mesh_compression') ext.dispose();
  }
  if (s.stripAnimations) for (const a of root.listAnimations()) {
    for (const c of a.listChannels()) c.dispose();
    for (const sm of a.listSamplers()) { sm.getInput()?.dispose(); sm.getOutput()?.dispose(); sm.dispose(); }
    a.dispose();
  }
  if (s.stripMeshes) {
    for (const n of root.listNodes()) { if (n.getMesh()) n.setMesh(null); if (n.getSkin()) n.setSkin(null); }
    for (const m of root.listMeshes()) m.dispose();
    for (const sk of root.listSkins()) sk.dispose();
    for (const t of root.listTextures()) t.dispose();
    for (const m of root.listMaterials()) m.dispose();
  }
  await doc.transform(dedup(), prune({ keepAttributes: false }), resample(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const outDir = path.join(ASSETS, s.category);
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${s.id}.glb`);
  const bin = await io.writeBinary(doc);
  fs.writeFileSync(outFile, bin);

  let tris = 0;
  for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
    const idx = p.getIndices(); const pos = p.getAttribute('POSITION');
    tris += Math.round((idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3);
  }
  const entry = {
    id: s.id,
    category: s.category,
    file: `assets/${s.category}/${s.id}.glb`,
    version: (byId.get(s.id)?.version ?? 0) + 1,
    sourceFile: path.basename(s.src),
    pack: s.pack,
    author: s.author,
    license: s.license,
    licenseUrl: s.licenseUrl,
    sourceUrl: s.sourceUrl,
    ...(s.mirror ? { mirror: s.mirror } : {}),
    ...(s.attribution ? { attribution: s.attribution } : {}),
    tags: s.tags ?? [],
    bytes: bin.byteLength,
    sourceBytes: fs.statSync(src).size,
    sha256: createHash('sha256').update(bin).digest('hex'),
    triangles: tris,
    skinned: root.listSkins().length > 0,
    animations: root.listAnimations().map((a) => a.getName()),
    textures: root.listTextures().map((t) => ({ name: t.getName() || t.getURI() || 'embedded', mime: t.getMimeType(), size: t.getSize() })),
    materials: root.listMaterials().map((m) => m.getName()),
    compression: 'EXT_meshopt_compression',
    ...(s.animLibrary ? { animLibrary: s.animLibrary } : {}),
  };
  byId.set(s.id, entry);
  console.log(`${s.id.padEnd(24)} ${(entry.sourceBytes / 1024).toFixed(0).padStart(6)}KB -> ${(entry.bytes / 1024).toFixed(0).padStart(6)}KB  tris=${tris} anims=${entry.animations.length}`);
}

const assets = [...byId.values()].sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id));
const manifest = {
  schemaVersion: 1,
  project: 'Tàn Lửa Long Vực',
  generatedAt: new Date().toISOString(),
  notes: [
    'Mọi model 3D lấy từ nguồn có giấy phép CC0 hoặc CC-BY-4.0, được tối ưu bằng gltf-transform (dedup, prune, resample, weld, meshopt).',
    'Âm thanh và nhạc nền được tổng hợp thủ tục bằng Web Audio API (src/audio) — không có file âm thanh bên thứ ba.',
    'Hiệu ứng (VFX) và texture địa hình được sinh thủ tục trong mã nguồn (src/rendering) — sáng tác mới của dự án.',
    'Tài nguyên CC-BY-4.0 cần giữ dòng attribution khi phân phối lại (xem trường attribution và CREDITS.md).',
  ],
  assets,
};
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
const total = assets.reduce((s, a) => s + a.bytes, 0);
console.log(`\n${assets.length} assets, ${(total / 1024 / 1024).toFixed(2)} MB`);
