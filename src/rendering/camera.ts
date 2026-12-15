import * as THREE from 'three';

/**
 * Camera góc cao bám theo nhân vật: xoay 360°, zoom (con lăn / chụm 2 ngón), đặt lại góc mặc định.
 * Cử chỉ: kéo 1 ngón/chuột = xoay; chạm nhanh = tap (gửi ra ngoài để di chuyển/chọn).
 */
export class FollowCamera {
  yaw = Math.PI * 0.08;
  pitch = 0.72;
  distance = 18;
  minDist = 7;
  maxDist = 34;
  minPitch = 0.35;
  maxPitch = 1.25;
  sensitivity = 1;
  readonly target = new THREE.Vector3();
  private cur = new THREE.Vector3();
  defaults: { yaw: number; pitch: number; distance: number };
  onTap?: (ndc: THREE.Vector2, ev: PointerEvent) => void;
  private pointers = new Map<number, { x: number; y: number; sx: number; sy: number; t: number }>();
  private pinch0 = 0;
  private dist0 = 0;
  private moved = false;
  private disposers: (() => void)[] = [];
  /** Tắt khi view không hoạt động (ví dụ thế giới đang ẩn sau màn chiến đấu). */
  enabled = true;

  constructor(readonly camera: THREE.PerspectiveCamera, el: HTMLElement) {
    this.defaults = { yaw: this.yaw, pitch: this.pitch, distance: this.distance };
    const on = <K extends keyof HTMLElementEventMap>(n: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      el.addEventListener(n, f as EventListener, o);
      this.disposers.push(() => el.removeEventListener(n, f as EventListener));
    };
    on('pointerdown', (e) => {
      if (!this.enabled) return;
      el.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
      this.moved = false;
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
        this.dist0 = this.distance;
      }
    });
    on('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8) this.moved = true;
      if (this.pointers.size === 1 && this.moved) {
        this.yaw -= dx * 0.008 * this.sensitivity;
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.005 * this.sensitivity, this.minPitch, this.maxPitch);
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch0 > 0) this.distance = THREE.MathUtils.clamp(this.dist0 * (this.pinch0 / d), this.minDist, this.maxDist);
      }
    });
    const up = (e: PointerEvent) => {
      const p = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      if (!p) return;
      const quick = performance.now() - p.t < 350;
      if (!this.moved && quick && this.pointers.size === 0 && e.type === 'pointerup') {
        const r = el.getBoundingClientRect();
        this.onTap?.(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), e);
      }
      if (this.pointers.size < 2) this.pinch0 = 0;
    };
    on('pointerup', up);
    on('pointercancel', up);
    on('wheel', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.distance = THREE.MathUtils.clamp(this.distance * (1 + Math.sign(e.deltaY) * 0.08), this.minDist, this.maxDist);
    }, { passive: false });
    on('contextmenu', (e) => e.preventDefault());
  }

  reset() {
    Object.assign(this, this.defaults);
  }

  snap() {
    this.cur.copy(this.target);
    this.update(1);
  }

  private _off = new THREE.Vector3();

  /** Hướng "phía trước" theo camera trên mặt phẳng XZ (dùng cho di chuyển bàn phím/joystick). */
  forward(out = new THREE.Vector3()) {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  update(dt: number) {
    this.cur.lerp(this.target, 1 - Math.exp(-dt * 8));
    const d = this.distance;
    const cosP = Math.cos(this.pitch);
    this._off.set(Math.sin(this.yaw) * cosP * d, Math.sin(this.pitch) * d, Math.cos(this.yaw) * cosP * d);
    this.camera.position.copy(this.cur).add(this._off);
    this.camera.lookAt(this.cur.x, this.cur.y + 1.2, this.cur.z);
  }

  dispose() {
    this.disposers.forEach((d) => d());
  }
}

interface StaticEntry {
  root: THREE.Object3D;
  meshes: THREE.Mesh[];
  origMats: Map<THREE.Mesh, THREE.Material | THREE.Material[]> | null;
  fadeMats: Map<THREE.Mesh, THREE.Material[]> | null;
  faded: boolean;
  alpha: number;
  occluded: boolean;
}

