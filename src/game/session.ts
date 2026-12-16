/**
 * GameSession — điều phối giữa dữ liệu lưu (SaveData), lớp gameplay thuần, Engine 3D và UI React.
 * UI đăng ký qua subscribe()/getVersion() (useSyncExternalStore). Mọi thay đổi gọi bump().
 * Không phụ thuộc React.
 */
import { DB } from '../data';
import { Rng } from '../core/rng';
import { audio, type MusicTheme } from '../audio/audio';
import { Battle } from '../combat/engine';
import { bossGroup, buildBattleSetup, challengeGroup, rollEncounterGroup, tankScore, type BattleContext } from '../combat/builder';
import type { Side } from '../combat/types';
import { ACHIEVEMENTS } from '../progression/leveling';
import { applyBattleResult, checkAchievements, type BattleRewards } from './rewards';
import { arenaOpponents, ARENA_TIERS } from './arena';
import * as A from './actions';
import { canChallenge, claimSummon, stage as albumStage, startSummon } from '../album/album';
import { equipItem, heroAppearance, unequip, upgradeSkill } from '../characters/hero';
import type { EquipSlot } from '../data/schema';
import { activeEmblem, canActivate, upgradeEmblem } from '../emblems/emblems';
import { autoArrange, setFormation } from '../formation/formation';
import { accept, abandon, npcQuests, onQuestEvent, questNavTarget, questState, resetDailyIfNeeded, talkTo, turnIn, type QuestRewardResult } from '../quests/quests';
import { exportJson, IdbBackend, importJson, MemoryBackend, newGame, ProbedBackend, SaveManager, type NewGameOptions, type SlotMeta } from '../persistence/save';
import { idbFactory } from '../platform/env';
import type { SaveData, Settings } from '../persistence/schema';
import { bossReady, canStartBattle, CITY_ZONE, travel, zoneAccess } from '../world/zones';
import { Engine, WebGLUnavailableError } from '../rendering/engine';
import type { WorldView } from '../rendering/world-view';
import type { BattleView } from '../rendering/battle-view';
import type { PreviewView } from '../rendering/preview-view';
import type { HeroLook } from '../rendering/hero-model';

export type Screen = 'boot' | 'title' | 'create' | 'world' | 'battle';
export type PanelId =
  | 'character' | 'bag' | 'pets' | 'album' | 'formation' | 'skills' | 'emblem' | 'mount' | 'map' | 'quests'
  | 'shop' | 'forge' | 'storage' | 'farm' | 'fashion' | 'guild' | 'arena' | 'settings' | 'achievements' | 'dev';

export interface Toast { id: number; text: string; kind: 'info' | 'good' | 'bad' | 'quest' | 'level' | 'loot' }
export interface WebGLErrorUi { title: string; message: string; detail?: string; recoverable: boolean }
export interface BattleUi {
  ctx: BattleContext;
  log: { text: string; cls?: string; id: number }[];
  banner: { text: string; cls?: string; id: number } | null;
  ult: { unit: string; skill: string; side: Side; id: number } | null;
  decision: string | null;
}
export interface ResultUi { rewards: BattleRewards; ctx: BattleContext }
export interface QuestCompleteUi { questId: string; result: QuestRewardResult }

const NPC_SERVICE: Partial<Record<string, PanelId>> = {
  summon: 'album', academy: 'skills', forge: 'forge', shop: 'shop', storage: 'storage', stable: 'mount', farm: 'farm', guild: 'guild', fashion: 'fashion', arena: 'arena', teleport: 'map',
};
export const SERVICE_LABEL: Partial<Record<PanelId, string>> = {
  album: 'Album & Triệu Hồi', skills: 'Học viện Kỹ năng', forge: 'Lò Rèn', shop: 'Cửa Hàng', storage: 'Kho Đồ', mount: 'Chuồng Thú Cưỡi', farm: 'Nông Trại Pet', guild: 'Bang Hội', fashion: 'Tiệm Thời Trang', arena: 'Đấu Trường', map: 'Bản Đồ Thế Giới',
};

const ACH_NAME = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)?.name ?? id;
const MUSIC: Record<string, MusicTheme> = { city: 'city', plains: 'plains', forest: 'forest', valley: 'valley' };

export class GameSession {
  manager: SaveManager;
  save: SaveData | null = null;
  slots: (SlotMeta | null)[] = [];
  rng = new Rng();
  engine: Engine | null = null;
  world: WorldView | null = null;
  battleView: BattleView | null = null;
  preview: PreviewView | null = null;
  stage: HTMLElement | null = null;
  canvas: HTMLCanvasElement | null = null;

