import { useMemo } from 'react';
import { X, ClipboardCopy, Pencil } from 'lucide-react';
import type { Item } from '@/types';
import { renderMarkdown } from '@/lib/markdown';
import { sanitizeHtml } from '@/lib/sanitize';
import { detectContentKind } from '@/lib/format';
import { colorOf } from '@/lib/theme';
import { Modal } from './ui';

export function PreviewModal({ item, open, onClose, onEdit, onCopy }: { item: Item | null; open: boolean; onClose: () => void; onEdit: () => void; onCopy: (item: Item) => void }) {
  const kind = item ? detectContentKind(item.content) : 'plain';
  const html = useMemo(() => {
    if (!item || kind === 'plain') return '';
    if (kind === 'markdown') return renderMarkdown(item.content);
    const tpl = document.createElement('template');
    tpl.innerHTML = item.content;
    const holder = document.createElement('div');
    holder.appendChild(tpl.content.cloneNode(true));
    sanitizeHtml(holder);
    return holder.innerHTML;
  }, [item, kind]);

  if (!item) return null;
  const c = colorOf(item.color);

  return (
    <Modal open={open} onClose={onClose} wide>
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${c.bg}`}>{item.icon}</span>
          <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</h2>
          {kind !== 'plain' && (
            <span className="shrink-0 rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
              {kind === 'html' ? 'HTML' : 'Markdown'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onCopy(item)} title="Copy content" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <ClipboardCopy className="h-4 w-4" />
          </button>
          <button onClick={onEdit} title="Edit" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="max-h-[65vh] overflow-y-auto px-4 py-3">
        {kind === 'plain' ? (
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-200">{item.content}</pre>
        ) : (
          <div className="preview-md text-sm leading-relaxed text-slate-800 dark:text-slate-200" dangerouslySetInnerHTML={{ __html: html }} />
        )}
      </div>
    </Modal>
  );
}