interface InstancedGroupEntry {
  id: number;
  meshes: THREE.InstancedMesh[];
}

interface InstancedProxy {
  key: string;
  groupEntry: InstancedGroupEntry;
  instanceId: number;
  savedMatrices: THREE.Matrix4[];
  group: THREE.Group;
  meshes: THREE.Mesh[];
  fadeMats: THREE.Material[];
  alpha: number;
  occluded: boolean;
}

const ZERO_MAT = new THREE.Matrix4().makeScale(0, 0, 0);

function cloneFadeMaterials(mat: THREE.Material | THREE.Material[]): THREE.Material[] {
  const list = Array.isArray(mat) ? mat : [mat];
  return list.map((m) => {
    const c = m.clone();
    c.userData = { ...c.userData, __baseOpacity: c.opacity };
    c.transparent = true;
    c.depthWrite = false;
    c.needsUpdate = true;
    return c;
  });
}

function setFadeAlpha(mats: THREE.Material[], alpha: number) {
  for (let i = 0; i < mats.length; i++) {
    const m = mats[i];
    const base = typeof m.userData.__baseOpacity === 'number' ? m.userData.__baseOpacity : 1;
    m.opacity = base * alpha;
  }
}

/**
 * Làm mờ vật cản (nhà cửa, tường, cột đèn, cây) nằm giữa camera và nhân vật (T-402).
 * - Mesh tĩnh thường: nhân bản vật liệu khi cần và trả lại vật liệu gốc khi hết che.
 * - InstancedMesh: chỉ tách đúng thực thể bị che ra proxy trong suốt, giữ nguyên các bản sao khác.
 * Không cấp phát đối tượng mới trong vòng lặp update thường ngày.
 */
export class CameraOccluder {
  minOpacity: number;
  fadeSpeed: number;
  private nextGroupId = 1;
  private staticEntries: StaticEntry[] = [];
  private instGroups: InstancedGroupEntry[] = [];
  private meshToStatic = new Map<THREE.Mesh, StaticEntry>();
  private instToGroup = new Map<THREE.InstancedMesh, InstancedGroupEntry>();
  private meshToProxy = new Map<THREE.Mesh, InstancedProxy>();
  private activeProxies = new Map<string, InstancedProxy>();
  private rayTargets: THREE.Object3D[] = [];
  private rayTargetsDirty = false;
  private raycaster = new THREE.Raycaster();
  private _focus = new THREE.Vector3();
  private _dir = new THREE.Vector3();
  private _mat = new THREE.Matrix4();
  private _hits: THREE.Intersection[] = [];
  private _activeStatic = new Set<StaticEntry>();

  constructor(private scene: THREE.Scene, opts: { minOpacity?: number; fadeSpeed?: number } = {}) {
    this.minOpacity = opts.minOpacity ?? 0.24;
    this.fadeSpeed = opts.fadeSpeed ?? 11;
  }

