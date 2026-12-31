export function normalizeFolderPath(input: string): string {
  return input
    .split(/[\\/>]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 8)
    .join(' / ');
}

export function displayFolderPath(category: string, subcategory?: string): string {
  return [category, ...(subcategory ?? '').split('/').map((part) => part.trim()).filter(Boolean)].filter(Boolean).join(' › ');
}

export function parseTags(input: string): string[] {
  return input
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .filter((t, i, arr) => arr.indexOf(t) === i)
    .slice(0, 12);
}

export function normalize(text: string): string {
  return text.toLowerCase();
}

export function tokenize(query: string): string[] {
  return normalize(query).split(/\s+/).filter(Boolean);
}

/** All fields match as a dot-connected blob so multi-word queries match across fields. */
export function makeSearchBlob(item: {
  title: string;
  content: string;
  category: string;
  subcategory?: string;
  tags: string[];
}): string {
  return normalize(
    [item.title, item.content, item.category, item.subcategory ?? '', item.tags.join(' ')].join(' ')
  );
}

export function matchesQuery(blob: string, query: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  return tokens.every((t) => blob.includes(t));
}

export function formatRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
