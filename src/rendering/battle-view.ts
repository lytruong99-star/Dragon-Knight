import * as THREE from 'three';
import { DB } from '../data';
import type { Battle } from '../combat/engine';
import type { BattleEvent, Side, UnitSnapshot } from '../combat/types';
import { depthOf, laneOf, STATUS_INFO } from '../combat/types';
import type { StatusId } from '../data/schema';
import { instanced } from './instancing';
import { Actor } from './actor';
import { FollowCamera } from './camera';
import { burst, FxManager, lightning, lightPillar, projectile, shieldBubble, shockRing, slashArc, statusAura } from './fx';
import { createHeroActor, createSpeciesActor, updateActorFx, type HeroLook } from './hero-model';
import { Overlay } from './overlay';
import { SkyAndLight } from './sky';
import { cobbleTexture, grassTexture, runeCircleTexture, stoneTexture, sandTexture } from './textures';
import type { View } from './engine';

export interface BattleCallbacks {
  onLog(text: string, cls?: string): void;
  onBanner(text: string, cls?: string): void;
  onUltimate(unitName: string, skillName: string, side: Side): void;
  onNeedDecision?(uid: string): void;
  onEnd(winner: Side | 'draw'): void;
  onUnitsChanged?(): void;
  onSfx?(name: string): void;
}

interface UnitView {
  uid: string;
  side: Side;
  actor: Actor & { fx?: THREE.Object3D[] };
  home: THREE.Vector3;
  facing: number;
  plate: HTMLElement;
  hpBar: HTMLElement;
  hpGhost: HTMLElement;
  rageBar: HTMLElement;
  shieldBar: HTMLElement;
  statusRow: HTMLElement;
  snap: UnitSnapshot;
  shield: ReturnType<typeof shieldBubble> | null;
  auras: Map<StatusId, THREE.Object3D>;
  height: number;
}

const COLORS: Record<string, string> = {
  slash: '#ffffff', claw: '#ffd0a0', stab: '#ffffff', cleave: '#ffe08a', smash: '#ffcf8a', armorBreak: '#ff7a5a', bladeDance: '#ffd24a', splash: '#8fe0ff',
  fireball: '#ff7a2f', ember: '#ff9a40', arcaneBolt: '#b07bff', zap: '#ffe94a', holyBolt: '#ffe08a', frost: '#8fe3ff', poisonDart: '#7bd34a',
  arrow: '#fff3c0', bindArrow: '#9aa8ff', multishot: '#fff3c0', pierceArrow: '#ffd24a', breath: '#ff6a2a', inferno: '#ff4a1a', spore: '#a0e06a',
  curse: '#b060ff', thunderstorm: '#bfe3ff', dawn: '#ffe9a0', holyLight: '#fff2b0', quake: '#d9a066', heal: '#7dff8a', holyShield: '#ffe9a0',
  frostShield: '#8fe3ff', barrier: '#8fd3ff', warcry: '#ff5a3a', roar: '#ff7a3a', pollen: '#ffc6ec', prism: '#d8f4ff',
};
const SKY_FX = new Set(['thunderstorm', 'dawn', 'holyLight', 'quake', 'pollen', 'prism']);
const PROJ_ORB = new Set(['fireball', 'ember', 'arcaneBolt', 'zap', 'holyBolt', 'frost', 'poisonDart', 'breath', 'inferno', 'spore', 'curse']);
const PROJ_ARROW = new Set(['arrow', 'bindArrow', 'multishot', 'pierceArrow']);

export class BattleView implements View {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(45, 1, 0.3, 500);
  readonly cam: FollowCamera;
  readonly overlay: Overlay;
  readonly fx: FxManager;
  private sky: SkyAndLight;
  units = new Map<string, UnitView>();
  speed = 1;
  auto = true;
  paused = false;
  private busy = false;
  private waitT = 0;
  private finished = false;
  private shakeT = 0;
  private turnRing: THREE.Mesh;
  private time = 0;
  /** Lựa chọn thủ công cho lượt kế tiếp (chế độ chiến thuật). */
  pendingManual: { skillId: string; targetUid?: string } | null = null;
  awaitingDecision: string | null = null;

