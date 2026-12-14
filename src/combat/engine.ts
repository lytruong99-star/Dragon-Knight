import { Rng } from '../core/rng';
import type { StatKey } from '../core/stats';
import { DB } from '../data';
import type { EffectDef, SkillDef, StatusId } from '../data/schema';
import { COMBAT_CONFIG as CFG } from '../data/config';
import { BOSS_SCRIPTS } from '../bosses/scripts';
import {
  DEBUFFS, HARD_CC, depthOf, laneOf,
  type BattleEvent, type BattleSetup, type CombatantInput, type ManualDecision, type Side, type StatusInst, type TeamEffects, type Unit, type UnitSnapshot,
} from './types';

const other = (s: Side): Side => (s === 'A' ? 'B' : 'A');

export function snapshot(u: Unit): UnitSnapshot {
  return {
    uid: u.uid, name: u.name, side: u.side, slot: u.slot, level: u.level, kind: u.kind, modelId: u.modelId, speciesId: u.speciesId, classId: u.classId,
    maxHp: u.maxHp, hp: u.hp, rage: u.rage, rageThreshold: u.rageThreshold, shield: u.shield,
  };
}

/**
 * Combat engine theo lượt, tất định theo seed. Mỗi lần gọi step() thực hiện đúng MỘT lượt hành động
 * (kèm sự kiện bắt đầu vòng nếu cần) và trả về danh sách BattleEvent để tầng hiển thị diễn hoạt.
 * Không tạo trước kết quả: mọi sát thương/hồi máu được tính tại thời điểm hành động.
 */
export class Battle {
  readonly units: Unit[] = [];
  readonly rng: Rng;
  readonly log: BattleEvent[] = [];
  round = 0;
  over = false;
  winner: Side | 'draw' | null = null;
  private queue: string[] = [];
  private teams: Record<Side, TeamEffects>;
  readonly maxRounds: number;
  private firedPhases = new Set<string>();

  constructor(private setup: BattleSetup) {
    this.rng = new Rng(setup.seed);
    this.teams = { A: setup.teamA ?? {}, B: setup.teamB ?? {} };
    this.maxRounds = setup.maxRounds ?? CFG.maxRounds;
    for (const c of [...setup.a, ...setup.b]) this.units.push(this.makeUnit(c));
    const start: BattleEvent[] = [{ t: 'start', units: this.units.map(snapshot) }];
    for (const side of ['A', 'B'] as Side[]) {
      const pct = this.teams[side].startShieldPct;
      if (pct) for (const u of this.alive(side)) start.push(...this.addShield(u, u, Math.round((u.maxHp * pct) / 100)));
    }
    this.log.push(...start);
  }

  private makeUnit(c: CombatantInput): Unit {
    let maxHp = Math.max(1, Math.round(c.stats.hp));
    for (const p of c.passives) if (p.type === 'tough') maxHp = Math.round(maxHp * (1 + p.value / 100));
    return { ...c, maxHp, hp: maxHp, rage: c.startRage ?? 0, shield: 0, alive: true, statuses: [], cooldowns: {}, flags: {}, dmgDealt: 0, healDone: 0, dmgTaken: 0 };
  }

  get(uid: string): Unit {
    const u = this.units.find((x) => x.uid === uid);
    if (!u) throw new Error('unit ' + uid);
    return u;
  }

  alive(side?: Side): Unit[] {
    return this.units.filter((u) => u.alive && (!side || u.side === side));
  }

  // ------------------------------------------------------------------ chỉ số hiệu lực
  has(u: Unit, s: StatusId): StatusInst | undefined {
    return u.statuses.find((x) => x.id === s);
  }

