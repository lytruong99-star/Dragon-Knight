import { Panel } from '../common';

export function Credits({ onClose }: { onClose: () => void }) {
  return (
    <Panel title="Giấy phép & Ghi công" icon="quests" onClose={onClose}>
      <div className="prose">
        <p>Mã nguồn, thiết kế gameplay, cốt truyện, văn bản tiếng Việt, icon vector, nhạc và hiệu ứng âm thanh (tổng hợp thủ tục bằng Web Audio) được viết mới cho dự án này.</p>
        <h4>Mô hình 3D</h4>
        <ul>
          <li><b>KayKit</b> — Kay Lousberg: Adventurers Character Pack 1.0, Skeletons Character Pack 1.0, Medieval Hexagon Pack 1.0, Dungeon Remastered 1.0 — <i>CC0 1.0</i>.</li>
          <li><b>Quaternius</b>: Ultimate Monsters, Animal Pack, Monster Pack — <i>CC0 1.0</i>.</li>
          <li><b>Free Animated Dragons</b> — vinish.dev, <i>CC BY 4.0</i>. Ghi công: “Dragon models by vinish.dev (https://vinish.dev/free-3d-models/dragons), licensed under CC BY 4.0.”</li>
          <li><b>T-311 HF Asset Factory (Thử nghiệm Chiến Sĩ)</b> — <i>MIT</i>. Ghi công: “Generated with microsoft/TRELLIS.2-4B (MIT License) via suvadityamuk/trellis2-cuda (Apache-2.0); rigged and retargeted from KayKit Rig_Medium (CC0-1.0).”</li>
        </ul>
        <h4>Phông chữ</h4>
        <ul>
          <li>Be Vietnam Pro — SIL Open Font License 1.1.</li>
          <li>Cormorant Garamond — SIL Open Font License 1.1.</li>
        </ul>
        <p className="muted">Đây là dự án fan-made lấy cảm hứng từ cơ chế của Tamer Saga (PopPace, đã đóng cửa 2017). Không sử dụng tài nguyên, tên nhân vật, hình ảnh hay âm thanh gốc của trò chơi đó. Danh sách đầy đủ: assets/manifest.json và CREDITS.md.</p>
      </div>
    </Panel>
  );
}
