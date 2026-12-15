import * as THREE from 'three';
import { DB } from '../data';
import { Actor, type AnimRole } from './actor';
import { softDotTexture } from './textures';

/** Tất cả phụ kiện có trong model nhân vật KayKit. */
export const KAYKIT_ATTACH = /^(1H_Sword_Offhand|Badge_Shield|Rectangle_Shield|Round_Shield|Spike_Shield|1H_Sword|2H_Sword|Knight_Helmet|Knight_Cape|Spellbook|Spellbook_open|1H_Wand|2H_Staff|Mage_Hat|Mage_Cape|Knife_Offhand|1H_Crossbow|2H_Crossbow|Knife|Throwable|Rogue_Cape|1H_Axe_Offhand|Barbarian_Round_Shield|1H_Axe|2H_Axe|Mug|Barbarian_Hat|Barbarian_Cape)$/;

export const HERO_HEIGHT = 1.9;

export function classAnimMap(classId: string): Partial<Record<AnimRole, string>> {
  const base: Partial<Record<AnimRole, string>> = { idle: 'Idle', walk: 'Walking_A', run: 'Running_A', hit: 'Hit_A', death: 'Death_A', victory: 'Cheer', mounted: 'Sit_Chair_Idle', block: 'Block', interact: 'Interact' };
  switch (classId) {
    case 'warrior': return { ...base, attack: '1H_Melee_Attack_Slice_Diagonal', cast: '1H_Melee_Attack_Chop' };
    case 'mage': return { ...base, attack: 'Spellcast_Shoot', cast: 'Spellcast_Long' };
    case 'ranger': return { ...base, idle: '2H_Ranged_Aiming', attack: '2H_Ranged_Shoot', cast: '2H_Ranged_Shooting' };
    case 'priest': return { ...base, attack: 'Spellcast_Shoot', cast: 'Spellcast_Raise' };
    default: return { ...base, attack: '1H_Melee_Attack_Chop', cast: 'Spellcast_Shoot' };
  }
}

/** Tham số trang phục thần thoại — thay đổi thật ngoại hình (màu giáp, phụ kiện, hào quang). */
const COSTUMES: Record<string, { body: string; strength: number; aura: string; extra?: string[]; wings?: boolean }> = {
  warrior_mythic: { body: '#ffcf4a', strength: 0.55, aura: '#ffd24a', extra: ['2H_Sword'] },
  mage_mythic: { body: '#7b4dff', strength: 0.6, aura: '#a98bff' },
  ranger_mythic: { body: '#9fd8ff', strength: 0.55, aura: '#cfefff' },
  priest_mythic: { body: '#fff6d8', strength: 0.7, aura: '#fff0a0', wings: true },
};

export interface HeroLook {
  modelId: string;
  classId: string;
  loadout: string[];
  capeColor: string;
  armorColor: string;
  costume?: string;
}

function auraSprites(color: string, count = 22) {
  const g = new THREE.Group();
  const mat = new THREE.SpriteMaterial({ map: softDotTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(mat);
    s.userData.phase = Math.random() * Math.PI * 2;
    s.userData.r = 0.45 + Math.random() * 0.35;
    s.userData.speed = 0.5 + Math.random();
    s.scale.setScalar(0.12 + Math.random() * 0.12);
    g.add(s);
  }
  g.userData.update = (t: number) => {
    g.children.forEach((s) => {
      const u = s.userData;
      const y = ((t * u.speed * 0.6 + u.phase) % 1.6);
      s.position.set(Math.cos(t * u.speed + u.phase) * u.r, 0.1 + y * 1.25, Math.sin(t * u.speed + u.phase) * u.r);
      ((s as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.8 * Math.sin((y / 1.6) * Math.PI);
    });
  };
  return g;
}

function wings(color: string) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.3, 0.5, 0.9, 0.9, 1.1, 0.6);
  shape.bezierCurveTo(0.9, 0.35, 0.8, 0.2, 0.95, 0.05);
  shape.bezierCurveTo(0.7, 0.0, 0.6, -0.25, 0.7, -0.45);
  shape.bezierCurveTo(0.4, -0.35, 0.2, -0.2, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 12);
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  const g = new THREE.Group();
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(s * 0.8, 0.8, 0.8);
    m.rotation.y = s * 0.35;
    g.add(m);
  }
  g.userData.update = (t: number) => g.children.forEach((m, i) => (m.rotation.y = (i ? -1 : 1) * (0.35 + Math.sin(t * 2.2) * 0.18)));
  return g;
}

