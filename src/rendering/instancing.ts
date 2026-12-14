import * as THREE from 'three';
import { loadAsset } from '../assets/loader';
import { getOverride } from '../assets/overrides';

export interface InstanceSpec {
  pos: [number, number, number];
  rotY: number;
  scale: number;
}

/**
 * Vẽ nhiều bản sao của một model tĩnh bằng InstancedMesh (mỗi sub-mesh 1 draw call),
 * giảm draw call cho cây, đá, hàng rào, tường thành.
 */
export async function instanced(assetId: string, list: InstanceSpec[]): Promise<THREE.Group> {
  const l = await loadAsset(assetId);
  const ov = getOverride(assetId);
  const g = new THREE.Group();
  g.name = `inst:${assetId}`;
  if (!list.length) return g;
  l.gltf.scene.updateMatrixWorld(true);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  l.gltf.scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh) return;
    const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length);
    im.castShadow = true;
    im.receiveShadow = true;
    list.forEach((s, i) => {
      q.setFromAxisAngle(up, s.rotY + (ov.rotY ?? 0));
      const sc = s.scale * (ov.scale ?? 1);
      m4.compose(new THREE.Vector3(...s.pos), q, new THREE.Vector3(sc, sc, sc)).multiply(mesh.matrixWorld);
      im.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  });
  return g;
}
