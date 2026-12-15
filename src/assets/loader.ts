import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { assetBase, assetEntry, loadManifest } from './manifest';
import { getOverride, getUpload } from './overrides';

/**
 * Bộ nạp asset: tải GLB một lần (cache theo id), trả về bản sao (SkeletonUtils.clone) cho mỗi thực thể.
 * Thư viện animation dùng chung (Rig_Medium của KayKit) được gắn qua `animLibrary` trong manifest.
 */
interface Loaded {
  gltf: GLTF;
  clips: THREE.AnimationClip[];
  /** Chiều cao gốc (đơn vị model) của phần thân, dùng để chuẩn hoá kích thước. */
  height: number;
  footY: number;
  refs: number;
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const cache = new Map<string, Promise<Loaded>>();

async function resolveUrl(id: string): Promise<string> {
  const ov = getOverride(id);
  if (ov.replace?.startsWith('idb:')) {
    const blob = await getUpload(ov.replace.slice(4));
    if (blob) return URL.createObjectURL(blob);
  } else if (ov.replace) return assetBase() + ov.replace;
  const e = assetEntry(id);
  if (!e) throw new Error(`Asset "${id}" không có trong manifest`);
  // Đường dẫn tuyệt đối (vd. "/_blob/<id>" khi chạy dưới dạng artifact) dùng nguyên; đường dẫn tương đối nối với base.
  if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(e.file)) return e.file;
  return assetBase() + e.file + `?v=${e.version}`;
}

/** Phần tử phụ kiện (vũ khí, mũ, áo choàng) gắn trong model KayKit — loại khỏi phép đo chiều cao. */
const ATTACH_RE = /(sword|shield|staff|wand|book|crossbow|knife|axe|mug|throwable|hat|helmet|cape|offhand)/i;

function measure(root: THREE.Object3D): { height: number; footY: number } {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || ATTACH_RE.test(m.name)) return;
    if ((m as THREE.SkinnedMesh).isSkinnedMesh) {
      const sm = m as THREE.SkinnedMesh;
      sm.computeBoundingBox();
      tmp.copy(sm.boundingBox!).applyMatrix4(sm.matrixWorld);
    } else {
      m.geometry.computeBoundingBox();
      tmp.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
    }
    box.union(tmp);
  });
  if (box.isEmpty()) box.setFromObject(root);
  return { height: Math.max(0.001, box.max.y - box.min.y), footY: box.min.y };
}

export async function loadAsset(id: string): Promise<Loaded> {
  let p = cache.get(id);
  if (!p) {
    p = (async () => {
      await loadManifest();
      const url = await resolveUrl(id);
      const gltf = await loader.loadAsync(url);
      let clips = gltf.animations;
      const lib = assetEntry(id)?.animLibrary;
      if (lib) clips = [...clips, ...(await loadAsset(lib)).clips];
      gltf.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = !(m as THREE.SkinnedMesh).isSkinnedMesh;
        }
      });
      return { gltf, clips, ...measure(gltf.scene), refs: 0 };
    })();
    cache.set(id, p);
    p.catch(() => cache.delete(id));
  }
  return p;
}

export interface ModelInstance {
  id: string;
  root: THREE.Group;
  /** Model đã được chuẩn hoá: chân chạm y=0, cao `targetHeight`. */
  model: THREE.Object3D;
  clips: THREE.AnimationClip[];
  dispose(): void;
}

/** Tạo bản sao model, chuẩn hoá chiều cao và áp các override của Asset Manager. */
export async function instantiate(id: string, targetHeight: number): Promise<ModelInstance> {
  const l = await loadAsset(id);
  l.refs++;
  const ov = getOverride(id);
  const model = skeletonClone(l.gltf.scene);
  // Mỗi bản sao có material riêng để tint/flash độc lập.
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
  });
  const s = (targetHeight / l.height) * (ov.scale ?? 1);
  model.scale.multiplyScalar(s);
  model.position.y = -l.footY * s + (ov.offsetY ?? 0);
  model.rotation.y = ov.rotY ?? 0;
  const root = new THREE.Group();
  root.name = `asset:${id}`;
  root.add(model);
  return {
    id, root, model, clips: l.clips,
    dispose() {
      model.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      });
      root.removeFromParent();
      l.refs--;
    },
  };
}

/** Bản sao tĩnh (nhà cửa, cây, đạo cụ) — chia sẻ material/geometry, scale theo hệ số tuyệt đối. */
export async function instantiateStatic(id: string, scale: number): Promise<THREE.Object3D> {
  const l = await loadAsset(id);
  const ov = getOverride(id);
  const o = l.gltf.scene.clone(true);
  o.scale.setScalar(scale * (ov.scale ?? 1));
  o.rotation.y = ov.rotY ?? 0;
  return o;
}

/** Giải phóng GPU cho các asset không còn được tham chiếu (gọi khi đổi khu vực). */
export async function releaseUnused(keep: Set<string>) {
  for (const [id, p] of cache) {
    if (keep.has(id)) continue;
    const l = await p.catch(() => null);
    if (!l || l.refs > 0) continue;
    l.gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        mat.dispose();
      }
    });
    cache.delete(id);
  }
}

export function invalidateAsset(id: string) {
  cache.delete(id);
}

export function cachedAssetIds() {
  return [...cache.keys()];
}
