/** RNG có hạt giống (mulberry32) — tất định để kiểm thử và tái hiện trận đấu. */
export class Rng {
  private s: number;
  constructor(seed: number = Date.now() >>> 0) {
    this.s = seed >>> 0;
  }
  get state(): number {
    return this.s;
  }
  set state(v: number) {
    this.s = v >>> 0;
  }
  /** [0,1) */
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }
  int(min: number, maxInclusive: number): number {
    return Math.floor(this.range(min, maxInclusive + 1));
  }
  chance(pct: number): boolean {
    return this.next() * 100 < pct;
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  shuffle<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
}

let uidCounter = 0;
/** ID ổn định cho thực thể sinh ra trong game (pet, item...). */
export function makeUid(prefix: string, rng?: Rng): string {
  uidCounter = (uidCounter + 1) % 1e6;
  const r = rng ? Math.floor(rng.next() * 1e9) : Math.floor(Math.random() * 1e9);
  return `${prefix}_${Date.now().toString(36)}${uidCounter.toString(36)}${r.toString(36)}`;
}