/** Dựng nhân vật người chơi từ model nghề + loadout + màu + trang phục. */
export async function createHeroActor(look: HeroLook): Promise<Actor & { fx?: THREE.Object3D[] }> {
  const a = (await Actor.create(look.modelId, HERO_HEIGHT, classAnimMap(look.classId))) as Actor & { fx?: THREE.Object3D[] };
  const cos = look.costume ? COSTUMES[look.costume] : undefined;
  a.setAttachments([...look.loadout, ...(cos?.extra ?? [])].filter((n) => !(cos?.extra && /1H_Sword|Badge_Shield/.test(n) && look.costume === 'warrior_mythic' && n === '1H_Sword')), KAYKIT_ATTACH);
  a.tint(look.capeColor, 0.75, (m) => /Cape/.test(m.name));
  if (look.armorColor && look.armorColor.toLowerCase() !== '#ffffff') a.tint(look.armorColor, 0.35, (m) => !KAYKIT_ATTACH.test(m.name));
  if (look.classId === 'priest' && !cos) a.tint('#f4ecd8', 0.45, (m) => !KAYKIT_ATTACH.test(m.name));
  a.fx = [];
  if (cos) {
    a.tint(cos.body, cos.strength, (m) => !/1H_Wand|2H_Staff|2H_Crossbow|Spellbook/.test(m.name));
    const aura = auraSprites(cos.aura);
    a.root.add(aura);
    a.fx.push(aura);
    if (cos.wings) {
      const w = wings(cos.aura);
      const chest = a.findNode('chest') ?? a.findNode('Chest');
      if (chest) {
        // Gắn vào xương ngực để cánh chuyển động theo nhân vật.
        const holder = new THREE.Group();
        holder.position.set(0, 0.3, -0.35);
        holder.scale.setScalar(1 / (a.inst.model.scale.x || 1));
        holder.add(w);
        chest.add(holder);
      } else {
        w.position.set(0, 1.3, -0.25);
        a.root.add(w);
      }
      a.fx.push(w);
    }
    const light = new THREE.PointLight(cos.aura, 1.2, 4);
    light.position.y = 1.2;
    a.root.add(light);
  }
  return a;
}

export function updateActorFx(a: Actor & { fx?: THREE.Object3D[] }, t: number) {
  a.fx?.forEach((f) => f.userData.update?.(t));
}

/** Model + loadout cho NPC dùng model KayKit. */
export async function createNpcActor(modelId: string, loadout: string[], tint?: string) {
  const a = await Actor.create(modelId, HERO_HEIGHT * 1.0, classAnimMap('npc'));
  if (/^char_/.test(modelId)) a.setAttachments(loadout, KAYKIT_ATTACH);
  if (tint) a.tint(tint, 0.6, (m) => /Cape|Hat|Body|Torso|Chest/i.test(m.name) || /Cape/.test(m.name));
  return a;
}

export function speciesAnimMap(speciesId: string): Partial<Record<AnimRole, string>> {
  const sp = DB.species.get(speciesId);
  const a = sp.anims;
  return { idle: a.idle, walk: a.walk, run: a.walk, attack: a.attack, cast: a.cast ?? a.attack, hit: a.hit, death: a.death, victory: a.victory };
}

function fireFoxVfx(box: THREE.Box3) {
  const g = new THREE.Group();
  const matHot = new THREE.SpriteMaterial({ map: softDotTexture(), color: '#ff5a18', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
  const matCore = new THREE.SpriteMaterial({ map: softDotTexture(), color: '#ffe070', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.92 });
  const w = Math.max(0.3, box.max.x - box.min.x);
  const h = Math.max(0.4, box.max.y - box.min.y);
  const d = Math.max(0.5, box.max.z - box.min.z);
  const cx = (box.min.x + box.max.x) * 0.5;
  const tailZ = box.min.z + d * 0.06;
  const earZ = box.max.z - d * 0.24;
  const sprites: THREE.Sprite[] = [];
  // Lửa đuôi (gốc đuôi box.min.z) và chóp tai (box.max.y) theo concept Cáo Lửa
  for (let i = 0; i < 12; i++) {
    const isEar = i >= 10;
    const s = new THREE.Sprite(i % 3 === 0 ? matCore : matHot);
    s.userData.phase = (i / 12) * Math.PI * 2;
    s.userData.isEar = isEar;
    s.userData.side = i === 10 ? -1 : 1;
    s.userData.speed = isEar ? 2.6 : 1.8 + (i % 4) * 0.35;
    s.scale.setScalar((isEar ? 0.16 : 0.28 + (i % 3) * 0.07) * h);
    g.add(s);
    sprites.push(s);
  }
  g.userData.update = (t: number) => {
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i];
      const u = s.userData;
      if (u.isEar) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 6 + u.phase);
        s.position.set(cx + u.side * w * 0.26, box.max.y * 0.96 + pulse * 0.08 * h, earZ);
        s.scale.setScalar((0.14 + pulse * 0.06) * h);
      } else {
        const life = (t * u.speed * 0.6 + u.phase) % 1;
        const sway = Math.sin(t * 4.8 + u.phase) * 0.14 * h;
        s.position.set(cx + sway, box.min.y + (0.35 + life * 0.8) * h, tailZ - life * 0.25 * d);
        s.scale.setScalar((0.38 * (1 - life * 0.58)) * h);
      }
    }
  };
  g.userData.dispose = () => { matHot.dispose(); matCore.dispose(); };
  return g;
}