  stat(u: Unit, k: StatKey): number {
    let v = u.stats[k];
    let pct = 0;
    for (const s of u.statuses) {
      switch (s.id) {
        case 'atkUp': if (k === 'patk' || k === 'matk') pct += s.value; break;
        case 'matkUp': if (k === 'matk') pct += s.value; break;
        case 'atkDown': if (k === 'patk' || k === 'matk') pct -= s.value; break;
        case 'defUp': if (k === 'pdef' || k === 'mdef') pct += s.value; break;
        case 'defDown': if (k === 'pdef' || k === 'mdef') pct -= s.value; break;
        case 'petrify': if (k === 'pdef' || k === 'mdef') pct += 50; break;
        case 'spdUp': if (k === 'spd') pct += s.value; break;
        case 'slow': if (k === 'spd') pct -= s.value || CFG.slowDefault; break;
        case 'enrage': if (k === 'patk' || k === 'matk') pct += s.value; if (k === 'spd') pct += s.value * 0.66; break;
        case 'critUp': if (k === 'crit') v += s.value; break;
        case 'dodgeUp': if (k === 'dodge') v += s.value; break;
      }
    }
    for (const p of u.passives) {
      switch (p.type) {
        case 'lowHpDefense': if ((k === 'pdef' || k === 'mdef') && (u.hp / u.maxHp) * 100 < (p.value2 ?? 50)) pct += p.value; break;
        case 'rageMagic': if (k === 'matk') pct += p.value * u.rage; break;
        case 'eagleEye': if (k === 'acc') v += p.value; if (k === 'crit') v += p.value2 ?? 0; break;
        case 'firstStrike': if (k === 'spd') pct += p.value; break;
        case 'evasive': if (k === 'dodge') v += p.value; break;
      }
    }
    if (k === 'dodge') v += this.teams[u.side].dodgeAura ?? 0;
    return Math.max(0, v * (1 + pct / 100));
  }

  // ------------------------------------------------------------------ vòng / lượt
  peekNextActor(): Unit | null {
    if (this.over) return null;
    for (const uid of this.queue) {
      const u = this.get(uid);
      if (u.alive) return u;
    }
    return null;
  }

  private startRound(ev: BattleEvent[]) {
    this.round++;
    if (this.round > this.maxRounds) {
      this.finish('draw', ev);
      return;
    }
    ev.push({ t: 'round', round: this.round });
    const order = this.alive().map((u) => ({ u, k: this.stat(u, 'spd') + this.rng.next() * 0.5 }));
    order.sort((a, b) => b.k - a.k);
    this.queue = order.map((o) => o.u.uid);
    for (const side of ['A', 'B'] as Side[]) {
      const every = this.teams[side].periodicCleanse;
      if (every && this.round > 1 && (this.round - 1) % every === 0) for (const u of this.alive(side)) ev.push(...this.cleanse(u, 1));
    }
  }

  /** Thực hiện một lượt. `manual` chỉ áp dụng khi đơn vị kế tiếp là đơn vị phe A do người chơi điều khiển. */
  step(manual?: ManualDecision): BattleEvent[] {
    const ev: BattleEvent[] = [];
    if (this.over) return ev;
    let actor: Unit | null = null;
    let guard = 0;
    while (!actor && !this.over && guard++ < 5) {
      while (this.queue.length) {
        const u = this.get(this.queue.shift()!);
        if (u.alive) { actor = u; break; }
      }
      if (!actor) this.startRound(ev);
    }
    if (!actor || this.over) { this.log.push(...ev); return ev; }

    ev.push({ t: 'turn', uid: actor.uid });
    this.turnStart(actor, ev);
    if (actor.alive && !this.over) {
      const cc = actor.statuses.find((s) => HARD_CC.has(s.id));
      if (cc) ev.push({ t: 'skip', uid: actor.uid, reason: cc.id });
      else this.act(actor, manual, ev);
    }
    if (actor.alive) this.turnEnd(actor, ev);
    this.checkEnd(ev);
    this.log.push(...ev);
    return ev;
  }

  /** Bắt đầu hiệp mới nếu hàng đợi đã hết (để giao diện biết trước ai hành động kế tiếp ở chế độ thủ công). */
  prepareNext(): BattleEvent[] {
    const ev: BattleEvent[] = [];
    if (this.over) return ev;
    this.queue = this.queue.filter((uid) => this.get(uid).alive);
    if (!this.queue.length) this.startRound(ev);
    this.log.push(...ev);
    return ev;
  }

  runToEnd(maxSteps = 2000): BattleEvent[] {
    const all: BattleEvent[] = [];
    let n = 0;
    while (!this.over && n++ < maxSteps) all.push(...this.step());
    return all;
  }

