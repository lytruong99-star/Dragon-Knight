import * as THREE from 'three';
import { runeCircleTexture, softDotTexture, stoneTexture } from './textures';
import { waterMesh } from './ground';

/** Đạo cụ môi trường dựng thủ tục (không phải nhân vật): đài phun nước, cổng dịch chuyển, đèn, sân đấu. */

const stoneMat = () => new THREE.MeshStandardMaterial({ map: stoneTexture(), color: '#d8d0c0', roughness: 0.85 });

export function fountain(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'fountain';
  const sm = stoneMat();
  const ring = (r0: number, r1: number, h: number, y: number) => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, r1, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, r0, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, curveSegments: 48 });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, sm);
    m.position.y = y;
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  g.add(ring(4.2, 4.9, 0.8, 0));
  const pool = waterMesh(new THREE.CircleGeometry(4.25, 48).rotateX(-Math.PI / 2));
  pool.position.y = 0.6;
  g.add(pool);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.4, 16), sm);
  pillar.position.y = 1.2;
  pillar.castShadow = true;
  g.add(pillar);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.6, 0.5, 32, 1, true), sm);
  bowl.position.y = 2.5;
  g.add(bowl);
  const bowlWater = waterMesh(new THREE.CircleGeometry(1.7, 32).rotateX(-Math.PI / 2));
  bowlWater.position.y = 2.7;
  g.add(bowlWater);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffd76a', metalness: 0.8, roughness: 0.3 }));
  top.position.y = 3.05;
  g.add(top);
  // Tia nước: hạt
  const n = 260;
  const geo = new THREE.BufferGeometry();
  const posArr = new Float32Array(n * 3);
  const seeds = new Float32Array(n);
  for (let i = 0; i < n; i++) seeds[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDotTexture(), color: '#cfefff', size: 0.22, transparent: true, depthWrite: false, opacity: 0.9 }));
  pts.frustumCulled = false;
  g.add(pts);
  g.userData.update = (t: number) => {
    pool.userData.update(t);
    bowlWater.userData.update(t);
    for (let i = 0; i < n; i++) {
      const s = seeds[i];
      const life = (t * 0.7 + s) % 1;
      const ang = s * Math.PI * 2 * 7;
      const sp = 1.4 + (i % 3) * 0.35;
      posArr[i * 3] = Math.cos(ang) * sp * life;
      posArr[i * 3 + 2] = Math.sin(ang) * sp * life;
      posArr[i * 3 + 1] = 3.1 + life * 2.4 - life * life * 4.2;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return g;
}

/** Cổng dịch chuyển: vòm đá + màng xoáy + vòng rune dưới đất. */
export function portal(color = '#6fd3ff', label = ''): THREE.Group {
  const g = new THREE.Group();
  g.name = 'portal' + label;
  const sm = stoneMat();
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.2, 0.9), sm);
    p.position.set(s * 2.2, 2.6, 0);
    p.castShadow = true;
    g.add(p);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.45, 12, 32, Math.PI), sm);
  arch.position.y = 5.2;
  arch.castShadow = true;
  g.add(arch);
  const uniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } };
  const film = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 6.6),
    new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
        void main(){ vec2 p = (vUv-vec2(0.5,0.42))*vec2(1.,1.8); float r = length(p); float a = atan(p.y,p.x);
          float sw = sin(a*5. + r*14. - uTime*4.)*0.5+0.5; float edge = smoothstep(0.62,0.45,r);
          float arch = step(vUv.y,0.79) + step(0.79,vUv.y)*step(length((vUv-vec2(0.5,0.79))*vec2(1.,1.8)),0.5);
          vec3 c = uColor*(0.5+sw*0.9) + vec3(1.)*pow(1.-r,6.);
          gl_FragColor = vec4(c, edge*arch*(0.55+sw*0.35)); }`,
    }),
  );
  film.position.y = 3.0;
  g.add(film);
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: runeCircleTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  rune.rotation.x = -Math.PI / 2;
  rune.position.y = 0.06;
  g.add(rune);
  const light = new THREE.PointLight(color, 3, 12);
  light.position.y = 3;
  g.add(light);
  g.userData.update = (t: number) => {
    uniforms.uTime.value = t;
    rune.rotation.z = t * 0.3;
    light.intensity = 2.5 + Math.sin(t * 3) * 0.6;
  };
  return g;
}

/** Gộp nhiều cột đèn đường thành 3 InstancedMesh (giảm 16×3=48 draw call xuống còn 3). */
export function lampPosts(positions: [number, number, number][]): THREE.Group {
  const g = new THREE.Group();
  g.name = 'inst:lamps';
  if (!positions.length) return g;
  const iron = new THREE.MeshStandardMaterial({ color: '#2e2a33', metalness: 0.6, roughness: 0.4 });
  const glow = new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb347', emissiveIntensity: 0.4 });
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 3.4, 8);
  const cageGeo = new THREE.CylinderGeometry(0.28, 0.2, 0.5, 6);
  const capGeo = new THREE.ConeGeometry(0.38, 0.35, 6);
  const poles = new THREE.InstancedMesh(poleGeo, iron, positions.length);
  const cages = new THREE.InstancedMesh(cageGeo, glow, positions.length);
  const caps = new THREE.InstancedMesh(capGeo, iron, positions.length);
  poles.castShadow = true;
  const m = new THREE.Matrix4();
  for (let i = 0; i < positions.length; i++) {
    const [x, y, z] = positions[i];
    m.makeTranslation(x, y + 1.7, z);
    poles.setMatrixAt(i, m);
    m.makeTranslation(x, y + 3.55, z);
    cages.setMatrixAt(i, m);
    m.makeTranslation(x, y + 3.95, z);
    caps.setMatrixAt(i, m);
  }
  poles.instanceMatrix.needsUpdate = true;
  cages.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  poles.computeBoundingSphere();
  cages.computeBoundingSphere();
  caps.computeBoundingSphere();
  g.add(poles, cages, caps);
  g.userData.setNight = (night: number) => (glow.emissiveIntensity = 0.3 + night * 2.2);
  return g;
}

/** Cột đèn đường đơn lẻ — sáng về đêm. */
export function lampPost(): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#2e2a33', metalness: 0.6, roughness: 0.4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.4, 8), iron);
  pole.position.y = 1.7;
  pole.castShadow = true;
  g.add(pole);
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb347', emissiveIntensity: 0.4 }));
  cage.position.y = 3.55;
  g.add(cage);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.35, 6), iron);
  cap.position.y = 3.95;
  g.add(cap);
  g.userData.setNight = (night: number) => ((cage.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + night * 2.2);
  return g;
}

/** Vòng đấu trường (lối vào Battle Scene đấu trường) — 8 cột đá gộp thành 1 InstancedMesh. */
export function arenaRing(): THREE.Group {
  const g = new THREE.Group();
  const sm = stoneMat();
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.8, 0.5, 40), sm);
  floor.position.y = 0.25;
  floor.receiveShadow = true;
  g.add(floor);
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: runeCircleTexture(), color: '#ffcf6a', transparent: true, depthWrite: false, opacity: 0.7 }));
  rune.rotation.x = -Math.PI / 2;
  rune.position.y = 0.52;
  g.add(rune);
  const pillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.45, 3, 8), sm, 8);
  pillars.castShadow = true;
  const m = new THREE.Matrix4();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.makeTranslation(Math.cos(a) * 7.2, 1.5, Math.sin(a) * 7.2);
    pillars.setMatrixAt(i, m);
  }
  pillars.instanceMatrix.needsUpdate = true;
  pillars.computeBoundingSphere();
  g.add(pillars);
  return g;
}
