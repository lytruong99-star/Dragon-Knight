import { z } from 'zod';
import { CLASSES } from './classes';
import { SKILLS } from './skills';
import { SPECIES } from './species';
import { ITEMS, SETS } from './items';
import { FORMATIONS } from './formations';
import { EMBLEMS } from './emblems';
import { MOUNTS } from './mounts';
import { ZONES } from './zones';
import { NPCS } from './npcs';
import { QUESTS } from './quests';
import {
  classSchema, skillSchema, speciesSchema, itemSchema, formationSchema, emblemSchema, mountSchema, zoneSchema, npcSchema, questSchema,
  type ClassDef, type SkillDef, type SpeciesDef, type ItemDef, type FormationDef, type EmblemDef, type MountDef, type ZoneDef, type NpcDef, type QuestDef,
} from './schema';

export * from './schema';

export const DATASETS = {
  classes: { schema: classSchema, base: CLASSES, label: 'Nghề nghiệp' },
  skills: { schema: skillSchema, base: SKILLS, label: 'Kỹ năng' },
  species: { schema: speciesSchema, base: SPECIES, label: 'Quái vật / Pet / Boss' },
  items: { schema: itemSchema, base: ITEMS, label: 'Vật phẩm' },
  formations: { schema: formationSchema, base: FORMATIONS, label: 'Đội hình' },
  emblems: { schema: emblemSchema, base: EMBLEMS, label: 'Long Ấn' },
  mounts: { schema: mountSchema, base: MOUNTS, label: 'Thú cưỡi' },
  zones: { schema: zoneSchema, base: ZONES, label: 'Khu vực' },
  npcs: { schema: npcSchema, base: NPCS, label: 'NPC' },
  quests: { schema: questSchema, base: QUESTS, label: 'Nhiệm vụ' },
} as const;
export type DatasetKey = keyof typeof DATASETS;

/** Ghi đè dữ liệu từ Game Data Editor: { dataset: { id: fullObject } }. */
export type DataOverrides = Partial<Record<DatasetKey, Record<string, unknown>>>;

class Registry<T extends { id: string }> {
  readonly map = new Map<string, T>();
  constructor(items: T[]) {
    for (const i of items) this.map.set(i.id, i);
  }
  get(id: string): T {
    const v = this.map.get(id);
    if (!v) throw new Error(`Không tìm thấy dữ liệu: ${id}`);
    return v;
  }
  find(id: string | undefined): T | undefined {
    return id ? this.map.get(id) : undefined;
  }
  all(): T[] {
    return [...this.map.values()];
  }
}

export interface GameDb {
  classes: Registry<ClassDef>;
  skills: Registry<SkillDef>;
  species: Registry<SpeciesDef>;
  items: Registry<ItemDef>;
  formations: Registry<FormationDef>;
  emblems: Registry<EmblemDef>;
  mounts: Registry<MountDef>;
  zones: Registry<ZoneDef>;
  npcs: Registry<NpcDef>;
  quests: Registry<QuestDef>;
  sets: typeof SETS;
}

export interface ValidationIssue {
  dataset: string;
  id: string;
  message: string;
}

function parseAll<T>(schema: z.ZodType<T>, items: unknown[], dataset: string, issues: ValidationIssue[]): T[] {
  const out: T[] = [];
  for (const raw of items) {
    const r = schema.safeParse(raw);
    if (r.success) out.push(r.data);
    else {
      issues.push({ dataset, id: (raw as any)?.id ?? '?', message: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
    }
  }
  return out;
}

export function buildDb(overrides: DataOverrides = {}): { db: GameDb; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const merged = <K extends DatasetKey>(k: K) => {
    const base = DATASETS[k].base as unknown as { id: string }[];
    const o: Record<string, unknown> = overrides[k] ?? {};
    const ids = new Set(base.map((b) => b.id));
    const list = base.map((b) => (o[b.id] as { id: string }) ?? b);
    for (const [id, v] of Object.entries(o)) if (!ids.has(id)) list.push(v as { id: string });
    return parseAll(DATASETS[k].schema as any, list, k, issues);
  };
  const db: GameDb = {
    classes: new Registry(merged('classes') as ClassDef[]),
    skills: new Registry(merged('skills') as SkillDef[]),
    species: new Registry(merged('species') as SpeciesDef[]),
    items: new Registry(merged('items') as ItemDef[]),
    formations: new Registry(merged('formations') as FormationDef[]),
    emblems: new Registry(merged('emblems') as EmblemDef[]),
    mounts: new Registry(merged('mounts') as MountDef[]),
    zones: new Registry(merged('zones') as ZoneDef[]),
    npcs: new Registry(merged('npcs') as NpcDef[]),
    quests: new Registry(merged('quests') as QuestDef[]),
    sets: SETS,
  };
  issues.push(...crossValidate(db));
  return { db, issues };
}

/** Kiểm tra tham chiếu chéo (skill id, item id, species id...). */
export function crossValidate(db: GameDb): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  const need = (dataset: string, id: string, reg: Registry<any>, ref: string | undefined, what: string) => {
    if (ref && !reg.find(ref.replace('{class}', 'war'))) out.push({ dataset, id, message: `${what} không tồn tại: ${ref}` });
  };
  for (const c of db.classes.all()) for (const s of [c.basicSkill, c.ultimate, c.passive, ...c.skills]) need('classes', c.id, db.skills, s, 'skill');
  for (const s of db.species.all()) {
    for (const k of [s.basicSkill, s.ultimate, ...s.skills]) need('species', s.id, db.skills, k, 'skill');
    for (const d of s.drops) need('species', s.id, db.items, d.itemId, 'drop item');
    for (const i of s.summonCost.items) need('species', s.id, db.items, i.itemId, 'summon item');
  }
  for (const q of db.quests.all()) {
    need('quests', q.id, db.npcs, q.giver, 'giver');
    need('quests', q.id, db.npcs, q.turnIn, 'turnIn');
    for (const p of q.prereq) need('quests', q.id, db.quests, p, 'prereq');
    for (const i of q.rewards.items) need('quests', q.id, db.items, i.itemId, 'reward item');
    if (q.rewards.pet) need('quests', q.id, db.species, q.rewards.pet, 'reward pet');
  }
  for (const z of db.zones.all()) {
    for (const e of z.encounters) {
      need('zones', z.id, db.species, e.species, 'encounter species');
      for (const c of e.companions) need('zones', z.id, db.species, c, 'companion');
    }
    if (z.boss) need('zones', z.id, db.species, z.boss.species, 'boss');
  }
  for (const n of db.npcs.all()) need('npcs', n.id, db.zones, n.zone, 'zone');
  return out;
}

let current = buildDb();
export let DB: GameDb = current.db;
export let DB_ISSUES: ValidationIssue[] = current.issues;

/** Áp dụng ghi đè từ Data Editor (gọi khi khởi động hoặc sau khi lưu chỉnh sửa). */
export function applyDataOverrides(o: DataOverrides): ValidationIssue[] {
  current = buildDb(o);
  DB = current.db;
  DB_ISSUES = current.issues;
  return current.issues;
}
