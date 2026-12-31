import type { Item } from '@/types';
import { SNAPSHOT_KEY, mergeItems } from './storage';

export interface BackupFile {
  app: 'prompt-notes-manager';
  version: 1;
  exportedAt: string;
  [SNAPSHOT_KEY]: Item[];
}

export function buildBackup(items: Item[]): BackupFile {
  return { app: 'prompt-notes-manager', version: 1, exportedAt: new Date().toISOString(), [SNAPSHOT_KEY]: items };
}

export function downloadBackup(items: Item[]): void {
  const blob = new Blob([JSON.stringify(buildBackup(items), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `prompt-notes-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type ImportMode = 'merge' | 'replace';

export interface ParsedBackup {
  items: Item[];
}

export function parseBackup(text: string): ParsedBackup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Not a valid JSON file.');
  }
  const items = (data as Record<string, unknown>)?.[SNAPSHOT_KEY];
  if (!Array.isArray(items)) throw new Error('This file is not a Prompt & Notes Manager backup.');
  return { items: items as Item[] };
}

export function applyBackup(current: Item[], incoming: Item[], mode: ImportMode): Item[] {
  if (mode === 'replace') return [...incoming];
  return mergeItems(current, incoming);
}

export async function pickBackupFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}
