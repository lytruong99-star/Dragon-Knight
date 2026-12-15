import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CameraOccluder } from '../../src/rendering/camera';

describe('CameraOccluder (T-402)', () => {
  it('làm mờ mesh tĩnh nằm giữa camera và nhân vật, rồi trả lại vật liệu gốc khi hết che', () => {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    cam.position.set(0, 3, 10);
    cam.lookAt(0, 1.2, 0);
    cam.updateMatrixWorld(true);

    const origMat = new THREE.MeshStandardMaterial({ color: '#cccccc', opacity: 1, transparent: false });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 5, 1), origMat);
    wall.position.set(0, 2, 5);
    wall.updateMatrixWorld(true);
    scene.add(wall);

    const occluder = new CameraOccluder(scene, { minOpacity: 0.25, fadeSpeed: 30 });
    occluder.addStatic(wall);

    const target = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < 10; i++) occluder.update(cam, target, 0.05);

    expect(occluder.occludedCount).toBe(1);
    expect(wall.material).not.toBe(origMat);
    const fadedMat = wall.material as THREE.MeshStandardMaterial;
    expect(fadedMat.transparent).toBe(true);
    expect(fadedMat.depthWrite).toBe(false);
    expect(fadedMat.opacity).toBeLessThan(0.35);
    // Vật liệu gốc không bị sửa đổi
    expect(origMat.transparent).toBe(false);
    expect(origMat.opacity).toBe(1);

    // Xoay camera sang bên để không còn bị tường che
    cam.position.set(12, 3, 0);
    cam.lookAt(0, 1.2, 0);
    cam.updateMatrixWorld(true);
    for (let i = 0; i < 20; i++) occluder.update(cam, target, 0.05);

    expect(occluder.occludedCount).toBe(0);
    expect(wall.material).toBe(origMat);

    occluder.dispose();
    wall.geometry.dispose();
    origMat.dispose();
  });

  it('chỉ tách và làm mờ đúng bản sao bị che trong InstancedMesh, giữ nguyên các bản sao khác', () => {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    cam.position.set(0, 3, 12);
    cam.lookAt(0, 1.2, 0);
    cam.updateMatrixWorld(true);

    const geo = new THREE.BoxGeometry(2, 4, 2);
    const mat = new THREE.MeshStandardMaterial({ color: '#3a8a3a' });
    const im = new THREE.InstancedMesh(geo, mat, 2);
    const m0 = new THREE.Matrix4().makeTranslation(0, 2, 6); // chắn giữa camera (z=12) và hero (z=0)
    const m1 = new THREE.Matrix4().makeTranslation(15, 2, 6); // nằm xa bên phải
    im.setMatrixAt(0, m0);
    im.setMatrixAt(1, m1);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    const grp = new THREE.Group();
    grp.add(im);
    scene.add(grp);
    scene.updateMatrixWorld(true);

    const occluder = new CameraOccluder(scene, { minOpacity: 0.25, fadeSpeed: 30 });
    occluder.addInstancedGroup(grp);

    const target = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < 10; i++) occluder.update(cam, target, 0.05);

    expect(occluder.occludedCount).toBe(1);
    // Bản sao 0 tạm ẩn bằng ma trận scale=0 trong InstancedMesh, bản sao 1 giữ nguyên
    const check0 = new THREE.Matrix4();
    const check1 = new THREE.Matrix4();
    im.getMatrixAt(0, check0);
    im.getMatrixAt(1, check1);
    expect(check0.elements[0]).toBe(0);
    expect(check1.elements[12]).toBe(15);

    // Xoay camera ra chỗ thoáng -> bản sao 0 phải được khôi phục nguyên vẹn
    cam.position.set(-12, 3, 0);
    cam.lookAt(0, 1.2, 0);
    cam.updateMatrixWorld(true);
    for (let i = 0; i < 20; i++) occluder.update(cam, target, 0.05);

    expect(occluder.occludedCount).toBe(0);
    im.getMatrixAt(0, check0);
    expect(check0.elements[14]).toBeCloseTo(6, 5);
    expect(check0.elements[0]).toBeCloseTo(1, 5);

    occluder.dispose();
    im.dispose();
    geo.dispose();
    mat.dispose();
  });
});