  constructor(host: HTMLElement, canvas: HTMLCanvasElement, readonly battle: Battle, private cb: BattleCallbacks, private ground: string) {
    this.cam = new FollowCamera(this.camera, canvas);
    Object.assign(this.cam, { yaw: 0.12, pitch: 0.8, distance: 19.5, minDist: 11, maxDist: 32 });
    this.cam.defaults = { yaw: 0.12, pitch: 0.8, distance: 19.5 };
    this.cam.target.set(0, 0, 0.8);
    this.cam.snap();
    this.overlay = new Overlay(host);
    this.fx = new FxManager(this.scene);
    this.sky = new SkyAndLight(this.scene, 22, 2048);
    this.sky.cycle = false;
    this.sky.time = 0.36;
    this.sky.apply();
    this.sky.follow(new THREE.Vector3());
    (this.scene.fog as THREE.Fog).near = 40;
    (this.scene.fog as THREE.Fog).far = 140;
    this.turnRing = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: runeCircleTexture(), color: '#ffe08a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.turnRing.rotation.x = -Math.PI / 2;
    this.turnRing.position.y = 0.07;
    this.turnRing.visible = false;
    this.scene.add(this.turnRing);
  }

  slotPos(side: Side, slot: number): THREE.Vector3 {
    const lane = laneOf(slot), depth = depthOf(slot);
    const x = (side === 'A' ? -1 : 1) * (2.6 + depth * 2.7);
    const z = (lane - 1) * 3.3;
    return new THREE.Vector3(x, 0, z);
  }

  async load(heroLook: HeroLook | null) {
    await this.buildArena();
    const start = this.battle.log.find((e) => e.t === 'start') as Extract<BattleEvent, { t: 'start' }>;
    await Promise.all(start.units.map((u) => this.addUnit(u, heroLook)));
    // Lá chắn khởi đầu (Long Ấn Thổ)
    for (const e of this.battle.log) if (e.t === 'shield') this.applyEvent(e);
    this.cb.onLog(`Trận đấu bắt đầu! ${start.units.filter((u) => u.side === 'A').length} vs ${start.units.filter((u) => u.side === 'B').length}`, 'sys');
  }

