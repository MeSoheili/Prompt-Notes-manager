import type { Item } from '@/types';
import { createStarterItems } from '@/data/starters';

interface StorageArea {
  get(keys?: unknown): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

interface ChromeLike {
  storage?: { sync?: StorageArea; local?: StorageArea };
}

function chromeApi(): ChromeLike | null {
  const c = (globalThis as { chrome?: unknown }).chrome;
  if (!c || typeof c !== 'object') return null;
  return c as ChromeLike;
}

const LOG_PREFIX = '[Prompts & Notes]';
function log(...args: unknown[]) {
  console.info(LOG_PREFIX, ...args);
}
function logError(context: string, error: unknown) {
  console.error(LOG_PREFIX, context, error);
}

function chromeArea(name: 'sync' | 'local'): StorageArea | null {
  return chromeApi()?.storage?.[name] ?? null;
}

const browserArea: StorageArea = {
  async get(keys) {
    const defaults = typeof keys === 'object' && keys !== null ? keys as Record<string, unknown> : {};
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(defaults)) {
      try {
        const raw = window.localStorage.getItem(key);
        result[key] = raw === null ? defaults[key] : JSON.parse(raw);
      } catch {
        result[key] = defaults[key];
      }
    }
    return result;
  },
  async set(items) {
    for (const [key, value] of Object.entries(items)) window.localStorage.setItem(key, JSON.stringify(value));
  },
  async remove(keys) {
    for (const key of Array.isArray(keys) ? keys : [keys]) window.localStorage.removeItem(key);
  },
};

export const SNAPSHOT_KEY = 'pnm.items.v1';
export const STARTER_SEEDED_KEY = 'pnm.starter-seeded.v1';

async function canUse(area: StorageArea | null, label: string): Promise<boolean> {
  if (!area) {
    log(`canUse(${label}): area unavailable`);
    return false;
  }
  try {
    await area.get({ __pnm_probe: null });
    log(`canUse(${label}): OK`);
    return true;
  } catch (error) {
    logError(`canUse(${label}): probe failed`, error);
    return false;
  }
}

async function getApi(): Promise<{ area: StorageArea; mode: StorageMode }> {
  const sync = chromeArea('sync');
  if (await canUse(sync, 'sync')) return { area: sync as StorageArea, mode: 'sync' };
  const local = chromeArea('local');
  if (local) {
    log('getApi: using chrome.storage.local');
    return { area: local, mode: 'local' };
  }
  log('getApi: using window.localStorage fallback (no chrome.storage available)');
  return { area: browserArea, mode: 'local' };
}

export type StorageMode = 'sync' | 'local';

export async function getStorageMode(): Promise<StorageMode> {
  return (await getApi()).mode;
}

export async function loadItems(): Promise<Item[]> {
  try {
    const { area, mode } = await getApi();
    const res = await area.get({ [SNAPSHOT_KEY]: [], [STARTER_SEEDED_KEY]: false });
    const raw = res[SNAPSHOT_KEY];
    const saved = Array.isArray(raw) ? raw as Item[] : [];
    log(`loadItems(mode=${mode}): found ${saved.length} saved item(s), seededFlag=${res[STARTER_SEEDED_KEY]}`);
    if (saved.length > 0) {
      if (res[STARTER_SEEDED_KEY] !== true) await area.set({ [STARTER_SEEDED_KEY]: true });
      return saved;
    }
    if (res[STARTER_SEEDED_KEY] === true) return [];
    const starters = createStarterItems();
    log(`loadItems(mode=${mode}): first run — seeding ${starters.length} starter item(s)`);
    await area.set({ [SNAPSHOT_KEY]: starters, [STARTER_SEEDED_KEY]: true });
    return starters;
  } catch (error) {
    logError('loadItems: failed, returning starters', error);
    return createStarterItems();
  }
}

export async function saveItems(items: Item[]): Promise<void> {
  try {
    const { area, mode } = await getApi();
    await area.set({ [SNAPSHOT_KEY]: items, [STARTER_SEEDED_KEY]: true });
    log(`saveItems(mode=${mode}): saved ${items.length} item(s)`);
  } catch (error) {
    logError(`saveItems: failed (${items.length} item(s))`, error);
    if (error instanceof Error && /quota/i.test(error.message)) {
      console.error(LOG_PREFIX, 'saveItems: chrome.storage.sync per-item quota (8KB) or total quota exceeded — consider removing large items or falling back to local storage.');
    }
  }
}

export async function enableSync(): Promise<boolean> {
  const sync = chromeArea('sync');
  log('enableSync: requested');
  if (!(await canUse(sync, 'sync')) || !sync) {
    logError('enableSync: chrome.storage.sync is unavailable. Check that the extension has the "storage" permission and Chrome Sync is signed in.', null);
    return false;
  }
  try {
    const local = chromeArea('local') ?? browserArea;
    const localRes = await local.get({ [SNAPSHOT_KEY]: [], [STARTER_SEEDED_KEY]: false });
    const syncRes = await sync.get({ [SNAPSHOT_KEY]: [], [STARTER_SEEDED_KEY]: false });
    const localItems = Array.isArray(localRes[SNAPSHOT_KEY]) ? localRes[SNAPSHOT_KEY] as Item[] : [];
    const syncItems = Array.isArray(syncRes[SNAPSHOT_KEY]) ? syncRes[SNAPSHOT_KEY] as Item[] : [];
    log(`enableSync: local has ${localItems.length} item(s), sync has ${syncItems.length} item(s)`);
    if (localItems.length > 0) {
      const merged = mergeItems(syncItems, localItems);
      log(`enableSync: writing ${merged.length} merged item(s) to chrome.storage.sync`);
      await sync.set({
        [SNAPSHOT_KEY]: merged,
        [STARTER_SEEDED_KEY]: true,
      });
      await local.remove([SNAPSHOT_KEY, STARTER_SEEDED_KEY]);
      log('enableSync: migrated local data to sync and cleared local copy');
    } else if (syncRes[STARTER_SEEDED_KEY] !== true) {
      await sync.set({ [STARTER_SEEDED_KEY]: true });
      log('enableSync: no local data — marked sync as seeded');
    }
    log('enableSync: success');
    return true;
  } catch (error) {
    logError('enableSync: failed while migrating data to chrome.storage.sync (per-item limit is 8KB — large libraries may exceed it)', error);
    return false;
  }
}

export function mergeItems(existing: Item[], incoming: Item[]): Item[] {
  const map = new Map<string, Item>();
  for (const item of existing) map.set(item.id, item);
  for (const item of incoming) {
    const current = map.get(item.id);
    if (!current || (item.updatedAt ?? 0) > (current.updatedAt ?? 0)) map.set(item.id, item);
  }
  return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
}
