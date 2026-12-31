import { useEffect, useState } from 'react';
import { Cloud, CloudOff, Download, Upload, Trash2, AlertTriangle, Check } from 'lucide-react';
import type { Item } from '@/types';
import { getStorageMode, enableSync } from '@/lib/storage';
import { downloadBackup, pickBackupFile, parseBackup, applyBackup, type ImportMode } from '@/lib/backup';
import { Modal } from './ui';

export function SettingsModal({ open, onClose, items, onImport }: {
  open: boolean;
  onClose: () => void;
  items: Item[];
  onImport: (next: Item[]) => void;
}) {
  const [mode, setMode] = useState<'sync' | 'local'>('local');
  const [syncState, setSyncState] = useState<'idle' | 'loading' | 'ok' | 'fail'>('idle');
  const [pendingFile, setPendingFile] = useState<{ text: string; name: string } | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [error, setError] = useState<string | null>(null);

  const refreshMode = () => getStorageMode().then(setMode);
  useEffect(() => {
    if (open) refreshMode();
  }, [open]);

  const tryEnableSync = async () => {
    setSyncState('loading');
    const ok = await enableSync();
    setSyncState(ok ? 'ok' : 'fail');
    refreshMode();
    setTimeout(() => setSyncState('idle'), 2500);
  };

  const chooseFile = async () => {
    setError(null);
    const file = await pickBackupFile();
    if (!file) return;
    try {
      const text = await file.text();
      parseBackup(text);
      setPendingFile({ text, name: file.name });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read the file.');
    }
  };

  const runImport = () => {
    if (!pendingFile) return;
    try {
      const { items: incoming } = parseBackup(pendingFile.text);
      onImport(applyBackup(items, incoming, importMode));
      setPendingFile(null);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.');
    }
  };

  return (
    <Modal open={open} onClose={onClose}>
      <div className="px-4 py-4 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Backup & Sync</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{items.length} item{items.length === 1 ? '' : 's'} saved</p>
        </div>

        <section className="rounded-xl ring-1 ring-slate-200 dark:ring-slate-700 p-3">
          <div className="flex items-center gap-2">
            {mode === 'sync' ? <Cloud className="h-4 w-4 text-emerald-500" /> : <CloudOff className="h-4 w-4 text-slate-400" />}
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {mode === 'sync' ? 'Google account sync is on' : 'Saved locally in this browser'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {mode === 'sync'
                  ? 'Your items follow your Chrome profile across devices.'
                  : 'Your items are safe locally. Chrome Sync becomes available when this is loaded as an extension with Chrome Sync enabled.'}
              </p>
            </div>
          </div>
          {mode === 'local' && (
            <button onClick={tryEnableSync} disabled={syncState === 'loading'}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-60 transition-colors">
              {syncState === 'ok' ? <Check className="h-3.5 w-3.5" /> : <Cloud className="h-3.5 w-3.5" />}
              {syncState === 'loading' ? 'Checking…' : syncState === 'ok' ? 'Sync enabled' : syncState === 'fail' ? 'Sync unavailable' : 'Connect Chrome sync'}
            </button>
          )}
        </section>

        <section className="grid grid-cols-2 gap-3">
          <button onClick={() => downloadBackup(items)}
            className="flex flex-col items-center gap-1.5 rounded-xl ring-1 ring-slate-200 dark:ring-slate-700 p-3 hover:ring-sky-400 hover:bg-sky-50/50 dark:hover:bg-sky-950/30 transition-all">
            <Download className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">Save backup</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 text-center">Download a .json file with all items</span>
          </button>
          <button onClick={chooseFile}
            className="flex flex-col items-center gap-1.5 rounded-xl ring-1 ring-slate-200 dark:ring-slate-700 p-3 hover:ring-sky-400 hover:bg-sky-50/50 dark:hover:bg-sky-950/30 transition-all">
            <Upload className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">Restore</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 text-center">Import a backup file</span>
          </button>
        </section>

        {error && (
          <p className="flex items-start gap-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {error}
          </p>
        )}

        {pendingFile && (
          <section className="rounded-xl ring-1 ring-sky-300 dark:ring-sky-700 bg-sky-50/60 dark:bg-sky-950/30 p-3 space-y-3">
            <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">{pendingFile.name}</p>
            <div className="space-y-2">
              <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="radio" name="import-mode" checked={importMode === 'merge'} onChange={() => setImportMode('merge')} className="mt-0.5 accent-sky-600" />
                <span><strong className="font-semibold">Merge</strong> — keep existing items and add new ones, skipping duplicates</span>
              </label>
              <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="radio" name="import-mode" checked={importMode === 'replace'} onChange={() => setImportMode('replace')} className="mt-0.5 accent-sky-600" />
                <span><strong className="font-semibold">Replace</strong> — clear all current data and restore only the backup <Trash2 className="inline h-3 w-3 text-rose-500" /></span>
              </label>
            </div>
            <div className="flex gap-2">
              <button onClick={runImport} className="flex-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 transition-colors">Start import</button>
              <button onClick={() => setPendingFile(null)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors">Cancel</button>
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}
