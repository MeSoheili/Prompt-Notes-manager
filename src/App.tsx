import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Settings, ClipboardCopy, Inbox, SearchX, Moon, Sun, Cloud, CloudOff } from 'lucide-react';
import { getStorageMode, type StorageMode } from '@/lib/storage';
import type { EditorState, Item, Tab } from '@/types';
import { useItems, useFilteredItems, useTagCounts, emptyEditor, editorFromItem, buildItem } from '@/hooks/useItems';
import { ItemCard } from '@/components/ItemCard';
import { EditorModal } from '@/components/EditorModal';
import { PreviewModal } from '@/components/PreviewModal';
import { SettingsModal } from '@/components/SettingsModal';
import { SearchInput, Toast } from '@/components/ui';
import { VariableModal } from '@/components/VariableModal';
import { extractVariables } from '@/lib/variables';
import { useTheme } from '@/hooks/useTheme';

const TABS: { id: Tab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'note', label: 'Notes' },
  { id: 'prompt', label: 'Prompts' },
];

export default function App() {
  const { items, setItems, loading } = useItems();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<EditorState | null>(null);
  const [previewItem, setPreviewItem] = useState<Item | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [variableItem, setVariableItem] = useState<Item | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode | null>(null);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    getStorageMode().then((mode) => {
      setStorageMode(mode);
      console.info(`[Prompts & Notes] Panel storage mode: ${mode}`);
    });
  }, []);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filtered = useFilteredItems(items, query, tab, activeTag);
  const tagCounts = useTagCounts(items);

  const categorySuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) if (it.category) set.add(it.category);
    return [...set].sort();
  }, [items]);

  const folderSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) {
      const parts = (it.subcategory ?? '').split('/').map((part) => part.trim()).filter(Boolean);
      for (let index = 0; index < parts.length; index += 1) set.add(parts.slice(0, index + 1).join(' / '));
    }
    return [...set].sort();
  }, [items]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1800);
  };

  const copyItem = async (item: Item) => {
    if (item.kind === 'prompt' && extractVariables(item.content).length > 0) {
      setVariableItem(item);
      return;
    }
    try {
      await navigator.clipboard.writeText(item.content);
      showToast(`Copied "${item.title}"`);
    } catch {
      showToast('Copy failed — select and copy manually');
    }
  };

  const saveEditor = () => {
    if (!editorState) return;
    const existing = editorState.id ? items.find((i) => i.id === editorState.id) : undefined;
    const item = buildItem(editorState, existing);
    setItems([item, ...items.filter((i) => i.id !== item.id)]);
    setEditorState(null);
    showToast(existing ? 'Saved' : 'Created');
  };

  const deleteItem = (item: Item) => {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    setItems(items.filter((i) => i.id !== item.id));
    showToast('Deleted');
  };

  const togglePin = (item: Item) => {
    setItems(items.map((current) => current.id === item.id ? { ...current, pinned: !current.pinned, updatedAt: Date.now() } : current));
    showToast(item.pinned ? 'Unpinned' : 'Pinned to top');
  };

  const replaceItems = (next: Item[]) => {
    setItems(next);
    showToast('Backup restored');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') { e.preventDefault(); setEditorState(emptyEditor('note')); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); document.querySelector<HTMLInputElement>('#search-input')?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex h-screen flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur px-4 pt-3 pb-2">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-bold tracking-tight flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-600 text-white text-xs font-black">P</span>
            Prompts & Notes
          </h1>
          <div className="flex items-center gap-1">
            <button onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button onClick={() => setShowSettings(true)} aria-label="Backup and sync settings" title="Backup and sync settings"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="mt-2" id="search-input-wrap">
          <SearchInput id="search-input" value={query} onChange={setQuery} placeholder="Search title, content, category, tags…" />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${tab === t.id ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}>
                {t.label}
                <span className="ml-1 text-[10px] text-slate-400">
                  {t.id === 'all' ? items.length : items.filter((i) => i.kind === t.id).length}
                </span>
              </button>
            ))}
          </div>
          <button onClick={() => setEditorState(emptyEditor(tab === 'prompt' ? 'prompt' : 'note'))}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-sky-500 active:scale-95 transition-all">
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>
        {tagCounts.length > 0 && (
          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin" aria-label="Tag filters">
            {activeTag && (
              <button onClick={() => setActiveTag(null)}
                className="shrink-0 rounded-full bg-slate-900 dark:bg-white px-2.5 py-0.5 text-[11px] font-medium text-white dark:text-slate-900">
                Clear ✕
              </button>
            )}
            {tagCounts.map(([tag, count]) => (
              <button key={tag} onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${activeTag === tag ? 'bg-sky-600 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'}`}>
                #{tag} <span className="opacity-60">{count}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1 overflow-y-auto px-3 py-3">
        {loading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center px-6">
            {items.length === 0 ? (
              <>
                <Inbox className="h-10 w-10 text-slate-300 dark:text-slate-700" />
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">No prompts or notes yet</p>
                <p className="text-xs text-slate-400">Click <strong>New</strong> to create your first one.</p>
              </>
            ) : (
              <>
                <SearchX className="h-10 w-10 text-slate-300 dark:text-slate-700" />
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Nothing matches your filters</p>
                <button onClick={() => { setQuery(''); setActiveTag(null); setTab('all'); }}
                  className="text-xs font-medium text-sky-600 hover:underline">Reset filters</button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((item) => (
              <ItemCard key={item.id} item={item}
                onEdit={() => setEditorState(editorFromItem(item))}
                onDelete={() => deleteItem(item)}
                onCopy={() => copyItem(item)}
                onPreview={() => setPreviewItem(item)}
                onTogglePin={() => togglePin(item)} />
            ))}
          </div>
        )}
      </main>

      <footer className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 px-4 py-1.5 flex items-center justify-between text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1"><ClipboardCopy className="h-3 w-3" /> One-click copy from list</span>
        {storageMode === 'sync' ? (
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400" title="Items are saved to Chrome Sync and follow your Google account">
            <Cloud className="h-3 w-3" /> Chrome Sync on
          </span>
        ) : storageMode === 'local' ? (
          <span className="inline-flex items-center gap-1" title="Items are saved only in this browser — connect Chrome Sync from Settings">
            <CloudOff className="h-3 w-3" /> Local only
          </span>
        ) : (
          <span>Ctrl+K search · Ctrl+N new</span>
        )}
      </footer>

      {editorState && (
        <EditorModal state={editorState} onChange={setEditorState} open onClose={() => setEditorState(null)} onSave={saveEditor} categorySuggestions={categorySuggestions} folderSuggestions={folderSuggestions} />
      )}
      <PreviewModal item={previewItem} open={!!previewItem} onClose={() => setPreviewItem(null)} onCopy={copyItem}
        onEdit={() => { const it = previewItem; setPreviewItem(null); if (it) setEditorState(editorFromItem(it)); }} />
      <VariableModal item={variableItem} open={!!variableItem} onClose={() => setVariableItem(null)} onCopied={() => showToast('Copied filled prompt')} />
      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} items={items} onImport={replaceItems} />
      <Toast message={toast} />
    </div>
  );
}