  private turnStart(u: Unit, ev: BattleEvent[]) {
    for (const s of [...u.statuses]) {
      if ((s.id === 'poison' || s.id === 'burn') && u.alive) {
        const src = this.units.find((x) => x.uid === s.src);
        this.applyRawDamage(src ?? u, u, Math.max(1, Math.round(s.value)), s.id === 'burn' ? 'magical' : 'physical', ev, 'dot');
      }
      if (s.id === 'regen' && u.alive) this.healUnit(u, u, Math.round((u.maxHp * s.value) / 100), ev, true);
    }
    for (const p of u.passives) {
      if (!u.alive) break;
      if (p.type === 'regen') this.healUnit(u, u, Math.round((u.maxHp * p.value) / 100), ev, true);
      if (p.type === 'manaFlow') this.gainRage(u, p.value, ev);
    }
  }

  private turnEnd(u: Unit, ev: BattleEvent[]) {
    for (const k of Object.keys(u.cooldowns)) if (u.cooldowns[k] > 0) u.cooldowns[k]--;
    for (const s of [...u.statuses]) {
      s.turns--;
      if (s.turns <= 0) {
        u.statuses.splice(u.statuses.indexOf(s), 1);
        ev.push({ t: 'statusEnd', tgt: u.uid, status: s.id });
      }
    }
  }

  // ------------------------------------------------------------------ AI chọn hành động
  skillLevel(u: Unit, id: string): number {
    if (u.ultimate?.id === id) return u.ultimate.level;
    return u.skills.find((s) => s.id === id)?.level ?? 1;
  }

  canUse(u: Unit, sk: SkillDef): boolean {
    if (sk.kind === 'basic') return true;
    if (this.has(u, 'silence')) return false;
    if (sk.kind === 'ultimate') return u.rage >= u.rageThreshold;
    const cd = u.cooldowns[sk.id] ?? sk.initialCooldown;
    return cd <= 0;
  }

  availableSkills(u: Unit): SkillDef[] {
    const out: SkillDef[] = [];
    if (u.ultimate) {
      const s = DB.skills.get(u.ultimate.id);
      if (this.canUse(u, s)) out.push(s);
    }
    for (const r of u.skills) {
      const s = DB.skills.get(r.id);
      if (s.kind === 'active' && this.canUse(u, s)) out.push(s);
    }
    out.push(DB.skills.get(u.basicSkill));
    return out;
  }

  decide(u: Unit): SkillDef {
    const avail = this.availableSkills(u);
    const ult = avail.find((s) => s.kind === 'ultimate');
    if (ult) {
      // Ultimate hồi máu: chỉ dùng khi có đồng minh bị thương
      const healUlt = ult.effects.some((e) => e.type === 'heal');
      if (!healUlt || this.alive(u.side).some((a) => a.hp / a.maxHp < 0.8)) return ult;
    }
    const allies = this.alive(u.side);
    const lowest = Math.min(...allies.map((a) => (a.hp / a.maxHp) * 100));
    const hasDeadAlly = this.units.some((x) => x.side === u.side && !x.alive && !x.summoned);
    let actives = avail.filter((s) => s.kind === 'active');
    const order = u.bossAi ? BOSS_SCRIPTS[u.bossAi]?.skillOrder : undefined;
    if (order) {
      const rank = (id: string) => (order.indexOf(id) < 0 ? 999 : order.indexOf(id));
      actives = [...actives].sort((a, b) => rank(a.id) - rank(b.id));
    }
    for (const s of actives) {
      const heals = s.effects.some((e) => e.type === 'heal');
      if (heals) {
        const lvl = this.skillLevel(u, s.id);
        const canRevive = s.effects.some((e) => e.type === 'revive' && (e.minLevel ?? 0) <= lvl) && hasDeadAlly && !u.flags['revived'];
        if (lowest < (s.aiHealBelow ?? 60) || canRevive) return s;
        continue;
      }
      const selfBuff = s.target === 'self' && s.effects.some((e) => e.status === 'taunt');
      if (selfBuff && this.has(u, 'taunt')) continue;
      const allyBuff = s.target === 'ally' && s.effects.some((e) => e.type === 'status' && !DEBUFFS.has(e.status!));
      if (allyBuff && allies.length < 2 && !s.effects.some((e) => e.type === 'shield')) continue;
      return s;
    }
    return DB.skills.get(u.basicSkill);
  }

  // ------------------------------------------------------------------ chọn mục tiêu
  private orderByLane(attacker: Unit, cands: Unit[]): Unit[] {
    const lane = laneOf(attacker.slot);
    return [...cands].sort((a, b) => {
      const la = Math.abs(laneOf(a.slot) - lane), lb = Math.abs(laneOf(b.slot) - lane);
      if (la !== lb) return la - lb;
      if (depthOf(a.slot) !== depthOf(b.slot)) return depthOf(a.slot) - depthOf(b.slot);
      return laneOf(a.slot) - laneOf(b.slot);
    });
  }

