import { PERCENT_STATS, STAT_KEYS, type StatBlock, type StatKey } from './stats';

/** Áp thưởng %: chỉ số thường nhân theo %, chỉ số dạng % (crit, dodge…) cộng thẳng điểm. */
export function applyPctBonus(s: StatBlock, pct: Partial<Record<StatKey, number>>, mul = 1): StatBlock {
  const r = { ...s };
  for (const k of STAT_KEYS) {
    const v = pct[k];
    if (v == null) continue;
    if (PERCENT_STATS.has(k)) r[k] += v * mul;
    else r[k] = r[k] * (1 + (v * mul) / 100);
  }
  return r;
}

export function mergePct(...parts: Partial<Record<StatKey, number>>[]): Partial<Record<StatKey, number>> {
  const out: Partial<Record<StatKey, number>> = {};
  for (const p of parts) for (const k of STAT_KEYS) if (p[k] != null) out[k] = (out[k] ?? 0) + (p[k] as number);
  return out;
}
