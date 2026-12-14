import * as THREE from 'three';
import { cobbleTexture, dirtTexture, fbm, grassTexture, sandTexture, stoneTexture } from './textures';

export type GroundKind = 'grass' | 'dirt' | 'cobble' | 'sand' | 'stone';
export interface Paint {
  kind: Exclude<GroundKind, 'grass'>;
  /** Đường gấp khúc (đường đi) hoặc hình tròn/chữ nhật (khu vực). */
  path?: [number, number][];
  circle?: [number, number, number];
  rect?: [number, number, number, number];
  width?: number;
}

export interface TerrainSpec {
  size: number;
  base: GroundKind;
  paint: Paint[];
  /** Bán kính vùng chơi phẳng; ngoài vùng này địa hình nhô lên thành đồi. */
  playRadius: number;
  hillHeight: number;
  seed: number;
}

const CH: Record<Exclude<GroundKind, 'grass'>, number> = { dirt: 0, cobble: 1, sand: 2, stone: 3 };

export class Terrain {
  readonly mesh: THREE.Mesh;
  /** Mặt nạ chất liệu 512×512 RGBA (dirt/cobble/sand/stone) — dùng cho minimap. */
  maskData!: Uint8Array;
  readonly maskRes = 512;
  constructor(readonly spec: TerrainSpec) {
    const res = 512;
    const S = spec.size;
    const toPx = (x: number) => ((x + S / 2) / S) * res;
    // Mỗi kênh RGBA = 1 chất liệu. Vẽ riêng từng kênh rồi gộp.
    const layers = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); c.width = c.height = res; return c; });
    for (const p of spec.paint) {
      const lc = layers[CH[p.kind]].getContext('2d')!;
      lc.fillStyle = lc.strokeStyle = 'white';
      lc.filter = 'blur(2px)';
      if (p.path) {
        lc.lineWidth = ((p.width ?? 4) / S) * res;
        lc.lineCap = lc.lineJoin = 'round';
        lc.beginPath();
        p.path.forEach(([x, z], i) => (i ? lc.lineTo(toPx(x), toPx(z)) : lc.moveTo(toPx(x), toPx(z))));
        lc.stroke();
      }
      if (p.circle) { lc.beginPath(); lc.arc(toPx(p.circle[0]), toPx(p.circle[1]), (p.circle[2] / S) * res, 0, Math.PI * 2); lc.fill(); }
      if (p.rect) lc.fillRect(toPx(p.rect[0] - p.rect[2] / 2), toPx(p.rect[1] - p.rect[3] / 2), (p.rect[2] / S) * res, (p.rect[3] / S) * res);
    }
    const out = { data: new Uint8Array(res * res * 4) };
    const ld = layers.map((l) => l.getContext('2d')!.getImageData(0, 0, res, res).data);
    for (let i = 0; i < res * res; i++) {
      const x = i % res, y = (i / res) | 0;
      const n = fbm(x / 40, y / 40, spec.seed, 13, 3);
      for (let c = 0; c < 4; c++) {
        let v = ld[c][i * 4 + 3] / 255;
        // Viền tự nhiên: nhiễu ở mép
        v = THREE.MathUtils.clamp((v - 0.5) * 2.2 + 0.5 + (n - 0.5) * 0.6, 0, 1) * (v > 0.02 ? 1 : 0);
        out.data[i * 4 + c] = v * 255;
      }
    }
    if (spec.base !== 'grass') for (let i = 0; i < res * res; i++) out.data[i * 4 + CH[spec.base]] = Math.max(out.data[i * 4 + CH[spec.base]], 255);
    // DataTexture (không premultiply alpha như canvas) — kênh A chứa lớp đá.
    this.maskData = out.data;
    const maskTex = new THREE.DataTexture(out.data, res, res, THREE.RGBAFormat);
    maskTex.magFilter = THREE.LinearFilter;
    maskTex.minFilter = THREE.LinearMipmapLinearFilter;
    maskTex.generateMipmaps = true;
    maskTex.needsUpdate = true;
    maskTex.colorSpace = THREE.NoColorSpace;

    const seg = 160;
    const geo = new THREE.PlaneGeometry(S, S, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, this.heightAt(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.95, metalness: 0 });
    const texs = { tDirt: dirtTexture(), tCobble: cobbleTexture(), tSand: sandTexture(), tStone: stoneTexture() };
    const rep = S / 6;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tMask = { value: maskTex };
      for (const [k, v] of Object.entries(texs)) sh.uniforms[k] = { value: v };
      sh.uniforms.rep = { value: rep };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUvT;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvT = uv;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vUvT; uniform sampler2D tMask, tDirt, tCobble, tSand, tStone; uniform float rep;')
        .replace(
          '#include <map_fragment>',
          `vec2 tuv = vUvT * rep;
           vec4 g = texture2D(map, tuv * 1.0);
           vec4 g2 = texture2D(map, tuv * 0.23 + 0.37);
           vec3 col = mix(g.rgb, g2.rgb * vec3(0.9,1.05,0.85), 0.35);
           vec4 m = texture2D(tMask, vec2(vUvT.x, 1.0 - vUvT.y));
           col = mix(col, texture2D(tDirt, tuv).rgb, m.r);
           col = mix(col, texture2D(tSand, tuv * 0.8).rgb, m.b);
           col = mix(col, texture2D(tStone, tuv * 0.7).rgb, m.a);
           col = mix(col, texture2D(tCobble, tuv * 1.5).rgb, m.g);
           diffuseColor.rgb *= col;`,
        );
    };
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
    this.mesh.name = 'terrain';
  }

  heightAt(x: number, z: number): number {
    const s = this.spec;
    const r = Math.max(Math.abs(x), Math.abs(z));
    const n = fbm(x / 18 + 100, z / 18 + 100, s.seed, 1024, 3);
    let h = (n - 0.5) * 0.5;
    if (r > s.playRadius) {
      const k = (r - s.playRadius) / (s.size / 2 - s.playRadius);
      h += Math.pow(Math.min(1, k), 1.5) * s.hillHeight * (0.6 + n * 0.8);
    }
    return h;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/** Mặt nước động (đài phun nước, hồ). */
export function waterMesh(geo: THREE.BufferGeometry, color = '#3fa9e0') {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85 });
  const uniforms = { uTime: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vWp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float w = sin(vWp.x*2.1+uTime*1.7)*sin(vWp.z*1.7-uTime*1.3) + sin((vWp.x+vWp.z)*3.3+uTime*2.3)*0.5;
        diffuseColor.rgb += vec3(0.12,0.18,0.22) * smoothstep(0.6,1.4,w);`);
  };
  const m = new THREE.Mesh(geo, mat);
  m.userData.update = (t: number) => (uniforms.uTime.value = t);
  return m;
}