function roboCatVfx(box: THREE.Box3) {
  const g = new THREE.Group();
  const matCyan = new THREE.SpriteMaterial({ map: softDotTexture(), color: '#38e4ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
  const matWhite = new THREE.SpriteMaterial({ map: softDotTexture(), color: '#d8fbff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.95 });
  const w = Math.max(0.3, box.max.x - box.min.x);
  const h = Math.max(0.4, box.max.y - box.min.y);
  const d = Math.max(0.3, box.max.z - box.min.z);
  const cx = (box.min.x + box.max.x) * 0.5;
  const cz = (box.min.z + box.max.z) * 0.5;
  // Lõi năng lượng trước ngực + ánh sáng kính mắt + hạt năng lượng xoay quanh theo concept Mèo Robot
  const core = new THREE.Sprite(matWhite);
  core.position.set(cx, box.min.y + h * 0.42, box.max.z + 0.05 * d);
  const eyeL = new THREE.Sprite(matCyan);
  const eyeR = new THREE.Sprite(matCyan);
  eyeL.position.set(cx - w * 0.2, box.min.y + h * 0.66, box.max.z + 0.04 * d);
  eyeR.position.set(cx + w * 0.2, box.min.y + h * 0.66, box.max.z + 0.04 * d);
  eyeL.scale.setScalar(0.16 * h);
  eyeR.scale.setScalar(0.16 * h);
  g.add(core, eyeL, eyeR);
  const orbs: THREE.Sprite[] = [];
  const orbitR = Math.max(w, d) * 0.65;
  for (let i = 0; i < 4; i++) {
    const o = new THREE.Sprite(matCyan);
    o.userData.phase = (i / 4) * Math.PI * 2;
    o.scale.setScalar(0.12 * h);
    g.add(o);
    orbs.push(o);
  }
  g.userData.update = (t: number) => {
    const pulse = 0.85 + 0.25 * Math.sin(t * 4.2);
    core.scale.setScalar(0.24 * h * pulse);
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const a = t * 2.1 + o.userData.phase;
      o.position.set(cx + Math.cos(a) * orbitR, box.min.y + (0.45 + Math.sin(t * 3 + o.userData.phase) * 0.14) * h, cz + Math.sin(a) * orbitR);
    }
  };
  g.userData.dispose = () => { matCyan.dispose(); matWhite.dispose(); };
  return g;
}

export async function createSpeciesActor(speciesId: string, heightMul = 1): Promise<Actor & { fx?: THREE.Object3D[] }> {
  const sp = DB.species.get(speciesId);
  const h = sp.height * heightMul;
  const a = (await Actor.create(sp.modelId, h, speciesAnimMap(speciesId), { tint: sp.tint, tintStrength: sp.placeholderModel ? 0.55 : 0.35 })) as Actor & { fx?: THREE.Object3D[] };
  a.fx = [];
  if (speciesId === 'fire_fox' || speciesId === 'robo_cat') {
    a.inst.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(a.inst.root);
    const fx = speciesId === 'fire_fox' ? fireFoxVfx(box) : roboCatVfx(box);
    a.root.add(fx);
    a.fx.push(fx);
  }
  if (a.fx.length) {
    const origDispose = a.dispose.bind(a);
    a.dispose = () => {
      a.fx?.forEach((f) => f.userData.dispose?.());
      origDispose();
    };
  }
  return a;
}
