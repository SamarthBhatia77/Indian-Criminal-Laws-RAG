// Word-level comparison of two statutory texts (longest common subsequence).

const key = (w) => w.replace(/^\d+\[/, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();

// The source texts are hard-wrapped mid-sentence. Rejoin lines, but keep numbered
// clauses, explanations and illustrations on their own line.
export function reflow(text) {
  const lines = (text || '').split('\n').map((l) => l.trim());
  const out = [];
  for (const line of lines) {
    if (!line) { out.push(''); continue; }
    const startsBlock = /^(\(\w{1,5}\)|\d+[A-Z]*\.|Explanation|Illustration|Exception|Provided|[A-Z][\w .]*, \d{4}$)/.test(line);
    const prev = out[out.length - 1];
    const prevIsTitle = /, \d{4}$/.test(prev || '') && out.length === 1;
    if (prev && !startsBlock && !prevIsTitle) out[out.length - 1] = `${prev} ${line}`;
    else out.push(line);
  }
  return out.filter((l, i) => l || out[i - 1]).join('\n').trim();
}

// Source texts open with the Act's name, the number and the heading, which the page
// already shows. Left in, they would be marked as changes in every comparison.
export function stripHeader(text, heading) {
  let t = (text || '').trim().replace(/^[^\n]*(Code|Sanhita|Adhiniyam|Act)[^\n]*,\s*\d{4}\s*\n/i, '');
  // A chapter title may come before the numbered heading
  const body = t.replace(/^(?:[^\n]{0,80}\n)?\s*\d+[A-Z]*\.\s*/, '');
  const letters = (heading || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  let at = 0;
  let seen = 0;
  while (at < body.length && seen < letters.length) {
    const c = body[at].toLowerCase();
    if (/[a-z0-9]/.test(c)) {
      if (c !== letters[seen]) break;
      seen++;
    }
    at++;
  }
  if (letters && seen === letters.length) t = body.slice(at).replace(/^[\s.:\-\u2013\u2014]+/, '');
  return t;
}

const tokenize = (text) => text.match(/\s+|\S+/g) || [];

function mark(tokens, keep) {
  const runs = [];
  for (let i = 0; i < tokens.length; i++) {
    const space = /^\s+$/.test(tokens[i]);
    const last = runs[runs.length - 1];
    const changed = space ? Boolean(last?.changed) : !keep[i];
    if (last && last.changed === changed) last.text += tokens[i];
    else runs.push({ changed, text: tokens[i] });
  }
  return runs;
}

// A lone shared word inside a rewritten passage is noise, so fold it into the change.
function dropIslands(words, keep) {
  let i = 0;
  while (i < words.length) {
    if (!keep[words[i].at]) { i++; continue; }
    let j = i;
    while (j < words.length && keep[words[j].at]) j++;
    if (j - i < 3 && i > 0 && j < words.length) for (let k = i; k < j; k++) keep[words[k].at] = false;
    i = j;
  }
}

export function compareTexts(oldText, newText) {
  const a = tokenize(oldText);
  const b = tokenize(newText);
  const pick = (t) => t.map((w, at) => ({ k: key(w), at })).filter((w) => w.k);
  const A = pick(a);
  const B = pick(b);
  if (!A.length || !B.length || A.length * B.length > 9e6) return null;

  const w = B.length + 1;
  const table = new Uint16Array((A.length + 1) * w);
  for (let i = A.length - 1; i >= 0; i--) {
    for (let j = B.length - 1; j >= 0; j--) {
      table[i * w + j] = A[i].k === B[j].k
        ? table[(i + 1) * w + j + 1] + 1
        : Math.max(table[(i + 1) * w + j], table[i * w + j + 1]);
    }
  }

  const keepA = {};
  const keepB = {};
  for (let i = 0, j = 0; i < A.length && j < B.length;) {
    if (A[i].k === B[j].k) { keepA[A[i++].at] = true; keepB[B[j++].at] = true; }
    else if (table[(i + 1) * w + j] >= table[i * w + j + 1]) i++;
    else j++;
  }
  // Tokens with no letters or digits never count as a change
  a.forEach((t, i) => { if (!key(t)) keepA[i] = true; });
  b.forEach((t, i) => { if (!key(t)) keepB[i] = true; });

  const similarity = (2 * table[0]) / (A.length + B.length);
  dropIslands(A, keepA);
  dropIslands(B, keepB);
  return { similarity, old: mark(a, keepA), new: mark(b, keepB) };
}
