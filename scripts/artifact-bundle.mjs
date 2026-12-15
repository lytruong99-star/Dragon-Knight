#!/usr/bin/env node
/**
 * Đóng gói bản build để đăng thành artifact trên claude.ai.
 *
 * Artifact không phục vụ file .glb như file thường. Model 3D phải được tải lên kho asset của artifact
 * (mỗi file nhận một URL dạng /_blob/<id>). Script này:
 *   1. chép mọi file trong thư mục build, trừ .glb, sang thư mục đích;
 *   2. ghi lại assets/manifest.json, thay `file` của từng tài nguyên bằng URL /_blob/ tương ứng.
 * Việc ghép dựa trên sha256: file trong build phải trùng sha256 với manifest và với file đã tải lên.
 * Thiếu bất kỳ file nào thì dừng, không ghi gì.
 *
 * Cách dùng:
 *   node scripts/artifact-bundle.mjs <thư-mục-build> <uploads.json> <thư-mục-đích>
 *
 * uploads.json: mảng [{ "url": "/_blob/<id>", "sha256": "<64 hex>" }, ...], lấy từ kết quả tải asset lên.
 * Thư mục đích nên nằm trong .artifact-out/ (đã có trong .gitignore). Không commit bảng ánh xạ id:
 * id gắn với một artifact cụ thể.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [distArg, uploadsArg, outArg] = process.argv.slice(2);
if (!distArg || !uploadsArg || !outArg) {
  console.error('Cách dùng: node scripts/artifact-bundle.mjs <thư-mục-build> <uploads.json> <thư-mục-đích>');
  process.exit(2);
}
const dist = path.resolve(distArg);
const out = path.resolve(outArg);
if (out === dist || out.startsWith(dist + path.sep)) {
  console.error('Thư mục đích không được nằm trong thư mục build.');
  process.exit(2);
}

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const uploads = JSON.parse(fs.readFileSync(uploadsArg, 'utf8'));
const urlBySha = new Map();
for (const u of uploads) {
  if (!/^\/_blob\/[0-9a-f]+$/.test(u.url) || !/^[0-9a-f]{64}$/.test(u.sha256)) throw new Error(`Dòng upload không hợp lệ: ${JSON.stringify(u)}`);
  urlBySha.set(u.sha256, u.url);
}

const manifestPath = path.join(dist, 'assets/manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const missing = [];
for (const a of manifest.assets) {
  const local = sha(path.join(dist, a.file));
  if (local !== a.sha256) throw new Error(`sha256 của ${a.file} không khớp manifest — hãy build lại.`);
  const url = urlBySha.get(local);
  if (url) a.file = url;
  else missing.push(a.file);
}
if (missing.length) {
  console.error(`Chưa tải lên ${missing.length} model:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
let copied = 0;
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const src = path.join(dir, e.name);
    if (e.isDirectory()) walk(src);
    else if (e.isFile() && !e.name.endsWith('.glb')) {
      const dst = path.join(out, path.relative(dist, src));
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
      copied++;
    }
  }
};
walk(dist);
fs.writeFileSync(path.join(out, 'assets/manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`Đã chép ${copied} file (không gồm .glb) sang ${out}; ${manifest.assets.length} model trỏ tới /_blob/.`);