  /** Đăng ký đối tượng tĩnh (công trình đơn lẻ, cột đèn, cổng) để làm mờ khi che nhân vật. */
  addStatic(root: THREE.Object3D) {
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh) return;
      meshes.push(m);
    });
    if (!meshes.length) return;
    const entry: StaticEntry = { root, meshes, origMats: null, fadeMats: null, faded: false, alpha: 1, occluded: false };
    this.staticEntries.push(entry);
    for (const m of meshes) this.meshToStatic.set(m, entry);
    this.rayTargetsDirty = true;
  }

  /** Đăng ký nhóm InstancedMesh (cây, nhà lặp lại, tường thành) để làm mờ riêng từng bản sao bị che. */
  addInstancedGroup(group: THREE.Group) {
    const meshes: THREE.InstancedMesh[] = [];
    group.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (im.isInstancedMesh) meshes.push(im);
    });
    if (!meshes.length) return;
    const entry: InstancedGroupEntry = { id: this.nextGroupId++, meshes };
    this.instGroups.push(entry);
    for (const im of meshes) this.instToGroup.set(im, entry);
    this.rayTargetsDirty = true;
  }

  /** Số lượng vật cản đang bị làm mờ hiện tại (dùng để kiểm thử/giám sát). */
  get occludedCount() {
    let n = this.activeProxies.size;
    for (const s of this._activeStatic) if (s.alpha < 0.99) n++;
    return n;
  }

  private rebuildTargets() {
    this.rayTargets.length = 0;
    for (const s of this.staticEntries) {
      for (const m of s.meshes) this.rayTargets.push(m);
    }
    for (const g of this.instGroups) {
      for (const im of g.meshes) this.rayTargets.push(im);
    }
    for (const p of this.activeProxies.values()) {
      for (const m of p.meshes) this.rayTargets.push(m);
    }
    this.rayTargetsDirty = false;
  }

  private ensureStaticMaterials(entry: StaticEntry) {
    if (entry.fadeMats) return;
    entry.origMats = new Map();
    entry.fadeMats = new Map();
    for (const m of entry.meshes) {
      entry.origMats.set(m, m.material);
      entry.fadeMats.set(m, cloneFadeMaterials(m.material));
    }
  }

  private activateProxy(groupEntry: InstancedGroupEntry, instanceId: number): InstancedProxy {
    const key = `${groupEntry.id}:${instanceId}`;
    const existing = this.activeProxies.get(key);
    if (existing) return existing;

    const savedMatrices: THREE.Matrix4[] = [];
    const group = new THREE.Group();
    group.name = `occ-proxy:${key}`;
    const meshes: THREE.Mesh[] = [];
    const fadeMats: THREE.Material[] = [];

    for (const im of groupEntry.meshes) {
      const saved = new THREE.Matrix4();
      im.getMatrixAt(instanceId, saved);
      savedMatrices.push(saved);

      // Ẩn đúng bản sao này khỏi InstancedMesh trong khi proxy đang trong suốt
      im.setMatrixAt(instanceId, ZERO_MAT);
      im.instanceMatrix.needsUpdate = true;

      const mats = cloneFadeMaterials(im.material);
      fadeMats.push(...mats);
      const pm = new THREE.Mesh(im.geometry, Array.isArray(im.material) ? mats : mats[0]);
      pm.matrixAutoUpdate = false;
      // Gộp world matrix của InstancedMesh (nếu có) với instance matrix
      im.updateMatrixWorld();
      this._mat.copy(im.matrixWorld).multiply(saved);
      pm.matrix.copy(this._mat);
      pm.matrixWorld.copy(this._mat);
      pm.castShadow = im.castShadow;
      pm.receiveShadow = im.receiveShadow;
      group.add(pm);
      meshes.push(pm);
    }

    const proxy: InstancedProxy = {
      key,
      groupEntry,
      instanceId,
      savedMatrices,
      group,
      meshes,
      fadeMats,
      alpha: 1,
      occluded: true,
    };
    this.activeProxies.set(key, proxy);
    for (const pm of meshes) this.meshToProxy.set(pm, proxy);
    this.scene.add(group);
    this.rayTargetsDirty = true;
    return proxy;
  }

  private releaseProxy(proxy: InstancedProxy) {
    const { groupEntry, instanceId, savedMatrices } = proxy;
    for (let i = 0; i < groupEntry.meshes.length; i++) {
      const im = groupEntry.meshes[i];
      im.setMatrixAt(instanceId, savedMatrices[i]);
      im.instanceMatrix.needsUpdate = true;
    }
    for (const pm of proxy.meshes) this.meshToProxy.delete(pm);
    for (const mat of proxy.fadeMats) mat.dispose();
    proxy.group.removeFromParent();
    this.activeProxies.delete(proxy.key);
    this.rayTargetsDirty = true;
  }

  private castRay(camPos: THREE.Vector3, targetX: number, targetY: number, targetZ: number) {
    this._focus.set(targetX, targetY, targetZ);
    this._dir.subVectors(this._focus, camPos);
    const dist = this._dir.length();
    if (dist < 1.2) return;
    this._dir.multiplyScalar(1 / dist);
    this.raycaster.set(camPos, this._dir);
    this.raycaster.near = 0.2;
    this.raycaster.far = Math.max(0.3, dist - 0.65);

    this._hits.length = 0;
    this.raycaster.intersectObjects(this.rayTargets, false, this._hits);
    for (let i = 0; i < this._hits.length; i++) {
      const hit = this._hits[i];
      const obj = hit.object;
      const st = this.meshToStatic.get(obj as THREE.Mesh);
      if (st) {
        st.occluded = true;
        this._activeStatic.add(st);
        continue;
      }
      const px = this.meshToProxy.get(obj as THREE.Mesh);
      if (px) {
        px.occluded = true;
        continue;
      }
      const ig = this.instToGroup.get(obj as THREE.InstancedMesh);
      if (ig && hit.instanceId !== undefined) {
        const created = this.activateProxy(ig, hit.instanceId);
        created.occluded = true;
      }
    }
  }

  update(camera: THREE.Camera, targetPos: THREE.Vector3, dt: number) {
    if (!this.staticEntries.length && !this.instGroups.length) return;
    if (this.rayTargetsDirty) this.rebuildTargets();

    for (const s of this._activeStatic) s.occluded = false;
    for (const p of this.activeProxies.values()) p.occluded = false;

    // Bắn 2 tia (ngực và đầu nhân vật) để tránh chớp khi cột đèn/cạnh mái lướt qua tâm
    this.castRay(camera.position, targetPos.x, targetPos.y + 1.15, targetPos.z);
    if (this.rayTargetsDirty) this.rebuildTargets();
    this.castRay(camera.position, targetPos.x, targetPos.y + 1.65, targetPos.z);

    const k = 1 - Math.exp(-Math.max(0.001, dt) * this.fadeSpeed);

    for (const s of [...this._activeStatic]) {
      const want = s.occluded ? this.minOpacity : 1;
      s.alpha += (want - s.alpha) * k;
      if (s.alpha < 0.995) {
        this.ensureStaticMaterials(s);
        if (!s.faded && s.fadeMats) {
          for (const m of s.meshes) {
            const fm = s.fadeMats.get(m)!;
            const orig = s.origMats!.get(m);
            m.material = Array.isArray(orig) ? fm : fm[0];
          }
          s.faded = true;
        }
        if (s.fadeMats) {
          for (const fm of s.fadeMats.values()) setFadeAlpha(fm, s.alpha);
        }
      } else {
        s.alpha = 1;
        if (s.faded && s.origMats) {
          for (const m of s.meshes) m.material = s.origMats.get(m)!;
          s.faded = false;
        }
        if (!s.occluded) this._activeStatic.delete(s);
      }
    }

    for (const p of [...this.activeProxies.values()]) {
      const want = p.occluded ? this.minOpacity : 1;
      p.alpha += (want - p.alpha) * k;
      if (!p.occluded && p.alpha >= 0.995) {
        this.releaseProxy(p);
      } else {
        setFadeAlpha(p.fadeMats, p.alpha);
      }
    }
  }

  dispose() {
    for (const p of [...this.activeProxies.values()]) this.releaseProxy(p);
    for (const s of this.staticEntries) {
      if (s.faded && s.origMats) {
        for (const m of s.meshes) m.material = s.origMats.get(m)!;
        s.faded = false;
      }
      if (s.fadeMats) {
        for (const list of s.fadeMats.values()) {
          for (const mat of list) mat.dispose();
        }
      }
      s.fadeMats = null;
      s.origMats = null;
    }
    this.staticEntries.length = 0;
    this.instGroups.length = 0;
    this.meshToStatic.clear();
    this.instToGroup.clear();
    this.meshToProxy.clear();
    this._activeStatic.clear();
    this.rayTargets.length = 0;
  }
}
