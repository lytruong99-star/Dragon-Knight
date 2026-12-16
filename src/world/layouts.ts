import type { Paint, TerrainSpec } from '../rendering/ground';

/** Đặt một model tĩnh. collide: bán kính (số) hoặc [rộng, sâu] hình chữ nhật xoay theo rot. */
export interface Placement {
  asset: string;
  pos: [number, number];
  rot?: number;
  scale: number;
  collide?: number | [number, number];
  y?: number;
  label?: string;
}

/** Rải ngẫu nhiên (tất định) nhiều bản sao trong vùng, tránh đường và công trình. */
export interface Scatter {
  assets: string[];
  count: number;
  region: { circle?: [number, number, number]; ring?: [number, number, number, number]; rect?: [number, number, number, number] };
  scale: [number, number];
  collide?: number;
  minSpacing?: number;
}

export interface Special {
  kind: 'fountain' | 'portal' | 'lamp' | 'arena' | 'pond' | 'campfire';
  pos: [number, number];
  rot?: number;
  size?: number;
  id?: string;
  color?: string;
  collide?: number;
}

export interface Decor {
  /** Model động trang trí (ngựa ở chuồng, pet ở trại nuôi, chim bay). */
  asset: string;
  kind: 'species' | 'mount' | 'bird';
  id: string;
  pos: [number, number];
  wander?: number;
}

export interface ZoneLayout {
  terrain: Omit<TerrainSpec, 'paint'> & { paint: Paint[] };
  placements: Placement[];
  scatter: Scatter[];
  specials: Special[];
  decor: Decor[];
  /** Vùng không rải cây (đường, quảng trường) — bổ sung cho paint. */
  keepClear: [number, number, number][];
  walkRadius: number;
}

const ring = (n: number, r: number, cx = 0, cz = 0, phase = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(phase + (i / n) * Math.PI * 2) * r, cz + Math.sin(phase + (i / n) * Math.PI * 2) * r] as [number, number]);

// ============================================================ Thành Gió Bắc (SAFE)
const W = 52; // nửa cạnh tường thành
const wallSegs: Placement[] = [];
for (let i = -W + 6; i <= W - 6; i += 10) {
  wallSegs.push({ asset: 'wall_straight', pos: [i, -W], rot: 0, scale: 5, collide: [10.2, 4] });
  if (Math.abs(i) > 8) wallSegs.push({ asset: 'wall_straight', pos: [i, W], rot: Math.PI, scale: 5, collide: [10.2, 4] });
  wallSegs.push({ asset: 'wall_straight', pos: [-W, i], rot: Math.PI / 2, scale: 5, collide: [10.2, 4] });
  wallSegs.push({ asset: 'wall_straight', pos: [W, i], rot: -Math.PI / 2, scale: 5, collide: [10.2, 4] });
}
for (const [x, z] of [[-W, -W], [W, -W], [-W, W], [W, W]] as [number, number][]) wallSegs.push({ asset: 'bld_tower_a', pos: [x, z], scale: 6, collide: 4 });
wallSegs.push({ asset: 'wall_gate', pos: [0, W], rot: Math.PI, scale: 5.2, collide: undefined });

