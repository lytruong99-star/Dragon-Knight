# T-311 — Hugging Face Asset Factory

Mục tiêu: tạo model chibi từ concept hiện có, không dùng API trả phí. Không thay asset hiện tại trước nghiệm thu. Đây là bản chuẩn bị, chưa có GLB mới, chưa chạy inference.

## 1. Kiểm tra kết nối

- Dùng token mới qua biến môi trường HF_TOKEN, không dùng token từng xuất hiện trong chat, không in token, không ghi vào repo.
- Nếu chưa có token, có thể thử API công khai: `python3 scripts/hf_asset_probe.py --anonymous`.
- Sau khi có secret: `python3 scripts/hf_asset_probe.py`.
- Nếu proxy chặn Hugging Face, ghi HTTP status hoặc loại lỗi; không tìm cách né hạn chế.
- Hạn mức ZeroGPU có thể thay đổi; chỉ dùng hạn mức miễn phí, dừng khi hết. Không mua credit, không chạy paid endpoint.
- Tham khảo https://huggingface.co/docs/hub/en/spaces-api-endpoints và https://huggingface.co/spaces/microsoft/TRELLIS.2.

## 2. Antigravity thực hiện

1. Đọc HANDOVER, AGENTS, ART_DIRECTION, ASSET_PIPELINE và bảng nhiệm vụ. Chọn T-301 làm thử nghiệm sau khi nhận việc theo quy tắc repo.
2. Dùng ảnh concept Chiến Sĩ trong docs/concept; tách đúng một nhân vật, nền sạch, ưu tiên ảnh alpha. Không tải lên ảnh cá nhân hay bí mật.
3. Cài gradio_client trong venv riêng. Dùng Client("microsoft/TRELLIS.2", token=os.environ.get("HF_TOKEN")) theo phiên bản client hiện hành. Nếu chưa có token, thử public Space với Client("microsoft/TRELLIS.2"). Chạy view_api() và đối chiếu app.py hiện hành. Không đoán tên endpoint hay tham số. TRELLIS.2 cần tạo asset và xuất GLB; giữ cùng client/session nếu API phụ thuộc Gradio state. Nếu API không hỗ trợ đầy đủ, ghi blocker.
4. Chỉ thử một model trước; tránh retry liên tục. Nếu hết quota, dừng inference. Stable Fast 3D hoặc TripoSR là dự phòng, chỉ khi kiểm tra được giấy phép và quota. Không khẳng định asset đạt chuẩn khi chỉ có ảnh xem trước.
5. Kiểm tra file GLB thật, hình học, UV, texture, PBR, mặt sau; dùng Blender headless để sửa topology, chuẩn hóa kích thước/gốc tọa độ, rig và retarget animation. Model sinh từ ảnh không mặc nhiên có rig hay animation.
6. Nghiệm thu theo docs/ASSET_PIPELINE.md: nhân vật 12–20k tam giác, texture atlas 1024, +Y up, idle/walk/run/attack/cast/hit/death phù hợp; kiểm tra clipping, trượt chân. Kiểm tra điều khoản model/Space và nguồn ảnh; ghi provenance và giấy phép. Không gán CC0 nếu chưa có cơ sở.
7. Dùng pipeline import sẵn, cập nhật manifest và CREDITS, chạy typecheck, test, assets:validate, build và E2E nếu cần. Render 4 góc từ game thật. Không merge main khi chưa được chủ dự án duyệt đồ họa.
8. Khi thành công với T-301, mở rộng T-302–T-310 theo task board. Lưu trạng thái và kết quả thực tế để tiếp tục khi phiên cloud bị ngắt.

Không đưa token vào frontend, log, lệnh echo hay file .env được commit. Không thay đổi gameplay trong nhiệm vụ thử nghiệm.
