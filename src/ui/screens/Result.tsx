import { DB } from '../../data';
import { PROGRESSION } from '../../data/config';
import { Btn, fmt, ItemSlot, useGame } from '../common';
import { petDisplayName } from '../../pets/pets';

export function ResultScreen() {
  const s = useGame();
  const r = s.ui.result!;
  const w = r.rewards;
  const save = s.save!;
  const mvp = [...w.stats].filter((x) => x.side === 'A').sort((a, b) => b.dmgDealt + b.healDone - (a.dmgDealt + a.healDone))[0];
  return (
    <div className={`result-wrap ${w.win ? 'win' : 'lose'}`}>
      <div className="result-card ornate">
        <h1 className="result-title">{w.win ? 'CHIẾN THẮNG' : 'THẤT BẠI'}</h1>
        {r.ctx.kind === 'arena' ? (
          <p className="muted">Đấu Trường luyện tập (đối thủ AI). {w.arena?.capped ? 'Đã đạt giới hạn thưởng hôm nay.' : ''} Điểm hạng {w.arena && w.arena.rating > 0 ? '+' : ''}{w.arena?.rating ?? 0}</p>
        ) : null}
        {w.win && (
          <div className="rewards">
            {w.exp > 0 && <div className="rw"><b>EXP</b><span>+{fmt(w.exp)}</span></div>}
            {w.gold > 0 && <div className="rw"><b>Vàng</b><span>+{fmt(w.gold)}</span></div>}
            {w.petExp > 0 && <div className="rw"><b>EXP Pet</b><span>+{fmt(w.petExp)}</span></div>}
            {w.arena && w.arena.rep > 0 && <div className="rw"><b>Danh vọng</b><span>+{w.arena.rep}</span></div>}
          </div>
        )}
        {w.levelsGained > 0 && <div className="levelup">LÊN CẤP! Cấp {save.player.level} · +{w.levelsGained * PROGRESSION.skillPointsPerLevel} điểm kỹ năng</div>}
        {w.petLevels.filter((p) => p.gained > 0).map((p) => {
          const pet = save.pets.find((x) => x.uid === p.uid);
          return pet ? <div key={p.uid} className="levelup pet">{petDisplayName(pet)} lên cấp {pet.level}!</div> : null;
        })}
        {w.items.length > 0 && (
          <div className="loot">
            <h4>Chiến lợi phẩm</h4>
            <div className="row gap wrap">{w.items.map((it) => <div key={it.itemId} className="loot-item"><ItemSlot itemId={it.itemId} qty={it.qty} small /><span>{DB.items.get(it.itemId).name}</span></div>)}</div>
          </div>
        )}
        {w.albumUnlocked.length > 0 && <p className="good">Album mở khóa: {w.albumUnlocked.map((x) => DB.species.get(x).name).join(', ')}</p>}
        {w.challengeWon && <p className="good">Đã mở quyền triệu hồi {DB.species.get(w.challengeWon).name}!</p>}
        {w.questsReady.length > 0 && <p className="good">Nhiệm vụ sẵn sàng trả: {w.questsReady.map((q) => DB.quests.get(q).name).join(', ')}</p>}
        {!w.win && (
          <ul className="tips">
            <li>Nâng cấp trang bị tại Lò Rèn (Brom) và kỹ năng tại Học viện.</li>
            <li>Triệu hồi thêm pet ở Album, đặt pet chịu đòn ở hàng trước trong Đội hình.</li>
            <li>Kích hoạt Long Ấn và thử tốc độ ×1 với chế độ Thủ công để chọn mục tiêu.</li>
          </ul>
        )}
        <table className="dmg-table">
          <thead><tr><th>Đơn vị</th><th>Sát thương</th><th>Hồi máu</th><th>Chịu đòn</th></tr></thead>
          <tbody>
            {w.stats.filter((x) => x.side === 'A').map((x) => (
              <tr key={x.uid} className={x.uid === mvp?.uid ? 'mvp' : ''}><td>{x.name}{x.uid === mvp?.uid ? ' ★' : ''}</td><td>{fmt(x.dmgDealt)}</td><td>{fmt(x.healDone)}</td><td>{fmt(x.dmgTaken)}</td></tr>
            ))}
          </tbody>
        </table>
        <Btn kind="primary" onClick={() => s.closeResult()}>Tiếp tục</Btn>
      </div>
    </div>
  );
}
