import React from 'react';

// Renders the model's Markdown as React elements. Nothing is injected as raw HTML,
// so text from the model can never run as code in the page.

const INLINE = /(\*\*[\s\S]+?\*\*|`[^`]+`|<u>[\s\S]*?<\/u>|<br\s*\/?>|\*[^*\s][^*]*\*)/i;

function inline(text, depth = 0) {
  if (depth > 4) return text;
  return text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return part;
    if (/^<br/i.test(part)) return <br key={i} />;
    if (part.startsWith('**')) return <strong key={i}>{inline(part.slice(2, -2), depth + 1)}</strong>;
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    if (/^<u>/i.test(part)) return <u key={i}>{inline(part.slice(3, -4), depth + 1)}</u>;
    return <em key={i}>{inline(part.slice(1, -1), depth + 1)}</em>;
  });
}

const ITEM = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/;
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function buildList(items) {
  const root = { indent: items[0].indent, ordered: items[0].ordered, start: items[0].start, items: [] };
  const stack = [root];
  for (const item of items) {
    while (stack.length > 1 && item.indent < stack[stack.length - 1].indent) stack.pop();
    let list = stack[stack.length - 1];
    if (item.indent > list.indent + 1 && list.items.length) {
      const child = { indent: item.indent, ordered: item.ordered, start: item.start, items: [] };
      list.items[list.items.length - 1].children.push(child);
      stack.push(child);
      list = child;
    }
    list.items.push({ text: item.text, children: [] });
  }
  return root;
}

function List({ list }) {
  const Tag = list.ordered ? 'ol' : 'ul';
  return (
    <Tag start={list.ordered && list.start > 1 ? list.start : undefined}>
      {list.items.map((item, i) => (
        <li key={i}>
          {inline(item.text)}
          {item.children.map((child, j) => <List key={j} list={child} />)}
        </li>
      ))}
    </Tag>
  );
}

function parse(text) {
  // The model often uses narrow no-break spaces, which this typeface sets almost shut
  const lines = text.replace(/\r/g, '').replace(/[\u202f\u2009]/g, '\u00a0').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { i++; continue; }

    if (/^([-*_])\1{2,}$/.test(t)) { blocks.push({ type: 'hr' }); i++; continue; }

    const heading = t.match(/^(#{1,6})\s*(.+)$/);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].replace(/<\/?u>|\*\*/gi, '') });
      i++; continue;
    }

    if (t.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]));
      const isRule = (r) => r.every((c) => /^:?-+:?$/.test(c));
      const body = rows.slice(1).filter((r) => !isRule(r));
      blocks.push({ type: 'table', head: rows[0], body });
      continue;
    }

    if (t.startsWith('>')) {
      const quote = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) quote.push(lines[i++].trim().replace(/^>\s?/, ''));
      blocks.push({ type: 'quote', blocks: parse(quote.join('\n')) });
      continue;
    }

    if (ITEM.test(line)) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(ITEM);
        if (m) {
          items.push({ indent: m[1].length, ordered: /\d/.test(m[2]), start: parseInt(m[2], 10), text: m[3] });
          i++;
        } else if (!lines[i].trim() && ITEM.test(lines[i + 1] || '')) {
          i++; // blank line between items of the same list
        } else if (/^\s{2,}\S/.test(lines[i]) && items.length) {
          items[items.length - 1].text += ` ${lines[i++].trim()}`;
        } else break;
      }
      blocks.push({ type: 'list', list: buildList(items) });
      continue;
    }

    const para = [t];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\||>|---)/.test(lines[i].trim()) && !ITEM.test(lines[i])) {
      para.push(lines[i++].trim());
    }
    blocks.push({ type: 'p', text: para.join(' ') });
  }
  return blocks;
}

function Blocks({ blocks }) {
  return blocks.map((b, i) => {
    switch (b.type) {
      case 'hr': return <hr key={i} />;
      case 'heading': {
        const Tag = b.level <= 2 ? 'h3' : 'h4';
        return <Tag key={i}>{inline(b.text)}</Tag>;
      }
      case 'table': return (
        <div key={i} className="table-scroll" tabIndex={0} role="region" aria-label="Comparison table">
          <table>
            <thead><tr>{b.head.map((c, j) => <th key={j} scope="col">{inline(c.replace(/\*\*/g, ''))}</th>)}</tr></thead>
            <tbody>{b.body.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
      case 'quote': return <blockquote key={i}><Blocks blocks={b.blocks} /></blockquote>;
      case 'list': return <List key={i} list={b.list} />;
      default: return <p key={i}>{inline(b.text)}</p>;
    }
  });
}

// The backend asks the model to end with follow-up questions. Pull them out so they can be buttons.
export function splitFollowUps(raw) {
  const text = (raw || '').replace(/[\u202f\u2009]/g, '\u00a0');
  const m = text.match(/\n\s*(?:---+\s*\n\s*)?(?:#{1,6}\s*|\*\*)[^\n]*follow[-\u2010\u2011 ]?up questions[^\n]*\n([\s\S]*)$/i);
  if (!m) return { body: text, followUps: [] };
  const followUps = m[1]
    .split('\n')
    .map((l) => l.match(ITEM)?.[3])
    .filter(Boolean)
    .map((q) => q.replace(/\*\*|<\/?u>/gi, '').replace(/^["“]|["”]$/g, '').trim());
  if (!followUps.length) return { body: text, followUps: [] };
  return { body: text.slice(0, m.index).replace(/\n\s*---+\s*$/, ''), followUps };
}

export default function Markdown({ text }) {
  return <div className="prose"><Blocks blocks={parse(text || '')} /></div>;
}
