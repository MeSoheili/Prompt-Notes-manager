import { ClipboardCopy, Pencil, Trash2, FileText, Sparkles, Eye, Pin } from 'lucide-react';
import type { Item } from '@/types';
import { colorOf } from '@/lib/theme';
import { displayFolderPath, formatRelativeTime } from '@/lib/utils';
import { detectContentKind } from '@/lib/format';
import { Badge, IconButton } from './ui';

export function ItemCard({ item, onEdit, onDelete, onCopy, onPreview, onTogglePin }: {
  item: Item;
  onEdit: () => void;
  onDelete: () => void;
  onCopy: () => void;
  onPreview: () => void;
  onTogglePin: () => void;
}) {
  const c = colorOf(item.color);
  const kind = detectContentKind(item.content);
  return (
    <div className="group relative rounded-xl bg-white dark:bg-slate-800/80 ring-1 ring-slate-200 dark:ring-slate-700/60 hover:ring-slate-300 dark:hover:ring-slate-600 hover:shadow-md transition-all duration-150 overflow-hidden">
      <span className={`absolute left-0 top-0 bottom-0 w-1 ${c.bg}`} aria-hidden />
      <div className="pl-4 pr-3 py-3">
        <div className="flex items-start gap-3">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${c.bg} bg-opacity-10 ${c.text} text-sm font-bold ring-1 ${c.ring}`}
            style={{ backgroundColor: 'transparent' }}>
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${c.bg}/15 ${c.text} font-bold`} style={{ background: 'color-mix(in srgb, currentColor 12%, transparent)' }}>
              {item.icon}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <button onClick={onEdit} className="block w-full text-left">
              <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors">
                {item.title}
              </h3>
            </button>
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 whitespace-pre-line">
              {item.content.slice(0, 220) || 'Empty'}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge className={`${c.text} ${c.bg} bg-opacity-10`} >
                <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
                {item.kind === 'prompt' ? 'Prompt' : 'Note'}
              </Badge>
              {(item.category || item.subcategory) && (
                <Badge className="bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
                  {displayFolderPath(item.category, item.subcategory)}
                </Badge>
              )}
              {item.tags.slice(0, 4).map((t) => (
                <Badge key={t} className="bg-slate-100 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400">#{t}</Badge>
              ))}
              {item.tags.length > 4 && <Badge className="text-slate-400">+{item.tags.length - 4}</Badge>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
            <IconButton label={item.pinned ? 'Unpin from top' : 'Pin to top'} onClick={onTogglePin} tone={item.pinned ? 'accent' : 'default'}>
              <Pin className={`h-4 w-4 ${item.pinned ? 'fill-current' : ''}`} />
            </IconButton>
            {kind !== 'plain' && (
              <IconButton label="Preview" onClick={onPreview} tone="accent"><Eye className="h-4 w-4" /></IconButton>
            )}
            <IconButton label="Copy to clipboard" onClick={onCopy} tone="accent"><ClipboardCopy className="h-4 w-4" /></IconButton>
            <IconButton label="Edit" onClick={onEdit}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton label="Delete" onClick={onDelete} tone="danger"><Trash2 className="h-4 w-4" /></IconButton>
          </div>
        </div>
        <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400 pl-11">
          {item.kind === 'prompt' ? <Sparkles className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
          <span>Updated {formatRelativeTime(item.updatedAt)}</span>
          {kind !== 'plain' && <span className="uppercase tracking-wide font-medium">{kind === 'html' ? 'HTML' : 'MD'}</span>}
        </div>
      </div>
    </div>
  );
}