  ui = {
    screen: 'boot' as Screen,
    loading: null as null | { progress: number; label: string; title?: string; desc?: string },
    panel: null as PanelId | null,
    panelArg: null as unknown,
    dialog: null as null | { npcId: string },
    toasts: [] as Toast[],
    battle: null as BattleUi | null,
    result: null as ResultUi | null,
    questDone: null as QuestCompleteUi | null,
    interact: null as string | null,
    error: null as string | null,
    webglError: null as WebGLErrorUi | null,
    storageWarning: null as string | null,
  };

  private version = 0;
  private listeners = new Set<() => void>();
  private nextId = 1;
  private saveTimer = 0;
  private lastTick = Date.now();
  private battleGroup: string | undefined;
  private starting = false;
  private notified = new Set<string>();
  private autoQuest: string | null = null;
  private pendingTravel: string | null = null;
  private attached = false;

  constructor(memoryOnly = false) {
    const factory = memoryOnly ? null : idbFactory();
    const warn = 'Trình duyệt không cho lưu dữ liệu ở đây (không có IndexedDB) — tiến trình chỉ giữ trong phiên này và mất khi tải lại trang. Hãy dùng Cài đặt → Xuất JSON để sao lưu, rồi Nhập/Dán JSON để chơi tiếp.';
    if (!factory) {
      this.manager = new SaveManager(new MemoryBackend());
      this.ui.storageWarning = warn;
    } else {
      this.manager = new SaveManager(new ProbedBackend(new IdbBackend(factory), (e) => {
        console.warn('[save] IndexedDB không dùng được, chuyển sang bộ nhớ tạm', e);
        this.ui.storageWarning = warn;
        this.bump();
      }));
    }
  }

  // ------------------------------------------------------------------ Kho trạng thái cho React
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getVersion = () => this.version;
  bump() {
    this.version++;
    this.listeners.forEach((l) => l());
  }

  toast(text: string, kind: Toast['kind'] = 'info', ms = 3200) {
    const t = { id: this.nextId++, text, kind };
    this.ui.toasts = [...this.ui.toasts.slice(-4), t];
    if (kind === 'bad') audio.sfx('error');
    this.bump();
    setTimeout(() => {
      this.ui.toasts = this.ui.toasts.filter((x) => x.id !== t.id);
      this.bump();
    }, ms);
  }

  /** Chạy hành động trả lỗi dạng chuỗi; tự báo lỗi, lưu và cập nhật UI. */
  act(fn: () => string | null | void, okMsg?: string, sfx = 'click'): boolean {
    const err = fn();
    if (typeof err === 'string') { this.toast(err, 'bad'); return false; }
    if (okMsg) this.toast(okMsg, 'good');
    audio.sfx(sfx);
    this.afterChange();
    return true;
  }

  afterChange() {
    if (this.save) {
      const ach = checkAchievements(this.save);
      for (const id of ach) this.toast(`Thành tựu: ${ACH_NAME(id)}`, 'good');
      // Nhiệm vụ vừa đủ điều kiện trả (mục tiêu dạng trạng thái: cấp, trang bị, thu thập…)
      const ready = this.save.quests.active.filter((a) => { const q = DB.quests.find(a.id); return q && questState(this.save!, q) === 'ready'; }).map((a) => a.id);
      for (const id of [...this.announced]) if (!ready.includes(id)) this.announced.delete(id);
      this.questReadyToasts(ready);
    }
    this.refreshWorld();
    this.scheduleSave();
    this.bump();
  }

