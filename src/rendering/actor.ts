import * as THREE from 'three';
import { instantiate, type ModelInstance } from '../assets/loader';
import { getOverride } from '../assets/overrides';

export type AnimRole = 'idle' | 'walk' | 'run' | 'attack' | 'cast' | 'hit' | 'death' | 'victory' | 'mounted' | 'block' | 'interact';

const ONE_SHOT: Record<AnimRole, boolean> = { idle: false, walk: false, run: false, mounted: false, attack: true, cast: true, hit: true, death: true, victory: false, block: true, interact: true };

/** Hiệu ứng thủ tục khi model thiếu clip (vd. sói chỉ có Idle/Walking). */
type Proc = { kind: 'lunge' | 'hop' | 'shake' | 'fall' | 'pulse'; t: number; dur: number; onDone?: () => void };

/**
 * Actor: một model có skeleton + AnimationMixer, ánh xạ vai trò hoạt ảnh (idle/walk/attack…) sang tên clip,
 * crossfade giữa clip, và hoạt ảnh thủ tục dự phòng.
 */
export class Actor {
  readonly root = new THREE.Group();
  readonly pivot = new THREE.Group();
  inst!: ModelInstance;
  mixer!: THREE.AnimationMixer;
  private clips = new Map<string, THREE.AnimationClip>();
  private map: Partial<Record<AnimRole, string>> = {};
  private action: THREE.AnimationAction | null = null;
  private role: AnimRole | null = null;
  private proc: Proc | null = null;
  private flashT = 0;
  private flashColor = new THREE.Color(1, 0.25, 0.2);
  private mats: THREE.MeshStandardMaterial[] = [];
  private baseEmissive: THREE.Color[] = [];
  height = 1.8;
  dead = false;
  speedScale = 1;

