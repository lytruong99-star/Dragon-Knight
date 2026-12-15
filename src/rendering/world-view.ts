import * as THREE from 'three';
import { DB } from '../data';
import type { NpcDef, ZoneDef } from '../data/schema';
import { instantiateStatic, releaseUnused } from '../assets/loader';
import { Rng } from '../core/rng';
import { NavGrid } from '../world/nav';
import { LAYOUTS, type Placement, type ZoneLayout } from '../world/layouts';
import { Actor } from './actor';
import { FollowCamera } from './camera';
import { campfire, FxManager, lightPillar, setFxQuality, shockRing } from './fx';
import { Terrain, waterMesh } from './ground';
import { createHeroActor, createNpcActor, createSpeciesActor, HERO_HEIGHT, updateActorFx, type HeroLook } from './hero-model';
import { instanced, type InstanceSpec } from './instancing';
import { Overlay } from './overlay';
import { arenaRing, fountain, lampPosts, portal } from './props';
import { SkyAndLight } from './sky';
import type { GraphicsQuality, View } from './engine';

export interface WorldCallbacks {
  onNpc(npcId: string): void;
  onMonster(groupId: string, encounterId: string): void;
  onBoss(): void;
  onGate(gateId: string): void;
  onStep?(): void;
  onPosition?(x: number, z: number): void;
  onLoadProgress?(p: number, label: string): void;
}

export interface MonsterGroupState {
  id: string;
  encounterId: string;
  speciesId: string;
  level: [number, number];
  actor: (Actor & { fx?: THREE.Object3D[] }) | null;
  home: THREE.Vector2;
  radius: number;
  target: THREE.Vector2;
  wait: number;
  respawnAt: number;
  plate?: ReturnType<Overlay['add']>;
  lodDt?: number;
  shadowOn?: boolean;
}

type Interactable = { kind: 'npc' | 'gate' | 'boss' | 'monster' | 'arena'; id: string; obj: THREE.Object3D; radius: number; height: number };

const tmpV = new THREE.Vector3();
const NO_SHADOW_ASSET_RE = /^(mountain_|hill_|hills_|cloud_|waterlily|waterplant)/;

/** Asset đường chân trời / bề mặt nước không cần đổ bóng để tiết kiệm shadow pass trên iPad. */
export function shouldCastStaticShadow(assetId: string): boolean {
  return !NO_SHADOW_ASSET_RE.test(assetId);
}

/** Tính bậc LOD khoảng cách cho thực thể thế giới (0: gần đầy đủ, 1: trung bình giảm tần suất, 2: xa ẩn/tạm dừng). */
export function computeActorLod(distSq: number, quality: GraphicsQuality): 0 | 1 | 2 {
  const near = quality === 'low' ? 24 : quality === 'medium' ? 34 : 46;
  const far = quality === 'low' ? 44 : quality === 'medium' ? 62 : 82;
  if (distSq <= near * near) return 0;
  if (distSq <= far * far) return 1;
  return 2;
}

function setActorShadow(actor: Actor, on: boolean) {
  actor.inst.model.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = on;
  });
}

