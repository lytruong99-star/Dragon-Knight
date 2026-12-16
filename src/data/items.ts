import type { ItemDef } from './schema';

type I = Partial<ItemDef> & Pick<ItemDef, 'id' | 'name' | 'type' | 'icon'>;
const it = (i: I): ItemDef => ({ levelReq: 1, quality: 'white', stats: {}, sockets: 0, price: 10, desc: '', stackable: false, ...i }) as ItemDef;
const eq = (id: string, name: string, slot: ItemDef['slot'], levelReq: number, quality: ItemDef['quality'], stats: ItemDef['stats'], icon: string, extra: Partial<ItemDef> = {}) =>
  it({ id, name, type: 'equipment', slot, levelReq, quality, stats, icon, price: 30 * levelReq + 20, sockets: quality === 'white' ? 0 : quality === 'green' ? 1 : 2, ...extra });

/**
 * Icon: "asset:<assetId>" = ảnh render từ model 3D trong kho tài nguyên; "svg:<tên>" = icon vector vẽ riêng cho dự án.
 */
export const ITEMS: ItemDef[] = [
  // ---------- Vũ khí ----------
  eq('eq_weapon_war_1', 'Kiếm Tập Sự', 'weapon', 1, 'white', { patk: 12 }, 'asset:wpn_sword_1handed', { classReq: ['warrior'] }),
  eq('eq_weapon_war_2', 'Kiếm Thép Gió Bắc', 'weapon', 8, 'blue', { patk: 38, crit: 2 }, 'asset:wpn_sword_1handed', { classReq: ['warrior'], setId: 'set_northwind' }),
  eq('eq_weapon_mage_1', 'Trượng Gỗ Sồi', 'weapon', 1, 'white', { matk: 14 }, 'asset:wpn_staff', { classReq: ['mage'] }),
  eq('eq_weapon_mage_2', 'Trượng Tinh Thạch', 'weapon', 8, 'blue', { matk: 42, crit: 2 }, 'asset:wpn_staff', { classReq: ['mage'], setId: 'set_northwind' }),
  eq('eq_weapon_rng_1', 'Nỏ Săn', 'weapon', 1, 'white', { patk: 13 }, 'asset:wpn_crossbow_2handed', { classReq: ['ranger'] }),
  eq('eq_weapon_rng_2', 'Nỏ Ưng Vũ', 'weapon', 8, 'blue', { patk: 40, crit: 3 }, 'asset:wpn_crossbow_2handed', { classReq: ['ranger'], setId: 'set_northwind' }),
  eq('eq_weapon_pri_1', 'Quyền Trượng Thánh', 'weapon', 1, 'white', { matk: 12, mdef: 4 }, 'asset:wpn_wand', { classReq: ['priest'] }),
  eq('eq_weapon_pri_2', 'Quyền Trượng Bình Minh', 'weapon', 8, 'blue', { matk: 36, mdef: 10 }, 'asset:wpn_wand', { classReq: ['priest'], setId: 'set_northwind' }),
  eq('eq_weapon_war_3', 'Đại Kiếm Phá Quân', 'weapon', 14, 'purple', { patk: 70, crit: 4, hp: 80 }, 'asset:wpn_sword_2handed', { classReq: ['warrior'] }),
  eq('eq_weapon_mage_3', 'Trượng Hoa Linh', 'weapon', 14, 'purple', { matk: 76, crit: 4, hp: 60 }, 'asset:wpn_staff', { classReq: ['mage'] }),
  eq('eq_weapon_rng_3', 'Nỏ Gai Rừng', 'weapon', 14, 'purple', { patk: 72, crit: 6, hp: 60 }, 'asset:wpn_crossbow_2handed', { classReq: ['ranger'] }),
  eq('eq_weapon_pri_3', 'Quyền Trượng Hoa Tiên', 'weapon', 14, 'purple', { matk: 66, mdef: 18, hp: 80 }, 'asset:wpn_wand', { classReq: ['priest'] }),
  // Vũ khí cấp 4 (Thung Lũng Thánh Quang)
  eq('eq_weapon_war_4', 'Thánh Kiếm Bình Minh', 'weapon', 24, 'purple', { patk: 104, crit: 5, hp: 130 }, 'asset:wpn_sword_2handed', { classReq: ['warrior'] }),
  eq('eq_weapon_mage_4', 'Trượng Pha Lê Thánh', 'weapon', 24, 'purple', { matk: 112, crit: 5, hp: 100 }, 'asset:wpn_staff', { classReq: ['mage'] }),
  eq('eq_weapon_rng_4', 'Nỏ Ánh Sao', 'weapon', 24, 'purple', { patk: 106, crit: 8, hp: 100 }, 'asset:wpn_crossbow_2handed', { classReq: ['ranger'] }),
  eq('eq_weapon_pri_4', 'Quyền Trượng Thiên Sứ', 'weapon', 24, 'purple', { matk: 98, mdef: 26, hp: 130 }, 'asset:wpn_wand', { classReq: ['priest'] }),
  // ---------- Giáp ----------
  eq('eq_helm_1', 'Mũ Da', 'helm', 1, 'white', { hp: 40, pdef: 4 }, 'svg:helm'),
  eq('eq_helm_2', 'Mũ Sắt Gió Bắc', 'helm', 6, 'green', { hp: 90, pdef: 9, mdef: 4 }, 'svg:helm', { setId: 'set_northwind' }),
  eq('eq_armor_1', 'Áo Giáp Da', 'armor', 1, 'white', { hp: 60, pdef: 8 }, 'svg:armor'),
  eq('eq_armor_2', 'Giáp Lưới Gió Bắc', 'armor', 6, 'green', { hp: 140, pdef: 16, mdef: 8 }, 'svg:armor', { setId: 'set_northwind' }),
  eq('eq_gloves_1', 'Găng Tay Vải', 'gloves', 1, 'white', { patk: 3, matk: 3, acc: 1 }, 'svg:gloves'),
  eq('eq_gloves_2', 'Găng Tay Thợ Săn', 'gloves', 6, 'green', { patk: 8, matk: 8, crit: 2 }, 'svg:gloves'),
  eq('eq_boots_1', 'Giày Lữ Khách', 'boots', 1, 'white', { spd: 3, dodge: 1 }, 'svg:boots'),
  eq('eq_boots_2', 'Ủng Phong Hành', 'boots', 6, 'green', { spd: 7, dodge: 2 }, 'svg:boots', { setId: 'set_northwind' }),
  eq('eq_legs_1', 'Quần Da', 'legs', 1, 'white', { hp: 40, pdef: 4 }, 'svg:legs'),
  eq('eq_legs_2', 'Giáp Chân Sắt', 'legs', 6, 'green', { hp: 90, pdef: 8, mdef: 6 }, 'svg:legs'),
  // Bộ Hoa Linh (Rừng Hoa Linh, cấp 16)
  eq('eq_helm_3', 'Vòng Hoa Linh', 'helm', 16, 'blue', { hp: 170, pdef: 15, mdef: 12 }, 'svg:helm', { setId: 'set_flower' }),
  eq('eq_armor_3', 'Giáp Vỏ Cây Linh', 'armor', 16, 'blue', { hp: 260, pdef: 28, mdef: 18 }, 'svg:armor', { setId: 'set_flower' }),
  eq('eq_legs_3', 'Giáp Chân Rễ Cổ', 'legs', 16, 'blue', { hp: 170, pdef: 15, mdef: 12 }, 'svg:legs', { setId: 'set_flower' }),
  eq('eq_boots_3', 'Ủng Lá Gió', 'boots', 16, 'blue', { spd: 11, dodge: 3 }, 'svg:boots', { setId: 'set_flower' }),
  // Bộ Thánh Quang (Thung Lũng Thánh Quang, cấp 26)
  eq('eq_helm_4', 'Mũ Thánh Quang', 'helm', 26, 'blue', { hp: 260, pdef: 22, mdef: 20 }, 'svg:helm', { setId: 'set_holylight' }),
  eq('eq_armor_4', 'Giáp Pha Lê Thánh', 'armor', 26, 'blue', { hp: 390, pdef: 40, mdef: 28 }, 'svg:armor', { setId: 'set_holylight' }),
  eq('eq_legs_4', 'Giáp Chân Thánh Quang', 'legs', 26, 'blue', { hp: 260, pdef: 22, mdef: 18 }, 'svg:legs', { setId: 'set_holylight' }),
  eq('eq_boots_4', 'Ủng Mây Tuyết', 'boots', 26, 'blue', { spd: 15, dodge: 4 }, 'svg:boots', { setId: 'set_holylight' }),
  eq('eq_necklace_1', 'Dây Chuyền Ngà', 'necklace', 3, 'green', { hp: 60, mdef: 6 }, 'svg:necklace'),
  eq('eq_ring_1', 'Nhẫn Đồng', 'ring', 2, 'green', { crit: 2, patk: 4, matk: 4 }, 'svg:ring'),
  eq('eq_accessory_1', 'Bùa Hộ Mệnh', 'accessory', 4, 'green', { hp: 50, dodge: 1 }, 'svg:charm'),
  eq('eq_cloak_1', 'Áo Choàng Lữ Đoàn', 'cloak', 5, 'blue', { hp: 70, mdef: 8, spd: 2 }, 'svg:cloak'),
  // ---------- Trang phục thần thoại (thay đổi ngoại hình model) ----------
  it({ id: 'costume_warrior_mythic', name: 'Thần Chiến Hoàng Kim', type: 'costume', costumeId: 'warrior_mythic', classReq: ['warrior'], quality: 'red', icon: 'svg:costume', price: 0, desc: 'Giáp hoàng kim của chiến thần. Thay đổi ngoại hình: giáp vàng, mũ và áo choàng thần thoại, hào quang.', stats: { hp: 120, patk: 10 } }),
  it({ id: 'costume_mage_mythic', name: 'Tinh Hà Pháp Thần', type: 'costume', costumeId: 'mage_mythic', classReq: ['mage'], quality: 'red', icon: 'svg:costume', price: 0, desc: 'Pháp bào dệt từ ngân hà. Thay đổi ngoại hình: áo tím sao, hào quang tinh tú.', stats: { hp: 80, matk: 12 } }),
  it({ id: 'costume_ranger_mythic', name: 'Nguyệt Ảnh Thần Tiễn', type: 'costume', costumeId: 'ranger_mythic', classReq: ['ranger'], quality: 'red', icon: 'svg:costume', price: 0, desc: 'Y phục ánh trăng. Thay đổi ngoại hình: áo bạc lam, hào quang nguyệt quang.', stats: { hp: 90, patk: 11 } }),
  it({ id: 'costume_priest_mythic', name: 'Thiên Quang Thánh Sứ', type: 'costume', costumeId: 'priest_mythic', classReq: ['priest'], quality: 'red', icon: 'svg:costume', price: 0, desc: 'Thánh y thiên quang. Thay đổi ngoại hình: áo trắng vàng, đôi cánh sáng.', stats: { hp: 100, matk: 10 } }),
  // ---------- Nguyên liệu ----------
  it({ id: 'mat_slime_gel', name: 'Dịch Nhầy Rêu', type: 'material', icon: 'svg:gel', price: 4, stackable: true, desc: 'Nguyên liệu triệu hồi Slime.' }),
  it({ id: 'mat_wolf_fang', name: 'Nanh Sói', type: 'material', icon: 'svg:fang', price: 5, stackable: true, desc: 'Nguyên liệu triệu hồi Sói Hoang.' }),
  it({ id: 'mat_goblin_mask', name: 'Mặt Nạ Goblin', type: 'material', icon: 'svg:mask', price: 6, stackable: true, desc: 'Nguyên liệu triệu hồi Goblin.' }),
  it({ id: 'mat_orc_iron', name: 'Quặng Sắt Orc', type: 'material', icon: 'svg:ore', price: 8, stackable: true, desc: 'Sắt thô từ doanh trại Orc. Dùng cho rèn và triệu hồi.' }),
  it({ id: 'mat_fox_fur', name: 'Lông Hồ Ly', type: 'material', icon: 'svg:feather', price: 10, stackable: true, quality: 'blue', desc: 'Lông cáo lửa còn ấm.' }),
  it({ id: 'mat_spore_dust', name: 'Bột Bào Tử', type: 'material', icon: 'svg:spore_dust', price: 10, stackable: true, desc: 'Bào tử phát sáng của Nấm Tinh. Nguyên liệu triệu hồi Nấm Tinh và Hoa Tiên Tử.' }),
  it({ id: 'mat_bee_stinger', name: 'Ngòi Ong Phép', type: 'material', icon: 'svg:bee_stinger', price: 12, stackable: true, desc: 'Ngòi châm còn tích ma lực. Nguyên liệu triệu hồi Ong Phép.' }),
  it({ id: 'mat_thorn_vine', name: 'Dây Gai Linh', type: 'material', icon: 'svg:thorn_vine', price: 14, stackable: true, desc: 'Dây gai dẻo như thép. Nguyên liệu triệu hồi Cây Gai Ăn Thịt.' }),
  it({ id: 'mat_fairy_petal', name: 'Cánh Hoa Tiên', type: 'material', icon: 'svg:fairy_petal', price: 150, stackable: true, quality: 'purple', desc: 'Chiến lợi phẩm từ Hoa Tiên Tử — cần để triệu hồi nàng.' }),
  it({ id: 'mat_light_mote', name: 'Hạt Quang Tinh', type: 'material', icon: 'svg:crystal', price: 16, stackable: true, desc: 'Hạt sáng còn ấm của Tinh Linh Ánh Sáng. Nguyên liệu triệu hồi Tinh Linh Ánh Sáng và Độc Giác Thú.' }),
  it({ id: 'mat_wraith_essence', name: 'Tinh Chất U Linh', type: 'material', icon: 'svg:gel', price: 18, stackable: true, desc: 'Giọt sương lạnh buốt từ U Linh Hồ Gương. Nguyên liệu triệu hồi U Linh Hồ Gương.' }),
  it({ id: 'mat_crystal_shard', name: 'Mảnh Pha Lê Thánh', type: 'material', icon: 'svg:ore', price: 20, stackable: true, desc: 'Mảnh pha lê vỡ từ thân Golem. Nguyên liệu triệu hồi Golem Pha Lê, thợ mỏ rất cần.' }),
  it({ id: 'mat_unicorn_horn', name: 'Sừng Độc Giác', type: 'material', icon: 'svg:horn', price: 200, stackable: true, quality: 'purple', desc: 'Chiến lợi phẩm từ Độc Giác Thú — cần để triệu hồi thần thú.' }),
  it({ id: 'mat_warlord_horn', name: 'Sừng Đại Tướng', type: 'material', icon: 'svg:horn', price: 100, stackable: true, quality: 'purple', desc: 'Chiến lợi phẩm từ Orc Đại Tướng — cần để triệu hồi hắn.' }),
  it({ id: 'mat_enhance_stone', name: 'Đá Cường Hóa', type: 'material', icon: 'svg:stone', price: 15, stackable: true, quality: 'green', desc: 'Dùng để cường hóa trang bị tại Lò Rèn.' }),
  it({ id: 'mat_dragon_essence', name: 'Long Tinh', type: 'material', icon: 'svg:crystal', price: 40, stackable: true, quality: 'purple', desc: 'Tinh hoa Long Ấn — nâng cấp Long Ấn.' }),
  it({ id: 'mat_enchant_scroll', name: 'Quyển Phù Phép', type: 'material', icon: 'svg:scroll', price: 30, stackable: true, quality: 'blue', desc: 'Ban thuộc tính phù phép ngẫu nhiên cho trang bị.' }),
  // ---------- Ngọc khảm ----------
  it({ id: 'gem_ruby', name: 'Hồng Ngọc', type: 'gem', icon: 'svg:gem_red', quality: 'blue', stats: { patk: 8, matk: 8 }, price: 60, stackable: true, desc: 'Khảm: +8 công vật lý/phép.' }),
  it({ id: 'gem_emerald', name: 'Lục Ngọc', type: 'gem', icon: 'svg:gem_green', quality: 'blue', stats: { hp: 80 }, price: 60, stackable: true, desc: 'Khảm: +80 HP.' }),
  it({ id: 'gem_sapphire', name: 'Lam Ngọc', type: 'gem', icon: 'svg:gem_blue', quality: 'blue', stats: { pdef: 7, mdef: 7 }, price: 60, stackable: true, desc: 'Khảm: +7 thủ vật lý/phép.' }),
  it({ id: 'gem_topaz', name: 'Hoàng Ngọc', type: 'gem', icon: 'svg:gem_yellow', quality: 'blue', stats: { spd: 4 }, price: 60, stackable: true, desc: 'Khảm: +4 tốc độ.' }),
  // ---------- Ấn thú (Pet Sigil) ----------
  it({ id: 'sigil_wolf', name: 'Ấn Thú: Nanh Sói', type: 'sigil', icon: 'svg:sigil', quality: 'green', stats: { crit: 4, spd: 3 }, price: 80, desc: 'Gắn cho pet: +4% chí mạng, +3 tốc độ.' }),
  it({ id: 'sigil_slime', name: 'Ấn Thú: Nhầy Lục', type: 'sigil', icon: 'svg:sigil', quality: 'green', stats: { hp: 90, mdef: 6 }, price: 80, desc: 'Gắn cho pet: +90 HP, +6 thủ phép.' }),
  it({ id: 'sigil_orc', name: 'Ấn Thú: Thiết Bì', type: 'sigil', icon: 'svg:sigil', quality: 'blue', stats: { pdef: 10, block: 4 }, price: 120, desc: 'Gắn cho pet: +10 thủ vật lý, +4% đỡ đòn.' }),
  it({ id: 'sigil_flame', name: 'Ấn Thú: Liệt Hỏa', type: 'sigil', icon: 'svg:sigil', quality: 'blue', stats: { matk: 12, crit: 2 }, price: 120, desc: 'Gắn cho pet: +12 công phép, +2% chí mạng.' }),
  // ---------- Tiêu hao ----------
  it({ id: 'con_exp_book', name: 'Sách Kinh Nghiệm', type: 'consumable', icon: 'svg:book', quality: 'green', stackable: true, price: 50, use: { type: 'exp', value: 150 }, desc: 'Dùng: nhận 150 EXP.' }),
  it({ id: 'con_pet_meat', name: 'Thịt Nướng Thơm', type: 'consumable', icon: 'svg:meat', quality: 'green', stackable: true, price: 30, use: { type: 'petExp', value: 120 }, desc: 'Dùng cho pet: +120 EXP.' }),
  it({ id: 'con_summon_charm', name: 'Bùa Triệu Hồi Tốc', type: 'consumable', icon: 'svg:charm', quality: 'blue', stackable: true, price: 80, use: { type: 'summonSpeed', value: 50 }, desc: 'Giảm 50% thời gian triệu hồi còn lại.' }),
  it({ id: 'con_gold_pouch', name: 'Túi Vàng', type: 'consumable', icon: 'svg:coins', quality: 'green', stackable: true, price: 0, use: { type: 'gold', value: 200 }, desc: 'Mở: nhận 200 vàng.' }),
];

export const SETS = [
  { id: 'set_northwind', name: 'Bộ Gió Bắc', bonuses: [{ pieces: 2, stats: { hp: 120 } }, { pieces: 4, stats: { patk: 15, matk: 15, spd: 4 } }] },
  { id: 'set_flower', name: 'Bộ Hoa Linh', bonuses: [{ pieces: 2, stats: { hp: 220, mdef: 10 } }, { pieces: 4, stats: { patk: 24, matk: 24, spd: 5 } }] },
  { id: 'set_holylight', name: 'Bộ Thánh Quang', bonuses: [{ pieces: 2, stats: { hp: 320, mdef: 16 } }, { pieces: 4, stats: { patk: 34, matk: 34, spd: 6 } }] },
];
