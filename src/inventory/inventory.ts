import type { Rng } from '../core/rng';
import { DB } from '../data';
import { QUALITIES } from '../data/schema';
import { createItem } from '../equipment/equipment';
import type { ItemInstance } from '../persistence/schema';

export const INVENTORY_CAPACITY = 80;

export function countItem(inv: ItemInstance[], itemId: string): number {
  return inv.filter((i) => i.itemId === itemId).reduce((s, i) => s + i.qty, 0);
}

export function addItem(inv: ItemInstance[], itemId: string, qty = 1, rng?: Rng): ItemInstance[] {
  const def = DB.items.get(itemId);
  const added: ItemInstance[] = [];
  if (def.stackable) {
    const ex = inv.find((i) => i.itemId === itemId);
    if (ex) ex.qty += qty;
    else {
      const it = createItem(itemId, qty, rng);
      inv.push(it);
      added.push(it);
    }
    return added;
  }
  for (let i = 0; i < qty; i++) {
    const it = createItem(itemId, 1, rng);
    inv.push(it);
    added.push(it);
  }
  return added;
}

export function removeItem(inv: ItemInstance[], itemId: string, qty: number): boolean {
  if (countItem(inv, itemId) < qty) return false;
  let left = qty;
  for (const it of [...inv]) {
    if (it.itemId !== itemId || left <= 0) continue;
    const take = Math.min(it.qty, left);
    it.qty -= take;
    left -= take;
    if (it.qty <= 0) inv.splice(inv.indexOf(it), 1);
  }
  return true;
}

const TYPE_ORDER = ['equipment', 'costume', 'consumable', 'gem', 'sigil', 'material', 'quest'];

export function sortInventory(inv: ItemInstance[]): ItemInstance[] {
  return [...inv].sort((a, b) => {
    const da = DB.items.get(a.itemId), db = DB.items.get(b.itemId);
    return (
      TYPE_ORDER.indexOf(da.type) - TYPE_ORDER.indexOf(db.type) ||
      QUALITIES.indexOf(db.quality) - QUALITIES.indexOf(da.quality) ||
      db.levelReq - da.levelReq ||
      da.name.localeCompare(db.name, 'vi')
    );
  });
}