export const CITY_LAYOUT: ZoneLayout = {
  walkRadius: W - 3,
  terrain: {
    size: 260, base: 'grass', playRadius: 60, hillHeight: 26, seed: 7,
    paint: [
      { kind: 'cobble', circle: [0, 0, 15] },
      { kind: 'cobble', path: [[0, 0], [0, -36]], width: 7 },
      { kind: 'cobble', circle: [0, -30, 9] },
      { kind: 'cobble', path: [[0, 0], [0, W + 4]], width: 6 },
      { kind: 'cobble', path: [[-44, 0], [44, 0]], width: 5 },
      { kind: 'cobble', path: [[0, 0], [-22, -10], [-25, -13]], width: 4 },
      { kind: 'cobble', path: [[0, 0], [23, -10], [27, -13]], width: 4 },
      { kind: 'cobble', path: [[0, 8], [20, 14], [24, 16]], width: 4 },
      { kind: 'cobble', path: [[0, 10], [-12, 22]], width: 4 },
      { kind: 'cobble', rect: [-13, 25, 18, 8] },
      { kind: 'dirt', path: [[20, 14], [36, 28]], width: 4 },
      { kind: 'dirt', path: [[-12, 22], [-30, 20], [-36, 34]], width: 4 },
      { kind: 'dirt', circle: [36, 32, 7] },
      { kind: 'dirt', circle: [-36, 37, 8] },
      { kind: 'cobble', path: [[-44, 0], [-40, -28]], width: 4 },
      { kind: 'cobble', path: [[44, 0], [38, -30]], width: 4 },
      { kind: 'cobble', path: [[0, 5], [12, 26]], width: 3 },
      { kind: 'cobble', circle: [0, 44, 6] },
    ],
  },
  placements: [
    { asset: 'bld_castle', pos: [0, -43], scale: 8.5, collide: [17, 17] },
    { asset: 'prop_banner_blue', pos: [-8, -32], scale: 1.4, collide: 0.6 },
    { asset: 'prop_banner_blue', pos: [8, -32], scale: 1.4, collide: 0.6 },
    { asset: 'bld_church', pos: [-27, -15], rot: 0.9, scale: 6.5, collide: [8, 8], label: 'Nhà Triệu Hồi' },
    { asset: 'bld_tower_b', pos: [29, -15], rot: -0.6, scale: 6, collide: [7, 7], label: 'Học Viện Kỹ Năng' },
    { asset: 'bld_blacksmith', pos: [26, 18], rot: -2.3, scale: 6.5, collide: [8, 8], label: 'Lò Rèn' },
    { asset: 'prop_weaponrack', pos: [20, 18], rot: -2.3, scale: 6, collide: 0.8 },
    { asset: 'prop_barrel', pos: [22, 22], scale: 5, collide: 0.6 },
    { asset: 'prop_barrel', pos: [23, 23.2], scale: 5, collide: 0.6 },
    { asset: 'bld_market', pos: [-14, 29], rot: Math.PI, scale: 6, collide: [11, 7], label: 'Chợ Trung Tâm' },
    { asset: 'prop_tent', pos: [-22, 23], rot: 0.3, scale: 5.5, collide: 1.6 },
    { asset: 'prop_tent', pos: [-5, 23], rot: -0.4, scale: 5.5, collide: 1.6 },
    { asset: 'prop_crate', pos: [-18, 21], scale: 5, collide: 0.6 },
    { asset: 'prop_sack', pos: [-9, 21], scale: 6 },
    { asset: 'prop_crate_open', pos: [-16, 20.5], scale: 5, collide: 0.6 },
    { asset: 'bld_home_b', pos: [-33, 21], rot: 1.6, scale: 6, collide: [6, 7], label: 'Kho Đồ' },
    { asset: 'prop_crate', pos: [-29, 16], scale: 5, collide: 0.6 },
    { asset: 'prop_crate', pos: [-29.2, 15], scale: 5, collide: 0.6 },
    { asset: 'prop_barrel', pos: [-30.5, 15.5], scale: 5, collide: 0.6 },
    { asset: 'bld_barracks', pos: [40, 32], rot: -2.4, scale: 5.5, collide: [8, 8], label: 'Chuồng Thú Cưỡi' },
    { asset: 'bld_windmill', pos: [-41, 41], rot: 0.8, scale: 6, collide: [6, 6], label: 'Trại Nuôi Pet' },
    { asset: 'bld_grain', pos: [-28, 43], scale: 5, collide: [9, 9] },
    { asset: 'bld_tavern', pos: [-40, -31], rot: 0.8, scale: 6, collide: [7, 7], label: 'Hội Quán' },
    { asset: 'bld_home_a', pos: [14, 31], rot: Math.PI, scale: 6, collide: [5, 5], label: 'Tiệm Thời Trang' },
    { asset: 'bld_home_a', pos: [-20, 40], rot: 0.4, scale: 5.5, collide: [5, 5] },
    { asset: 'bld_home_b', pos: [24, 40], rot: -0.6, scale: 5.5, collide: [6, 6] },
    { asset: 'bld_home_a', pos: [36, 10], rot: -1.6, scale: 5.5, collide: [5, 5] },
    { asset: 'bld_home_b', pos: [-38, 8], rot: 1.4, scale: 5.5, collide: [6, 6] },
    { asset: 'bld_well', pos: [-9, -8], scale: 4, collide: 1.6 },
    { asset: 'bld_tower_a', pos: [-16, -40], scale: 5, collide: 3.5 },
    { asset: 'bld_tower_a', pos: [16, -40], scale: 5, collide: 3.5 },
    { asset: 'prop_flag_blue', pos: [-11, 12], scale: 8 },
    { asset: 'prop_flag_blue', pos: [11, 12], scale: 8 },
    { asset: 'prop_flag_blue', pos: [-11, -12], scale: 8 },
    { asset: 'prop_flag_blue', pos: [11, -12], scale: 8 },
    { asset: 'prop_target', pos: [31, -6], rot: -1.2, scale: 5, collide: 0.6 },
    { asset: 'prop_target', pos: [33, -9], rot: -1.2, scale: 5, collide: 0.6 },
    { asset: 'prop_chest', pos: [-27, 18], rot: 1.6, scale: 0.6, collide: 0.6 },
    { asset: 'prop_wheelbarrow', pos: [-24, 36], rot: 0.6, scale: 5, collide: 0.7 },
    { asset: 'prop_lumber', pos: [30, 24], rot: 0.4, scale: 5 },
    ...wallSegs,
  ],
  scatter: [
    { assets: ['tree_a', 'tree_b'], count: 46, region: { rect: [0, 0, 98, 98] }, scale: [4, 5.5], collide: 0.9, minSpacing: 4 },
    { assets: ['hills_b_trees', 'hill_a'], count: 18, region: { ring: [0, 0, 70, 95] }, scale: [10, 16], minSpacing: 14 },
    { assets: ['mountain_a', 'mountain_c'], count: 16, region: { ring: [0, 0, 105, 128] }, scale: [16, 26], minSpacing: 20 },
    { assets: ['trees_a_large', 'trees_b_large', 'trees_a_medium'], count: 40, region: { ring: [0, 0, 58, 80] }, scale: [5, 7], minSpacing: 7 },
  ],
  specials: [
    { kind: 'fountain', pos: [0, 0], collide: 5.2 },
    ...ring(8, 12, 0, 0, Math.PI / 8).map((p) => ({ kind: 'lamp' as const, pos: p, collide: 0.3 })),
    ...[[-4, -20], [4, -20], [-4, 22], [4, 22], [-4, 36], [4, 36], [-30, 0], [30, 0]].map((p) => ({ kind: 'lamp' as const, pos: p as [number, number], collide: 0.3 })),
    { kind: 'portal', pos: [0, 45], id: 'gate_world', color: '#6fd3ff', collide: 0 },
    { kind: 'arena', pos: [41, -36], id: 'arena', collide: 7 },
  ],
  decor: [
    { asset: 'mount_horse', kind: 'mount', id: 'deco_horse1', pos: [34, 37] },
    { asset: 'mount_horse', kind: 'mount', id: 'deco_horse2', pos: [44, 25] },
    { asset: 'fire_fox', kind: 'species', id: 'deco_fox', pos: [-34, 33], wander: 4 },
    { asset: 'robo_cat', kind: 'species', id: 'deco_cat', pos: [-31, 36], wander: 4 },
    { asset: 'slime_moss', kind: 'species', id: 'deco_slime', pos: [-37, 31], wander: 3 },
    { asset: 'amb_eagle', kind: 'bird', id: 'bird1', pos: [0, 0] },
    { asset: 'amb_eagle', kind: 'bird', id: 'bird2', pos: [20, -20] },
    { asset: 'amb_eagle', kind: 'bird', id: 'bird3', pos: [-25, 15] },
  ],
  keepClear: [[0, 0, 17], [0, -36, 12], [0, 44, 8], [41, -36, 9]],
};