  pickPrimary(u: Unit, sk: SkillDef, forced?: string): Unit | undefined {
    if (sk.target === 'self') return u;
    if (sk.target === 'ally' || sk.target === 'deadAlly') {
      const allies = this.alive(u.side);
      return allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    }
    const enemies = this.alive(other(u.side));
    if (!enemies.length) return undefined;
    if (forced) {
      const f = enemies.find((e) => e.uid === forced);
      if (f) return f;
    }
    if (sk.pattern !== 'all') {
      const taunts = enemies.filter((e) => this.has(e, 'taunt'));
      if (taunts.length) return this.orderByLane(u, taunts)[0];
    }
    switch (sk.priority) {
      case 'back': {
        const lane = laneOf(u.slot);
        return [...enemies].sort((a, b) => depthOf(b.slot) - depthOf(a.slot) || Math.abs(laneOf(a.slot) - lane) - Math.abs(laneOf(b.slot) - lane))[0];
      }
      case 'lowestHp': return [...enemies].sort((a, b) => a.hp - b.hp)[0];
      case 'lowestHpPct': return [...enemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot)[0];
      case 'random': return this.rng.pick(enemies);
      case 'highestAtk': return [...enemies].sort((a, b) => Math.max(this.stat(b, 'patk'), this.stat(b, 'matk')) - Math.max(this.stat(a, 'patk'), this.stat(a, 'matk')))[0];
      case 'lane': {
        const counts = [0, 1, 2].map((l) => enemies.filter((e) => laneOf(e.slot) === l).length);
        const max = Math.max(...counts);
        const myLane = laneOf(u.slot);
        const lane = counts[myLane] === max ? myLane : counts.indexOf(max);
        return this.orderByLane(u, enemies.filter((e) => laneOf(e.slot) === lane))[0];
      }
      default: return this.orderByLane(u, enemies)[0];
    }
  }

  expand(primary: Unit, sk: SkillDef): Unit[] {
    const pool = this.alive(primary.side);
    switch (sk.pattern) {
      case 'single': return [primary];
      case 'row': return pool.filter((e) => depthOf(e.slot) === depthOf(primary.slot));
      case 'column': return pool.filter((e) => laneOf(e.slot) === laneOf(primary.slot)).sort((a, b) => depthOf(a.slot) - depthOf(b.slot));
      case 'area': {
        const l = laneOf(primary.slot), d = depthOf(primary.slot);
        return pool.filter((e) => e === primary || (Math.abs(laneOf(e.slot) - l) + Math.abs(depthOf(e.slot) - d) === 1));
      }
      case 'all': return pool;
    }
  }

  // ------------------------------------------------------------------ thực thi
  private act(u: Unit, manual: ManualDecision | undefined, ev: BattleEvent[]) {
    let sk: SkillDef;
    let forced: string | undefined;
    if (manual && u.side === 'A') {
      const want = DB.skills.find(manual.skillId);
      sk = want && this.availableSkills(u).some((s) => s.id === want.id) ? want : this.decide(u);
      forced = manual.targetUid;
    } else sk = this.decide(u);

    const lvl = this.skillLevel(u, sk.id);
    const primary = this.pickPrimary(u, sk, forced);
    if (!primary) return;
    const targets = sk.damageType === 'none' && sk.target !== 'enemy' ? (sk.pattern === 'all' ? this.alive(u.side) : [primary]) : this.expand(primary, sk);
    ev.push({ t: 'action', uid: u.uid, skillId: sk.id, skillName: sk.name, kind: sk.kind, anim: sk.anim, vfx: sk.vfx, targets: targets.map((t) => t.uid), damageType: sk.damageType, pattern: sk.pattern });

    if (sk.kind === 'ultimate') u.rage = Math.max(0, u.rage - u.rageThreshold);
    if (sk.kind === 'active') u.cooldowns[sk.id] = sk.cooldown + 1;
    const rageGain = sk.kind === 'basic' ? CFG.rageOnBasic : sk.kind === 'active' ? CFG.rageOnSkill : 0;

    const hits = new Map<string, { miss: boolean; crit: boolean }>();
    if (sk.target === 'enemy' && sk.damageType !== 'none') {
      const power = sk.power + sk.powerPerLevel * (lvl - 1);
      for (const t of targets) {
        for (let h = 0; h < sk.hits; h++) {
          if (!t.alive) break;
          const r = this.attack(u, t, sk, power / sk.hits, ev);
          hits.set(t.uid, r);
        }
      }
    }
    for (const e of sk.effects) this.applyEffect(u, sk, e, lvl, targets, hits, ev);
    // Nội tại đánh thường
    if (sk.kind === 'basic') {
      for (const p of u.passives) {
        if (p.type !== 'poisonTouch' && p.type !== 'burnTouch') continue;
        for (const t of targets) {
          const h = hits.get(t.uid);
          if (!t.alive || !h || h.miss || !this.rng.chance(p.value)) continue;
          const id: StatusId = p.type === 'poisonTouch' ? 'poison' : 'burn';
          const base = p.type === 'poisonTouch' ? this.stat(u, 'patk') : this.stat(u, 'matk');
          ev.push(...this.addStatus(u, t, id, 2, Math.round(base * 0.2)));
        }
      }
    }
    if (rageGain) this.gainRage(u, rageGain, ev);
    if (u.kind === 'boss' || u.bossAi) this.checkPhases(u, ev);
  }

