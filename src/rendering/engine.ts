import * as THREE from 'three';

export type GraphicsQuality = 'low' | 'medium' | 'high';

/** Một "view" là một cảnh độc lập (thế giới, trận đấu, xem trước) được Engine render. */
export interface View {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update(dt: number, t: number): void;
  resize?(w: number, h: number): void;
  dispose(): void;
}

export interface FrameStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

/**
 * Engine: quản lý WebGLRenderer (WebGL2), vòng lặp, chất lượng đồ hoạ và view đang hoạt động.
 * Không phụ thuộc React — UI chỉ gọi API công khai.
 */
export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  private view: View | null = null;
  private clock = new THREE.Clock();
  private raf = 0;
  private quality: GraphicsQuality = 'medium';
  private frames = 0;
  private fpsT = 0;
  stats: FrameStats = { fps: 0, drawCalls: 0, triangles: 0, geometries: 0, textures: 0 };
  onFrame?: (dt: number) => void;
  private ro: ResizeObserver;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement ?? canvas);
    this.setQuality('medium');
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(this.raf); });
    canvas.addEventListener('webglcontextrestored', () => this.start());
  }

  get graphics() {
    return this.quality;
  }

  setQuality(q: GraphicsQuality) {
    this.quality = q;
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'low' ? Math.min(dpr, 1) : q === 'medium' ? Math.min(dpr, 1.5) : Math.min(dpr, 2));
    this.renderer.shadowMap.enabled = q !== 'low';
    this.renderer.shadowMap.needsUpdate = true;
    this.resize();
  }

  setView(v: View | null) {
    const old = this.view;
    this.view = v;
    if (old && old !== v) old.dispose();
    this.resize();
  }

  /** Đổi view nhưng không huỷ view cũ (ví dụ: tạm vào trận rồi quay lại thế giới). */
  swapView(v: View | null) {
    this.view = v;
    this.resize();
  }

  get current() {
    return this.view;
  }

  resize() {
    const p = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
    this.renderer.setSize(w, h, false);
    if (this.view) {
      this.view.camera.aspect = w / h;
      this.view.camera.updateProjectionMatrix();
      this.view.resize?.(w, h);
    }
  }

  start() {
    cancelAnimationFrame(this.raf);
    this.clock.getDelta();
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, this.clock.getDelta());
      const t = this.clock.elapsedTime;
      this.onFrame?.(dt);
      if (!this.view) return;
      this.view.update(dt, t);
      this.renderer.render(this.view.scene, this.view.camera);
      this.frames++;
      this.fpsT += dt;
      if (this.fpsT >= 1) {
        const info = this.renderer.info;
        this.stats = { fps: Math.round(this.frames / this.fpsT), drawCalls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures };
        this.frames = 0;
        this.fpsT = 0;
      }
    };
    loop();
  }

  stop() {
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.stop();
    this.ro.disconnect();
    this.view?.dispose();
    this.renderer.dispose();
  }
}