// ============================================================ Bình Nguyên Orc (COMBAT)
const palisade: Placement[] = [];
for (const [x, z] of ring(18, 22, 44, -52, 0.2)) {
  if (z > -40 && x < 44) continue; // lối vào phía tây nam
  palisade.push({ asset: 'fence_wood', pos: [x, z], rot: Math.atan2(x - 44, z + 52) + Math.PI / 2, scale: 6.5, collide: 1.2 });
}

export const PLAINS_LAYOUT: ZoneLayout = {
  walkRadius: 86,
  terrain: {
    size: 260, base: 'grass', playRadius: 88, hillHeight: 30, seed: 21,
    paint: [
      { kind: 'dirt', path: [[0, 86], [0, 60], [-4, 40], [6, 18], [12, 0], [24, -20], [38, -36], [46, -56]], width: 5 },
      { kind: 'dirt', path: [[6, 18], [-20, 12], [-44, 8]], width: 4 },
      { kind: 'dirt', path: [[12, 0], [14, -16]], width: 3 },
      { kind: 'dirt', circle: [0, 74, 7] },
      { kind: 'dirt', circle: [12, -2, 9] },
      { kind: 'dirt', circle: [44, -52, 20] },
      { kind: 'stone', circle: [46, -60, 8] },
      { kind: 'stone', circle: [-60, -40, 10] },
      { kind: 'dirt', circle: [5, 64, 5] },
    ],
  },
  placements: [
    { asset: 'bld_orc_barracks', pos: [54, -46], rot: -1.9, scale: 6, collide: [8, 8] },
    { asset: 'bld_orc_tower', pos: [30, -50], scale: 6, collide: 3.5 },
    { asset: 'bld_orc_tower', pos: [58, -66], scale: 6, collide: 3.5 },
    { asset: 'bld_orc_catapult', pos: [36, -66], rot: 0.6, scale: 5, collide: 3 },
    { asset: 'bld_orc_mine', pos: [58, -30], rot: -2.4, scale: 6, collide: [8, 8] },
    { asset: 'prop_banner_red', pos: [40, -60], scale: 1.4, collide: 0.6 },
    { asset: 'prop_banner_red', pos: [52, -60], scale: 1.4, collide: 0.6 },
    { asset: 'prop_flag_red', pos: [26, -34], scale: 9 },
    { asset: 'prop_flag_red', pos: [34, -40], scale: 9 },
    { asset: 'prop_tent', pos: [14, 4], rot: 0.4, scale: 6, collide: 1.8 },
    { asset: 'prop_tent', pos: [6, -6], rot: -0.8, scale: 6, collide: 1.8 },
    { asset: 'prop_target', pos: [18, -6], scale: 6, collide: 0.6 },
    { asset: 'prop_barrel_large', pos: [50, -38], scale: 0.9, collide: 1.2 },
    { asset: 'prop_crate', pos: [38, -46], scale: 6, collide: 0.7 },
    { asset: 'prop_crate', pos: [39, -45], scale: 6, collide: 0.7 },
    { asset: 'prop_weaponrack', pos: [48, -44], rot: 1, scale: 7, collide: 0.8 },
    { asset: 'bld_tower_a', pos: [19, -18], scale: 5.5, collide: 3.5, label: 'Tiền Đồn' },
    { asset: 'prop_tent', pos: [9, 60], rot: 0.3, scale: 6, collide: 1.8 },
    { asset: 'prop_flag_blue', pos: [3, 58], scale: 9 },
    { asset: 'bld_ruin', pos: [-60, -40], rot: 0.5, scale: 6, collide: [8, 7] },
    { asset: 'bld_scaffold', pos: [-50, -52], rot: -0.4, scale: 5, collide: [8, 8] },
    { asset: 'bld_windmill', pos: [-58, 60], rot: 0.8, scale: 6, collide: [6, 6] },
    { asset: 'bld_bridge', pos: [-30, 60], rot: Math.PI / 2, scale: 4 },
    { asset: 'prop_chest_gold', pos: [48, -66], scale: 0.7, collide: 0.8 },
    { asset: 'prop_coins', pos: [44, -67], scale: 0.6 },
    ...palisade,
  ],
  scatter: [
    { assets: ['tree_a', 'tree_b'], count: 70, region: { circle: [-48, 6, 26] }, scale: [4.5, 6.5], collide: 1, minSpacing: 4.2 },
    { assets: ['trees_a_medium', 'trees_b_small'], count: 18, region: { circle: [-48, 6, 30] }, scale: [5, 6.5], collide: 2.2, minSpacing: 7 },
    { assets: ['tree_a', 'tree_b'], count: 60, region: { rect: [0, 0, 170, 170] }, scale: [4, 6], collide: 0.9, minSpacing: 5 },
    { assets: ['rock_a', 'rock_c', 'rock_e'], count: 45, region: { rect: [0, 0, 170, 170] }, scale: [5, 9], collide: 1.1, minSpacing: 4 },
    { assets: ['hill_a', 'hills_b_trees'], count: 14, region: { ring: [0, 0, 70, 92] }, scale: [9, 14], minSpacing: 14 },
    { assets: ['mountain_a', 'mountain_c'], count: 22, region: { ring: [0, 0, 104, 128] }, scale: [16, 26], minSpacing: 20 },
    { assets: ['trees_a_large', 'trees_b_large'], count: 34, region: { ring: [0, 0, 84, 100] }, scale: [6, 8], minSpacing: 8 },
  ],
  specials: [
    { kind: 'portal', pos: [0, 80], id: 'gate_city', color: '#ffd36f' },
    { kind: 'pond', pos: [-30, 48], size: 11, collide: 10 },
    { kind: 'campfire', pos: [4, 66], collide: 0.8 },
    { kind: 'campfire', pos: [10, -1], collide: 0.8 },
    { kind: 'campfire', pos: [42, -48], collide: 0.8 },
  ],
  decor: [
    { asset: 'amb_eagle', kind: 'bird', id: 'bird1', pos: [0, 20] },
    { asset: 'amb_eagle', kind: 'bird', id: 'bird2', pos: [-40, -20] },
  ],
  keepClear: [[0, 74, 10], [-6, 42, 12], [12, -2, 11], [44, -54, 24], [5, 62, 6], [14, -16, 6], [-30, 48, 13], [0, 0, 6], [-44, 8, 9]],
};