  private attack(a: Unit, t: Unit, sk: SkillDef, power: number, ev: BattleEvent[]): { miss: boolean; crit: boolean } {
    const physical = sk.damageType === 'physical';
    const dodge = this.stat(t, 'dodge') * (physical ? 1 : 0.5);
    const hitChance = Math.min(100, Math.max(CFG.minHit, this.stat(a, 'acc') - dodge));
    if (!this.rng.chance(hitChance)) {
      ev.push({ t: 'damage', src: a.uid, tgt: t.uid, amount: 0, crit: false, blocked: false, miss: true, dmgType: sk.damageType, absorbed: 0, hp: t.hp, source: 'skill' });
      return { miss: true, crit: false };
    }
    const atk = this.stat(a, physical ? 'patk' : 'matk');
    const def = this.stat(t, physical ? 'pdef' : 'mdef');
    const mitig = def / (def + CFG.defK0 + CFG.defK1 * a.level);
    let dmg = atk * power * (1 - mitig);
    let bonus = 0;
    for (const p of a.passives) if (p.type === 'packHunter') bonus += p.value * this.alive(a.side).filter((x) => x !== a && x.race === 'beast').length;
    for (const p of t.passives) if (p.type === 'spellShield' && !physical) bonus -= p.value;
    dmg *= 1 + bonus / 100;
    dmg *= 1 + (this.rng.next() * 2 - 1) * CFG.variance;
    const crit = this.rng.chance(this.stat(a, 'crit'));
    if (crit) dmg *= this.stat(a, 'critDmg') / 100;
    const blocked = physical && this.rng.chance(this.stat(t, 'block'));
    if (blocked) dmg *= 1 - CFG.blockReduction / 100;
    const amount = Math.max(1, Math.round(dmg));
    this.applyRawDamage(a, t, amount, sk.damageType, ev, 'skill', crit, blocked);
    // Phản đòn (gai)
    if (physical && sk.anim !== 'ranged' && a.alive && t !== a) {
      for (const p of t.passives) if (p.type === 'thorns') this.applyRawDamage(t, a, Math.max(1, Math.round((amount * p.value) / 100)), 'physical', ev, 'thorns');
    }
    // Long Ấn Hỏa: chí mạng có thể gây bỏng
    const boc = this.teams[a.side].burnOnCrit;
    if (crit && boc && t.alive && this.rng.chance(boc)) ev.push(...this.addStatus(a, t, 'burn', 2, Math.round(atk * 0.15)));
    return { miss: false, crit };
  }

  private applyRawDamage(a: Unit, t: Unit, amount: number, dmgType: string, ev: BattleEvent[], source: 'skill' | 'dot' | 'thorns', crit = false, blocked = false) {
    if (!t.alive) return;
    let absorbed = 0;
    if (t.shield > 0) {
      absorbed = Math.min(t.shield, amount);
      t.shield -= absorbed;
    }
    const real = amount - absorbed;
    t.hp = Math.max(0, t.hp - real);
    a.dmgDealt += amount;
    t.dmgTaken += amount;
    ev.push({ t: 'damage', src: a.uid, tgt: t.uid, amount, crit, blocked, miss: false, dmgType, absorbed, hp: t.hp, source });
    if (t.hp <= 0) {
      this.kill(t, ev);
      if (a !== t && a.alive) this.gainRage(a, CFG.rageOnKill, ev);
    } else {
      if (source === 'skill') this.gainRage(t, CFG.rageOnHit, ev);
      if (t.kind === 'boss' || t.bossAi) this.checkPhases(t, ev);
    }
  }

