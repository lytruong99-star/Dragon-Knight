# T-311 — Hugging Face Asset Factory

Mục tiêu: tạo model chibi/stylized từ ảnh concept hiện có, chỉ dùng tài nguyên miễn phí. **Không thay asset hiện tại (`char_knight`) trước khi chủ dự án nghiệm thu và duyệt.**

## 1. Kết quả kiểm tra kết nối Hugging Face (chế độ `--anonymous`)

Thử nghiệm thực tế ngày 2026-12-15 bằng `scripts/hf_asset_probe.py` và `scripts/hf_generate_glb.py` (không đặt `HF_TOKEN`):

| Provider / Space | Model nền & giấy phép | GPU decorator | Kết quả thực tế (anonymous) |
|---|---|---|---|
| `microsoft/TRELLIS.2` | `microsoft/TRELLIS.2-4B` (MIT) | `@spaces.GPU(duration=240)` | `/start_session`, `/preprocess_image`, `/start_generation` qua; `/generate_glb` bị ZeroGPU từ chối: `requested GPU duration (360s) is larger than the maximum allowed` |
| `cpuai/TRELLIS-2` | `microsoft/TRELLIS.2-4B` (MIT) | `duration=120` × 2 bước | `/image_to_3d` (1024) chạy xong; `/extract_glb` hết quota còn lại (`180s requested vs. 161s left`) |
| `trellis-community/TRELLIS` | `JeffreyXiang/TRELLIS-image-large` (MIT) | `duration=120` | Bị từ chối quota (`120s requested vs. 161s left`) |
| `gokaygokay/Flux-TRELLIS` | `JeffreyXiang/TRELLIS-image-large` (MIT) | `60s` + `90s` | `/image_to_3d` trả `AppError` từ upstream |
| **`suvadityamuk/trellis2-cuda`** | `microsoft/TRELLIS.2-4B` (MIT), port CUDA C++ (Apache-2.0) | `/cuda_only` (`duration=90`) | **Thành công trọn gói anonymous** trong 1 lần gọi: sinh GLB thật `4.096.272 bytes`, `94.614` tris, 2× texture WebP `1024×1024` |
| `stabilityai/stable-fast-3d` (`sf3d`) | — | — | Probe trả `HTTP 404` |
| `stabilityai/triposr` (`triposr`) | — | — | Probe trả `HTTP 503` |

## 2. Quy chuẩn token & giới hạn miễn phí

- Dùng chế độ `--anonymous` trước. Khi cần hạn mức ZeroGPU cao hơn (ví dụ chạy trực tiếp `microsoft/TRELLIS.2` hoặc thử multi-view/nhân vật khác T-301…T-310), tạo token **Free** tại Hugging Face (`Settings → Access Tokens`, quyền Read) và nhập qua biến môi trường bí mật `HF_TOKEN` trong môi trường chạy.
- Không dán token vào chat, không in qua `echo`, không lưu vào file `.env` hay commit vào repo.
- Sau khi có `HF_TOKEN`: kiểm tra xác thực bằng `python3 scripts/hf_asset_probe.py --provider trellis2_cuda`.
- Không mua HF PRO, không dùng paid endpoint, không retry liên tục khi gặp lỗi hết quota ZeroGPU.

## 3. Lệnh tái lập pipeline T-311 (Chiến Sĩ — `hero_warrior_m`)

