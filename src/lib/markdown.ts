import { escapeHtml, isSafeUrl } from './sanitize';

interface Ctx {
  listType: 'ul' | 'ol' | null;
}

function inline(md: string): string {
  let out = escapeHtml(md);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*\*([^*\n]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|\W)\*([^*\n]+)\*(?=\W|$)/g, '$1<em>$2</em>');
  out = out.replace(/(^|\W)_([^_\n]+)_(?=\W|$)/g, '$1<em>$2</em>');
  out = out.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, (_m, alt: string, url: string) =>
    isSafeUrl(url) ? `<img src="${url}" alt="${alt}" />` : alt
  );
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_m, label: string, url: string) =>
    isSafeUrl(url) ? `<a href="${url}" target="_blank" rel="noopener noreferrer nofollow">${label}</a>` : label
  );
  return out;
}

/** Minimal, dependency-free Markdown renderer covering common constructs. */
export function renderMarkdown(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const ctx: Ctx = { listType: null };
  const out: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeLines: string[] = [];
  let paraLines: string[] = [];
  let tableRows: string[][] = [];

  const closePara = () => {
    if (paraLines.length) {
      out.push(`<p>${inline(paraLines.join(' '))}</p>`);
      paraLines = [];
    }
  };
  const closeList = () => {
    if (ctx.listType) {
      out.push(`</${ctx.listType}>`);
      ctx.listType = null;
    }
  };
  const closeTable = () => {
    if (tableRows.length) {
      const [head, ...rest] = tableRows;
      let html = '<table><thead><tr>' + head.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr></thead>';
      if (rest.length) {
        html += '<tbody>' + rest.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody>';
      }
      html += '</table>';
      out.push(html);
      tableRows = [];
    }
  };
  const closeAll = () => { closePara(); closeList(); closeTable(); };

  for (const line of lines) {
    const fence = line.match(/^\s*```\s*(\S*)\s*$/);
    if (fence) {
      if (inCode) {
        out.push(`<pre><code${codeLang ? ` data-lang="${escapeHtml(codeLang)}"` : ''}>${codeLines.map(escapeHtml).join('\n')}</code></pre>`);
        inCode = false; codeLang = ''; codeLines = [];
      } else {
        closeAll();
        inCode = true; codeLang = fence[1] ?? '';
      }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }

    const atx = line.match(/^(#{1,6})\s+(.*)$/);
    if (atx) { closeAll(); const lvl = atx[1].length; out.push(`<h${lvl}>${inline(atx[2])}</h${lvl}>`); continue; }

    const setext = paraLines.length > 0 && /^={2,}\s*$/.test(line);
    if (setext) { const t = paraLines.join(' '); paraLines = []; out.push(`<h1>${inline(t)}</h1>`); continue; }
    const setext2 = paraLines.length > 0 && /^-{2,}\s*$/.test(line);
    if (setext2) { const t = paraLines.join(' '); paraLines = []; out.push(`<h2>${inline(t)}</h2>`); continue; }

    if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) { closeAll(); out.push('<hr />'); continue; }

    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) { closePara(); closeList(); closeTable(); out.push(`<blockquote>${inline(quote[1])}</blockquote>`); continue; }

    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      closePara(); closeTable();
      const want: 'ul' | 'ol' = ul ? 'ul' : 'ol';
      if (ctx.listType !== want) { closeList(); out.push(`<${want}>`); ctx.listType = want; }
      const body = (ul ? ul[1] : ol![1]).replace(/^\[([ xX])\]\s*/, (_m, c: string) => c.toLowerCase() === 'x' ? '✓ ' : '☐ ');
      out.push(`<li>${inline(body)}</li>`);
      continue;
    }

    if (line.includes('|') && /\S/.test(line)) {
      const cells = line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
      const isSep = cells.every((c) => /^:?-{2,}:?$/.test(c) || c === '');
      if (isSep) continue;
      closePara(); closeList();
      tableRows.push(cells);
      continue;
    }

    closeList(); closeTable();
    if (/^\s*$/.test(line)) { closePara(); continue; }
    paraLines.push(line.trim());
  }
  if (inCode && codeLines.length) {
    out.push(`<pre><code>${codeLines.map(escapeHtml).join('\n')}</code></pre>`);
  }
  closeAll();
  return out.join('\n');
}
