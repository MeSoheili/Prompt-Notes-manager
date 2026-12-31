import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Copy, Eye, Code2, Check } from 'lucide-react';
import type { EditorState } from '@/types';
import { renderMarkdown } from '@/lib/markdown';
import { sanitizeHtml } from '@/lib/sanitize';
import { detectContentKind } from '@/lib/format';
import { extractVariables } from '@/lib/variables';
import { CategoryAutocomplete, ColorPicker, IconPicker, TagInput } from './EditorFields';
import { TextField } from './ui';
import { Modal } from './ui';

export function EditorModal({ state, onChange, open, onClose, onSave, categorySuggestions, folderSuggestions }: {
  state: EditorState;
  onChange: (s: EditorState) => void;
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  categorySuggestions: string[];
  folderSuggestions: string[];
}) {
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const kind = detectContentKind(state.content);
  const variables = extractVariables(state.content);
  const rendered = useMemo(() => {
    if (!showPreview) return '';
    if (kind === 'markdown') return renderMarkdown(state.content);
    if (kind === 'html') {
      const tpl = document.createElement('template');
      tpl.innerHTML = state.content;
      const root = tpl.content.cloneNode(true) as DocumentFragment;
      const holder = document.createElement('div');
      holder.appendChild(root);
      sanitizeHtml(holder);
      return holder.innerHTML;
    }
    return '';
  }, [showPreview, kind, state.content]);

  useEffect(() => {
    if (open) setShowPreview(false);
  }, [open, state.id]);

  const set = (patch: Partial<EditorState>) => onChange({ ...state, ...patch });

  const insertAtCursor = (text: string) => {
    const el = contentRef.current;
    if (!el) { set({ content: state.content + text }); return; }
    const start = el.selectionStart ?? state.content.length;
    const end = el.selectionEnd ?? start;
    const next = state.content.slice(0, start) + text + state.content.slice(end);
    set({ content: next });
    requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = start + text.length; });
  };

  const wrapSelection = (before: string, after = before) => {
    const el = contentRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const sel = state.content.slice(start, end);
    const next = state.content.slice(0, start) + before + sel + after + state.content.slice(end);
    set({ content: next });
    requestAnimationFrame(() => {
      el.focus();
      el.selectionStart = start + before.length;
      el.selectionEnd = start + before.length + sel.length;
    });
  };

  const copyContent = async () => {
    try { await navigator.clipboard.writeText(state.content); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* noop */ }
  };

  return (
    <Modal open={open} onClose={onClose} wide>
      <form onSubmit={(e) => { e.preventDefault(); onSave(); }}>
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-4 py-3">
          <div className="flex gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
            {(['note', 'prompt'] as const).map((k) => (
              <button key={k} type="button" onClick={() => set({ kind: k })}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${state.kind === k ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}>
                {k === 'note' ? 'Note' : 'AI Prompt'}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-4 py-4 space-y-4">
          <TextField label="Title" value={state.title} onChange={(e) => set({ title: e.target.value })} placeholder="My prompt / note title" autoFocus />

          <div className="grid grid-cols-2 gap-3">
            <CategoryAutocomplete value={state.category} onChange={(v) => set({ category: v })} suggestions={categorySuggestions} />
            <CategoryAutocomplete value={state.subcategory} onChange={(v) => set({ subcategory: v })} suggestions={folderSuggestions} label="Nested folder path" placeholder="e.g. AI / Writing / Email" />
          </div>

          <TagInput value={state.tags} onChange={(v) => set({ tags: v })} />

          <div className="grid grid-cols-2 gap-3">
            <ColorPicker value={state.color} onChange={(v) => set({ color: v })} />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Content <span className="text-slate-400 font-normal">({kind === 'html' ? 'HTML' : kind === 'markdown' ? 'Markdown' : 'plain text'} detected)</span>
                {state.kind === 'prompt' && variables.length > 0 && <span className="ml-1 text-sky-600 dark:text-sky-400 font-normal">· {variables.length} fill-in field{variables.length === 1 ? '' : 's'}</span>}
              </span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={copyContent} title="Copy content"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800">
                  {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />} {copied ? 'Copied' : 'Copy'}
                </button>
                {kind !== 'plain' && (
                  <button type="button" onClick={() => setShowPreview((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${showPreview ? 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`}>
                    {showPreview ? <Code2 className="h-3 w-3" /> : <Eye className="h-3 w-3" />} {showPreview ? 'Edit' : 'Preview'}
                  </button>
                )}
              </div>
            </div>

            {showPreview && kind !== 'plain' ? (
              <div ref={previewRef} className="preview-md mt-1 min-h-40 max-h-72 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-sm text-slate-800 dark:text-slate-200"
                dangerouslySetInnerHTML={{ __html: rendered }} />
            ) : (
              <>
                <div className="mt-1 mb-1 flex flex-wrap gap-1">
                  {[
                    { label: 'B', style: 'font-bold', action: () => wrapSelection('**') },
                    { label: 'I', style: 'italic', action: () => wrapSelection('*') },
                    { label: 'H1', action: () => insertAtCursor('\n# ') },
                    { label: 'H2', action: () => insertAtCursor('\n## ') },
                    { label: 'H3', action: () => insertAtCursor('\n### ') },
                    { label: '• List', action: () => insertAtCursor('\n- ') },
                    { label: '1. List', action: () => insertAtCursor('\n1. ') },
                    { label: 'Link', action: () => wrapSelection('[', '](https://)') },
                    { label: 'Code', action: () => wrapSelection('`') },
                    { label: 'Table', action: () => insertAtCursor('\n| Col A | Col B |\n| --- | --- |\n| | |\n') },
                    { label: '</>', action: () => wrapSelection('\n<div>\n  ', '\n</div>\n') },
                  ].map((b) => (
                    <button key={b.label} type="button" onClick={b.action}
                      className={`rounded-md border border-slate-200 dark:border-slate-600 px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 ${b.style ?? ''}`}>
                      {b.label}
                    </button>
                  ))}
                </div>
                <textarea ref={contentRef} value={state.content} onChange={(e) => set({ content: e.target.value })}
                  placeholder={'Write here. Markdown and HTML are auto-detected. In prompts, use {{variable}} fields to fill in before copying.'}
                  rows={9}
                  className="w-full resize-y rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono text-[13px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-500 transition" />
              </>
            )}
          </div>

          <IconPicker value={state.icon} onChange={(v) => set({ icon: v })} />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-4 py-3">
          <button type="button" onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors">
            Cancel
          </button>
          <button type="submit"
            className="rounded-lg bg-sky-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-colors">
            {state.id ? 'Save changes' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
