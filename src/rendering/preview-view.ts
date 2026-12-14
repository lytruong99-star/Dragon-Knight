import * as THREE from 'three';
import { Actor, type AnimRole } from './actor';
import { FollowCamera } from './camera';
import { createHeroActor, updateActorFx, type HeroLook } from './hero-model';
import { runeCircleTexture, stoneTexture } from './textures';
import { FxManager, burst } from './fx';
import type { View } from './engine';

/**
 * Cảnh xem trước (bàn xoay): tạo nhân vật, Asset Manager. Kéo để xoay, chụm/cuộn để zoom.
 */
export class PreviewView implements View {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  readonly cam: FollowCamera;
  readonly fx: FxManager;
  actor: (Actor & { fx?: THREE.Object3D[] }) | null = null;
  object: THREE.Object3D | null = null;
  spin = 0.25;
  private pedestal: THREE.Group;
  private rune: THREE.Mesh;
  private token = 0;
  /** Lệch khung nhìn sang phải (để chừa chỗ cho bảng UI bên trái). */
  offsetX = 0;

  constructor(canvas: HTMLCanvasElement, bg = '#1b2233') {
    this.cam = new FollowCamera(this.camera, canvas);
    Object.assign(this.cam, { yaw: 0, pitch: 0.22, distance: 7, minDist: 2.5, maxDist: 14, minPitch: -0.1, maxPitch: 1.1 });
    this.cam.defaults = { yaw: 0, pitch: 0.22, distance: 7 };
    // FollowCamera nhìn vào target + 1.2m, nên trừ đi để tâm khung hình rơi vào giữa thân.
    this.cam.target.set(0, 0.95 - 1.2, 0);
    this.cam.snap();
    this.fx = new FxManager(this.scene);
    this.scene.background = new THREE.Color(bg);
    this.scene.fog = new THREE.Fog(bg, 12, 40);
    const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x2a2233, 1.4);
    const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
    key.position.set(4, 7, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const s = key.shadow.camera; s.left = s.bottom = -4; s.right = s.top = 4; s.near = 1; s.far = 20;
    key.shadow.bias = -0.0005;
    const rim = new THREE.DirectionalLight(0x8fb8ff, 1.6);
    rim.position.set(-5, 4, -6);
    this.scene.add(hemi, key, rim);
    // Bệ đá + vòng rune
    this.pedestal = new THREE.Group();
    const tex = stoneTexture();
    tex.repeat.set(2, 1);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.36, 40), new THREE.MeshStandardMaterial({ map: tex, color: '#9a9aa6', roughness: 0.85 }));
    ped.position.y = -0.18;
    ped.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.05, 8, 60), new THREE.MeshStandardMaterial({ color: '#d9b45a', metalness: 0.8, roughness: 0.3 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.0;
    this.rune = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: runeCircleTexture(), color: '#ffd77a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
    this.rune.rotation.x = -Math.PI / 2;
    this.rune.position.y = 0.012;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: '#232a3a', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.36;
    floor.receiveShadow = true;
    this.pedestal.add(ped, ring, this.rune, floor);
    this.scene.add(this.pedestal);
  }

  async setHero(look: HeroLook) {
    const tk = ++this.token;
    const a = await createHeroActor(look);
    if (tk !== this.token) { a.dispose(); return; }
    this.replace(a, a.root);
    this.fx.add(burst(new THREE.Vector3(0, 0.6, 0), { count: 26, color: look.capeColor, life: [0.4, 0.9], speed: [1, 3] }));
    this.fit(1.9);
  }

  async setActor(create: () => Promise<Actor>, height: number) {
    const tk = ++this.token;
    const a = await create();
    if (tk !== this.token) { a.dispose(); return; }
    this.replace(a, a.root);
    this.fit(height);
  }

  setObject(obj: THREE.Object3D) {
    ++this.token;
    this.replace(null, obj);
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    this.fit(Math.max(size.y, size.x * 0.8, size.z * 0.8, 0.5));
  }

  private replace(actor: Actor | null, obj: THREE.Object3D) {
    if (this.actor) this.actor.dispose();
    else if (this.object) this.scene.remove(this.object);
    this.actor = actor;
    this.object = obj;
    obj.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.scene.add(obj);
  }

  fit(height: number) {
    const h = Math.max(0.5, height);
    this.cam.target.set(0, h * 0.5 - 1.2, 0);
    this.cam.distance = this.cam.defaults.distance = Math.max(3.2, h * 3.4);
    this.cam.maxDist = this.cam.distance * 2;
    this.cam.minDist = this.cam.distance * 0.45;
  }

  play(role: AnimRole) {
    this.actor?.play(role);
  }

  update(dt: number, t: number) {
    if (this.object) this.object.rotation.y += dt * this.spin;
    if (this.actor) { this.actor.update(dt); updateActorFx(this.actor, t); }
    this.rune.rotation.z += dt * 0.3;
    this.fx.update(dt);
    this.cam.update(dt);
    if (this.offsetX) {
      const w = 1000, h = 1000 / this.camera.aspect;
      this.camera.setViewOffset(w, h, -this.offsetX * w, 0, w, h);
    } else if (this.camera.view) this.camera.clearViewOffset();
  }

  dispose() {
    this.actor?.dispose();
    this.cam.dispose();
    this.fx.clear();
    this.scene.clear();
  }
}