```bash
# 1. Kiểm tra kết nối read-only
python3 scripts/hf_asset_probe.py --anonymous --provider trellis2_cuda

# 2. Sinh GLB thô từ ảnh RGBA đã tách nền (1024x1024, chỉ 1 nhân vật góc trước)
"$SCRATCH/venv-hf/bin/python" -u scripts/hf_generate_glb.py \
  --input "$SCRATCH/warrior_front_rgba.png" \
  --out "$SCRATCH/warrior_raw_trellis2.glb" \
  --space suvadityamuk/trellis2-cuda \
  --anonymous \
  --decimation-target 100000 \
  --texture-size 1024 \
  --seed 42

# 3. Chuẩn hóa hình học, decimate ~16k tris, dựng xương tương thích KayKit, skin & retarget 11 clip
blender --background --python scripts/blender_process_hero.py -- \
  --in "$SCRATCH/warrior_raw_trellis2.glb" \
  --out "$SCRATCH/hero_warrior_m_processed.glb" \
  --anim-lib assets/animations/anim_kaykit_rig_medium.glb \
  --target-tris 16000 \
  --target-height 1.85 \
  --tex-size 1024

# 4. Nén meshopt, cập nhật manifest và kiểm tra hợp lệ (D-017: MIT có attribution)
VENDOR_ROOT="$SCRATCH" node scripts/import-assets.mjs --only hero_warrior_m
npm run assets:validate
```

**Lưu ý kỹ thuật đã xử lý trong `scripts/blender_process_hero.py`:**
- Port `trellis2-cuda` xuất hai cụm tách rời dọc trục `Y_blender` (một cụm đầy đủ 2 tay ở `negY` với `52.818` faces, một cụm cụt tay ở `posY`); script tự cô lập cụm đầy đủ (`isolate_primary_cluster`).
- `assets/animations/anim_kaykit_rig_medium.glb` nén `EXT_meshopt_compression` (Blender 4.0.2 không nạp trực tiếp), nên script tự giải mã tạm qua `@gltf-transform/core` + `meshoptimizer`.
- Bảo vệ trọng số áo choàng sau lưng và vạt khố trước không dính vào gót/bắp chân, đồng thời retarget theo tỉ lệ chiều dài chân (`dst_leg/src_leg ≈ 1.692`) và giữ đúng hướng trục xương KayKit.

## 4. Sản phẩm thử nghiệm & đánh giá trung thực (`hero_warrior_m`)

- **File:** `assets/characters/hero_warrior_m.glb` (`853.088 bytes`, `15.989` tam giác, `23` xương, `11` clip Chiến Sĩ, `2× 1024×1024 image/webp`, `EXT_meshopt_compression`, giấy phép `MIT` theo D-017).
- **Ảnh nghiệm thu từ game thật** (`/?harness=preview` và `/?harness=world` trên Chromium + SwiftShader): `screenshots/34-t311-warrior-front.png` … `39-t311-warrior-world.png`.
- **Điểm đạt so với `docs/ART_DIRECTION.md`:**
  - Tỷ lệ thân người ~5–6 đầu khớp concept hơn hẳn KayKit 2,5 đầu; bộ giáp đỏ-đen-bạc-vàng và áo choàng rồng đỏ giữ đúng nhận diện ở cả 4 góc và trong Thành Gió Bắc.
  - Đạt chuẩn ngân sách kỹ thuật (`15.989` tris trong mức 12–20k, texture WebP `1024×1024`, chân tại `y=0`, cao `1.85m`, có đủ 11 animation clip không báo lỗi console/pageerror).
- **Điểm chưa đạt (lý do giữ nguyên `char_knight` trong `src/data/classes.ts` chờ duyệt):**
  - Sinh từ 1 ảnh mặt trước nên phía sau đầu thiếu phần tóc dài phủ gáy như turnaround concept và khuôn mặt ở cận cảnh chưa sắc nét mắt anime.
  - Ở động tác chạy mạnh (`Running_A` lúc nhấc gối cao), một góc nhỏ vạt dưới áo choàng vẫn có xu hướng kéo nhẹ theo đùi/gối (đã sạch hoàn toàn phần gót/giày ở `idle` và `cast`).
  - Chưa có mesh vũ khí/mũ rời gắn theo `KAYKIT_ATTACH` (`handslot.l/r` đã tạo sẵn để gắn GLB vũ khí riêng ở bước sau).
  - Cần chủ dự án xem ảnh chụp thực tế (`34..39`) để quyết định giữa: giữ hướng anime chi tiết (và nâng cấp môi trường đồng bộ) hay tinh chỉnh tiếp với `HF_TOKEN` + đa góc ảnh cho T-301…T-310.
