/**
 * Kịch bản AI boss — thuần dữ liệu/logic, được combat engine gọi tại các mốc HP.
 * Mỗi boss có giai đoạn (phase) và hành vi riêng.
 */
export interface BossPhase {
  /** Kích hoạt khi HP% <= ngưỡng (một lần). */
  hpPct: number;
  text: string;
  /** Hiệu ứng khi vào phase. */
  enrage?: { atkPct: number; spdPct: number };
  summon?: { species: string; count: number; levelOffset: number };
  rage?: number;
  cleanse?: boolean;
  shieldPct?: number;
}

export interface BossScript {
  id: string;
  phases: BossPhase[];
  /** Ưu tiên kỹ năng theo thứ tự (nếu sẵn sàng). */
  skillOrder?: string[];
}

export const BOSS_SCRIPTS: Record<string, BossScript> = {
  orc_warlord: {
    id: 'orc_warlord',
    phases: [
      { hpPct: 60, text: 'Orc Đại Tướng thổi tù và: "Quân tiếp viện, xông lên!"', summon: { species: 'orc_warrior', count: 1, levelOffset: -2 } },
      { hpPct: 50, text: 'Orc Đại Tướng CUỒNG NỘ! Công +30%, Tốc độ +20%', enrage: { atkPct: 30, spdPct: 20 }, rage: 50 },
    ],
    skillOrder: ['boss_orc_armorbreak', 'boss_orc_warcry'],
  },
  flower_fairy: {
    id: 'flower_fairy',
    phases: [
      { hpPct: 75, text: 'Hoa Tiên Tử triệu hồi Nấm Tinh!', summon: { species: 'shroom_sprite', count: 2, levelOffset: -3 } },
      { hpPct: 40, text: 'Hoa Tiên Tử nở rộ, thanh tẩy bản thân', cleanse: true, shieldPct: 15 },
    ],
  },
  unicorn: {
    id: 'unicorn',
    phases: [
      { hpPct: 70, text: 'Độc Giác Thú gọi Tinh Linh Ánh Sáng!', summon: { species: 'light_sprite', count: 2, levelOffset: -3 } },
      { hpPct: 35, text: 'Sừng Độc Giác Thú bừng sáng — thanh tẩy và cuồng nộ!', cleanse: true, shieldPct: 15, enrage: { atkPct: 20, spdPct: 10 } },
    ],
  },
  mummy_king: {
    id: 'mummy_king',
    phases: [
      { hpPct: 70, text: 'Xác Ướp Vương gọi Vệ Binh Lăng Mộ!', summon: { species: 'tomb_guard', count: 2, levelOffset: -2 } },
      { hpPct: 35, text: 'Lời nguyền cổ đại bùng phát!', enrage: { atkPct: 25, spdPct: 10 } },
    ],
  },
  medusa: {
    id: 'medusa',
    phases: [{ hpPct: 50, text: 'Medusa tháo khăn che mắt — ánh nhìn hóa đá!', enrage: { atkPct: 20, spdPct: 20 }, rage: 100 }],
  },
  bahamut: {
    id: 'bahamut',
    phases: [
      { hpPct: 75, text: 'Bahamut gầm thét — giai đoạn 2: Long tức tích tụ!', rage: 100 },
      { hpPct: 50, text: 'Bahamut gọi Rồng Con!', summon: { species: 'dragon_whelp', count: 2, levelOffset: -3 } },
      { hpPct: 25, text: 'Bahamut thức tỉnh hoàn toàn — giai đoạn cuối!', enrage: { atkPct: 40, spdPct: 25 }, rage: 100, cleanse: true },
    ],
  },
};