  // ------------------------------------------------------------------ Khởi động
  attach(stage: HTMLElement, canvas: HTMLCanvasElement) {
    if (this.attached) return;
    this.attached = true;
    this.stage = stage;
    this.canvas = canvas;
    try {
      const engine = new Engine(canvas);
      engine.onContextLost = (detail) => {
        this.ui.webglError = {
          title: 'Đồ họa 3D tạm thời bị gián đoạn',
          message: 'Trình duyệt đã tạm giải phóng ngữ cảnh WebGL (thường do thiếu bộ nhớ GPU hoặc vừa chuyển ứng dụng). Bạn có thể chờ tự khôi phục hoặc tải lại trang.',
          detail,
          recoverable: true,
        };
        this.bump();
      };
      engine.onContextRestored = () => {
        if (this.ui.webglError?.recoverable) {
          this.ui.webglError = null;
          this.bump();
        }
      };
      this.engine = engine;
      this.engine.start();
    } catch (e) {
      console.error('[webgl] Không khởi tạo được WebGLRenderer:', e);
      const isWebgl = e instanceof WebGLUnavailableError;
      this.ui.webglError = {
        title: 'Không thể khởi tạo đồ họa 3D (WebGL)',
        message: isWebgl
          ? e.message
          : 'Trình duyệt hiện tại không thể bật đồ họa 3D (WebGL) cần thiết để chạy Tàn Lửa Long Vực.',
        detail: isWebgl ? e.detail : (e instanceof Error ? e.message : String(e)),
        recoverable: false,
      };
      this.bump();
      return;
    }
    window.setInterval(() => this.tick(), 1000);
    const flush = () => { if (this.save) void this.saveNow(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    window.addEventListener('pagehide', flush);
  }

  async boot() {
    try {
      this.slots = await this.manager.list();
    } catch (e) {
      this.manager = new SaveManager(new MemoryBackend());
      this.slots = await this.manager.list();
      this.ui.storageWarning = `Không mở được IndexedDB (${(e as Error).message}) — đang lưu tạm trong bộ nhớ. Hãy Xuất JSON để sao lưu.`;
    }
    this.ui.screen = 'title';
    audio.music('title');
    this.bump();
  }

  async refreshSlots() {
    this.slots = await this.manager.list();
    this.bump();
  }

  openCreate() {
    this.ui.screen = 'create';
    this.bump();
  }

  async createCharacter(o: Omit<NewGameOptions, 'now'>) {
    const save = newGame({ ...o, now: Date.now() });
    this.useSave(save);
    await this.saveNow();
    this.toast(`Chào mừng ${save.player.name} đến Thành Gió Bắc!`, 'good');
    await this.enterZone();
    // Gợi ý nhiệm vụ đầu tiên
    this.toast('Hãy nói chuyện với Đội Trưởng Aldric (dấu !) ở quảng trường.', 'quest', 6000);
  }

  async loadSlot(slot: number) {
    try {
      const s = await this.manager.load(slot);
      if (!s) { this.toast('Slot trống', 'bad'); return; }
      this.useSave(s);
      await this.enterZone();
    } catch (e) {
      this.toast(`Không tải được: ${(e as Error).message}`, 'bad', 6000);
    }
  }

  async deleteSlot(slot: number) {
    await this.manager.remove(slot);
    await this.refreshSlots();
    this.toast(`Đã xoá slot ${slot} (bản sao lưu vẫn được giữ — có thể khôi phục).`, 'info', 5000);
  }

  async restoreSlot(slot: number) {
    const b = await this.manager.restoreBackup(slot);
    if (!b) { this.toast('Không có bản sao lưu', 'bad'); return; }
    b.slot = slot;
    await this.manager.save(b);
    await this.refreshSlots();
    this.toast('Đã khôi phục bản sao lưu', 'good');
  }

  private useSave(s: SaveData) {
    this.save = s;
    this.rng = new Rng(s.rngSeed ^ (Date.now() & 0xffff));
    resetDailyIfNeeded(s);
    this.applySettings(s.settings);
    this.notified.clear();
    this.announced = new Set(s.quests.active.filter((a) => { const q = DB.quests.find(a.id); return q && questState(s, q) === 'ready'; }).map((a) => a.id));
  }

  async saveNow() {
    if (!this.save) return;
    clearTimeout(this.saveTimer);
    this.save.rngSeed = this.rng.state;
    try {
      await this.manager.save(this.save);
    } catch (e) {
      this.ui.storageWarning = `Lưu thất bại: ${(e as Error).message}. Hãy Xuất JSON để sao lưu.`;
      this.bump();
    }
  }

  scheduleSave(ms = 1200) {
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => void this.saveNow(), ms);
  }

  async toTitle() {
    await this.saveNow();
    this.disposeViews();
    this.save = null;
    this.ui = { ...this.ui, screen: 'title', panel: null, dialog: null, battle: null, result: null, questDone: null, loading: null };
    await this.refreshSlots();
    audio.music('title');
  }

  private disposeViews() {
    if (this.battleView) { this.battleView.dispose(); this.battleView = null; }
    this.engine?.setView(null);
    this.world = null;
    this.preview = null;
  }

  // ------------------------------------------------------------------ Xem trước (tạo nhân vật)
  async showPreview(look: HeroLook) {
    if (!this.engine || !this.canvas) return;
    if (!this.preview) {
      const { PreviewView } = await import('../rendering/preview-view');
      this.preview = new PreviewView(this.canvas);
      this.engine.setView(this.preview);
    }
    await this.preview.setHero(look);
  }

  closePreview() {
    if (this.preview && this.engine?.current === this.preview) this.engine.setView(null);
    this.preview = null;
  }

  // ------------------------------------------------------------------ Thế giới
  async enterZone() {
    if (!this.engine || !this.stage || !this.canvas) {
      if (!this.ui.webglError) {
        this.ui.webglError = {
          title: 'Không thể khởi tạo đồ họa 3D (WebGL)',
          message: 'Trình duyệt hiện tại không có ngữ cảnh WebGL để tải thế giới 3D.',
          recoverable: false,
        };
      }
      this.bump();
      return;
    }
    const save = this.save!;
    const z = DB.zones.get(save.world.zoneId);
    this.ui.loading = { progress: 0, label: 'Đang tải…', title: z.name, desc: z.desc };
    this.ui.panel = null;
    this.ui.dialog = null;
    this.ui.screen = 'world';
    this.bump();
    this.preview = null;
    this.engine!.setView(null);
    this.world = null;
    const { WorldView } = await import('../rendering/world-view');
    const view = new WorldView(this.stage!, this.canvas!, z, {
      onNpc: (id) => this.onNpc(id),
      onMonster: (g, e) => void this.onMonster(g, e),
      onBoss: () => void this.onBoss(),
      onGate: (g) => this.onGate(g),
      onStep: () => audio.sfx('step'),
      onPosition: (x, zz) => { if (this.save) this.save.world.pos = [x, zz]; },
      onLoadProgress: (p, label) => { if (this.ui.loading) { this.ui.loading = { ...this.ui.loading, progress: p, label }; this.bump(); } },
    });
    try {
      await view.load(heroAppearance(save) as HeroLook, save.world.pos, save.settings.graphics);
      if (save.mounts.mounted && save.mounts.active) await view.setMount(save.mounts.active);
    } catch (e) {
      console.error(e);
      this.ui.loading = null;
      this.ui.error = `Không tải được khu vực: ${(e as Error).message}`;
      this.bump();
      return;
    }
    view.cam.sensitivity = save.settings.cameraSens;
    this.world = view;
    this.engine!.setView(view);
    view.setActive(true);
    view.setGrace(3);
    this.ui.loading = null;
    audio.music(MUSIC[z.music] ?? 'plains');
    const ready = onQuestEvent(save, { type: 'enterZone', target: z.id });
    this.questReadyToasts(ready);
    this.refreshWorld();
    this.scheduleSave(300);
    this.bump();
    if (this.autoQuest) { const q = this.autoQuest; setTimeout(() => this.autoPath(q), 400); }
  }

  /** Cập nhật dấu nhiệm vụ trên NPC và trạng thái boss. */
  refreshWorld() {
    const save = this.save, w = this.world;
    if (!save || !w) return;
    const marks: Record<string, '!' | '?' | '…' | null> = {};
    for (const npc of DB.npcs.all()) {
      if (npc.zone !== w.zone.id) continue;
      const list = npcQuests(save, npc.id);
      marks[npc.id] = list.some((x) => x.st === 'ready' && x.q.turnIn === npc.id) ? '?' : list.some((x) => x.st === 'available') ? '!' : list.some((x) => x.st === 'active' && x.q.turnIn === npc.id) ? '…' : null;
    }
    // Mục tiêu "nói chuyện" cũng hiện dấu
    for (const a of save.quests.active) {
      const q = DB.quests.find(a.id);
      q?.objectives.forEach((o, i) => { if (o.type === 'talk' && o.target && (a.progress[i] ?? 0) < o.count && marks[o.target] == null && DB.npcs.find(o.target)?.zone === w.zone.id) marks[o.target] = '?'; });
    }
    w.setQuestMarks(marks);
    if (w.zone.boss) {
      const err = bossReady(save, w.zone.id);
      w.setBossState(err === null, err ?? '');
    }
  }

  private tick() {
    const now = Date.now();
    const save = this.save;
    if (!save) return;
    const dt = Math.min(5, (now - this.lastTick) / 1000);
    this.lastTick = now;
    if (!document.hidden) save.playTimeSec += dt;
    // Thông báo triệu hồi / huấn luyện xong
    for (const [sid, e] of Object.entries(save.album)) {
      if (e.summoning && now >= e.summoning.endsAt && !this.notified.has('sum:' + sid + e.summoning.endsAt)) {
        this.notified.add('sum:' + sid + e.summoning.endsAt);
        this.toast(`${DB.species.get(sid).name} đã sẵn sàng — nhận tại Album`, 'good', 5000);
      }
    }
    for (const p of save.pets) if (p.training && now >= p.training.endsAt && !this.notified.has('tr:' + p.uid + p.training.endsAt)) {
      this.notified.add('tr:' + p.uid + p.training.endsAt);
      this.toast(`${DB.species.get(p.speciesId).name} đã huấn luyện xong — nhận tại Nông Trại`, 'good', 5000);
    }
    if (this.world && this.ui.screen === 'world') {
      if (this.world.zone.boss) this.refreshWorld();
      const label = this.world.nearestInteractLabel();
      if (label !== this.ui.interact) { this.ui.interact = label; }
    }
    if (Math.floor(now / 1000) % 30 === 0) this.scheduleSave(10);
    this.bump();
  }

  private onNpc(id: string) {
    const save = this.save!;
    this.world?.stopPath();
    const ready = talkTo(save, id);
    this.questReadyToasts(ready);
    const npc = DB.npcs.get(id);
    // Người giữ cổng: nhận nhiệm vụ trước, mở bản đồ nếu không có hội thoại nhiệm vụ.
    this.ui.dialog = { npcId: id };
    void npc;
    audio.sfx('open');
    this.refreshWorld();
    this.scheduleSave();
    this.bump();
  }

  closeDialog() {
    this.ui.dialog = null;
    audio.sfx('close');
    this.bump();
  }

  openService(npcId: string) {
    const npc = DB.npcs.get(npcId);
    const p = NPC_SERVICE[npc.role];
    this.ui.dialog = null;
    if (p) this.openPanel(p, npc.role === 'summon' ? { tab: 'summon' } : null);
    this.bump();
  }

  npcService(npcId: string): PanelId | null {
    return NPC_SERVICE[DB.npcs.get(npcId).role] ?? null;
  }

  openPanel(p: PanelId | null, arg: unknown = null) {
    if (this.ui.panel === p && arg == null) p = null;
    this.ui.panel = p;
    this.ui.panelArg = arg;
    if (this.world) this.world.paused = !!p && this.ui.screen === 'world' ? false : this.world.paused;
    audio.sfx(p ? 'open' : 'close');
    this.bump();
  }

  private onGate(id: string) {
    if (id === 'arena') { this.openPanel('arena'); return; }
    if (id === 'gate_city') { void this.travelTo(CITY_ZONE); return; }
    if (this.pendingTravel) {
      const z = this.pendingTravel;
      this.pendingTravel = null;
      if (zoneAccess(this.save!, z).ok) { void this.travelTo(z); return; }
    }
    this.openPanel('map');
  }

  async travelTo(zoneId: string) {
    const save = this.save!;
    if (this.ui.screen !== 'world' || this.ui.loading) return;
    if (zoneId === save.world.zoneId) { this.toast('Bạn đang ở khu vực này'); return; }
    const err = travel(save, zoneId);
    if (err) { this.toast(err, 'bad', 4500); return; }
    audio.sfx('teleport');
    await this.saveNow();
    await this.enterZone();
  }

  private async onMonster(groupId: string, encounterId: string) {
    const save = this.save!;
    const z = DB.zones.get(save.world.zoneId);
    const ctx: BattleContext = { kind: 'wild', zoneId: z.id, encounterId, enemies: rollEncounterGroup(z, encounterId, this.rng) };
    await this.startBattle(ctx, groupId);
  }

  private async onBoss() {
    const save = this.save!;
    const z = DB.zones.get(save.world.zoneId);
    const err = bossReady(save, z.id);
    if (err) { this.toast(err, 'bad', 4000); return; }
    await this.startBattle({ kind: 'boss', zoneId: z.id, speciesId: z.boss!.species, enemies: bossGroup(z) });
  }

  // ------------------------------------------------------------------ Chiến đấu
  async startBattle(ctx: BattleContext, groupId?: string) {
    const save = this.save!;
    if (this.ui.battle || this.starting || !this.world) return;
    const err = canStartBattle(save.world.zoneId, ctx.kind);
    if (err) { this.toast(err, 'bad', 4000); return; }
    this.starting = true;
    try {
      this.ui.panel = null;
      this.ui.dialog = null;
      this.world.setActive(false);
      const battle = new Battle(buildBattleSetup(save, ctx, this.rng.int(1, 2 ** 30)));
      const sz = ctx.speciesId ? DB.species.find(ctx.speciesId)?.zone : undefined;
      const ground = ctx.kind === 'arena' ? 'arena' : (ctx.kind === 'challenge' && sz ? DB.zones.find(sz)?.battleGround : undefined) ?? DB.zones.get(ctx.zoneId).battleGround;
      const { BattleView } = await import('../rendering/battle-view');
      this.ui.loading = { progress: 0.5, label: 'Chuẩn bị trận đấu…' };
      this.bump();
      const bv = new BattleView(this.stage!, this.canvas!, battle, {
        onLog: (text, cls) => this.pushLog(text, cls),
        onBanner: (text, cls) => { if (this.ui.battle) { this.ui.battle = { ...this.ui.battle, banner: { text, cls, id: this.nextId++ } }; this.bump(); } },
        onUltimate: (unit, skill, side) => { if (this.ui.battle) { this.ui.battle = { ...this.ui.battle, ult: { unit, skill, side, id: this.nextId++ } }; this.bump(); } },
        onNeedDecision: (uid) => { if (this.ui.battle) { this.ui.battle = { ...this.ui.battle, decision: uid }; this.bump(); } },
        onEnd: () => this.finishBattle(),
        onUnitsChanged: () => this.bump(),
        onSfx: (n) => audio.sfx(n),
      }, ground);
      await bv.load(heroAppearance(save) as HeroLook);
      bv.speed = save.settings.battleSpeed;
      bv.auto = save.settings.autoBattle;
      bv.cam.sensitivity = save.settings.cameraSens;
      this.battleView = bv;
      this.battleGroup = groupId;
      this.engine!.swapView(bv);
      this.ui.loading = null;
      this.ui.screen = 'battle';
      this.ui.battle = { ctx, log: [], banner: null, ult: null, decision: null };
      audio.music(ctx.kind === 'boss' ? 'boss' : 'battle');
      this.bump();
    } catch (e) {
      console.error(e);
      this.ui.loading = null;
      this.world?.setActive(true);
      this.toast(`Không thể bắt đầu trận: ${(e as Error).message}`, 'bad');
    } finally {
      this.starting = false;
    }
  }

  private pushLog(text: string, cls?: string) {
    const b = this.ui.battle;
    if (!b) return;
    const log = [...b.log, { text, cls, id: this.nextId++ }];
    this.ui.battle = { ...b, log: log.length > 80 ? log.slice(-80) : log };
    this.bump();
  }

  setBattleSpeed(s: 1 | 2 | 4) {
    if (!this.save) return;
    this.save.settings.battleSpeed = s;
    if (this.battleView) this.battleView.speed = s;
    audio.sfx('click');
    this.bump();
  }

  toggleAuto() {
    if (!this.save) return;
    this.save.settings.autoBattle = !this.save.settings.autoBattle;
    if (this.battleView) this.battleView.auto = this.save.settings.autoBattle;
    if (this.save.settings.autoBattle && this.ui.battle) this.ui.battle = { ...this.ui.battle, decision: null };
    audio.sfx('click');
    this.bump();
  }

  chooseManual(skillId: string, targetUid?: string) {
    if (!this.battleView || !this.ui.battle) return;
    this.battleView.pendingManual = { skillId, targetUid };
    this.ui.battle = { ...this.ui.battle, decision: null };
    audio.sfx('click');
    this.bump();
  }

  skipBattle() {
    this.battleView?.skipToEnd();
  }

  private finishBattle() {
    const save = this.save!, b = this.ui.battle, bv = this.battleView;
    if (!b || !bv || this.ui.result) return;
    const rewards = applyBattleResult(save, bv.battle, b.ctx, this.rng, Date.now());
    this.ui.result = { rewards, ctx: b.ctx };
    audio.sfx(rewards.win ? 'victory' : 'defeat');
    audio.music(rewards.win ? 'victory' : 'none');
    if (rewards.levelsGained) setTimeout(() => audio.sfx('levelup'), 900);
    void this.saveNow();
    this.bump();
  }

  closeResult() {
    const r = this.ui.result;
    if (!r) return;
    this.battleView?.dispose();
    this.battleView = null;
    this.ui.result = null;
    this.ui.battle = null;
    this.ui.screen = 'world';
    if (this.world) {
      this.engine!.swapView(this.world);
      this.world.setActive(true);
      if (r.rewards.win && this.battleGroup) this.world.defeatGroup(this.battleGroup, Date.now());
      this.world.setGrace(r.rewards.win ? 2.5 : 5);
      audio.music(MUSIC[this.world.zone.music] ?? 'plains');
    }
    this.battleGroup = undefined;
    this.questReadyToasts(r.rewards.questsReady);
    for (const a of r.rewards.achievements) this.toast(`Thành tựu: ${ACH_NAME(a)}`, 'good');
    for (const s of r.rewards.albumUnlocked) this.toast(`Album: mở khóa ${DB.species.get(s).name}`, 'good');
    if (r.rewards.challengeWon) this.toast(`Đã mở quyền triệu hồi ${DB.species.get(r.rewards.challengeWon).name}! Vào Album để triệu hồi.`, 'quest', 6000);
    if (!r.rewards.win) this.toast('Thất bại… Hãy nâng cấp trang bị, kỹ năng, pet hoặc đổi đội hình rồi thử lại.', 'info', 6000);
    this.afterChange();
  }

  // ------------------------------------------------------------------ Nhiệm vụ
  private announced = new Set<string>();
  private questReadyToasts(ids: string[]) {
    for (const id of ids) {
      if (this.announced.has(id)) continue;
      this.announced.add(id);
      const q = DB.quests.get(id);
      this.toast(`Hoàn thành mục tiêu: ${q.name} — trả cho ${DB.npcs.get(q.turnIn).name}`, 'quest', 5000);
      audio.sfx('quest');
    }
  }

  acceptQuest(id: string) {
    const save = this.save!;
    const err = accept(save, id);
    if (err) { this.toast(err, 'bad'); return; }
    save.trackedQuest = id;
    this.toast(`Nhận nhiệm vụ: ${DB.quests.get(id).name}`, 'quest');
    audio.sfx('quest');
    this.afterChange();
  }

  abandonQuest(id: string) {
    abandon(this.save!, id);
    this.afterChange();
  }

  turnInQuest(id: string) {
    const save = this.save!;
    const r = turnIn(save, id, this.rng);
    if (typeof r === 'string') { this.toast(r, 'bad'); return; }
    this.ui.questDone = { questId: id, result: r };
    this.ui.dialog = null;
    if (save.trackedQuest === id) save.trackedQuest = undefined;
    audio.sfx(r.levelsGained ? 'levelup' : 'quest');
    // Mở khu vực mới / long ấn / thú cưỡi
    for (const u of r.unlocks) {
      if (u.startsWith('zone:')) this.toast(`Mở khu vực: ${DB.zones.get(u.slice(5)).name}`, 'good', 5000);
      if (u.startsWith('emblem_')) this.toast(`Nhận Long Ấn: ${DB.emblems.get(u).name}`, 'good', 5000);
      if (u.startsWith('mount:')) this.toast(`Nhận thú cưỡi: ${DB.mounts.get(u.slice(6)).name}`, 'good', 5000);
    }
    // Tự theo dõi nhiệm vụ chính tiếp theo nếu có
    const next = DB.quests.all().find((q) => q.type === 'main' && q.prereq.includes(id));
    if (next && questState(save, next) !== 'locked') this.toast(`Nhiệm vụ mới: ${next.name} — gặp ${DB.npcs.get(next.giver).name}`, 'quest', 6000);
    this.afterChange();
  }

  closeQuestDone() {
    this.ui.questDone = null;
    this.bump();
  }

  trackQuest(id: string | undefined) {
    this.save!.trackedQuest = id;
    this.bump();
  }

  /** Tự tìm đường tới mục tiêu nhiệm vụ (kể cả qua cổng dịch chuyển). */
  autoPath(questId: string) {
    const save = this.save!, w = this.world;
    if (!w || this.ui.screen !== 'world') return;
    this.autoQuest = null;
    const q = DB.quests.find(questId);
    if (!q) return;
    let nav = questNavTarget(save, questId);
    if (!nav && questState(save, q) === 'available') { const npc = DB.npcs.get(q.giver); nav = { zoneId: npc.zone, pos: npc.pos, label: npc.name }; }
    if (!nav) { this.toast('Mục tiêu này không cần di chuyển (mở bảng tương ứng)', 'info'); return; }
    if (nav.zoneId !== w.zone.id) {
      const acc = zoneAccess(save, nav.zoneId);
      if (!acc.ok) { this.toast(acc.reason, 'bad'); return; }
      this.autoQuest = questId;
      if (w.zone.id === CITY_ZONE) { this.pendingTravel = nav.zoneId; w.goToInteract('gate', 'gate_world'); }
      else if (nav.zoneId === CITY_ZONE) w.goToInteract('gate', 'gate_city');
      else { this.pendingTravel = null; void this.travelTo(nav.zoneId); }
      this.toast(`Tự tìm đường: ${DB.zones.get(nav.zoneId).name}`, 'info');
      return;
    }
    const npc = DB.npcs.all().find((n) => n.zone === nav!.zoneId && n.pos[0] === nav!.pos[0] && n.pos[1] === nav!.pos[1]);
    if (npc) w.goToNpc(npc.id);
    else if (w.zone.boss && nav.pos[0] === w.zone.boss.pos[0] && nav.pos[1] === w.zone.boss.pos[1]) w.goToInteract('boss');
    else w.goTo(nav.pos[0], nav.pos[1]);
    this.toast(`Tự tìm đường: ${nav.label}`, 'info', 2000);
  }

  // ------------------------------------------------------------------ Nhân vật / trang bị
  equip(uid: string) {
    const save = this.save!;
    const prevLook = JSON.stringify(heroAppearance(save));
    if (!this.act(() => equipItem(save, uid), undefined, 'anvil')) return;
    if (JSON.stringify(heroAppearance(save)) !== prevLook) void this.world?.setHeroLook(heroAppearance(save) as HeroLook);
  }

  unequip(slot: EquipSlot | 'costume') {
    const save = this.save!;
    unequip(save, slot);
    if (slot === 'costume') void this.world?.setHeroLook(heroAppearance(save) as HeroLook);
    this.afterChange();
  }

  toggleCostume() {
    const save = this.save!;
    A.toggleCostume(save);
    void this.world?.setHeroLook(heroAppearance(save) as HeroLook);
    this.afterChange();
  }

  upgradeSkill(id: string) {
    const save = this.save!;
    this.act(() => {
      const e = upgradeSkill(save, id);
      if (!e) this.questReadyToasts(onQuestEvent(save, { type: 'skillUp' }));
      return e;
    }, 'Nâng cấp kỹ năng thành công', 'levelup');
  }

  // ------------------------------------------------------------------ Đội hình / pet / album / long ấn
  setFormation(id: string, slots: (string | null)[]) {
    const save = this.save!;
    const errs = setFormation(save, id, slots);
    if (errs.length) { this.toast(errs[0], 'bad'); return false; }
    this.questReadyToasts(onQuestEvent(save, { type: 'formation' }));
    audio.sfx('click');
    this.afterChange();
    return true;
  }

  autoFormation(id: string) {
    const save = this.save!;
    const pets = save.pets.filter((p) => !p.training).map((p) => p.uid);
    return this.setFormation(id, autoArrange(save, id, pets, (u) => tankScore(save, u)));
  }

  challenge(speciesId: string) {
    const save = this.save!;
    const err = canChallenge(save, speciesId);
    if (err) { this.toast(err, 'bad'); return; }
    void this.startBattle({ kind: 'challenge', zoneId: save.world.zoneId, speciesId, enemies: challengeGroup(speciesId) });
  }

  summon(speciesId: string) {
    const save = this.save!;
    this.act(() => startSummon(save, speciesId), `Bắt đầu triệu hồi ${DB.species.get(speciesId).name}`, 'summon');
  }

  claimPet(speciesId: string) {
    const save = this.save!;
    const pet = claimSummon(save, speciesId, this.rng);
    if (!pet) { this.toast('Chưa thể nhận', 'bad'); return; }
    this.toast(`Khế ước thành công: ${DB.species.get(speciesId).name}! Thêm vào Đội Hình để ra trận.`, 'good', 5000);
    audio.sfx('summon');
    this.afterChange();
  }

  albumStage(speciesId: string) {
    return albumStage(this.save!, speciesId);
  }

  activateEmblem(id: string | null) {
    const save = this.save!;
    this.act(() => {
      if (id === null) { save.emblems.active = null; return null; }
      const e = canActivate(save, id);
      if (!e) save.emblems.active = id;
      return e;
    });
  }

  upgradeEmblem(id: string) {
    this.act(() => upgradeEmblem(this.save!, id), 'Long Ấn được nâng cấp', 'levelup');
  }

  get activeEmblem() {
    return this.save ? activeEmblem(this.save) : null;
  }

  // ------------------------------------------------------------------ Thú cưỡi
  async toggleMount() {
    const save = this.save!;
    if (!save.mounts.active) { this.toast('Chưa có thú cưỡi — mua tại Chuồng Thú Cưỡi (Finn)', 'bad'); return; }
    save.mounts.mounted = !save.mounts.mounted;
    await this.world?.setMount(save.mounts.mounted ? save.mounts.active : null);
    audio.sfx(save.mounts.mounted ? 'summon' : 'click');
    this.afterChange();
  }

  async setActiveMount(id: string | null) {
    const save = this.save!;
    const err = A.setActiveMount(save, id);
    if (err) { this.toast(err, 'bad'); return; }
    if (save.mounts.mounted) await this.world?.setMount(id);
    this.afterChange();
  }

  // ------------------------------------------------------------------ Đấu trường
  startArena(tier: number) {
    const save = this.save!;
    const t = ARENA_TIERS[tier];
    if (!t) return;
    void this.startBattle({ kind: 'arena', zoneId: save.world.zoneId, arenaTier: tier, enemies: arenaOpponents(save, tier, this.rng) });
  }

  // ------------------------------------------------------------------ Cài đặt / sao lưu
  applySettings(s: Settings) {
    this.engine?.setQuality(s.graphics);
    audio.setVolumes(s.musicVol, s.sfxVol);
    if (this.world) this.world.cam.sensitivity = s.cameraSens;
    if (this.battleView) { this.battleView.cam.sensitivity = s.cameraSens; this.battleView.speed = s.battleSpeed; }
  }

  updateSettings(p: Partial<Settings>) {
    const save = this.save;
    if (!save) return;
    Object.assign(save.settings, p);
    this.applySettings(save.settings);
    this.scheduleSave();
    this.bump();
  }

  exportSave(): string | null {
    return this.save ? exportJson(this.save) : null;
  }

  async importSave(text: string, slot: number) {
    try {
      const s = importJson(text);
      s.slot = slot;
      await this.manager.save(s);
      await this.refreshSlots();
      this.toast(`Đã nhập bản lưu vào slot ${slot}: ${s.player.name} (Cấp ${s.player.level})`, 'good', 5000);
      return true;
    } catch (e) {
      this.toast(`Nhập thất bại: ${(e as Error).message}`, 'bad', 6000);
      return false;
    }
  }
}

export const session = new GameSession();
(globalThis as Record<string, unknown>).__session = session;
