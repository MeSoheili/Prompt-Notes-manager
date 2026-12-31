export const CATEGORY_COLORS = [
  { id: 'rose', label: 'Rose', bg: 'bg-rose-500', ring: 'ring-rose-500/30', text: 'text-rose-600 dark:text-rose-400', dot: 'bg-rose-500' },
  { id: 'amber', label: 'Amber', bg: 'bg-amber-500', ring: 'ring-amber-500/30', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  { id: 'emerald', label: 'Emerald', bg: 'bg-emerald-500', ring: 'ring-emerald-500/30', text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  { id: 'sky', label: 'Sky', bg: 'bg-sky-500', ring: 'ring-sky-500/30', text: 'text-sky-600 dark:text-sky-400', dot: 'bg-sky-500' },
  { id: 'violet', label: 'Violet', bg: 'bg-violet-500', ring: 'ring-violet-500/30', text: 'text-violet-600 dark:text-violet-400', dot: 'bg-violet-500' },
  { id: 'slate', label: 'Slate', bg: 'bg-slate-500', ring: 'ring-slate-500/30', text: 'text-slate-600 dark:text-slate-400', dot: 'bg-slate-500' },
] as const;

export type ColorId = (typeof CATEGORY_COLORS)[number]['id'];

export const COLOR_IDS = CATEGORY_COLORS.map((c) => c.id) as ColorId[];

export function colorOf(id: string | undefined) {
  return CATEGORY_COLORS.find((c) => c.id === id) ?? CATEGORY_COLORS[5];
}

export const LETTER_ICONS = [
  'P', 'N', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'O', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '★', '✦', '♥', '⚡', '?', '!',
] as const;