  private kill(t: Unit, ev: BattleEvent[]) {
    t.alive = false;
    t.hp = 0;
    t.shield = 0;
    t.statuses = [];
    ev.push({ t: 'death', uid: t.uid });
  }

  private gainRage(u: Unit, v: number, ev: BattleEvent[]) {
    if (!u.alive || v === 0) return;
    u.rage = Math.min(CFG.rageCap, u.rage + v);
    ev.push({ t: 'rage', uid: u.uid, rage: u.rage });
  }

  private healPower(src: Unit): number {
    let mult = 1;
    for (const p of src.passives) if (p.type === 'healBoost') mult += p.value / 100;
    mult += (this.teams[src.side].healBonus ?? 0) / 100;
    return mult;
  }

  private healUnit(src: Unit, t: Unit, amount: number, ev: BattleEvent[], isRegen = false) {
    if (!t.alive || amount <= 0) return;
    let amt = amount;
    if (this.has(t, 'burn')) amt *= 1 - CFG.burnHealReduction / 100;
    if (this.has(t, 'curse')) amt *= 1 - CFG.curseHealReduction / 100;
    amt = Math.round(amt);
    const real = Math.min(amt, t.maxHp - t.hp);
    t.hp += real;
    if (!isRegen || real > 0) src.healDone += real;
    if (real > 0 || !isRegen) ev.push({ t: 'heal', src: src.uid, tgt: t.uid, amount: real, hp: t.hp });
  }

  private addShield(src: Unit, t: Unit, amount: number): BattleEvent[] {
    if (!t.alive || amount <= 0) return [];
    t.shield += amount;
    src.healDone += Math.round(amount * 0.5);
    return [{ t: 'shield', src: src.uid, tgt: t.uid, amount, shield: t.shield }];
  }

  addStatus(src: Unit, t: Unit, id: StatusId, turns: number, value = 0): BattleEvent[] {
    if (!t.alive) return [];
    const ex = this.has(t, id);
    if (ex) {
      ex.turns = Math.max(ex.turns, turns);
      ex.value = Math.max(ex.value, value);
      ex.src = src.uid;
    } else t.statuses.push({ id, turns, value, src: src.uid });
    return [{ t: 'status', src: src.uid, tgt: t.uid, status: id, turns }];
  }

  private cleanse(t: Unit, n: number): BattleEvent[] {
    const bad = t.statuses.filter((s) => DEBUFFS.has(s.id)).slice(0, n);
    if (!bad.length) return [];
    t.statuses = t.statuses.filter((s) => !bad.includes(s));
    return [{ t: 'cleanse', tgt: t.uid, statuses: bad.map((b) => b.id) }];
  }

