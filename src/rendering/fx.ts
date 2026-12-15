import * as THREE from 'three';
import { runeCircleTexture, softDotTexture, sparkTexture } from './textures';
import type { GraphicsQuality } from './engine';

let fxScale = 1;

/** Điều chỉnh mật độ hạt VFX theo mức đồ họa (tiết kiệm fill-rate trên iPad ở mức thấp/trung bình). */
export function setFxQuality(q: GraphicsQuality) {
  fxScale = q === 'low' ? 0.45 : q === 'medium' ? 0.75 : 1;
}

export function fxQualityScale() {
  return fxScale;
}

/** Hiệu ứng thị giác thủ tục (VFX) — hạt, vòng sáng, tia sét, đạn phép. Sáng tác mới của dự án. */
export interface Effect {
  obj: THREE.Object3D;
  update(dt: number): boolean; // false = kết thúc
  dispose?(): void;
}

export class FxManager {
  private list: Effect[] = [];
  constructor(readonly scene: THREE.Scene) {}
  add(e: Effect) {
    this.scene.add(e.obj);
    this.list.push(e);
    return e;
  }
  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      if (!e.update(dt)) {
        e.obj.removeFromParent();
        e.dispose?.();
        disposeTree(e.obj);
        this.list.splice(i, 1);
      }
    }
  }
  clear() {
    this.list.forEach((e) => { e.obj.removeFromParent(); e.dispose?.(); disposeTree(e.obj); });
    this.list = [];
  }
  get count() {
    return this.list.length;
  }
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    const mat = m.material as THREE.Material | undefined;
    if (mat && !mat.userData.shared) mat.dispose();
  });
}

const additive = (color: THREE.ColorRepresentation, map = softDotTexture(), size = 0.4) =>
  new THREE.PointsMaterial({ map, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: false, sizeAttenuation: true });

export interface BurstOpts {
  count: number;
  color: THREE.ColorRepresentation;
  life: [number, number];
  speed: [number, number];
  size?: number;
  spread?: number; // 0..1, 1 = cầu
  dir?: THREE.Vector3;
  gravity?: number;
  map?: THREE.Texture;
  radius?: number;
}

/** Bùng hạt một lần. */
export function burst(pos: THREE.Vector3, o: BurstOpts): Effect {
  const n = Math.max(4, Math.round(o.count * fxScale));
  const geo = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3);
  const v = new Float32Array(n * 3);
  const life = new Float32Array(n);
  const max = new Float32Array(n);
  const dir = o.dir ?? new THREE.Vector3(0, 1, 0);
  const spread = o.spread ?? 1;
  for (let i = 0; i < n; i++) {
    const r = o.radius ?? 0;
    const a = Math.random() * Math.PI * 2;
    p[i * 3] = Math.cos(a) * r * Math.random();
    p[i * 3 + 1] = Math.random() * r * 0.3;
    p[i * 3 + 2] = Math.sin(a) * r * Math.random();
    const rnd = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    const d = dir.clone().lerp(rnd, spread).normalize().multiplyScalar(o.speed[0] + Math.random() * (o.speed[1] - o.speed[0]));
    v.set([d.x, d.y, d.z], i * 3);
    max[i] = o.life[0] + Math.random() * (o.life[1] - o.life[0]);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const mat = additive(o.color, o.map, o.size);
  const pts = new THREE.Points(geo, mat);
  pts.position.copy(pos);
  pts.frustumCulled = false;
  let t = 0;
  const g = o.gravity ?? 0;
  return {
    obj: pts,
    update(dt) {
      t += dt;
      let alive = false;
      for (let i = 0; i < n; i++) {
        life[i] += dt;
        if (life[i] < max[i]) alive = true;
        v[i * 3 + 1] -= g * dt;
        p[i * 3] += v[i * 3] * dt;
        p[i * 3 + 1] += v[i * 3 + 1] * dt;
        p[i * 3 + 2] += v[i * 3 + 2] * dt;
        v[i * 3] *= 0.97; v[i * 3 + 2] *= 0.97;
      }
      mat.opacity = Math.max(0, 1 - t / o.life[1]);
      geo.attributes.position.needsUpdate = true;
      return alive;
    },
  };
}

