export type ContentKind = 'plain' | 'markdown' | 'html';

export function detectContentKind(text: string): ContentKind {
  if (/<\/?[a-z][^>]*>/i.test(text)) return 'html';
  if (
    /(^|\n)#{1,6}\s+\S/.test(text) ||
    /\*\*[^*\n]+\*\*/.test(text) ||
    /(^|\n)\s*[-*+]\s+\S/.test(text) ||
    /\[[^\]]+\]\([^)]+\)/.test(text) ||
    /(^|\n)\s*```/.test(text) ||
    /(^|\n)\s*\|.+\|/.test(text)
  ) {
    return 'markdown';
  }
  return 'plain';
}