// ============================================================ Rừng Hoa Linh (COMBAT)
// Nam (z dương) là lối vào từ cổng; khoảng rừng thiêng của Hoa Tiên Tử ở phía bắc (z âm).
const shrine: Placement[] = [];
for (const [x, z] of ring(14, 14, 0, -62, 0)) {
  if (z > -54 && Math.abs(x) < 7) continue; // lối vào phía nam
  shrine.push({ asset: 'fence_stone', pos: [x, z], rot: Math.atan2(x, z + 62) + Math.PI / 2, scale: 6, collide: 1.2 });
}

export const FOREST_LAYOUT: ZoneLayout = {
  walkRadius: 86,
  terrain: {
    size: 260, base: 'grass', playRadius: 88, hillHeight: 34, seed: 33,
    paint: [
      { kind: 'dirt', path: [[0, 86], [0, 62], [-6, 44], [2, 24], [0, 4], [-4, -10], [0, -30], [0, -48]], width: 5 },
      { kind: 'dirt', path: [[-6, 44], [-18, 36], [-26, 30]], width: 4 },
      { kind: 'dirt', path: [[2, 24], [16, 18], [28, 12]], width: 4 },
      { kind: 'dirt', path: [[0, 4], [-14, -12], [-28, -22]], width: 4 },
      { kind: 'dirt', path: [[0, -30], [12, -32], [24, -34]], width: 3 },
      { kind: 'dirt', circle: [0, 68, 7] },
      { kind: 'dirt', circle: [-26, 30, 8] },
      { kind: 'dirt', circle: [28, 12, 7] },
      { kind: 'dirt', circle: [-6, -7, 7] },
      { kind: 'stone', circle: [-32, -26, 9] },
      { kind: 'dirt', circle: [24, -34, 6] },
      { kind: 'stone', circle: [0, -62, 11] },
      { kind: 'stone', path: [[0, -48], [0, -54]], width: 4 },
    ],
  },
  placements: [
    // Lối vào: lều của Tư Tế Elowen
    { asset: 'prop_tent', pos: [13, 55], rot: -0.6, scale: 6, collide: 1.8 },
    { asset: 'prop_crate', pos: [10, 50], scale: 5, collide: 0.6 },
    { asset: 'prop_sack', pos: [11.5, 49.5], scale: 6 },
    { asset: 'prop_flag_blue', pos: [-5, 60], scale: 9 },
    // Trại kiểm lâm Kael giữa rừng
    { asset: 'prop_tent', pos: [-12, -2], rot: 0.7, scale: 6, collide: 1.8 },
    { asset: 'prop_weaponrack', pos: [-1, -11], rot: -0.4, scale: 6, collide: 0.8 },
    { asset: 'prop_barrel', pos: [-13, -8], scale: 5, collide: 0.6 },
    { asset: 'prop_crate', pos: [-14, -9], scale: 5, collide: 0.6 },
    { asset: 'prop_lumber', pos: [3, -2], rot: 0.9, scale: 5 },
    // Hồ sen và cối xay nước phía đông
    { asset: 'bld_watermill', pos: [53, 22], rot: -1.7, scale: 6, collide: [7, 7] },
    { asset: 'bld_bridge', pos: [40, 13], rot: 0.2, scale: 4 },
    // Phế tích cổ phía tây nam (Cây Gai Ăn Thịt)
    { asset: 'bld_ruin', pos: [-40, -30], rot: 0.4, scale: 6, collide: [8, 7] },
    { asset: 'bld_ruin', pos: [-24, -38], rot: -0.9, scale: 5, collide: [7, 6] },
    { asset: 'prop_stone', pos: [-34, -16], scale: 5, collide: 0.8 },
    { asset: 'prop_stone', pos: [-20, -26], scale: 4, collide: 0.7 },
    { asset: 'prop_chest', pos: [-43, -24], rot: 1.2, scale: 0.6, collide: 0.6 },
    // Khoảng rừng thiêng của Hoa Tiên Tử
    { asset: 'prop_torch', pos: [-4, -50], scale: 5 },
    { asset: 'prop_torch', pos: [4, -50], scale: 5 },
    { asset: 'bld_ruin', pos: [0, -79], rot: Math.PI, scale: 5, collide: [7, 6] },
    { asset: 'prop_chest_gold', pos: [6, -72], rot: -0.4, scale: 0.7, collide: 0.8 },
    ...shrine,
  ],
  scatter: [
    { assets: ['trees_a_large', 'trees_b_large'], count: 70, region: { rect: [0, 0, 170, 170] }, scale: [6, 8.5], collide: 2.2, minSpacing: 7 },
    { assets: ['tree_a', 'tree_b'], count: 130, region: { rect: [0, 0, 170, 170] }, scale: [4.5, 7], collide: 1, minSpacing: 4.2 },
    { assets: ['trees_a_medium', 'trees_b_small'], count: 40, region: { rect: [0, 0, 170, 170] }, scale: [5, 6.5], collide: 2, minSpacing: 6 },
    { assets: ['rock_a', 'rock_c', 'rock_e'], count: 30, region: { rect: [0, 0, 170, 170] }, scale: [4, 8], collide: 1.1, minSpacing: 4 },
    { assets: ['hills_b_trees', 'hill_a'], count: 18, region: { ring: [0, 0, 70, 92] }, scale: [10, 15], minSpacing: 13 },
    { assets: ['mountain_a', 'mountain_c'], count: 20, region: { ring: [0, 0, 104, 128] }, scale: [16, 26], minSpacing: 20 },
    { assets: ['trees_a_large', 'trees_b_large'], count: 46, region: { ring: [0, 0, 82, 100] }, scale: [6.5, 9], minSpacing: 7 },
  ],
  specials: [
    { kind: 'portal', pos: [0, 76], id: 'gate_city', color: '#ffd36f' },
    { kind: 'pond', pos: [42, 30], size: 11, collide: 10 },
    { kind: 'pond', pos: [-44, 52], size: 8, collide: 7 },
    { kind: 'campfire', pos: [-7, -6], collide: 0.8 },
    { kind: 'campfire', pos: [-30, -26], collide: 0.8 },
  ],
  decor: [
    { asset: 'amb_eagle', kind: 'bird', id: 'bird1', pos: [0, 10] },
    { asset: 'amb_eagle', kind: 'bird', id: 'bird2', pos: [30, -30] },
  ],
  keepClear: [[0, 70, 12], [10, 53, 7], [-26, 30, 12], [28, 12, 12], [-28, -22, 11], [24, -34, 10], [-6, -6, 9], [0, -62, 16], [42, 30, 13], [-44, 52, 10], [0, 4, 6], [40, 13, 5]],
};