/** Nguồn hạt liên tục (lửa trại, hào quang, độc). */
export function emitter(o: { rate: number; color: THREE.ColorRepresentation; life: number; speed: number; size: number; radius: number; rise: number; colorEnd?: THREE.ColorRepresentation; max?: number }): Effect & { stop(): void } {
  const rate = Math.max(2, o.rate * fxScale);
  const max = Math.max(6, Math.round((o.max ?? Math.ceil(o.rate * o.life) + 4) * fxScale));
  const geo = new THREE.BufferGeometry();
  const p = new Float32Array(max * 3);
  const v = new Float32Array(max * 3);
  const age = new Float32Array(max).fill(1e9);
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const mat = additive(o.color, softDotTexture(), o.size);
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  let acc = 0, next = 0, stopped = false, alive = true;
  return {
    obj: pts,
    stop() { stopped = true; },
    update(dt) {
      if (!stopped) {
        acc += dt * rate;
        while (acc >= 1) {
          acc--;
          const i = next++ % max;
          const a = Math.random() * Math.PI * 2, r = Math.random() * o.radius;
          p.set([Math.cos(a) * r, 0, Math.sin(a) * r], i * 3);
          v.set([(Math.random() - 0.5) * o.speed, o.rise * (0.6 + Math.random() * 0.8), (Math.random() - 0.5) * o.speed], i * 3);
          age[i] = 0;
        }
      }
      alive = false;
      for (let i = 0; i < max; i++) {
        if (age[i] > o.life) { p[i * 3 + 1] = -999; continue; }
        alive = true;
        age[i] += dt;
        p[i * 3] += v[i * 3] * dt;
        p[i * 3 + 1] += v[i * 3 + 1] * dt;
        p[i * 3 + 2] += v[i * 3 + 2] * dt;
      }
      geo.attributes.position.needsUpdate = true;
      return !stopped || alive;
    },
  };
}

export function campfire(pos: THREE.Vector3): Effect {
  const g = new THREE.Group();
  g.position.copy(pos);
  const logMat = new THREE.MeshStandardMaterial({ color: '#5a3b22', roughness: 1 });
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 6), logMat);
    l.rotation.set(Math.PI / 2 - 0.35, (i / 4) * Math.PI * 2, 0);
    l.position.y = 0.2;
    g.add(l);
  }
  const fire = emitter({ rate: 40, color: '#ff8a2a', life: 0.8, speed: 0.4, size: 0.55, radius: 0.25, rise: 1.6 });
  const core = emitter({ rate: 25, color: '#ffe08a', life: 0.45, speed: 0.2, size: 0.35, radius: 0.12, rise: 1.2 });
  fire.obj.position.y = core.obj.position.y = 0.25;
  g.add(fire.obj, core.obj);
  const light = new THREE.PointLight('#ff9a40', 4, 10, 1.6);
  light.position.y = 1;
  g.add(light);
  let t = 0;
  return {
    obj: g,
    update(dt) {
      t += dt;
      fire.update(dt);
      core.update(dt);
      light.intensity = 3.4 + Math.sin(t * 17) * 0.5 + Math.sin(t * 7.3) * 0.4;
      return true;
    },
  };
}

/** Vòng sóng lan trên mặt đất. */
export function shockRing(pos: THREE.Vector3, color: THREE.ColorRepresentation, maxR = 3, dur = 0.6, useRune = false): Effect {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, map: useRune ? runeCircleTexture() : null });
  const geo = useRune ? new THREE.PlaneGeometry(2, 2) : new THREE.RingGeometry(0.8, 1, 48);
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.copy(pos).add(new THREE.Vector3(0, 0.08, 0));
  let t = 0;
  return {
    obj: m,
    update(dt) {
      t += dt;
      const k = t / dur;
      m.scale.setScalar(0.2 + k * maxR);
      mat.opacity = 1 - k;
      if (useRune) m.rotation.z += dt;
      return k < 1;
    },
  };
}

