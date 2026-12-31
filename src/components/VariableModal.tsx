import { useEffect, useMemo, useState } from 'react';
import { ClipboardCopy, X } from 'lucide-react';
import type { Item } from '@/types';
import { extractVariables, fillVariables, variableLabel } from '@/lib/variables';
import { colorOf } from '@/lib/theme';
import { Modal } from './ui';

export function VariableModal({ item, open, onClose, onCopied }: {
  item: Item | null;
  open: boolean;
  onClose: () => void;
  onCopied: () => void;
}) {
  const variables = useMemo(() => item ? extractVariables(item.content) : [], [item]);
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open && item) setValues(Object.fromEntries(extractVariables(item.content).map((name) => [name, ''])));
  }, [open, item]);

  if (!item) return null;
  const c = colorOf(item.color);
  const filled = fillVariables(item.content, values);
  const complete = variables.every((name) => values[name]?.trim());

  const copy = async () => {
    if (!complete) return;
    try {
      await navigator.clipboard.writeText(filled);
      onCopied();
      onClose();
    } catch {
      return;
    }
  };

  return (
    <Modal open={open} onClose={onClose} wide>
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${c.bg}`}>{item.icon}</span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">Fill prompt details</h2>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{item.title}</p>
          </div>
        </div>
        <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[65vh] overflow-y-auto px-4 py-4">
        <p className="mb-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">This prompt contains fill-in fields. Add the details below, then copy the ready-to-use version.</p>
        <div className="space-y-3">
          {variables.map((name) => (
            <label key={name} className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{variableLabel(name)}</span>
              <span className="ml-2 text-[10px] text-slate-400">{'{{'}{name}{'}}'}</span>
              <textarea value={values[name] ?? ''} onChange={(e) => setValues({ ...values, [name]: e.target.value })}
                rows={2} placeholder={`Enter ${variableLabel(name).toLowerCase()}…`}
                className="mt-1 w-full resize-y rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-500 transition" />
            </label>
          ))}
        </div>
        <div className="mt-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 px-3 py-2">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Preview</p>
          <p className="max-h-32 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-300">{filled}</p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-4 py-3">
        <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors">Cancel</button>
        <button type="button" onClick={copy} disabled={!complete}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors">
          <ClipboardCopy className="h-3.5 w-3.5" /> Copy prompt
        </button>
      </div>
    </Modal>
  );
}
