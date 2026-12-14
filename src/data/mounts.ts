import type { MountInput } from './schema';

/** Thú cưỡi. `available: false` = chưa có model phù hợp giấy phép (ghi trong HANDOVER.md). */
export const MOUNTS: MountInput[] = [
  { id: 'mount_horse', name: 'Ngựa Chiến', kind: 'ground', modelId: 'mount_horse', speed: 1.6, stats: { hp: 60, spd: 2 }, unlockLevel: 5, price: 400, desc: 'Chiến mã của kỵ sĩ Gió Bắc.', scale: 2.3, seatHeight: 0.58, anims: { idle: 'Idle', move: 'Run' }, available: true },
  { id: 'mount_wolf', name: 'Sói Xám', kind: 'ground', modelId: 'mon_wolf', speed: 1.75, stats: { patk: 8, spd: 3 }, unlockLevel: 10, price: 900, desc: 'Sói xám đã thuần hóa, nhanh nhẹn.', scale: 1.7, seatHeight: 0.62, anims: { idle: 'Idle', move: 'Walking' }, available: true },
  { id: 'mount_drake', name: 'Long Mã Yên Cương', kind: 'ground', modelId: 'mount_saddled_drake', speed: 1.9, stats: { hp: 150, pdef: 10, spd: 4 }, unlockLevel: 14, price: 2500, desc: 'Thằn lằn rồng đã thắng yên — thú cưỡi của long kỵ sĩ.', scale: 2.2, seatHeight: 0.55, anims: { idle: 'Idle', move: 'Run' }, available: true },
  { id: 'mount_tiger', name: 'Hổ', kind: 'ground', modelId: '', speed: 1.8, stats: { patk: 12 }, unlockLevel: 20, price: 3000, desc: 'Chưa có model 3D đạt yêu cầu giấy phép.', scale: 1.9, seatHeight: 0.6, anims: { idle: 'Idle', move: 'Run' }, available: false },
  { id: 'mount_snowbear', name: 'Gấu Tuyết', kind: 'ground', modelId: '', speed: 1.6, stats: { hp: 200 }, unlockLevel: 22, price: 3000, desc: 'Chưa có model 3D đạt yêu cầu giấy phép.', scale: 2.2, seatHeight: 0.6, anims: { idle: 'Idle', move: 'Run' }, available: false },
  { id: 'mount_ice_dragon', name: 'Rồng Băng', kind: 'flying', modelId: 'pet_ice_dragon', speed: 2.2, stats: { matk: 20, mdef: 20 }, unlockLevel: 30, price: 15000, desc: 'Thú cưỡi bay — mở đường tới khu vực trên không.', scale: 2.5, seatHeight: 0.58, anims: { idle: 'Idle', move: 'Fly' }, available: true },
  { id: 'mount_fire_dragon', name: 'Rồng Lửa', kind: 'flying', modelId: 'pet_fire_dragon', speed: 2.2, stats: { patk: 20, matk: 20 }, unlockLevel: 40, price: 20000, desc: 'Thú cưỡi bay hệ lửa.', scale: 2.5, seatHeight: 0.58, anims: { idle: 'Idle', move: 'Fly' }, available: true },
  { id: 'mount_holy_dragon', name: 'Rồng Thánh Quang', kind: 'flying', modelId: '', speed: 2.3, stats: { hp: 300 }, unlockLevel: 50, price: 30000, desc: 'Chưa có model 3D đạt yêu cầu giấy phép.', scale: 2.6, seatHeight: 0.6, anims: { idle: 'Idle', move: 'Fly' }, available: false },
  { id: 'mount_dark_dragon', name: 'Rồng Hắc Ám', kind: 'flying', modelId: 'boss_shadow_dragon', speed: 2.4, stats: { patk: 30, matk: 30 }, unlockLevel: 60, price: 50000, desc: 'Thú cưỡi bay của kẻ chinh phục Bahamut.', scale: 3.2, seatHeight: 0.55, anims: { idle: 'Idle', move: 'Fly' }, available: true },
];
