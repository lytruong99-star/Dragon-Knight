// Kiểm tra assets/manifest.json: file tồn tại, sha256 & kích thước khớp, header GLB hợp lệ,
// giấy phép thuộc danh sách cho phép, tài nguyên CC-BY có ghi công, animLibrary trỏ tới id tồn tại,
// và mọi file .glb trong assets/ đều được khai báo. Thoát mã 1 nếu có lỗi.
//   node scripts/validate-manifest.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MANIFEST = path.join(ROOT, 'assets', 'manifest.json');
const ALLOWED = new Set(['CC0-1.0', 'CC-BY-4.0', 'MIT']);
const errors = [];
const warns = [];
const m = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
if (!Array.isArray(m.assets)) { console.error('manifest.assets không phải mảng'); process.exit(1); }
const ids = new Set();
const files = new Set();
let bytes = 0;
for (const a of m.assets) {
  const tag = a.id ?? '(không id)';
  for (const k of ['id', 'category', 'file', 'pack', 'author', 'license', 'sourceUrl']) if (!a[k]) errors.push(`${tag}: thiếu trường "${k}"`);
  if (ids.has(a.id)) errors.push(`${tag}: id trùng`);
  ids.add(a.id);
  if (!ALLOWED.has(a.license)) errors.push(`${tag}: giấy phép "${a.license}" không nằm trong danh sách cho phép`);
  if ((a.license === 'CC-BY-4.0' || a.license === 'MIT') && !a.attribution) errors.push(`${tag}: ${a.license} nhưng thiếu dòng ghi công (attribution)`);
  const f = path.join(ROOT, a.file);
  files.add(path.normalize(f));
  if (!fs.existsSync(f)) { errors.push(`${tag}: không tìm thấy ${a.file}`); continue; }
  const buf = fs.readFileSync(f);
  bytes += buf.length;
  if (buf.subarray(0, 4).toString('latin1') !== 'glTF') errors.push(`${tag}: ${a.file} không có header GLB "glTF"`);
  if (a.bytes != null && a.bytes !== buf.length) errors.push(`${tag}: kích thước ${buf.length} ≠ manifest ${a.bytes}`);
  if (a.sha256) {
    const h = createHash('sha256').update(buf).digest('hex');
    if (h !== a.sha256) errors.push(`${tag}: sha256 không khớp`);
  } else warns.push(`${tag}: không có sha256`);
  if (buf.length > 4 * 1024 * 1024) warns.push(`${tag}: file lớn ${(buf.length / 1048576).toFixed(1)} MB`);
}
for (const a of m.assets) if (a.animLibrary && !ids.has(a.animLibrary)) errors.push(`${a.id}: animLibrary "${a.animLibrary}" không tồn tại`);
// File GLB không khai báo
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
for (const f of walk(path.join(ROOT, 'assets'))) if (/\.(glb|gltf)$/i.test(f) && !files.has(path.normalize(f))) errors.push(`File không có trong manifest: ${path.relative(ROOT, f)}`);

const lic = {};
for (const a of m.assets) lic[a.license] = (lic[a.license] ?? 0) + 1;
console.log(`Manifest: ${m.assets.length} tài nguyên, ${(bytes / 1048576).toFixed(1)} MB, giấy phép ${JSON.stringify(lic)}`);
for (const w of warns) console.log('  cảnh báo:', w);
if (errors.length) { for (const e of errors) console.error('  LỖI:', e); console.error(`${errors.length} lỗi.`); process.exit(1); }
console.log('OK — không có lỗi.');
