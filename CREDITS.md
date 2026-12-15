# Giấy phép & ghi công

Danh sách chi tiết từng file (nguồn, tác giả, giấy phép, sha256) nằm trong [`assets/manifest.json`](assets/manifest.json). Có thể kiểm tra lại bằng `npm run assets:validate`.

## Mô hình 3D

| Gói | Tác giả | Giấy phép | Nguồn | Số file |
|---|---|---|---|---|
| KayKit Adventurers Character Pack 1.0 | Kay Lousberg (KayKit) | CC0-1.0 | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 | 17 |
| KayKit Skeletons Character Pack 1.0 | Kay Lousberg (KayKit) | CC0-1.0 | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0 | 3 |
| KayKit Medieval Hexagon Pack 1.0 | Kay Lousberg (KayKit) | CC0-1.0 | https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 | 58 |
| KayKit Dungeon Remastered 1.0 | Kay Lousberg (KayKit) | CC0-1.0 | https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0 | 7 |
| Quaternius Ultimate Monsters | Quaternius | CC0-1.0 | https://quaternius.com/packs/ultimatemonsters.html | 18 |
| Quaternius Animal Pack Vol.2 / Animals Pack | Quaternius | CC0-1.0 | https://github.com/beep2bleep/FreeAssetsByKenneyNLandQuaternius | 4 |
| Quaternius Monster Pack (bản miễn phí trên Patreon, 2018–2019) | Quaternius | CC0-1.0 | https://github.com/beep2bleep/FreeAssetsByKenneyNLandQuaternius | 2 |
| Free Animated Dragons | vinish.dev | **CC-BY-4.0** | https://vinish.dev/free-3d-models/dragons | 4 |
| Dragon Knight T-311 HF Asset Factory (Trial — `hero_warrior_m`) | Dragon Knight project / `microsoft/TRELLIS.2-4B` via `suvadityamuk/trellis2-cuda` | **MIT** | https://huggingface.co/microsoft/TRELLIS.2-4B | 1 |

**Ghi công bắt buộc (CC BY 4.0 & MIT):**

> Dragon models by vinish.dev (https://vinish.dev/free-3d-models/dragons), licensed under CC BY 4.0.
> `hero_warrior_m` generated with microsoft/TRELLIS.2-4B (MIT License, https://huggingface.co/microsoft/TRELLIS.2-4B) via suvadityamuk/trellis2-cuda (Apache-2.0, https://github.com/suvadityamuk/trellis2-cuda); rigged and retargeted from KayKit Rig_Medium (CC0-1.0).

Ghi công này cũng hiển thị trong game, ở màn hình tiêu đề và trong Cài đặt → "Giấy phép & Ghi công".

Ghi chú:
- Một số gói được tải từ bản mirror trên GitHub (`github.com/a2315758011/game-assets`). Link mirror được ghi trong trường `mirror` của manifest.
- Mọi model đều đã được tối ưu (dedup, prune, resample, weld, nén meshopt) và có thể được tô màu lại trong game. Bản thân mô hình hình học không bị chỉnh sửa.

## Phông chữ

| Phông | Giấy phép | Gói npm |
|---|---|---|
| Be Vietnam Pro | SIL Open Font License 1.1 | `@fontsource/be-vietnam-pro` |
| Cormorant Garamond | SIL Open Font License 1.1 | `@fontsource/cormorant-garamond` |

## Sáng tác của dự án

Các phần sau không dùng tài nguyên bên thứ ba:
- Nhạc nền và hiệu ứng âm thanh: tổng hợp thủ tục bằng Web Audio API (`src/audio/audio.ts`).
- Biểu tượng giao diện, biểu tượng vật phẩm, icon PWA: SVG tự vẽ.
- Hiệu ứng hạt, texture địa hình, bầu trời và vòng rune: sinh thủ tục (`src/rendering`).
- Cốt truyện, tên nhân vật, kỹ năng, vật phẩm và toàn bộ số liệu.

## Thư viện mã nguồn

React, Three.js, zod (MIT); Vite, Vitest, Playwright (MIT / Apache-2.0); gltf-transform, meshoptimizer (MIT). Chi tiết xem `package.json` và `node_modules/*/LICENSE`.