/** Vệt chém hình cung. */
export function slashArc(pos: THREE.Vector3, facing: number, color: THREE.ColorRepresentation, size = 1.6, dur = 0.3): Effect {
  const geo = new THREE.RingGeometry(size * 0.7, size, 32, 1, -Math.PI * 0.45, Math.PI * 0.9);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(pos);
  m.rotation.set(-0.3, facing, Math.random() * 0.8 - 0.4, 'YXZ');
  let t = 0;
  return {
    obj: m,
    update(dt) {
      t += dt;
      const k = t / dur;
      m.rotation.z += dt * 9;
      m.scale.setScalar(1 + k * 0.4);
      mat.opacity = 1 - k;
      return k < 1;
    },
  };
}

/** Đạn bay (cầu lửa, mũi tên, tia phép) từ A tới B, gọi onHit khi tới. */
export function projectile(from: THREE.Vector3, to: THREE.Vector3, kind: 'orb' | 'arrow', color: THREE.ColorRepresentation, speed: number, onHit: () => void, arc = 0.6): Effect {
  const g = new THREE.Group();
  let head: THREE.Object3D;
  if (kind === 'arrow') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 5), new THREE.MeshStandardMaterial({ color: '#7a5532' }));
    shaft.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), new THREE.MeshStandardMaterial({ color: '#d0d6e0', metalness: 0.8, roughness: 0.3 }));
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.6;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDotTexture(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    glow.scale.setScalar(0.6);
    head = new THREE.Group();
    head.add(shaft, tip, glow);
  } else {
    head = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDotTexture(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    head.scale.setScalar(1.1);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDotTexture(), color: '#ffffff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    core.scale.setScalar(0.45);
    head.add(core);
  }
  g.add(head);
  const trail = emitter({ rate: 70, color, life: 0.35, speed: 0.3, size: kind === 'orb' ? 0.5 : 0.18, radius: 0.05, rise: 0 });
  const dist = from.distanceTo(to);
  const dur = Math.max(0.15, dist / speed);
  let t = 0, hit = false;
  const prev = from.clone();
  const scene = new THREE.Group();
  scene.add(g, trail.obj);
  return {
    obj: scene,
    update(dt) {
      t += dt;
      const k = Math.min(1, t / dur);
      const p = from.clone().lerp(to, k);
      p.y += Math.sin(k * Math.PI) * arc;
      g.position.copy(p);
      trail.obj.position.copy(p);
      if (kind === 'arrow') g.lookAt(p.clone().add(p.clone().sub(prev)));
      prev.copy(p);
      trail.update(dt);
      if (k >= 1 && !hit) { hit = true; trail.stop(); g.visible = false; onHit(); }
      return !hit || trail.update(0);
    },
  };
}

/** Tia sét từ trời xuống. */
export function lightning(to: THREE.Vector3, color: THREE.ColorRepresentation = '#bfe3ff', dur = 0.35): Effect {
  const pts: THREE.Vector3[] = [];
  const top = to.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 14, (Math.random() - 0.5) * 2));
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const p = top.clone().lerp(to, i / segs);
    if (i > 0 && i < segs) p.add(new THREE.Vector3((Math.random() - 0.5) * 0.9, 0, (Math.random() - 0.5) * 0.9));
    pts.push(p);
  }
  const g = new THREE.Group();
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 40, 0.07, 5, false);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const geo2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 40, 0.22, 5, false);
  const mat2 = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  g.add(new THREE.Mesh(geo, mat), new THREE.Mesh(geo2, mat2));
  const light = new THREE.PointLight(color, 30, 14);
  light.position.copy(to).add(new THREE.Vector3(0, 2, 0));
  g.add(light);
  let t = 0;
  return {
    obj: g,
    update(dt) {
      t += dt;
      const k = t / dur;
      const flick = Math.random() > 0.3 ? 1 : 0.3;
      mat.opacity = (1 - k) * flick;
      mat2.opacity = 0.35 * (1 - k) * flick;
      light.intensity = 30 * (1 - k);
      return k < 1;
    },
  };
}

