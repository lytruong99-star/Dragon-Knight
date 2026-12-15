import * as THREE from 'three';

const TOP_DAY = new THREE.Color(0x4c9be8);
const TOP_NIGHT = new THREE.Color(0x0b1430);
const BOT_DAY = new THREE.Color(0xcfe7ff);
const BOT_NIGHT = new THREE.Color(0x1d2a4a);
const BOT_DUSK = new THREE.Color(0xffb27a);
const SUN_DUSK = new THREE.Color(0xff8a4a);
const SUN_LIGHT_DUSK = new THREE.Color(0xffa060);
const HEMI_DAY = new THREE.Color(0xcfe8ff);

/** Bầu trời gradient + mặt trời, ánh sáng ngày–đêm, sương mù. */
export class SkyAndLight {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly dome: THREE.Mesh;
  private uniforms: { top: { value: THREE.Color }; bottom: { value: THREE.Color }; sunDir: { value: THREE.Vector3 }; sunCol: { value: THREE.Color } };
  private _dir = new THREE.Vector3();
  /** 0..1, 0.25 = bình minh, 0.5 = trưa, 0.75 = hoàng hôn. */
  time = 0.38;
  daySpeed = 1 / 600; // một ngày = 10 phút
  cycle = true;

  constructor(private scene: THREE.Scene, shadowSize = 60, shadowRes = 2048) {
    this.hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5a6b3a, 1.1);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
    this.sun.castShadow = true;
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -shadowSize; cam.right = cam.top = shadowSize; cam.near = 1; cam.far = 260;
    this.sun.shadow.mapSize.set(shadowRes, shadowRes);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun, this.sun.target);
    this.uniforms = { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() } };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.uniforms,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }',
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vDir;
        void main(){ float h = clamp(vDir.y*0.5+0.5,0.,1.); vec3 c = mix(bottom, top, pow(h, 0.8));
        float s = max(dot(normalize(vDir), normalize(sunDir)), 0.); c += sunCol * (pow(s, 400.)*2.5 + pow(s, 12.)*0.25);
        gl_FragColor = vec4(c,1.); }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat);
    this.dome.renderOrder = -1;
    this.dome.frustumCulled = false;
    scene.add(this.dome);
    scene.fog = new THREE.Fog(0xbfdcff, 60, 190);
    this.apply();
  }

  setShadowQuality(enabled: boolean, res: number) {
    this.sun.castShadow = enabled;
    if (this.sun.shadow.mapSize.x !== res) {
      this.sun.shadow.mapSize.set(res, res);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null as unknown as THREE.WebGLRenderTarget;
    }
  }

  /** Đặt tâm vùng đổ bóng theo người chơi. */
  follow(target: THREE.Vector3) {
    const d = this.uniforms.sunDir.value;
    this.sun.position.copy(target).addScaledVector(d, 90);
    this.sun.target.position.copy(target);
    this.dome.position.copy(target);
  }

  update(dt: number) {
    if (this.cycle) {
      this.time = (this.time + dt * this.daySpeed) % 1;
      this.apply();
    }
  }

  isNight() {
    return this.time < 0.22 || this.time > 0.8;
  }

  apply() {
    const t = this.time;
    const ang = (t - 0.25) * Math.PI * 2; // 0 lúc bình minh
    const elev = Math.sin(ang);
    this._dir.set(Math.cos(ang) * 0.8, Math.max(0.12, elev), 0.45).normalize();
    this.uniforms.sunDir.value.copy(this._dir);
    const day = THREE.MathUtils.smoothstep(elev, -0.15, 0.35);
    const dusk = 1 - Math.abs(elev - 0.08) * 4;
    const k = THREE.MathUtils.clamp(dusk, 0, 1);
    this.uniforms.top.value.copy(TOP_NIGHT).lerp(TOP_DAY, day);
    this.uniforms.bottom.value.copy(BOT_NIGHT).lerp(BOT_DAY, day).lerp(BOT_DUSK, k * 0.7);
    this.uniforms.sunCol.value.setHex(0xfff0c8).lerp(SUN_DUSK, k).multiplyScalar(day);
    this.sun.intensity = 0.25 + 2.4 * day;
    this.sun.color.setHex(0xfff1d6).lerp(SUN_LIGHT_DUSK, k * 0.8);
    this.hemi.intensity = 0.45 + 0.75 * day;
    this.hemi.color.setHex(0x8090c0).lerp(HEMI_DAY, day);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(this.uniforms.bottom.value);
  }

  dispose() {
    this.dome.geometry.dispose();
    (this.dome.material as THREE.Material).dispose();
    this.sun.shadow.map?.dispose();
  }
}