// ============================================================ Thung Lũng Thánh Quang (COMBAT)
// Nam (z dương) là lối vào; Hồ Gương phía tây, mỏ pha lê phía đông, phế tích đền cổ phía tây bắc,
// Đền Thánh Quang và vòng đá của Độc Giác Thú ở cuối thung lũng (z âm). Núi bao quanh tạo hình thung lũng.
// Chưa có model pha lê CC0/CC-BY: mỏ pha lê tạm dùng cụm đá (xem docs/ASSET_PIPELINE.md).
const temple: Placement[] = [];
for (const [x, z] of ring(14, 14, 0, -62, 0)) {
  if (z > -54 && Math.abs(x) < 7) continue; // lối vào phía nam
  temple.push({ asset: 'fence_stone', pos: [x, z], rot: Math.atan2(x, z + 62) + Math.PI / 2, scale: 6, collide: 1.2 });
}

export const VALLEY_LAYOUT: ZoneLayout = {
  walkRadius: 86,
  terrain: {
    size: 260, base: 'grass', playRadius: 88, hillHeight: 40, seed: 47,
    paint: [
      { kind: 'dirt', path: [[0, 86], [0, 62], [2, 46], [-4, 28], [2, 10], [0, -12], [0, -30]], width: 5 },
      { kind: 'cobble', path: [[0, -30], [0, -52]], width: 4 },
      { kind: 'dirt', path: [[2, 46], [-12, 42], [-20, 40]], width: 4 },
      { kind: 'dirt', path: [[-4, 28], [-12, 14], [-18, 6]], width: 4 },
      { kind: 'dirt', path: [[2, 10], [18, 6], [34, 4]], width: 4 },
      { kind: 'stone', path: [[34, 4], [32, -8], [30, -20]], width: 4 },
      { kind: 'dirt', path: [[0, -16], [-12, -28], [-24, -38]], width: 3 },
      { kind: 'dirt', circle: [0, 68, 7] },
      { kind: 'dirt', circle: [8, 50, 6] },
      { kind: 'dirt', circle: [-20, 40, 7] },
      { kind: 'dirt', circle: [-18, 6, 6] },
      { kind: 'dirt', circle: [36, 6, 7] },
      { kind: 'stone', circle: [30, -20, 11] },
      { kind: 'stone', circle: [44, -30, 8] },
      { kind: 'stone', circle: [-24, -38, 8] },
      { kind: 'stone', circle: [0, -62, 11] },
      { kind: 'cobble', circle: [0, -82, 9] },
    ],
  },
  placements: [
    // Lối vào: trại của Thánh Kỵ Sĩ Seraphine
    { asset: 'prop_tent', pos: [15, 56], rot: -0.6, scale: 6, collide: 1.8 },
    { asset: 'prop_weaponrack', pos: [16, 49], rot: -1.2, scale: 6, collide: 0.8 },
    { asset: 'prop_crate', pos: [12, 46], scale: 5, collide: 0.6 },
    { asset: 'prop_banner_blue', pos: [-5, 56], scale: 1.4, collide: 0.6 },
    { asset: 'prop_flag_blue', pos: [-6, 62], scale: 9 },
    // Trại khai thác của thợ mỏ Hagen và mỏ pha lê phía đông
    { asset: 'prop_tent', pos: [42, 9], rot: -1.8, scale: 6, collide: 1.8 },
    { asset: 'prop_wheelbarrow', pos: [31, 9], rot: 0.5, scale: 5, collide: 0.7 },
    { asset: 'prop_crate', pos: [41, 0], scale: 5, collide: 0.6 },
    { asset: 'prop_crate_open', pos: [42.5, -1.5], scale: 5, collide: 0.6 },
    { asset: 'prop_lumber', pos: [45, 3], rot: 1.1, scale: 5 },
    { asset: 'bld_scaffold', pos: [48, -14], rot: -1.2, scale: 5, collide: [8, 8] },
    { asset: 'prop_torch', pos: [27, -9], scale: 5 },
    { asset: 'prop_torch', pos: [37, -9], scale: 5 },
    // Phế tích đền cổ phía tây bắc
    { asset: 'bld_ruin', pos: [-38, -42], rot: 0.6, scale: 6, collide: [8, 7] },
    { asset: 'bld_ruin', pos: [-14, -50], rot: -0.5, scale: 5, collide: [7, 6] },
    { asset: 'prop_stone', pos: [-31, -28], scale: 5, collide: 0.8 },
    { asset: 'prop_stone', pos: [-15, -32], scale: 4, collide: 0.7 },
    { asset: 'prop_chest', pos: [-36, -32], rot: 1.1, scale: 0.6, collide: 0.6 },
    // Đền Thánh Quang và vòng đá của Độc Giác Thú
    { asset: 'bld_church', pos: [0, -84], scale: 7, collide: [9, 9], label: 'Đền Thánh Quang' },
    { asset: 'prop_torch', pos: [-4, -50], scale: 5 },
    { asset: 'prop_torch', pos: [4, -50], scale: 5 },
    { asset: 'prop_banner_blue', pos: [-9, -74], scale: 1.4, collide: 0.6 },
    { asset: 'prop_banner_blue', pos: [9, -74], scale: 1.4, collide: 0.6 },
    { asset: 'prop_chest_gold', pos: [7, -71], rot: -0.4, scale: 0.7, collide: 0.8 },
    ...temple,
  ],
  scatter: [
    { assets: ['tree_a', 'tree_b'], count: 55, region: { rect: [0, 0, 170, 170] }, scale: [4.5, 6.5], collide: 1, minSpacing: 6 },
    { assets: ['trees_a_medium', 'trees_b_small'], count: 18, region: { rect: [0, 0, 170, 170] }, scale: [5, 6.5], collide: 2, minSpacing: 8 },
    { assets: ['rock_a', 'rock_c', 'rock_e'], count: 40, region: { rect: [0, 0, 170, 170] }, scale: [4, 8], collide: 1.1, minSpacing: 4 },
    { assets: ['rock_a', 'rock_e'], count: 22, region: { circle: [44, -24, 18] }, scale: [5, 9], collide: 1.3, minSpacing: 4.5 },
    { assets: ['hill_a', 'hills_b_trees'], count: 18, region: { ring: [0, 0, 66, 86] }, scale: [10, 15], minSpacing: 13 },
    { assets: ['mountain_c', 'mountain_a'], count: 16, region: { ring: [0, 0, 94, 108] }, scale: [11, 16], minSpacing: 15 },
    { assets: ['mountain_a', 'mountain_c'], count: 20, region: { ring: [0, 0, 108, 128] }, scale: [18, 28], minSpacing: 20 },
    { assets: ['trees_a_large', 'trees_b_large'], count: 20, region: { ring: [0, 0, 80, 96] }, scale: [6, 8], minSpacing: 9 },
  ],
  specials: [
    { kind: 'portal', pos: [0, 76], id: 'gate_city', color: '#ffd36f' },
    { kind: 'pond', pos: [-46, 8], size: 14, collide: 13 },
    { kind: 'pond', pos: [30, 36], size: 8, collide: 7 },
    { kind: 'campfire', pos: [4, 50], collide: 0.8 },
    { kind: 'campfire', pos: [33, 12], collide: 0.8 },
    ...[[-4, -34], [4, -34], [-4, -44], [4, -44]].map((p) => ({ kind: 'lamp' as const, pos: p as [number, number], collide: 0.3 })),
  ],
  decor: [
    { asset: 'amb_eagle', kind: 'bird', id: 'bird1', pos: [0, 10] },
    { asset: 'amb_eagle', kind: 'bird', id: 'bird2', pos: [-40, -20] },
  ],
  keepClear: [[0, 70, 12], [9, 51, 9], [-20, 40, 12], [-18, 6, 10], [30, -20, 13], [36, 4, 10], [-24, -38, 10], [0, -62, 16], [0, -84, 11], [0, -104, 22], [-46, 8, 16], [30, 36, 10], [0, 10, 6], [0, -40, 7]],
};

export const LAYOUTS: Record<string, ZoneLayout> = { thanh_gio_bac: CITY_LAYOUT, binh_nguyen_orc: PLAINS_LAYOUT, rung_hoa_linh: FOREST_LAYOUT, thung_lung_thanh_quang: VALLEY_LAYOUT };
