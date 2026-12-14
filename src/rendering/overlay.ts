import * as THREE from 'three';

/**
 * Lớp phủ DOM gắn theo vị trí 3D: bảng tên, thanh máu, số sát thương, biểu tượng nhiệm vụ.
 * Dùng DOM để hiển thị chữ tiếng Việt sắc nét; cập nhật transform mỗi khung hình.
 */
export interface Anchor {
  el: HTMLElement;
  obj: THREE.Object3D;
  offsetY: number;
  /** Chỉ hiện khi trong khoảng cách (m) tới camera. */
  maxDist?: number;
  fixed?: THREE.Vector3;
}

export class Overlay {
  readonly root: HTMLDivElement;
  private anchors = new Set<Anchor>();
  private v = new THREE.Vector3();
  private floaters: { el: HTMLElement; pos: THREE.Vector3; t: number; life: number; rise: number }[] = [];

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'overlay3d';
    parent.appendChild(this.root);
  }

  add(el: HTMLElement, obj: THREE.Object3D, offsetY: number, maxDist?: number): Anchor {
    const a: Anchor = { el, obj, offsetY, maxDist };
    el.style.position = 'absolute';
    el.style.left = '0';
    el.style.top = '0';
    el.style.willChange = 'transform';
    this.root.appendChild(el);
    this.anchors.add(a);
    return a;
  }

  remove(a: Anchor | undefined) {
    if (!a) return;
    a.el.remove();
    this.anchors.delete(a);
  }

  /** Số bay lên (sát thương, hồi máu, chữ hiệu ứng). */
  float(text: string, pos: THREE.Vector3, cls: string, life = 1.1, rise = 1.6) {
    const el = document.createElement('div');
    el.className = 'float-text ' + cls;
    el.textContent = text;
    el.style.position = 'absolute';
    el.style.left = '0';
    el.style.top = '0';
    this.root.appendChild(el);
    this.floaters.push({ el, pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.4)), t: 0, life, rise });
  }

  update(camera: THREE.Camera, dt: number) {
    const w = this.root.clientWidth, h = this.root.clientHeight;
    const camPos = camera.getWorldPosition(new THREE.Vector3());
    for (const a of this.anchors) {
      if (!a.obj.parent && !a.fixed) { a.el.style.display = 'none'; continue; }
      a.obj.getWorldPosition(this.v);
      this.v.y += a.offsetY;
      const dist = this.v.distanceTo(camPos);
      this.v.project(camera);
      const vis = this.v.z < 1 && Math.abs(this.v.x) < 1.2 && Math.abs(this.v.y) < 1.2 && (!a.maxDist || dist < a.maxDist) && a.obj.visible;
      a.el.style.display = vis ? '' : 'none';
      if (vis) a.el.style.transform = `translate(-50%,-100%) translate(${((this.v.x + 1) / 2) * w}px,${((1 - this.v.y) / 2) * h}px)`;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt;
      const k = f.t / f.life;
      if (k >= 1) { f.el.remove(); this.floaters.splice(i, 1); continue; }
      this.v.copy(f.pos);
      this.v.y += f.rise * (1 - Math.pow(1 - k, 2));
      this.v.project(camera);
      const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.6 : 1.2 - Math.min(0.2, (k - 0.15));
      f.el.style.opacity = String(k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
      f.el.style.transform = `translate(-50%,-50%) translate(${((this.v.x + 1) / 2) * w}px,${((1 - this.v.y) / 2) * h}px) scale(${sc})`;
    }
  }

  clear() {
    this.anchors.forEach((a) => a.el.remove());
    this.anchors.clear();
    this.floaters.forEach((f) => f.el.remove());
    this.floaters = [];
  }

  dispose() {
    this.clear();
    this.root.remove();
  }
}