  static async create(modelId: string, height: number, map: Partial<Record<AnimRole, string>>, opts: { tint?: string; tintStrength?: number } = {}) {
    const a = new Actor();
    a.height = height;
    a.inst = await instantiate(modelId, height);
    a.root.add(a.pivot);
    a.pivot.add(a.inst.root);
    a.mixer = new THREE.AnimationMixer(a.inst.model);
    for (const c of a.inst.clips) a.clips.set(c.name, c);
    a.map = { ...map, ...(getOverride(modelId).clipMap as Partial<Record<AnimRole, string>> | undefined) };
    a.inst.model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        const sm = mat as THREE.MeshStandardMaterial;
        if (!('emissive' in sm)) continue;
        a.mats.push(sm);
        a.baseEmissive.push(sm.emissive.clone());
      }
    });
    if (opts.tint) a.tint(opts.tint, opts.tintStrength ?? 0.45);
    a.play('idle');
    return a;
  }

  hasClip(role: AnimRole) {
    const n = this.map[role];
    return !!n && this.clips.has(n);
  }

  clipNames() {
    return [...this.clips.keys()];
  }

  /** Nhuộm màu (dùng cho biến thể/placeholder, trang phục). */
  tint(color: string, strength = 0.45, filter?: (m: THREE.Mesh) => boolean) {
    const c = new THREE.Color(color);
    this.inst.model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (filter && !filter(m))) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        const sm = mat as THREE.MeshStandardMaterial;
        if (sm.color) sm.color.lerp(c, strength);
      }
    });
  }

  /** Hiện/ẩn phụ kiện (vũ khí, mũ, áo choàng) theo tên node trong model KayKit. */
  setAttachments(visible: string[], all: RegExp) {
    this.inst.model.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh || !all.test(o.name)) return;
      o.visible = visible.includes(o.name);
    });
  }

  findNode(name: string) {
    return this.inst.model.getObjectByName(name);
  }

  play(role: AnimRole, opts: { fade?: number; onDone?: () => void; timeScale?: number; clamp?: boolean } = {}): void {
    const name = this.map[role] ?? (role === 'run' ? this.map.walk : undefined);
    const clip = name ? this.clips.get(name) : undefined;
    const fade = opts.fade ?? 0.18;
    if (!clip) {
      // Dự phòng thủ tục
      const kind: Proc['kind'] | null = role === 'attack' ? 'lunge' : role === 'cast' ? 'pulse' : role === 'hit' ? 'shake' : role === 'death' ? 'fall' : role === 'victory' ? 'hop' : null;
      if (kind) {
        this.proc = { kind, t: 0, dur: kind === 'fall' ? 0.7 : kind === 'hop' ? 0.9 : 0.45, onDone: opts.onDone };
        if (role === 'death') this.dead = true;
        return;
      }
      if (role !== 'idle') return this.play('idle', opts);
      return;
    }
    if (this.role === role && this.action?.isRunning() && !ONE_SHOT[role]) return;
    const act = this.mixer.clipAction(clip);
    act.reset();
    act.timeScale = (opts.timeScale ?? 1) * this.speedScale;
    if (ONE_SHOT[role]) {
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = role === 'death' || !!opts.clamp;
      const done = (e: { action: THREE.AnimationAction }) => {
        if (e.action !== act) return;
        this.mixer.removeEventListener('finished', done);
        opts.onDone?.();
        if (role !== 'death' && this.role === role && !this.dead) this.play('idle', { fade: 0.2 });
      };
      this.mixer.addEventListener('finished', done);
    } else act.setLoop(THREE.LoopRepeat, Infinity);
    if (this.action && this.action !== act) act.crossFadeFrom(this.action, fade, false);
    act.play();
    this.action = act;
    this.role = role;
    if (role === 'death') this.dead = true;
  }

  /** Thời lượng clip (giây) theo vai trò — để đồng bộ thời điểm gây sát thương. */
  duration(role: AnimRole) {
    const n = this.map[role];
    const c = n ? this.clips.get(n) : undefined;
    return c ? c.duration / this.speedScale : role === 'death' ? 0.7 : 0.45;
  }

  flash(color = '#ff4030', dur = 0.25) {
    this.flashColor.set(color);
    this.flashT = dur;
  }

  revive() {
    this.dead = false;
    this.pivot.rotation.set(0, 0, 0);
    this.pivot.position.set(0, 0, 0);
    this.inst.root.visible = true;
    this.play('idle');
  }

  update(dt: number) {
    this.mixer.update(dt);
    if (this.flashT > 0) {
      this.flashT -= dt;
      const k = Math.max(0, this.flashT) * 4;
      this.mats.forEach((m, i) => m.emissive.copy(this.baseEmissive[i]).lerp(this.flashColor, Math.min(1, k)));
    }
    const p = this.proc;
    if (p) {
      p.t += dt * this.speedScale;
      const k = Math.min(1, p.t / p.dur);
      const s = Math.sin(k * Math.PI);
      switch (p.kind) {
        case 'lunge': this.pivot.position.set(0, s * 0.15, s * 0.9); this.pivot.rotation.x = s * 0.25; break;
        case 'pulse': this.pivot.scale.setScalar(1 + s * 0.12); this.pivot.position.y = s * 0.3; break;
        case 'shake': this.pivot.position.set(Math.sin(k * 40) * 0.08 * (1 - k), 0, -s * 0.25); break;
        case 'hop': this.pivot.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.5; break;
        case 'fall': this.pivot.rotation.z = k * Math.PI * 0.5; this.pivot.position.y = -k * 0.2; break;
      }
      if (k >= 1) {
        if (p.kind !== 'fall') { this.pivot.position.set(0, 0, 0); this.pivot.rotation.set(0, 0, 0); this.pivot.scale.setScalar(1); }
        this.proc = null;
        p.onDone?.();
      }
    }
  }

  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.inst.model);
    this.inst.dispose();
    this.root.removeFromParent();
  }
}
