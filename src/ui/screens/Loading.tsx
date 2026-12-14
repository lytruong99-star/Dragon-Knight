import { useGame } from '../common';

const TIPS = [
  'Mẹo: Kéo một ngón để xoay camera 360°, chụm hai ngón để thu phóng.',
  'Mẹo: Chạm vào mặt đất để tự đi tới, chạm NPC/quái để tự tìm đường.',
  'Mẹo: Đánh bại quái một lần để mở Album, thắng trận Khiêu Chiến để mở quyền triệu hồi.',
  'Mẹo: Hàng trước (gần địch) chịu đòn trước — đặt pet trâu bò ở tiền tuyến.',
  'Mẹo: Rage đầy sẽ tự tung Tuyệt Kỹ. Trận đấu có thể tăng tốc ×2/×4.',
  'Mẹo: Thành Gió Bắc là khu an toàn — không có quái và không thể giao chiến ngoài thế giới.',
];

export function Loading() {
  const s = useGame();
  const l = s.ui.loading!;
  const tip = TIPS[Math.floor(Date.now() / 8000) % TIPS.length];
  return (
    <div className="loading-screen">
      <div className="loading-card ornate">
        {l.title && <h1 className="title-font">{l.title}</h1>}
        {l.desc && <p className="muted">{l.desc}</p>}
        <div className="bar bar-exp big"><i style={{ width: `${Math.round(l.progress * 100)}%` }} /><span>{Math.round(l.progress * 100)}% · {l.label}</span></div>
        <p className="tip">{tip}</p>
      </div>
    </div>
  );
}
