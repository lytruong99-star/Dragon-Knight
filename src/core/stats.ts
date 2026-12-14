/** Bộ chỉ số chiến đấu. Các chỉ số % (crit, acc, dodge, block, critDmg) tính theo đơn vị phần trăm. */
export interface StatBlock {
  hp: number;
  patk: number;
  matk: number;
  pdef: number;
  mdef: number;
  spd: number;
  crit: number;
  acc: number;
  dodge: number;
  block: number;
  critDmg: number;
}

export type StatKey = keyof StatBlock;
export const STAT_KEYS: StatKey[] = ['hp', 'patk', 'matk', 'pdef', 'mdef', 'spd', 'crit', 'acc', 'dodge', 'block', 'critDmg'];

export const STAT_LABEL: Record<StatKey, string> = {
  hp: 'Sinh lực',
  patk: 'Công vật lý',
  matk: 'Công phép',
  pdef: 'Thủ vật lý',
  mdef: 'Thủ phép',
  spd: 'Tốc độ',
  crit: 'Chí mạng %',
  acc: 'Chính xác %',
  dodge: 'Né tránh %',
  block: 'Đỡ đòn %',
  critDmg: 'ST chí mạng %',
};

export const PERCENT_STATS = new Set<StatKey>(['crit', 'acc', 'dodge', 'block', 'critDmg']);

export function emptyStats(): StatBlock {
  return { hp: 0, patk: 0, matk: 0, pdef: 0, mdef: 0, spd: 0, crit: 0, acc: 0, dodge: 0, block: 0, critDmg: 0 };
}

export function baseCombatStats(): StatBlock {
  return { hp: 0, patk: 0, matk: 0, pdef: 0, mdef: 0, spd: 0, crit: 5, acc: 95, dodge: 5, block: 0, critDmg: 150 };
}

/** Khối chỉ số đầy đủ: giá trị mặc định (crit/acc/dodge/critDmg…) bị GHI ĐÈ — không cộng — bởi khối từ dữ liệu. */
export function withDefaults(b: Partial<StatBlock>): StatBlock {
  const r = baseCombatStats();
  for (const k of STAT_KEYS) if (b[k] != null) r[k] = b[k] as number;
  return r;
}

export function addStats(a: StatBlock, b: Partial<StatBlock>, mul = 1): StatBlock {
  const r = { ...a };
  for (const k of STAT_KEYS) if (b[k] != null) r[k] += (b[k] as number) * mul;
  return r;
}

/** Nhân các chỉ số cơ bản (không áp dụng cho chỉ số %). */
export function scaleStats(a: StatBlock, pct: Partial<Record<StatKey, number>>): StatBlock {
  const r = { ...a };
  for (const k of STAT_KEYS) if (pct[k] != null) r[k] = r[k] * (1 + (pct[k] as number) / 100);
  return r;
}

export function roundStats(a: StatBlock): StatBlock {
  const r = { ...a };
  for (const k of STAT_KEYS) r[k] = PERCENT_STATS.has(k) ? Math.round(r[k] * 10) / 10 : Math.round(r[k]);
  return r;
}

/** Điểm lực chiến tổng hợp để hiển thị. */
export function powerScore(s: StatBlock): number {
  return Math.round(
    s.hp * 0.2 + s.patk * 1.6 + s.matk * 1.6 + s.pdef * 1.1 + s.mdef * 1.1 + s.spd * 2 + s.crit * 8 + s.dodge * 6 + s.block * 5 + (s.critDmg - 150) * 2,
  );
}
