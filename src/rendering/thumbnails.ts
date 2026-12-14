import * as THREE from 'three';
import { DB } from '../data';
import { instantiateStatic } from '../assets/loader';
import { createHeroActor, createNpcActor, createSpeciesActor } from './hero-model';

/**
 * Ảnh thu nhỏ render từ model 3D (icon vật phẩm "asset:*", chân dung pet/quái).
 * Dùng một WebGLRenderer nhỏ riêng, xếp hàng tuần tự, cache dataURL trong bộ nhớ.
 */
const SIZE = 160;
let renderer: THREE.WebGLRenderer | null = null;
const cache = new Map<string, string>();
const pending = new Map<string, Promise<string>>();
let chain: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

function getRenderer() {
  if (!renderer) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(SIZE, SIZE, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
  }
  return renderer;
}

function stage(obj: THREE.Object3D, mode: 'item' | 'portrait') {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444466, 2.2));
  const d = new THREE.DirectionalLight(0xffffff, 2.4);
  d.position.set(3, 5, 4);
  scene.add(d);
  scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  if (mode === 'item') {
    obj.rotation.set(0.35, 0.7, -0.5);
    const b2 = new THREE.Box3().setFromObject(obj);
    const c2 = b2.getCenter(new THREE.Vector3());
    const r = b2.getSize(new THREE.Vector3()).length() * 0.5;
    cam.position.set(c2.x, c2.y, c2.z + r / Math.tan((15 * Math.PI) / 180) * 1.05);
    cam.lookAt(c2);
  } else {
    // Chân dung: khung nửa trên cơ thể, hơi nghiêng
    const focusY = box.min.y + size.y * 0.68;
    const dist = Math.max(size.y * 0.62, size.x * 0.9) / Math.tan((15 * Math.PI) / 180);
    cam.position.set(c.x + dist * 0.35, focusY + size.y * 0.08, c.z + dist * 0.94);
    cam.lookAt(c.x, focusY, c.z);
  }
  return { scene, cam };
}

async function renderThumb(key: string): Promise<string> {
  const [kind, id, extra] = key.split(':') as ['asset' | 'species' | 'hero' | 'npc', string, string];
  let obj: THREE.Object3D;
  let dispose = () => {};
  if (kind === 'npc') {
    const n = DB.npcs.get(id);
    const a = await createNpcActor(n.modelId, n.loadout, n.tint);
    a.update(0.01);
    obj = a.root;
    dispose = () => a.dispose();
  } else if (kind === 'hero') {
    const cls = DB.classes.get(id as 'warrior');
    const a = await createHeroActor({ modelId: cls.models[(extra as 'male') ?? 'male'], classId: cls.id, loadout: cls.loadout, capeColor: cls.color, armorColor: '#ffffff' });
    a.update(0.01);
    obj = a.root;
    dispose = () => a.dispose();
  } else if (kind === 'species') {
    const a = await createSpeciesActor(id);
    a.update(0.01);
    obj = a.root;
    dispose = () => a.dispose();
  } else {
    obj = await instantiateStatic(id, 1);
  }
  const { scene, cam } = stage(obj, kind === 'asset' ? 'item' : 'portrait');
  const r = getRenderer();
  r.setClearColor(0x000000, 0);
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png');
  scene.remove(obj);
  dispose();
  return url;
}

export function thumbnail(key: string): string | null {
  const c = cache.get(key);
  if (c) return c;
  if (!pending.has(key)) {
    const p = (chain = chain.then(() => renderThumb(key)).then((url) => {
      cache.set(key, url);
      pending.delete(key);
      listeners.forEach((l) => l());
      return url;
    }, (e) => {
      console.warn('Không tạo được ảnh thu nhỏ', key, e);
      cache.set(key, '');
      pending.delete(key);
      return '';
    })) as Promise<string>;
    pending.set(key, p);
  }
  return null;
}

export function onThumbnail(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function speciesThumbKey(speciesId: string) {
  return DB.species.find(speciesId) ? `species:${speciesId}` : '';
}
