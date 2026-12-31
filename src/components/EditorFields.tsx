import { useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CATEGORY_COLORS, LETTER_ICONS } from '@/lib/theme';
import { TextField } from './ui';

export function CategoryAutocomplete({ value, onChange, suggestions, label = 'Category', placeholder = 'e.g. Coding, Writing' }: {
  value: string; onChange: (v: string) => void; suggestions: string[]; label?: string; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const filtered = useMemo(
    () => suggestions.filter((s) => s.toLowerCase().includes(value.trim().toLowerCase()) && s.toLowerCase() !== value.trim().toLowerCase()).slice(0, 6),
    [suggestions, value]
  );
  return (
    <div className="relative">
      <TextField label={label} value={value} onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={placeholder} autoComplete="off" />
      {open && value.trim() && filtered.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg overflow-hidden">
          {filtered.map((s) => (
            <li key={s}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); onChange(s); setOpen(false); }}
                className="w-full px-3 py-1.5 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-700">
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TagInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const chips = value.split(',').map((t) => t.trim()).filter(Boolean);
  return (
    <div>
      <TextField label="Tags (comma separated)" value={value} onChange={(e) => onChange(e.target.value)} placeholder="ai, writing, seo" />
      {chips.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {chips.map((t, i) => (
            <span key={`${t}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300">
              #{t}
              <button type="button" aria-label={`Remove tag ${t}`}
                onClick={() => { const next = chips.filter((_, j) => j !== i); onChange(next.join(', ')); }}
                className="text-slate-400 hover:text-rose-500">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Color label</span>
      <div className="mt-1.5 flex gap-2">
        {CATEGORY_COLORS.map((c) => (
          <button key={c.id} type="button" title={c.label} aria-label={c.label} onClick={() => onChange(c.id)}
            className={`h-6 w-6 rounded-full ${c.dot} transition-transform hover:scale-110 ${value === c.id ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110' : 'ring-1 ring-black/10'}`} />
        ))}
      </div>
    </div>
  );
}

export function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [custom, setCustom] = useState('');
  const customRef = useRef<HTMLInputElement>(null);
  return (
    <div>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Letter icon</span>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {LETTER_ICONS.map((l) => (
          <button key={l} type="button" onClick={() => onChange(l)}
            className={`h-7 min-w-7 px-1 rounded-md text-xs font-bold transition-colors ${value === l ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}>
            {l}
          </button>
        ))}
        <input ref={customRef} value={custom} maxLength={2} placeholder="?"
          onChange={(e) => { setCustom(e.target.value); if (e.target.value.trim()) onChange(e.target.value.trim().toUpperCase()); }}
          className="h-7 w-10 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-center text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/60" />
      </div>
    </div>
  );
}