export class WorldView implements View {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.3, 700);
  readonly cam: FollowCamera;
  readonly overlay: Overlay;
  readonly fx: FxManager;
  sky!: SkyAndLight;
  terrain!: Terrain;
  nav!: NavGrid;
  hero!: Actor & { fx?: THREE.Object3D[] };
  mount: Actor | null = null;
  private mountDefId: string | null = null;
  readonly player = new THREE.Group();
  private layout: ZoneLayout;
  private npcs = new Map<string, { def: NpcDef; actor: Actor; home: THREE.Vector2; target: THREE.Vector2 | null; wait: number; mark: HTMLElement; lodDt: number; shadowOn: boolean }>();
  private decor: { actor: Actor & { fx?: THREE.Object3D[] }; kind: string; home: THREE.Vector2; wander: number; target: THREE.Vector2; wait: number; phase: number; lodDt: number; shadowOn: boolean }[] = [];
  readonly groups = new Map<string, MonsterGroupState>();
  private boss: { actor: Actor; plate: HTMLElement } | null = null;
  private animated: THREE.Object3D[] = [];
  private lamps: THREE.Object3D[] = [];
  private proceduralProps: THREE.Object3D[] = [];
  private interact: Interactable[] = [];
  private keys = new Set<string>();
  /** Vector joystick (x phải, y lên) từ UI. */
  joy = new THREE.Vector2();
  private path: [number, number][] = [];
  private arrive?: () => void;
  private grace = 0;
  private stepT = 0;
  private moving = false;
  speed = 6.5;
  paused = false;
  private graphics: GraphicsQuality = 'medium';
  private disposers: (() => void)[] = [];
  private rng = new Rng(77);
  private bossAvailable = false;
  private bossHint = '';
  private loaded = false;
  private tapMarker: THREE.Object3D | null = null;
  private posReportT = 0;
  private _input = new THREE.Vector2();
  private _move = new THREE.Vector3();
  private _fwd = new THREE.Vector3();
  private _right = new THREE.Vector3();

  constructor(private host: HTMLElement, canvas: HTMLCanvasElement, readonly zone: ZoneDef, private cb: WorldCallbacks) {
    this.layout = LAYOUTS[zone.id];
    if (!this.layout) throw new Error(`Chưa có bố cục cho khu vực ${zone.id}`);
    this.cam = new FollowCamera(this.camera, canvas);
    this.cam.onTap = (ndc, ev) => this.handleTap(ndc, ev);
    this.overlay = new Overlay(host);
    this.fx = new FxManager(this.scene);
    const kd = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      this.keys.add(e.code);
    };
    const ku = (e: KeyboardEvent) => this.keys.delete(e.code);
    const blur = () => this.keys.clear();
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', blur);
    this.disposers.push(() => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); });
  }

  // ------------------------------------------------------------------ Tải khu vực
  async load(look: HeroLook, spawn: [number, number], graphics: GraphicsQuality) {
    this.graphics = graphics;
    setFxQuality(graphics);
    const L = this.layout;
    const prog = (p: number, l: string) => this.cb.onLoadProgress?.(p, l);
    prog(0.02, 'Địa hình');
    this.terrain = new Terrain({ ...L.terrain });
    this.scene.add(this.terrain.mesh);
    this.sky = new SkyAndLight(this.scene, graphics === 'high' ? 55 : 45, graphics === 'high' ? 2048 : 1024);
    this.sky.setShadowQuality(graphics !== 'low', graphics === 'high' ? 2048 : 1024);
    this.nav = new NavGrid(L.terrain.size, 1);
    this.nav.border(L.walkRadius);

    // Gộp toàn bộ bản sao tĩnh (placements + hồ sen + cây rải) theo từng assetId → 1 InstancedMesh/asset
    const staticSpecs = new Map<string, InstanceSpec[]>();
    const pushSpec = (asset: string, spec: InstanceSpec) => {
      (staticSpecs.get(asset) ?? staticSpecs.set(asset, []).get(asset)!).push(spec);
    };
    for (const p of L.placements) {
      pushSpec(p.asset, { pos: [p.pos[0], (p.y ?? 0) + this.terrain.heightAt(p.pos[0], p.pos[1]), p.pos[1]], rotY: p.rot ?? 0, scale: p.scale });
      this.collide(p.pos, p.collide, p.rot ?? 0);
    }

    prog(0.15, 'Đặc điểm');
    const lampPositions: [number, number, number][] = [];
    for (const s of L.specials) {
      const y = this.terrain.heightAt(s.pos[0], s.pos[1]);
      let o: THREE.Object3D | null = null;
      if (s.kind === 'fountain') o = fountain();
      else if (s.kind === 'portal') {
        o = portal(s.color);
        o.rotation.y = s.rot ?? 0;
        this.interact.push({ kind: 'gate', id: s.id!, obj: o, radius: 3.2, height: 6 });
        const plate = document.createElement('div');
        plate.className = 'nameplate gate';
        plate.innerHTML = `<b>${s.id === 'gate_world' ? 'Cổng Dịch Chuyển' : 'Cổng Về Thành'}</b><small>${s.id === 'gate_world' ? 'Bản Đồ Thế Giới' : 'Thành Gió Bắc'}</small>`;
        this.overlay.add(plate, o, 6.8, 80);
        this.nav.rect(s.pos[0] - 2.2, s.pos[1], 1, 1);
        this.nav.rect(s.pos[0] + 2.2, s.pos[1], 1, 1);
      } else if (s.kind === 'lamp') {
        lampPositions.push([s.pos[0], y, s.pos[1]]);
      } else if (s.kind === 'arena') {
        o = arenaRing();
        this.interact.push({ kind: 'arena', id: 'arena', obj: o, radius: 8.5, height: 2 });
      } else if (s.kind === 'pond') {
        const w = waterMesh(new THREE.CircleGeometry(s.size ?? 8, 40).rotateX(-Math.PI / 2), '#3c9fd0');
        o = new THREE.Group();
        w.position.y = 0.12;
        o.add(w);
        for (let k = 0; k < 9; k++) {
          const a = this.rng.range(0, Math.PI * 2), r = this.rng.range(1, (s.size ?? 8) * 0.8);
          pushSpec(k % 3 ? 'waterlily' : 'waterplant', { pos: [s.pos[0] + Math.cos(a) * r, y + 0.14, s.pos[1] + Math.sin(a) * r], rotY: this.rng.range(0, Math.PI * 2), scale: 8 });
        }
      } else if (s.kind === 'campfire') {
        this.fx.add(campfire(new THREE.Vector3(s.pos[0], y, s.pos[1])));
      }
      if (o) {
        o.position.set(s.pos[0], y, s.pos[1]);
        this.scene.add(o);
        this.proceduralProps.push(o);
        if (o.userData.update || o.children.some((c) => c.userData.update)) this.animated.push(o);
      }
      if (s.collide) this.nav.circle(s.pos[0], s.pos[1], s.collide);
    }
    if (lampPositions.length) {
      const grp = lampPosts(lampPositions);
      this.scene.add(grp);
      this.lamps.push(grp);
      this.proceduralProps.push(grp);
    }

    prog(0.25, 'Cây cối');
    this.collectScatter(pushSpec);

    prog(0.3, 'Công trình');
    let done = 0;
    const totalAssets = Math.max(1, staticSpecs.size);
    await Promise.all([...staticSpecs].map(async ([asset, specs]) => {
      const castShadow = shouldCastStaticShadow(asset);
      if (specs.length >= 2) {
        this.scene.add(await instanced(asset, specs, { castShadow, receiveShadow: true }));
      } else {
        const s = specs[0];
        const o = await instantiateStatic(asset, s.scale);
        o.position.set(...s.pos);
        o.rotation.y += s.rotY;
        o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = castShadow; c.receiveShadow = true; } });
        this.scene.add(o);
      }
      prog(0.3 + (++done / totalAssets) * 0.35, 'Công trình');
    }));

    prog(0.7, 'Cư dân');
    await this.spawnNpcs();
    await this.spawnDecor();
    prog(0.8, 'Quái vật');
    if (this.zone.type === 'COMBAT') await this.spawnMonsters();

    prog(0.9, 'Nhân vật');
    this.hero = await createHeroActor(look);
    this.player.add(this.hero.root);
    this.scene.add(this.player);
    this.teleportTo(spawn[0], spawn[1]);
    this.cam.snap();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24), new THREE.MeshBasicMaterial({ color: '#ffe48a', transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    this.tapMarker = ring;
    this.proceduralProps.push(ring);
    this.scene.add(ring);
    this.loaded = true;
    await releaseUnused(new Set(this.usedAssets()));
    prog(1, 'Hoàn tất');
  }

  private usedAssets() {
    const L = this.layout;
    const ids = new Set<string>([...L.placements.map((p) => p.asset), ...L.scatter.flatMap((s) => s.assets), 'waterlily', 'waterplant']);
    this.scene.traverse((o) => { if (o.name.startsWith('asset:')) ids.add(o.name.slice(6)); });
    ids.add('anim_kaykit_rig_medium');
    return [...ids];
  }

  private collide(pos: [number, number], c: Placement['collide'], rot: number) {
    if (c == null) return;
    if (typeof c === 'number') { if (c > 0) this.nav.circle(pos[0], pos[1], c); }
    else this.nav.rect(pos[0], pos[1], c[0], c[1], rot);
  }

  private clearAt(x: number, z: number) {
    for (const [cx, cz, r] of this.layout.keepClear) if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return false;
    for (const p of this.layout.terrain.paint) {
      if (p.circle && (x - p.circle[0]) ** 2 + (z - p.circle[1]) ** 2 < (p.circle[2] + 2) ** 2) return false;
      if (p.rect && Math.abs(x - p.rect[0]) < p.rect[2] / 2 + 2 && Math.abs(z - p.rect[1]) < p.rect[3] / 2 + 2) return false;
      if (p.path) for (let i = 1; i < p.path.length; i++) {
        const [ax, az] = p.path[i - 1], [bx, bz] = p.path[i];
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
        if (Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) < (p.width ?? 4) / 2 + 2.2) return false;
      }
    }
    return true;
  }

  private collectScatter(pushSpec: (asset: string, spec: InstanceSpec) => void) {
    const rng = new Rng(this.layout.terrain.seed * 31);
    const placed: [number, number, number][] = [];
    for (const s of this.layout.scatter) {
      let tries = 0, n = 0;
      while (n < s.count && tries++ < s.count * 40) {
        let x = 0, z = 0;
        const r = s.region;
        if (r.circle) { const a = rng.range(0, Math.PI * 2), d = Math.sqrt(rng.next()) * r.circle[2]; x = r.circle[0] + Math.cos(a) * d; z = r.circle[1] + Math.sin(a) * d; }
        else if (r.ring) { const a = rng.range(0, Math.PI * 2), d = rng.range(r.ring[2], r.ring[3]); x = r.ring[0] + Math.cos(a) * d; z = r.ring[1] + Math.sin(a) * d; }
        else if (r.rect) { x = r.rect[0] + rng.range(-r.rect[2] / 2, r.rect[2] / 2); z = r.rect[1] + rng.range(-r.rect[3] / 2, r.rect[3] / 2); }
        const inside = Math.max(Math.abs(x), Math.abs(z)) < this.layout.walkRadius;
        if (inside && (this.nav.blocked(x, z) || !this.clearAt(x, z))) continue;
        const sp = s.minSpacing ?? 3;
        if (placed.some(([px, pz, pr]) => (px - x) ** 2 + (pz - z) ** 2 < Math.max(sp, pr) ** 2)) continue;
        placed.push([x, z, sp]);
        const asset = rng.pick(s.assets);
        pushSpec(asset, { pos: [x, this.terrain.heightAt(x, z) - 0.05, z], rotY: rng.range(0, Math.PI * 2), scale: rng.range(s.scale[0], s.scale[1]) });
        if (s.collide && inside) this.nav.circle(x, z, s.collide);
        n++;
      }
    }
  }

  private makePlate(name: string, title: string, cls = '') {
    const el = document.createElement('div');
    el.className = 'nameplate ' + cls;
    el.innerHTML = `<span class="qmark"></span><b></b><small></small>`;
    el.querySelector('b')!.textContent = name;
    el.querySelector('small')!.textContent = title;
    return el;
  }

  private async spawnNpcs() {
    const list = DB.npcs.all().filter((n) => n.zone === this.zone.id);
    await Promise.all(list.map(async (def) => {
      const actor = await createNpcActor(def.modelId, def.loadout, def.tint);
      const [x, z] = def.pos;
      actor.root.position.set(x, this.terrain.heightAt(x, z), z);
      actor.root.rotation.y = def.rot;
      this.scene.add(actor.root);
      const plate = this.makePlate(def.name, def.title, def.role === 'citizen' ? 'citizen' : 'npc');
      this.overlay.add(plate, actor.root, HERO_HEIGHT + 0.45, def.role === 'citizen' ? 26 : 55);
      this.npcs.set(def.id, { def, actor, home: new THREE.Vector2(x, z), target: null, wait: this.rng.range(1, 5), mark: plate.querySelector('.qmark') as HTMLElement, lodDt: 0, shadowOn: true });
      if (def.role !== 'citizen') {
        this.interact.push({ kind: 'npc', id: def.id, obj: actor.root, radius: 2.6, height: HERO_HEIGHT });
        this.nav.circle(x, z, 0.8);
      } else this.interact.push({ kind: 'npc', id: def.id, obj: actor.root, radius: 2.2, height: HERO_HEIGHT });
    }));
  }

  private async spawnDecor() {
    for (const d of this.layout.decor) {
      let actor: Actor & { fx?: THREE.Object3D[] };
      if (d.kind === 'species') actor = await createSpeciesActor(d.asset);
      else if (d.kind === 'mount') {
        const m = DB.mounts.find('mount_horse');
        actor = await Actor.create(d.asset, m?.scale ?? 2.2, { idle: 'Idle', walk: 'Walk' });
      } else actor = await Actor.create(d.asset, 0.55, { idle: 'Flying', walk: 'Flying' });
      const y = d.kind === 'bird' ? 18 + this.rng.range(0, 8) : this.terrain.heightAt(d.pos[0], d.pos[1]);
      actor.root.position.set(d.pos[0], y, d.pos[1]);
      if (d.kind === 'bird') actor.play('walk');
      this.scene.add(actor.root);
      this.decor.push({ actor, kind: d.kind, home: new THREE.Vector2(...d.pos), wander: d.wander ?? 0, target: new THREE.Vector2(...d.pos), wait: 2, phase: this.rng.range(0, 6), lodDt: 0, shadowOn: true });
      if (d.kind === 'mount') this.nav.circle(d.pos[0], d.pos[1], 1.2);
    }
  }

  private async spawnMonsters() {
    for (const enc of this.zone.encounters) {
      for (let k = 0; k < enc.count; k++) {
        const id = `${enc.id}#${k}`;
        const a = this.rng.range(0, Math.PI * 2), r = Math.sqrt(this.rng.next()) * enc.radius * 0.8;
        let hx = enc.center[0] + Math.cos(a) * r, hz = enc.center[1] + Math.sin(a) * r;
        const f = this.nav.blocked(hx, hz) ? this.nav.nearestFree(hx, hz) : null;
        if (f) [hx, hz] = f;
        const g: MonsterGroupState = { id, encounterId: enc.id, speciesId: enc.species, level: enc.level, actor: null, home: new THREE.Vector2(enc.center[0], enc.center[1]), radius: enc.radius, target: new THREE.Vector2(hx, hz), wait: this.rng.range(0, 3), respawnAt: 0 };
        this.groups.set(id, g);
        await this.spawnGroupActor(g, hx, hz);
      }
    }
    const b = this.zone.boss;
    if (b && DB.species.find(b.species)) {
      const actor = await createSpeciesActor(b.species);
      actor.root.position.set(b.pos[0], this.terrain.heightAt(b.pos[0], b.pos[1]), b.pos[1]);
      actor.root.rotation.y = Math.atan2(-b.pos[0], -b.pos[1]) * 0 + Math.PI * 0.85;
      this.scene.add(actor.root);
      const plate = this.makePlate(DB.species.get(b.species).name, `BOSS · Lv ${b.level}`, 'boss');
      this.overlay.add(plate, actor.root, DB.species.get(b.species).height + 0.6, 90);
      this.boss = { actor, plate };
      this.nav.circle(b.pos[0], b.pos[1], 1.6);
      this.interact.push({ kind: 'boss', id: b.species, obj: actor.root, radius: 3.6, height: DB.species.get(b.species).height });
      const glow = shockRing(new THREE.Vector3(b.pos[0], this.terrain.heightAt(b.pos[0], b.pos[1]), b.pos[1]), '#ff3a2a', 4, 1e9, true);
      (glow.obj as THREE.Mesh).scale.setScalar(4);
      glow.update = () => { (glow.obj as THREE.Mesh).rotation.z += 0.003; return true; };
      this.fx.add(glow);
    }
  }

  private async spawnGroupActor(g: MonsterGroupState, x: number, z: number) {
    const actor = await createSpeciesActor(g.speciesId);
    actor.root.position.set(x, this.terrain.heightAt(x, z), z);
    actor.root.rotation.y = this.rng.range(0, Math.PI * 2);
    this.scene.add(actor.root);
    g.actor = actor;
    const sp = DB.species.get(g.speciesId);
    const plate = this.makePlate(sp.name, `Lv ${g.level[0]}–${g.level[1]}`, 'monster');
    g.plate = this.overlay.add(plate, actor.root, sp.height + 0.35, 40);
    this.interact.push({ kind: 'monster', id: g.id, obj: actor.root, radius: 1.8, height: sp.height });
  }

  // ------------------------------------------------------------------ API cho phiên chơi
  setQuestMarks(marks: Record<string, '!' | '?' | '…' | null>) {
    for (const [id, n] of this.npcs) {
      const m = marks[id] ?? null;
      n.mark.textContent = m ?? '';
      n.mark.className = 'qmark' + (m === '!' ? ' avail' : m === '?' ? ' ready' : m === '…' ? ' active' : '');
    }
  }

  setBossState(available: boolean, hint: string) {
    this.bossAvailable = available;
    this.bossHint = hint;
    if (this.boss) {
      this.boss.actor.root.visible = available || !hint.includes('hồi sinh');
      this.boss.plate.classList.toggle('locked', !available);
      const small = this.boss.plate.querySelector('small');
      if (small && !available && hint) small.textContent = hint;
      else if (small && this.zone.boss) small.textContent = `BOSS · Lv ${this.zone.boss.level}`;
    }
  }

  get bossInfo() {
    return { available: this.bossAvailable, hint: this.bossHint };
  }

  /** Ẩn nhóm quái sau khi thắng; hồi sinh sau respawnSec. */
  defeatGroup(id: string, now: number) {
    const g = this.groups.get(id);
    if (!g?.actor) return;
    const enc = this.zone.encounters.find((e) => e.id === g.encounterId);
    this.fx.add(lightPillar(g.actor.root.position.clone(), '#fff3b0', 4, 0.8));
    this.overlay.remove(g.plate);
    this.interact = this.interact.filter((i) => i.id !== id);
    g.actor.dispose();
    g.actor = null;
    g.respawnAt = now + (enc?.respawnSec ?? 25) * 1000;
  }

  /** Bất khả xâm phạm vài giây sau trận/dịch chuyển, đẩy quái gần đó ra xa. */
  setGrace(sec: number) {
    this.grace = sec;
    const p = this.player.position;
    for (const g of this.groups.values()) {
      if (!g.actor) continue;
      const d = g.actor.root.position.distanceTo(p);
      if (d < 7) {
        const dir = g.actor.root.position.clone().sub(p).setY(0).normalize();
        g.target.set(p.x + dir.x * 10, p.z + dir.z * 10);
      }
    }
  }

  teleportTo(x: number, z: number) {
    const f = this.nav.blocked(x, z) ? this.nav.nearestFree(x, z) : null;
    if (f) [x, z] = f;
    this.player.position.set(x, this.terrain.heightAt(x, z), z);
    this.cam.target.copy(this.player.position);
    this.path = [];
  }

  /** Đi tới điểm (tìm đường), gọi `arrive` khi tới nơi. */
  goTo(x: number, z: number, arrive?: () => void, stopDist = 0.3) {
    const p = this.player.position;
    const path = this.nav.findPath(p.x, p.z, x, z);
    if (!path) return false;
    if (stopDist > 0.5 && path.length) {
      const last = path[path.length - 1];
      const prev = path.length > 1 ? path[path.length - 2] : [p.x, p.z];
      const d = Math.hypot(last[0] - prev[0], last[1] - prev[1]);
      if (d > stopDist) path[path.length - 1] = [last[0] - ((last[0] - prev[0]) / d) * stopDist, last[1] - ((last[1] - prev[1]) / d) * stopDist];
    }
    this.path = path;
    this.arrive = arrive;
    if (this.tapMarker) {
      const end = path[path.length - 1];
      this.tapMarker.position.set(end[0], this.terrain.heightAt(end[0], end[1]) + 0.08, end[1]);
      this.tapMarker.visible = true;
    }
    return true;
  }

  goToNpc(npcId: string) {
    const n = this.npcs.get(npcId);
    if (!n) return false;
    const p = n.actor.root.position;
    return this.goTo(p.x, p.z, () => this.cb.onNpc(npcId), 2);
  }

  stopPath() {
    this.path = [];
    this.arrive = undefined;
    if (this.tapMarker) this.tapMarker.visible = false;
  }

  /** Nút "Tương tác": NPC/cổng/boss gần nhất trong 4m. */
  interactNearest(): boolean {
    const p = this.player.position;
    let best: Interactable | null = null, bd = 4.5;
    for (const it of this.interact) {
      if (!it.obj.visible && it.kind !== 'gate') continue;
      const d = it.obj.getWorldPosition(tmpV).distanceTo(p) - it.radius * 0.5;
      if (d < bd) { bd = d; best = it; }
    }
    if (!best) return false;
    this.trigger(best);
    return true;
  }

  nearestInteractLabel(): string | null {
    const p = this.player.position;
    for (const it of this.interact) {
      const d = it.obj.getWorldPosition(tmpV).distanceTo(p);
      if (d < it.radius + 2.5) {
        if (it.kind === 'npc') return DB.npcs.get(it.id).name;
        if (it.kind === 'gate') return it.id === 'gate_world' ? 'Cổng Dịch Chuyển' : 'Về Thành';
        if (it.kind === 'boss') return 'Khiêu chiến Boss';
        if (it.kind === 'arena') return 'Đấu Trường';
      }
    }
    return null;
  }

  private trigger(it: Interactable) {
    this.stopPath();
    if (it.kind === 'npc') {
      const n = this.npcs.get(it.id);
      if (n) {
        n.target = null;
        n.wait = 6;
        const d = this.player.position.clone().sub(n.actor.root.position);
        n.actor.root.rotation.y = Math.atan2(d.x, d.z);
        n.actor.play('interact');
        this.faceTo(n.actor.root.position);
      }
      this.cb.onNpc(it.id);
    } else if (it.kind === 'gate') this.cb.onGate(it.id);
    else if (it.kind === 'arena') this.cb.onGate('arena');
    else if (it.kind === 'boss') this.cb.onBoss();
    else if (it.kind === 'monster') {
      const g = this.groups.get(it.id);
      if (g?.actor && this.grace <= 0) this.cb.onMonster(g.id, g.encounterId);
    }
  }

  private faceTo(p: THREE.Vector3) {
    const d = p.clone().sub(this.player.position);
    this.player.rotation.y = Math.atan2(d.x, d.z);
  }

  private handleTap(ndc: THREE.Vector2, _ev: PointerEvent) {
    if (this.paused || !this.loaded) return;
    // 1) Chọn thực thể theo khoảng cách màn hình (thân thiện cảm ứng)
    const w = this.host.clientWidth, h = this.host.clientHeight;
    let best: Interactable | null = null, bd = 48;
    for (const it of this.interact) {
      if (!it.obj.parent || !it.obj.visible) continue;
      for (const k of [0.3, 0.6, 0.9]) {
        it.obj.getWorldPosition(tmpV);
        tmpV.y += it.height * k;
        tmpV.project(this.camera);
        if (tmpV.z > 1) continue;
        const dx = ((tmpV.x - ndc.x) * w) / 2, dy = ((tmpV.y - ndc.y) * h) / 2;
        const d = Math.hypot(dx, dy);
        if (d < bd) { bd = d; best = it; }
      }
    }
    if (best) {
      const target = best;
      const p = target.obj.getWorldPosition(new THREE.Vector3());
      if (p.distanceTo(this.player.position) < target.radius + 1) return this.trigger(target);
      this.goTo(p.x, p.z, () => this.trigger(target), target.kind === 'monster' ? 0.6 : Math.min(2.2, target.radius * 0.7));
      return;
    }
    // 2) Mặt đất
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = ray.intersectObject(this.terrain.mesh, false)[0];
    if (hit) {
      this.goTo(hit.point.x, hit.point.z);
      this.fx.add(shockRing(hit.point, '#ffe48a', 1.2, 0.45));
    }
  }

  async setHeroLook(look: HeroLook) {
    const old = this.hero;
    const h = await createHeroActor(look);
    if (old) old.dispose();
    this.hero = h;
    this.attachHero();
  }

  async setMount(mountId: string | null) {
    if (this.mount) { this.mount.dispose(); this.mount = null; }
    this.mountDefId = mountId;
    if (mountId) {
      const def = DB.mounts.get(mountId);
      this.mount = await Actor.create(def.modelId, def.scale, { idle: def.anims.idle, walk: def.anims.move, run: def.anims.move });
      this.player.add(this.mount.root);
      this.fx.add(lightPillar(this.player.position.clone(), '#bfe3ff', 3, 0.6));
    }
    this.attachHero();
  }

  private attachHero() {
    if (!this.hero) return;
    if (this.mount && this.mountDefId) {
      const def = DB.mounts.get(this.mountDefId);
      this.mount.root.add(this.hero.root);
      this.hero.root.position.set(0, def.scale * def.seatHeight - 0.55, -0.05);
      this.hero.play('mounted');
    } else {
      this.player.add(this.hero.root);
      this.hero.root.position.set(0, 0, 0);
      this.hero.play('idle');
    }
  }

  get mounted() {
    return !!this.mount;
  }

  /** Bật/tắt view khi chuyển sang cảnh chiến đấu (giữ nguyên trạng thái thế giới). */
  setActive(active: boolean) {
    this.paused = !active;
    this.cam.enabled = active;
    this.overlay.root.style.display = active ? '' : 'none';
    this.keys.clear();
    this.joy.set(0, 0);
    if (!active) this.stopPath();
  }

  /** Vị trí một đối tượng tương tác (cổng, NPC, boss…) để tự tìm đường. */
  interactPos(kind: 'npc' | 'gate' | 'boss' | 'arena', id?: string): [number, number] | null {
    const it = this.interact.find((i) => i.kind === kind && (!id || i.id === id));
    if (!it) return null;
    const p = it.obj.getWorldPosition(tmpV);
    return [p.x, p.z];
  }

  /** Đi tới đối tượng tương tác rồi kích hoạt nó. */
  goToInteract(kind: 'npc' | 'gate' | 'boss' | 'arena', id?: string) {
    const it = this.interact.find((i) => i.kind === kind && (!id || i.id === id));
    if (!it) return false;
    const p = it.obj.getWorldPosition(new THREE.Vector3());
    return this.goTo(p.x, p.z, () => this.trigger(it), Math.min(2.2, it.radius * 0.7));
  }

  get heroPos(): [number, number] {
    return [this.player.position.x, this.player.position.z];
  }

  get heroYaw() {
    return this.player.rotation.y;
  }

  get cameraYaw() {
    return this.cam.yaw;
  }

  /** Ảnh nền minimap (vẽ một lần): chất liệu mặt đất + công trình chắn đường. Trả về [canvas, nửa cạnh (m)]. */
  minimapBase(): { canvas: HTMLCanvasElement; half: number } {
    if (this.mmCache) return this.mmCache;
    const R = 256, half = Math.min(this.terrain.spec.size / 2, this.layout.walkRadius + 12);
    const c = document.createElement('canvas');
    c.width = c.height = R;
    const g = c.getContext('2d')!;
    const img = g.createImageData(R, R);
    const S = this.terrain.spec.size, mr = this.terrain.maskRes, md = this.terrain.maskData;
    const cols = [[150, 112, 70], [170, 166, 150], [222, 196, 130], [120, 120, 118]];
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
      const wx = (x / R) * 2 * half - half, wz = (y / R) * 2 * half - half;
      const mx = Math.min(mr - 1, Math.max(0, Math.floor(((wx + S / 2) / S) * mr))), my = Math.min(mr - 1, Math.max(0, Math.floor(((wz + S / 2) / S) * mr)));
      let r = 92, gg = 138, b = 70;
      for (let k = 0; k < 4; k++) {
        const a = md[(my * mr + mx) * 4 + k] / 255;
        if (a > 0) { r = r * (1 - a) + cols[k][0] * a; gg = gg * (1 - a) + cols[k][1] * a; b = b * (1 - a) + cols[k][2] * a; }
      }
      if (this.nav.blocked(wx, wz)) { r *= 0.45; gg *= 0.42; b *= 0.4; }
      if (Math.hypot(wx, wz) > this.layout.walkRadius) { r *= 0.7; gg *= 0.7; b *= 0.7; }
      const i = (y * R + x) * 4;
      img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.mmCache = { canvas: c, half };
    return this.mmCache;
  }
  private mmCache: { canvas: HTMLCanvasElement; half: number } | null = null;

  /** Danh sách điểm cho minimap. */
  minimapPoints() {
    const out: { kind: string; x: number; z: number; label?: string }[] = [];
    for (const [id, n] of this.npcs) out.push({ kind: n.mark.textContent ? 'quest' : 'npc', x: n.actor.root.position.x, z: n.actor.root.position.z, label: id });
    for (const g of this.groups.values()) if (g.actor) out.push({ kind: 'monster', x: g.actor.root.position.x, z: g.actor.root.position.z });
    if (this.boss?.actor.root.visible) out.push({ kind: 'boss', x: this.boss.actor.root.position.x, z: this.boss.actor.root.position.z });
    for (const i of this.interact) if (i.kind === 'gate' || i.kind === 'arena') { const p = i.obj.getWorldPosition(tmpV); out.push({ kind: i.kind, x: p.x, z: p.z }); }
    return out;
  }

  // ------------------------------------------------------------------ Vòng lặp
  update(dt: number, t: number) {
    if (!this.loaded) return;
    const now = Date.now();
    this.grace = Math.max(0, this.grace - dt);
    // Di chuyển (dùng lại vector tạm, không cấp phát mới mỗi khung hình)
    const input = this._input.set(this.joy.x, this.joy.y);
    if (!this.paused) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) input.y += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) input.y -= 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) input.x -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) input.x += 1;
      if (this.keys.has('KeyQ')) this.cam.yaw += dt * 1.8;
      if (this.keys.has('KeyE') && !this.keys.has('_e')) { this.keys.add('_e'); this.interactNearest(); }
      if (!this.keys.has('KeyE')) this.keys.delete('_e');
    } else input.set(0, 0);
    const speed = this.speed * (this.mountDefId ? DB.mounts.get(this.mountDefId).speed : 1);
    const move = this._move.set(0, 0, 0);
    if (input.lengthSq() > 0.01) {
      this.stopPath();
      const f = this.cam.forward(this._fwd);
      const r = this._right.set(-f.z, 0, f.x);
      move.addScaledVector(f, input.y).addScaledVector(r, input.x);
      if (move.lengthSq() > 1) move.normalize();
      move.multiplyScalar(speed * Math.min(1, input.length()));
    } else if (this.path.length) {
      const [tx, tz] = this.path[0];
      const p = this.player.position;
      const d = Math.hypot(tx - p.x, tz - p.z);
      // Chốt vào điểm mốc khi bước của khung hình này dài hơn quãng còn lại (tránh đi lố rồi dao động khi tốc độ cao / FPS thấp)
      if (d < Math.max(0.35, speed * dt)) {
        if (!this.nav.blocked(tx, tz)) { p.x = tx; p.z = tz; }
        this.path.shift();
        if (!this.path.length) {
          if (this.tapMarker) this.tapMarker.visible = false;
          const a = this.arrive;
          this.arrive = undefined;
          a?.();
        }
      } else move.set(((tx - p.x) / d) * speed, 0, ((tz - p.z) / d) * speed);
    }
    const p = this.player.position;
    if (move.lengthSq() > 0) {
      const nx = p.x + move.x * dt, nz = p.z + move.z * dt;
      if (!this.nav.blocked(nx, nz)) { p.x = nx; p.z = nz; }
      else if (!this.nav.blocked(nx, p.z)) p.x = nx;
      else if (!this.nav.blocked(p.x, nz)) p.z = nz;
      else if (this.path.length) this.path = [];
      p.y = this.terrain.heightAt(p.x, p.z);
      const targetYaw = Math.atan2(move.x, move.z);
      let dy = targetYaw - this.player.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      this.player.rotation.y += dy * Math.min(1, dt * 12);
      if (!this.moving) {
        this.moving = true;
        if (this.mount) this.mount.play('run'); else this.hero.play('run');
      }
      this.stepT += dt * (this.mount ? 1.4 : 1);
      if (this.stepT > 0.34) { this.stepT = 0; this.cb.onStep?.(); }
    } else if (this.moving) {
      this.moving = false;
      if (this.mount) this.mount.play('idle'); else this.hero.play('idle');
    }
    this.posReportT += dt;
    if (this.posReportT > 1) { this.posReportT = 0; this.cb.onPosition?.(p.x, p.z); }

    this.cam.target.set(p.x, p.y, p.z);
    this.cam.update(dt);
    this.sky.update(dt);
    this.sky.follow(p);
    const night = this.sky.isNight() ? 1 : 0;
    this.lamps.forEach((l) => l.userData.setNight?.(night));

    this.hero.update(dt);
    updateActorFx(this.hero, t);
    this.mount?.update(dt);
    this.updateNpcs(dt);
    this.updateDecor(dt, t);
    this.updateMonsters(dt, t, now);
    this.boss?.actor.update(dt);
    for (const o of this.animated) { o.userData.update?.(t); o.children.forEach((c) => c.userData.update?.(t)); }
    this.fx.update(dt);
    this.overlay.update(this.camera, dt);
  }

  private stepWalker(actor: Actor, target: THREE.Vector2, dt: number, speed: number) {
    const p = actor.root.position;
    const d = Math.hypot(target.x - p.x, target.y - p.z);
    if (d < 0.3) return true;
    const vx = ((target.x - p.x) / d) * speed * dt, vz = ((target.y - p.z) / d) * speed * dt;
    if (this.nav.blocked(p.x + vx, p.z + vz)) return true;
    p.x += vx; p.z += vz;
    p.y = this.terrain.heightAt(p.x, p.z);
    const yaw = Math.atan2(vx, vz);
    let dy = yaw - actor.root.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    actor.root.rotation.y += dy * Math.min(1, dt * 8);
    return false;
  }

  private updateNpcs(dt: number) {
    const p = this.player.position;
    const allowShadow = this.graphics !== 'low';
    for (const n of this.npcs.values()) {
      const ap = n.actor.root.position;
      const dx = ap.x - p.x, dz = ap.z - p.z;
      const lod = computeActorLod(dx * dx + dz * dz, this.graphics);
      // NPC nhiệm vụ/dịch vụ luôn hiện để người chơi nhìn thấy từ xa; chỉ ẩn cư dân đi dạo ở quá xa
      const visible = lod < 2 || n.def.role !== 'citizen';
      n.actor.root.visible = visible;
      if (!visible) continue;
      const wantShadow = allowShadow && lod === 0;
      if (n.shadowOn !== wantShadow) {
        n.shadowOn = wantShadow;
        setActorShadow(n.actor, wantShadow);
      }
      if (lod === 0) n.actor.update(dt);
      else {
        n.lodDt += dt;
        if (n.lodDt >= 0.045) { n.actor.update(n.lodDt); n.lodDt = 0; }
      }
      if (!n.def.wander) continue;
      if (n.target) {
        if (this.stepWalker(n.actor, n.target, dt, 1.6)) { n.target = null; n.wait = this.rng.range(2, 6); n.actor.play('idle'); }
      } else if ((n.wait -= dt) <= 0) {
        const a = this.rng.range(0, Math.PI * 2), r = this.rng.range(1, n.def.wander);
        n.target = new THREE.Vector2(n.home.x + Math.cos(a) * r, n.home.y + Math.sin(a) * r);
        n.actor.play('walk');
      }
    }
  }

  private updateDecor(dt: number, t: number) {
    const p = this.player.position;
    const allowShadow = this.graphics !== 'low';
    for (const d of this.decor) {
      if (d.kind === 'bird') {
        const r = 22, a = t * 0.18 + d.phase;
        const bp = d.actor.root.position;
        bp.set(d.home.x + Math.cos(a) * r, 20 + Math.sin(t * 0.5 + d.phase) * 2, d.home.y + Math.sin(a) * r);
        d.actor.root.rotation.y = -a;
        d.lodDt += dt;
        if (d.lodDt >= 0.045) { d.actor.update(d.lodDt); d.lodDt = 0; }
        continue;
      }
      const ap = d.actor.root.position;
      const dx = ap.x - p.x, dz = ap.z - p.z;
      const lod = computeActorLod(dx * dx + dz * dz, this.graphics);
      d.actor.root.visible = lod < 2;
      if (lod === 2) continue;
      const wantShadow = allowShadow && lod === 0;
      if (d.shadowOn !== wantShadow) {
        d.shadowOn = wantShadow;
        setActorShadow(d.actor, wantShadow);
      }
      if (lod === 0) d.actor.update(dt);
      else {
        d.lodDt += dt;
        if (d.lodDt >= 0.045) { d.actor.update(d.lodDt); d.lodDt = 0; }
      }
      updateActorFx(d.actor, t);
      if (!d.wander) continue;
      if ((d.wait -= dt) <= 0) {
        if (this.stepWalker(d.actor, d.target, dt, 1.2)) {
          const a = this.rng.range(0, Math.PI * 2), r = this.rng.range(0.5, d.wander);
          d.target.set(d.home.x + Math.cos(a) * r, d.home.y + Math.sin(a) * r);
          d.wait = this.rng.range(1.5, 4);
          d.actor.play('idle');
        } else d.actor.play('walk');
      }
    }
  }

  private updateMonsters(dt: number, t: number, now: number) {
    const p = this.player.position;
    const allowShadow = this.graphics !== 'low';
    for (const g of this.groups.values()) {
      if (!g.actor) {
        if (g.respawnAt && now >= g.respawnAt) {
          g.respawnAt = 0;
          const a = this.rng.range(0, Math.PI * 2), r = this.rng.range(0, g.radius * 0.8);
          let x = g.home.x + Math.cos(a) * r, z = g.home.y + Math.sin(a) * r;
          if (this.nav.blocked(x, z)) [x, z] = this.nav.nearestFree(x, z) ?? [g.home.x, g.home.y];
          void this.spawnGroupActor(g, x, z);
        }
        continue;
      }
      const actor = g.actor;
      const ap = actor.root.position;
      const dx = ap.x - p.x, dz = ap.z - p.z;
      const distSq = dx * dx + dz * dz;
      const lod = computeActorLod(distSq, this.graphics);
      actor.root.visible = lod < 2;
      if (lod === 2) continue;
      const wantShadow = allowShadow && lod === 0;
      if ((g.shadowOn ?? true) !== wantShadow) {
        g.shadowOn = wantShadow;
        setActorShadow(actor, wantShadow);
      }
      if (lod === 0) actor.update(dt);
      else {
        g.lodDt = (g.lodDt ?? 0) + dt;
        if (g.lodDt >= 0.045) { actor.update(g.lodDt); g.lodDt = 0; }
      }
      updateActorFx(actor, t);
      if (this.paused) continue;
      if ((g.wait -= dt) <= 0) {
        if (this.stepWalker(actor, g.target, dt, 1.4)) {
          const a = this.rng.range(0, Math.PI * 2), r = Math.sqrt(this.rng.next()) * g.radius;
          g.target.set(g.home.x + Math.cos(a) * r, g.home.y + Math.sin(a) * r);
          g.wait = this.rng.range(1.5, 5);
          actor.play('idle');
        } else actor.play('walk');
      }
      // Chạm vào quái → vào trận (chỉ khu COMBAT; WorldView của khu SAFE không có quái)
      if (this.grace <= 0 && this.zone.type === 'COMBAT' && distSq < 1.6 * 1.6) {
        this.stopPath();
        this.grace = 2;
        this.cb.onMonster(g.id, g.encounterId);
      }
    }
  }

  dispose() {
    this.disposers.forEach((d) => d());
    this.cam.dispose();
    this.overlay.dispose();
    this.fx.clear();
    this.hero?.dispose();
    this.mount?.dispose();
    this.npcs.forEach((n) => n.actor.dispose());
    this.decor.forEach((d) => d.actor.dispose());
    this.groups.forEach((g) => g.actor?.dispose());
    this.boss?.actor.dispose();
    this.terrain?.dispose();
    this.sky?.dispose();
    const disposedMats = new Set<THREE.Material>();
    for (const prop of this.proceduralProps) {
      prop.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh && !(m as unknown as THREE.Points).isPoints) return;
        m.geometry?.dispose();
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
          if (mat && !disposedMats.has(mat)) { disposedMats.add(mat); mat.dispose(); }
        }
      });
    }
    this.proceduralProps.length = 0;
    this.scene.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      if (m.isInstancedMesh) m.dispose();
    });
    this.scene.clear();
  }
}
