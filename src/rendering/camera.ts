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

  /** Hướng "phía trước" theo camera trên mặt phẳng XZ (dùng cho di chuyển bàn phím/joystick). */
  forward(out = new THREE.Vector3()) {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  update(dt: number) {
    this.cur.lerp(this.target, 1 - Math.exp(-dt * 8));
    const d = this.distance;
    const off = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch) * d, Math.sin(this.pitch) * d, Math.cos(this.yaw) * Math.cos(this.pitch) * d);
    this.camera.position.copy(this.cur).add(off);
    this.camera.lookAt(this.cur.x, this.cur.y + 1.2, this.cur.z);
  }

  dispose() {
    this.disposers.forEach((d) => d());
  }
}