  private async buildArena() {
    const tex = this.ground === 'arena' ? stoneTexture() : this.ground === 'desert' ? sandTexture() : grassTexture();
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(10, 10);
    const groundMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, color: this.ground === 'arena' ? '#d8cfc0' : '#ffffff' });
    const g = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), groundMat);
    g.receiveShadow = true;
    this.scene.add(g);
    const st = cobbleTexture().clone();
    st.needsUpdate = true;
    st.repeat.set(7, 7);
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(13, 13.6, 0.35, 64), new THREE.MeshStandardMaterial({ map: st, color: '#e8e0d0', roughness: 0.9 }));
    plat.position.y = -0.12;
    plat.receiveShadow = true;
    this.scene.add(plat);
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: runeCircleTexture(), color: '#ffd98a', transparent: true, opacity: 0.35, depthWrite: false }));
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.065;
    rune.userData.update = (tt: number) => (rune.rotation.z = tt * 0.05);
    this.scene.add(rune);
    this.scene.userData.rune = rune;
    // Ô lưới 3×3 mỗi bên
    const tileGeo = new THREE.PlaneGeometry(2.3, 2.6);
    for (const side of ['A', 'B'] as Side[]) {
      const mat = new THREE.MeshBasicMaterial({ color: side === 'A' ? '#5fb0ff' : '#ff6a5a', transparent: true, opacity: 0.18, depthWrite: false });
      for (let s = 0; s < 9; s++) {
        const m = new THREE.Mesh(tileGeo, mat);
        m.rotation.x = -Math.PI / 2;
        m.position.copy(this.slotPos(side, s)).setY(0.06);
        this.scene.add(m);
      }
    }
    // Trang trí xung quanh theo địa hình
    const rnd = (i: number) => ((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1;
    const ring = (n: number, r0: number, r1: number, scale: [number, number], seed: number) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + rnd(i + seed) * 0.4, r = r0 + rnd(i * 3 + seed) * (r1 - r0);
        return { pos: [Math.cos(a) * r, 0, Math.sin(a) * r] as [number, number, number], rotY: rnd(i * 7) * 6, scale: scale[0] + rnd(i * 5 + seed) * (scale[1] - scale[0]) };
      }).filter((s) => !(s.pos[2] > 6 && Math.abs(s.pos[0]) < 18));
    if (this.ground === 'arena') {
      this.scene.add(await instanced('bld_tower_a', ring(6, 24, 26, [5, 5], 1)));
      this.scene.add(await instanced('prop_banner_red', ring(8, 16, 17, [1.2, 1.2], 2)));
      this.scene.add(await instanced('prop_banner_blue', ring(8, 16.5, 17.5, [1.2, 1.2], 9)));
    } else {
      const crystal = this.ground === 'crystal';
      this.scene.add(await instanced('tree_a', ring(crystal ? 10 : 22, 18, 34, [4.5, 6.5], 3)));
      this.scene.add(await instanced('tree_b', ring(crystal ? 8 : 16, 20, 36, [4.5, 6.5], 4)));
      this.scene.add(await instanced('rock_c', ring(10, 15, 22, [5, 8], 5)));
      this.scene.add(await instanced('mountain_a', ring(9, 60, 80, [18, 26], 6)));
      if (this.ground === 'forest') {
        this.scene.add(await instanced('trees_b_large', ring(14, 24, 40, [6.5, 9], 7)));
        this.scene.add(await instanced('trees_a_large', ring(12, 28, 44, [6.5, 9], 8)));
      }
      if (crystal) {
        // Thung Lũng Thánh Quang: nhiều đá, núi gần (chưa có model pha lê — xem ASSET_PIPELINE)
        this.scene.add(await instanced('rock_e', ring(14, 16, 26, [5, 9], 10)));
        this.scene.add(await instanced('rock_a', ring(10, 22, 32, [6, 10], 11)));
        this.scene.add(await instanced('mountain_c', ring(10, 44, 60, [12, 18], 12)));
      }
    }
  }

  private makePlate(u: UnitSnapshot) {
    const el = document.createElement('div');
    el.className = `bplate side-${u.side} kind-${u.kind}`;
    el.innerHTML = `<div class="bname"><span class="lv">${u.level}</span><span class="nm"></span></div><div class="bstatus"></div><div class="bbar hp"><i class="ghost"></i><i class="fill"></i><i class="shield"></i></div><div class="bbar rage"><i class="fill"></i></div>`;
    el.querySelector('.nm')!.textContent = u.name;
    return el;
  }

  private async addUnit(u: UnitSnapshot, heroLook: HeroLook | null) {
    let actor: Actor & { fx?: THREE.Object3D[] };
    let height = 1.9;
    if (u.kind === 'hero' && heroLook) actor = await createHeroActor(heroLook);
    else if (u.speciesId) {
      actor = await createSpeciesActor(u.speciesId);
      height = DB.species.get(u.speciesId).height;
    } else actor = await createHeroActor({ modelId: u.modelId, classId: u.classId ?? 'warrior', loadout: [], capeColor: '#888', armorColor: '#fff' });
    const home = this.slotPos(u.side, u.slot);
    actor.root.position.copy(home);
    const facing = u.side === 'A' ? Math.PI / 2 : -Math.PI / 2;
    actor.root.rotation.y = facing;
    this.scene.add(actor.root);
    const plate = this.makePlate(u);
    this.overlay.add(plate, actor.root, Math.min(height, 3.4) + 0.35);
    const v: UnitView = {
      uid: u.uid, side: u.side, actor, home, facing, plate, height,
      hpBar: plate.querySelector('.hp .fill')!, hpGhost: plate.querySelector('.hp .ghost')!, shieldBar: plate.querySelector('.hp .shield')!, rageBar: plate.querySelector('.rage .fill')!, statusRow: plate.querySelector('.bstatus')!,
      snap: { ...u }, shield: null, auras: new Map(),
    };
    this.units.set(u.uid, v);
    this.refreshBars(v);
    return v;
  }

  private refreshBars(v: UnitView) {
    const s = v.snap;
    const pct = Math.max(0, (s.hp / s.maxHp) * 100);
    v.hpBar.style.width = pct + '%';
    setTimeout(() => (v.hpGhost.style.width = pct + '%'), 350);
    v.shieldBar.style.width = Math.min(100, (s.shield / s.maxHp) * 100) + '%';
    v.rageBar.style.width = Math.min(100, (s.rage / s.rageThreshold) * 100) + '%';
    v.plate.classList.toggle('rage-full', s.rage >= s.rageThreshold);
    v.plate.classList.toggle('dead', s.hp <= 0);
  }

  // ------------------------------------------------------------------ Vòng lặp phát lại
  update(dt: number, t: number) {
    this.time = t;
    const sdt = dt * this.speed;
    for (const v of this.units.values()) {
      v.actor.speedScale = this.speed;
      v.actor.update(dt);
      updateActorFx(v.actor, t);
      v.shield?.update(dt);
      v.auras.forEach((a) => a.userData.tick?.(dt));
    }
    this.fx.update(sdt);
    (this.scene.userData.rune as THREE.Object3D | undefined)?.userData.update?.(t);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      this.cam.target.set((Math.random() - 0.5) * this.shakeT * 1.2, 0, 0.8 + (Math.random() - 0.5) * this.shakeT * 1.2);
    } else this.cam.target.set(0, 0, 0.8);
    this.cam.update(dt);
    this.overlay.update(this.camera, dt);
    if (this.finished || this.paused || this.busy) return;
    this.waitT -= sdt;
    if (this.waitT > 0) return;
    if (this.battle.over) {
      this.finished = true;
      this.turnRing.visible = false;
      for (const v of this.units.values()) if (v.snap.hp > 0 && v.side === this.battle.winner) v.actor.play('victory');
      setTimeout(() => this.cb.onEnd(this.battle.winner ?? 'draw'), 900 / this.speed);
      return;
    }
    // Chế độ thủ công: dừng chờ người chơi chọn kỹ năng cho đơn vị phe A
    if (!this.auto) {
      const pre = this.battle.prepareNext();
      if (pre.length) { void this.play(pre); return; }
    }
    const next = this.battle.peekNextActor();
    if (!this.auto && next && next.side === 'A' && !this.pendingManual) {
      if (this.awaitingDecision !== next.uid) {
        this.awaitingDecision = next.uid;
        this.highlight(next.uid);
        this.cb.onNeedDecision?.(next.uid);
      }
      return;
    }
    this.awaitingDecision = null;
    const manual = this.pendingManual ?? undefined;
    this.pendingManual = null;
    const events = this.battle.step(manual);
    void this.play(events);
  }

  private highlight(uid: string | null) {
    const v = uid ? this.units.get(uid) : null;
    this.turnRing.visible = !!v;
    if (v) {
      this.turnRing.position.set(v.actor.root.position.x, 0.07, v.actor.root.position.z);
      (this.turnRing.material as THREE.MeshBasicMaterial).color.set(v.side === 'A' ? '#8fd3ff' : '#ff8a6a');
    }
  }

  private sleep(ms: number) {
    return new Promise<void>((r) => setTimeout(r, ms / this.speed));
  }

  private async play(events: BattleEvent[]) {
    this.busy = true;
    try {
      const actionIdx = events.findIndex((e) => e.t === 'action');
      const pre = actionIdx < 0 ? events : events.slice(0, actionIdx);
      const post = actionIdx < 0 ? [] : events.slice(actionIdx + 1);
      for (const e of pre) await this.applyEvent(e);
      if (actionIdx >= 0) await this.playAction(events[actionIdx] as Extract<BattleEvent, { t: 'action' }>, post);
      this.waitT = 0.25;
    } catch (err) {
      console.error(err);
    } finally {
      this.busy = false;
    }
  }

  private async playAction(a: Extract<BattleEvent, { t: 'action' }>, post: BattleEvent[]) {
    const src = this.units.get(a.uid);
    if (!src) { for (const e of post) await this.applyEvent(e); return; }
    const sk = DB.skills.find(a.skillId);
    const targets = a.targets.map((id) => this.units.get(id)).filter((x): x is UnitView => !!x);
    const first = targets[0];
    const color = COLORS[a.vfx] ?? '#ffffff';
    const isUlt = a.kind === 'ultimate';
    const hostile = sk?.target === 'enemy' || (sk?.damageType !== 'none' && targets.some((t) => t.side !== src.side));
    this.highlight(a.uid);
    this.cb.onLog(`${src.snap.name} dùng ${a.skillName}`, isUlt ? 'ult' : a.kind === 'basic' ? '' : 'skill');
    if (isUlt) {
      this.cb.onUltimate(src.snap.name, a.skillName, src.side);
      this.cb.onSfx?.('ult');
      this.fx.add(lightPillar(src.actor.root.position.clone(), color, 6, 1.1));
      this.fx.add(shockRing(src.actor.root.position.clone(), color, 4, 0.9, true));
      await this.sleep(650);
    }
    // Hướng về mục tiêu
    if (first && first !== src) {
      const d = first.actor.root.position.clone().sub(src.actor.root.position);
      src.actor.root.rotation.y = Math.atan2(d.x, d.z);
    }
    const melee = (a.anim === 'melee' || a.anim === 'slam') && hostile && first;
    const role = a.anim === 'cast' || a.anim === 'buff' ? 'cast' : 'attack';
    if (melee && first) {
      // Lao tới trước mục tiêu
      const dir = src.side === 'A' ? 1 : -1;
      const dest = (a.pattern === 'row' || a.pattern === 'all') && targets.length > 1 ? new THREE.Vector3(0, 0, first.actor.root.position.z) : first.actor.root.position.clone().add(new THREE.Vector3(-dir * 1.5, 0, 0));
      src.actor.play('run');
      await this.tween(src.actor.root.position, dest, 0.28);
    }
    const dur = src.actor.duration(role);
    src.actor.play(role);
    this.cb.onSfx?.(melee ? 'swing' : role === 'cast' ? 'cast' : 'shoot');
    await this.sleep(Math.min(520, dur * 1000 * 0.45));
    // Hiệu ứng
    const impact = async () => {
      for (const t of targets) this.impactFx(a.vfx, t, color, src);
    };
    if (!melee && hostile && first && (PROJ_ORB.has(a.vfx) || PROJ_ARROW.has(a.vfx)) && !SKY_FX.has(a.vfx)) {
      const from = src.actor.root.position.clone().add(new THREE.Vector3(0, src.height * 0.6, 0));
      await Promise.all(targets.map((t, i) => new Promise<void>((res) => {
        setTimeout(() => this.fx.add(projectile(from, t.actor.root.position.clone().add(new THREE.Vector3(0, t.height * 0.5, 0)), PROJ_ARROW.has(a.vfx) ? 'arrow' : 'orb', color, PROJ_ARROW.has(a.vfx) ? 26 : 16, () => { this.impactFx(a.vfx, t, color, src); res(); }, PROJ_ARROW.has(a.vfx) ? 0.4 : 0.9)), (i * 60) / this.speed);
      })));
    } else await impact();
    if (isUlt || a.vfx === 'quake' || a.vfx === 'smash') this.shakeT = isUlt ? 0.5 : 0.25;
    // Áp các sự kiện kết quả (sát thương, hồi máu, trạng thái…)
    const hits = post.filter((e) => e.t === 'damage' || e.t === 'heal' || e.t === 'shield');
    let k = 0;
    for (const e of post) {
      await this.applyEvent(e);
      if (e.t === 'damage' && a.pattern !== 'single' && k++ < hits.length - 1) await this.sleep(40);
    }
    await this.sleep(melee ? 260 : 380);
    if (melee) {
      src.actor.play('run');
      await this.tween(src.actor.root.position, src.home.clone(), 0.26);
      src.actor.play('idle');
    }
    src.actor.root.rotation.y = src.facing;
  }

  private tween(v: THREE.Vector3, to: THREE.Vector3, sec: number) {
    const from = v.clone();
    return new Promise<void>((res) => {
      const t0 = performance.now();
      const step = () => {
        const t = ((performance.now() - t0) / 1000) * this.speed;
        const k = Math.min(1, t / sec);
        v.lerpVectors(from, to, k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
        if (k < 1) requestAnimationFrame(step);
        else res();
      };
      step();
    });
  }

  private impactFx(vfx: string, t: UnitView, color: string, src: UnitView) {
    const p = t.actor.root.position.clone();
    const mid = p.clone().add(new THREE.Vector3(0, t.height * 0.5, 0));
    switch (vfx) {
      case 'thunderstorm': this.fx.add(lightning(p)); this.fx.add(burst(mid, { count: 30, color: '#dff2ff', life: [0.2, 0.5], speed: [2, 6] })); this.cb.onSfx?.('thunder'); break;
      case 'dawn': case 'holyLight': case 'heal': this.fx.add(lightPillar(p, color, 5, 0.9)); this.fx.add(burst(p, { count: 40, color, life: [0.6, 1.2], speed: [0.5, 2], dir: new THREE.Vector3(0, 1, 0), spread: 0.4, radius: 0.6 })); break;
      case 'pollen': this.fx.add(burst(p.clone().setY(p.y + 3.2), { count: 36, color, life: [0.7, 1.3], speed: [0.6, 1.8], dir: new THREE.Vector3(0, -1, 0), spread: 0.9, radius: 1.2 })); this.fx.add(burst(mid, { count: 18, color: '#e6ff9a', life: [0.3, 0.6], speed: [1, 3] })); break;
      case 'prism': this.fx.add(lightPillar(p, '#fff6c8', 6, 1)); for (const c of ['#ffb3d9', '#b3e6ff', '#d9ffb3']) this.fx.add(burst(mid, { count: 14, color: c, life: [0.4, 0.9], speed: [1.5, 4] })); break;
      case 'quake': this.fx.add(shockRing(p, color, 3, 0.6)); this.fx.add(burst(p, { count: 30, color: '#c9a070', life: [0.4, 0.9], speed: [2, 5], dir: new THREE.Vector3(0, 1, 0), spread: 0.6, gravity: 9 })); break;
      case 'smash': case 'armorBreak': this.fx.add(shockRing(p, color, 2, 0.45)); this.fx.add(burst(mid, { count: 22, color, life: [0.2, 0.5], speed: [3, 7] })); break;
      case 'warcry': case 'roar': this.fx.add(shockRing(p, color, 2.5, 0.7, true)); this.fx.add(burst(mid, { count: 20, color, life: [0.5, 0.9], speed: [1, 2], dir: new THREE.Vector3(0, 1, 0), spread: 0.3 })); break;
      case 'holyShield': case 'frostShield': case 'barrier': this.fx.add(burst(mid, { count: 26, color, life: [0.4, 0.8], speed: [1, 3] })); break;
      case 'fireball': case 'ember': case 'breath': case 'inferno': this.fx.add(burst(mid, { count: 34, color: '#ff8a2a', life: [0.3, 0.7], speed: [2, 6] })); this.fx.add(burst(mid, { count: 16, color: '#ffe08a', life: [0.2, 0.4], speed: [1, 3] })); this.cb.onSfx?.('fire'); break;
      case 'frost': this.fx.add(burst(mid, { count: 30, color: '#bfefff', life: [0.4, 0.8], speed: [2, 5] })); this.fx.add(shockRing(p, '#8fe3ff', 1.6, 0.5)); this.cb.onSfx?.('ice'); break;
      case 'arcaneBolt': case 'zap': case 'curse': case 'spore': case 'poisonDart': this.fx.add(burst(mid, { count: 26, color, life: [0.3, 0.6], speed: [2, 5] })); break;
      default: {
        const facing = Math.atan2(p.x - src.actor.root.position.x, p.z - src.actor.root.position.z);
        this.fx.add(slashArc(mid, facing, color, 1.3 + Math.min(1.5, t.height * 0.3)));
        if (vfx === 'bladeDance' || vfx === 'cleave') this.fx.add(slashArc(mid, facing + 1.2, '#ffe08a', 1.6));
        this.fx.add(burst(mid, { count: 14, color: '#fff0c0', life: [0.15, 0.35], speed: [3, 8] }));
        this.cb.onSfx?.('hit');
      }
    }
  }

  private statusLabel(id: StatusId) {
    return STATUS_INFO[id]?.name ?? id;
  }

  private refreshStatusIcons(v: UnitView) {
    const u = this.battle.units.find((x) => x.uid === v.uid);
    if (!u) return;
    v.statusRow.innerHTML = u.statuses.map((s) => `<span title="${STATUS_INFO[s.id].name}" style="color:${STATUS_INFO[s.id].color}">${STATUS_INFO[s.id].icon}<sub>${s.turns}</sub></span>`).join('');
    const want = new Set<StatusId>(u.statuses.map((s) => s.id));
    for (const [id, o] of v.auras) if (!want.has(id)) { o.removeFromParent(); v.auras.delete(id); }
    for (const id of want) {
      if (v.auras.has(id)) continue;
      const kind = id === 'stun' || id === 'freeze' || id === 'petrify' || id === 'poison' || id === 'burn' || id === 'silence' ? id : ['atkUp', 'matkUp', 'defUp', 'spdUp', 'critUp', 'dodgeUp', 'enrage'].includes(id) ? 'buff' : null;
      if (!kind) continue;
      const aura = statusAura(kind as 'stun', v.height);
      v.actor.root.add(aura);
      v.auras.set(id, aura);
    }
  }

  async applyEvent(e: BattleEvent): Promise<void> {
    const U = (id: string) => this.units.get(id);
    switch (e.t) {
      case 'round': this.cb.onBanner(`Hiệp ${e.round}`, 'round'); this.cb.onLog(`— Hiệp ${e.round} —`, 'round'); break;
      case 'turn': this.highlight(e.uid); break;
      case 'skip': {
        const v = U(e.uid);
        if (v) this.overlay.float(this.statusLabel(e.reason), v.actor.root.position.clone().add(new THREE.Vector3(0, v.height + 0.4, 0)), 'status');
        this.cb.onLog(`${v?.snap.name} bị ${this.statusLabel(e.reason)} — mất lượt`, 'cc');
        await this.sleep(450);
        break;
      }
      case 'damage': {
        const v = U(e.tgt);
        if (!v) break;
        const pos = v.actor.root.position.clone().add(new THREE.Vector3(0, v.height * 0.9 + 0.3, 0));
        if (e.miss) { this.overlay.float('Né!', pos, 'miss'); v.actor.play('block'); }
        else {
          this.overlay.float(String(e.amount), pos, `dmg ${e.dmgType === 'magical' ? 'magic' : ''} ${e.crit ? 'crit' : ''}`);
          if (e.crit) this.overlay.float('Chí mạng!', pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 'status');
          if (e.blocked) this.overlay.float('Đỡ đòn', pos.clone().add(new THREE.Vector3(0, -0.4, 0)), 'block');
          if (e.absorbed > 0) this.overlay.float(`-${e.absorbed} khiên`, pos.clone().add(new THREE.Vector3(0.4, -0.2, 0)), 'shield');
          v.actor.flash(e.source === 'dot' ? '#7bd34a' : '#ff4030');
          if (e.hp > 0 && e.source !== 'dot') v.actor.play('hit');
        }
        v.snap.hp = e.hp;
        v.snap.shield = Math.max(0, v.snap.shield - e.absorbed);
        v.shield?.set(v.snap.shield > 0);
        this.refreshBars(v);
        const src = U(e.src);
        if (!e.miss) this.cb.onLog(`${src?.snap.name ?? '?'} → ${v.snap.name}: ${e.amount}${e.crit ? ' (chí mạng)' : ''}${e.source === 'dot' ? ' (hiệu ứng)' : ''}`, e.crit ? 'crit' : 'dmg');
        else this.cb.onLog(`${v.snap.name} né được đòn của ${src?.snap.name}`, 'miss');
        break;
      }
      case 'heal': {
        const v = U(e.tgt);
        if (!v) break;
        this.overlay.float('+' + e.amount, v.actor.root.position.clone().add(new THREE.Vector3(0, v.height * 0.9 + 0.3, 0)), 'heal');
        this.fx.add(burst(v.actor.root.position.clone(), { count: 14, color: '#7dff8a', life: [0.5, 0.9], speed: [0.5, 1.5], dir: new THREE.Vector3(0, 1, 0), spread: 0.3, radius: 0.5 }));
        v.snap.hp = e.hp;
        this.refreshBars(v);
        this.cb.onLog(`${v.snap.name} hồi ${e.amount} HP`, 'heal');
        break;
      }
      case 'shield': {
        const v = U(e.tgt);
        if (!v) break;
        v.snap.shield = e.shield;
        if (!v.shield) v.shield = shieldBubble(v.actor.root, Math.max(1, v.height * 0.62), '#8fd3ff');
        v.shield.set(true);
        this.overlay.float(`+${e.amount} khiên`, v.actor.root.position.clone().add(new THREE.Vector3(0, v.height + 0.2, 0)), 'shield');
        this.refreshBars(v);
        break;
      }
      case 'status': {
        const v = U(e.tgt);
        if (!v) break;
        this.overlay.float(this.statusLabel(e.status), v.actor.root.position.clone().add(new THREE.Vector3(0, v.height + 0.6, 0)), 'status');
        this.refreshStatusIcons(v);
        this.cb.onLog(`${v.snap.name}: ${this.statusLabel(e.status)} (${e.turns} lượt)`, 'status');
        break;
      }
      case 'statusEnd': case 'cleanse': {
        const v = U(e.tgt);
        if (v) this.refreshStatusIcons(v);
        if (e.t === 'cleanse' && v) { this.fx.add(burst(v.actor.root.position.clone().add(new THREE.Vector3(0, 1, 0)), { count: 18, color: '#ffffff', life: [0.4, 0.7], speed: [1, 3] })); this.cb.onLog(`${v.snap.name} được thanh tẩy`, 'heal'); }
        break;
      }
      case 'rage': {
        const v = U(e.uid);
        if (!v) break;
        const was = v.snap.rage >= v.snap.rageThreshold;
        v.snap.rage = e.rage;
        this.refreshBars(v);
        if (!was && e.rage >= v.snap.rageThreshold) this.fx.add(burst(v.actor.root.position.clone().add(new THREE.Vector3(0, v.height * 0.5, 0)), { count: 20, color: '#ff9a3c', life: [0.4, 0.7], speed: [1, 3] }));
        break;
      }
      case 'death': {
        const v = U(e.uid);
        if (!v) break;
        v.snap.hp = 0;
        this.refreshBars(v);
        v.actor.play('death');
        v.shield?.set(false);
        v.auras.forEach((a) => a.removeFromParent());
        v.auras.clear();
        v.statusRow.innerHTML = '';
        this.cb.onLog(`${v.snap.name} đã gục ngã!`, 'death');
        this.cb.onSfx?.('death');
        await this.sleep(200);
        break;
      }
      case 'revive': {
        const v = U(e.uid);
        if (!v) break;
        v.actor.revive();
        v.snap.hp = e.hp;
        this.refreshBars(v);
        this.fx.add(lightPillar(v.actor.root.position.clone(), '#fff2b0', 6, 1.2));
        this.overlay.float('Hồi sinh!', v.actor.root.position.clone().add(new THREE.Vector3(0, v.height + 0.4, 0)), 'heal');
        this.cb.onLog(`${v.snap.name} được hồi sinh`, 'heal');
        break;
      }
      case 'summon': {
        const v = await this.addUnit(e.unit, null);
        this.fx.add(lightPillar(v.actor.root.position.clone(), '#ff6a4a', 5, 1));
        this.fx.add(shockRing(v.actor.root.position.clone(), '#ff6a4a', 3, 0.8, true));
        this.cb.onLog(`${e.unit.name} xuất hiện tiếp viện!`, 'phase');
        this.cb.onUnitsChanged?.();
        break;
      }
      case 'phase': {
        const v = U(e.uid);
        this.cb.onBanner(e.text, 'phase');
        this.cb.onLog(e.text, 'phase');
        this.shakeT = 0.6;
        if (v) { v.actor.play('victory'); this.fx.add(shockRing(v.actor.root.position.clone(), '#ff3a2a', 5, 0.9, true)); v.actor.flash('#ff2a1a', 0.6); }
        this.cb.onSfx?.('roar');
        await this.sleep(900);
        break;
      }
      case 'end': this.cb.onLog(e.winner === 'A' ? 'CHIẾN THẮNG!' : e.winner === 'B' ? 'Thất bại...' : 'Hòa — hết số hiệp tối đa', 'sys'); break;
      default: break;
    }
  }

  /** Bỏ qua phần còn lại: tính toán tức thì đến cuối trận. */
  skipToEnd() {
    if (this.finished) return;
    this.battle.runToEnd();
    for (const u of this.battle.units) {
      const v = this.units.get(u.uid);
      if (!v) continue;
      v.snap.hp = u.hp;
      v.snap.rage = u.rage;
      v.snap.shield = u.shield;
      this.refreshBars(v);
      if (!u.alive && !v.actor.dead) v.actor.play('death');
    }
  }

  get timeNow() {
    return this.time;
  }

  resize() {}

  dispose() {
    this.cam.dispose();
    this.overlay.dispose();
    this.fx.clear();
    for (const v of this.units.values()) { v.shield?.dispose(); v.actor.dispose(); }
    this.sky.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose();
      else if (m.isMesh && m.geometry) m.geometry.dispose();
    });
    this.scene.clear();
  }
}