  private effectTargets(u: Unit, e: EffectDef, targets: Unit[]): Unit[] {
    switch (e.target ?? 'hit') {
      case 'hit': return targets;
      case 'self': return [u];
      case 'allies': return this.alive(u.side);
      case 'lowestAlly': return this.alive(u.side).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 1);
      case 'frontAlly': return this.alive(u.side).sort((a, b) => depthOf(a.slot) - depthOf(b.slot)).slice(0, 1);
      case 'deadAlly': {
        const dead = this.units.filter((x) => x.side === u.side && !x.alive && !x.summoned);
        dead.sort((a, b) => (a.kind === 'hero' ? -1 : 0) - (b.kind === 'hero' ? -1 : 0));
        return dead.slice(0, 1);
      }
    }
  }

  private applyEffect(u: Unit, sk: SkillDef, e: EffectDef, lvl: number, targets: Unit[], hits: Map<string, { miss: boolean; crit: boolean }>, ev: BattleEvent[]) {
    if ((e.minLevel ?? 0) > lvl) return;
    const value = (e.value ?? 0) + (e.valuePerLevel ?? 0) * (lvl - 1);
    for (const t of this.effectTargets(u, e, targets)) {
      if (e.type !== 'revive' && !t.alive) continue;
      if ((e.target ?? 'hit') === 'hit' && sk.target === 'enemy' && hits.get(t.uid)?.miss) continue;
      let chance = e.chance ?? 100;
      if (e.type === 'status' && HARD_CC.has(e.status!) && (t.kind === 'boss' || t.bossAi)) chance *= 0.5;
      if (!this.rng.chance(chance)) continue;
      const basisVal = (b: EffectDef['basis']) =>
        b === 'maxHp' ? u.maxHp : b === 'targetMaxHp' ? t.maxHp : b === 'patk' ? this.stat(u, 'patk') : this.stat(u, 'matk');
      switch (e.type) {
        case 'status': {
          let v = value;
          if (e.status === 'poison') v = this.stat(u, 'patk') * (value || 0.25);
          if (e.status === 'burn') v = this.stat(u, 'matk') * (value || 0.25);
          ev.push(...this.addStatus(u, t, e.status!, e.duration ?? 1, Math.round(v * 100) / 100));
          break;
        }
        case 'heal': this.healUnit(u, t, Math.round(basisVal(e.basis) * value * this.healPower(u)), ev); break;
        case 'shield': ev.push(...this.addShield(u, t, Math.round(basisVal(e.basis) * value * this.healPower(u)))); break;
        case 'cleanse': ev.push(...this.cleanse(t, Math.max(1, Math.round(value)))); break;
        case 'rage': this.gainRage(t, value, ev); break;
        case 'revive': {
          if (t.alive || u.flags['revived']) break;
          u.flags['revived'] = true;
          t.alive = true;
          t.hp = Math.max(1, Math.round(t.maxHp * value));
          t.rage = 0;
          ev.push({ t: 'revive', uid: t.uid, hp: t.hp });
          break;
        }
        case 'summon': if (e.summonSpecies) this.summon(u, e.summonSpecies, u.level - 2, ev); break;
      }
    }
  }

  private summon(u: Unit, speciesId: string, level: number, ev: BattleEvent[]) {
    if (!this.setup.summonFactory) return;
    const used = new Set(this.alive(u.side).map((x) => x.slot));
    const free = [0, 3, 6, 1, 4, 7, 2, 5, 8].find((s) => !used.has(s));
    if (free == null) return;
    const input = this.setup.summonFactory(speciesId, Math.max(1, level), u.side, free);
    const unit = this.makeUnit(input);
    unit.summoned = true;
    this.units.push(unit);
    ev.push({ t: 'summon', unit: snapshot(unit) });
  }

  private checkPhases(u: Unit, ev: BattleEvent[]) {
    const script = u.bossAi ? BOSS_SCRIPTS[u.bossAi] : undefined;
    if (!script || !u.alive) return;
    const pct = (u.hp / u.maxHp) * 100;
    for (const ph of script.phases) {
      const key = `${u.uid}:${ph.hpPct}`;
      if (pct > ph.hpPct || this.firedPhases.has(key)) continue;
      this.firedPhases.add(key);
      ev.push({ t: 'phase', uid: u.uid, text: ph.text });
      if (ph.enrage) ev.push(...this.addStatus(u, u, 'enrage', 99, ph.enrage.atkPct));
      if (ph.rage) this.gainRage(u, ph.rage, ev);
      if (ph.cleanse) ev.push(...this.cleanse(u, 9));
      if (ph.shieldPct) ev.push(...this.addShield(u, u, Math.round((u.maxHp * ph.shieldPct) / 100)));
      if (ph.summon) for (let i = 0; i < ph.summon.count; i++) this.summon(u, ph.summon.species, u.level + ph.summon.levelOffset, ev);
    }
  }

  private checkEnd(ev: BattleEvent[]) {
    if (this.over) return;
    const a = this.alive('A').length, b = this.alive('B').length;
    if (!b) this.finish('A', ev);
    else if (!a) this.finish('B', ev);
  }

  private finish(w: Side | 'draw', ev: BattleEvent[]) {
    this.over = true;
    this.winner = w;
    ev.push({ t: 'end', winner: w, rounds: Math.min(this.round, this.maxRounds) });
  }

  /** Thống kê sau trận. */
  summary() {
    return this.units.map((u) => ({ uid: u.uid, name: u.name, side: u.side, kind: u.kind, dmgDealt: u.dmgDealt, healDone: u.healDone, dmgTaken: u.dmgTaken, alive: u.alive }));
  }
}