/** Cột sáng (hồi máu, hồi sinh, triệu hồi). */
export function lightPillar(pos: THREE.Vector3, color: THREE.ColorRepresentation, h = 5, dur = 0.9): Effect {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, h, 24, 1, true), mat);
  m.position.copy(pos).add(new THREE.Vector3(0, h / 2, 0));
  let t = 0;
  return {
    obj: m,
    update(dt) {
      t += dt;
      const k = t / dur;
      mat.opacity = Math.sin(Math.min(1, k) * Math.PI) * 0.6;
      m.scale.set(1 - k * 0.5, 1, 1 - k * 0.5);
      return k < 1;
    },
  };
}

/** Bong bóng lá chắn bám theo mục tiêu. */
export function shieldBubble(target: THREE.Object3D, radius: number, color: THREE.ColorRepresentation = '#8fd3ff') {
  const uniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uAlpha: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uTime; uniform vec3 uColor; uniform float uAlpha; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f = pow(1.-abs(dot(vN,vV)), 2.5); float hex = step(0.92, fract(vP.y*6.+uTime*0.5)); gl_FragColor = vec4(uColor*(f*1.4+hex*0.3), (f*0.9+0.08+hex*0.15)*uAlpha); }',
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), mat);
  m.position.y = radius * 0.8;
  target.add(m);
  let want = 1;
  return {
    mesh: m,
    set(on: boolean) { want = on ? 1 : 0; },
    update(dt: number) {
      uniforms.uTime.value += dt;
      uniforms.uAlpha.value += (want - uniforms.uAlpha.value) * Math.min(1, dt * 6);
      m.visible = uniforms.uAlpha.value > 0.01;
    },
    dispose() { m.removeFromParent(); m.geometry.dispose(); mat.dispose(); },
  };
}

/** Hạt sao xoay trên đầu (choáng) / vòng băng (đóng băng) — hiệu ứng trạng thái. */
export function statusAura(kind: 'stun' | 'freeze' | 'poison' | 'burn' | 'petrify' | 'buff' | 'silence', height: number) {
  const g = new THREE.Group();
  let update: (t: number) => void = () => {};
  if (kind === 'stun') {
    const mat = new THREE.SpriteMaterial({ map: sparkTexture(), color: '#ffe066', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    const stars = Array.from({ length: 3 }, () => { const s = new THREE.Sprite(mat); s.scale.setScalar(0.35); g.add(s); return s; });
    update = (t) => stars.forEach((s, i) => s.position.set(Math.cos(t * 4 + i * 2.1) * 0.45, height + 0.25, Math.sin(t * 4 + i * 2.1) * 0.45));
  } else if (kind === 'freeze' || kind === 'petrify') {
    const mat = new THREE.MeshStandardMaterial({ color: kind === 'freeze' ? '#aee6ff' : '#9a948a', transparent: true, opacity: kind === 'freeze' ? 0.45 : 0.65, roughness: 0.1, metalness: 0.2 });
    const box = new THREE.Mesh(new THREE.IcosahedronGeometry(height * 0.62, 0), mat);
    box.position.y = height * 0.5;
    box.scale.set(0.9, 1.15, 0.9);
    g.add(box);
  } else {
    const color = kind === 'poison' ? '#7bd34a' : kind === 'burn' ? '#ff7a2f' : kind === 'silence' ? '#b090ff' : '#ffd24a';
    const e = emitter({ rate: 10, color, life: 0.9, speed: 0.2, size: 0.28, radius: 0.45, rise: kind === 'poison' ? 0.6 : 1.1 });
    g.add(e.obj);
    update = () => e.update(1 / 60);
  }
  let t = 0;
  g.userData.tick = (dt: number) => { t += dt; update(t); };
  return g;
}
