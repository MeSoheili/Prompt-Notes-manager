import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EditorState, Item, Tab } from '@/types';
import { loadItems, saveItems } from '@/lib/storage';
import { makeSearchBlob, matchesQuery, normalizeFolderPath, parseTags } from '@/lib/utils';
import { COLOR_IDS, colorOf, LETTER_ICONS } from '@/lib/theme';

export function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const pendingSave = useRef<Item[] | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushSave = useCallback(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (pendingSave.current) {
      saveItems(pendingSave.current);
      pendingSave.current = null;
    }
  }, []);

  // Persist before the side panel closes/unloads, otherwise the last
  // change (e.g. a delete) is lost and old data reappears on next launch.
  useEffect(() => {
    const onHide = () => { flushSave(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('beforeunload', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('beforeunload', onHide);
      flushSave();
    };
  }, [flushSave]);

  useEffect(() => {
    loadItems().then((res) => {
      setItems(res);
      setLoading(false);
    });
  }, []);

  const persist = useCallback((next: Item[]) => {
    setItems(next);
    pendingSave.current = next;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      flushSave();
    }, 250);
  }, [flushSave]);

  return { items, setItems: persist, loading };
}

export function useFilteredItems(items: Item[], query: string, tab: Tab, activeTag: string | null) {
  return useMemo(() => {
    const blobs = new Map(items.map((it) => [it.id, makeSearchBlob(it)]));
    return items.filter((it) => {
      if (tab !== 'all' && it.kind !== tab) return false;
      if (activeTag && !it.tags.includes(activeTag)) return false;
      return matchesQuery(blobs.get(it.id) ?? '', query);
    }).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [items, query, tab, activeTag]);
}

export function useTagCounts(items: Item[]) {
  return useMemo(() => {
    const counts = new Map<string, number>();
    for (const it of items) for (const t of it.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [items]);
}

export function emptyEditor(kind: Item['kind']): EditorState {
  return {
    id: null,
    kind,
    title: '',
    content: '',
    category: '',
    subcategory: '',
    tags: '',
    color: COLOR_IDS[3],
    icon: 'N',
  };
}

export function editorFromItem(item: Item): EditorState {
  return {
    id: item.id,
    kind: item.kind,
    title: item.title,
    content: item.content,
    category: item.category,
    subcategory: item.subcategory ?? '',
    tags: item.tags.join(', '),
    color: item.color,
    icon: item.icon,
  };
}

export function buildItem(state: EditorState, existing?: Item): Item {
  const now = Date.now();
  const color = colorOf(state.color).id;
  const icon = LETTER_ICONS.includes(state.icon as (typeof LETTER_ICONS)[number]) ? state.icon : state.icon.charAt(0).toUpperCase() || 'N';
  return {
    id: state.id ?? crypto.randomUUID(),
    kind: state.kind,
    title: state.title.trim() || 'Untitled',
    content: state.content,
    category: state.category.trim(),
    subcategory: normalizeFolderPath(state.subcategory),
    tags: parseTags(state.tags),
    color,
    icon,
    pinned: existing?.pinned ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}
