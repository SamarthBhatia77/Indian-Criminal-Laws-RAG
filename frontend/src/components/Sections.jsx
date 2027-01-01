import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ACTS, COMMON_SECTIONS, actById, isRepealed } from '../lib/laws';
import { compareTexts, reflow, stripHeader } from '../lib/diff';
import { lookupSection } from '../lib/api';
import { go, href } from '../lib/useRoute';

const clean = (t, heading) => (t && t !== 'Refer to text details.' ? reflow(stripHeader(t, heading)) : '');
const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

function Statute({ text, runs, kind }) {
  if (!text) return <p className="quiet">The database has no text for this section.</p>;
  const Tag = kind === 'old' ? 'del' : 'ins';
  return (
    <div className="statute">
      {runs ? runs.map((r, i) => (r.changed ? <Tag key={i}>{r.text}</Tag> : <React.Fragment key={i}>{r.text}</React.Fragment>)) : text}
    </div>
  );
}

function Result({ act, asked, result, onAsk }) {
  const [marked, setMarked] = useState(true);
  const repealed = isRepealed(result.new_section);
  const isNew = !/\d/.test(result.old_section || '');
  const oldText = clean(result.old_description, result.old_heading);
  const newText = repealed ? '' : clean(result.new_description, result.new_heading);
  const diff = useMemo(
    () => (oldText && newText ? compareTexts(oldText, newText) : null),
    [oldText, newText],
  );
  const comparable = diff && diff.similarity > 0.3;
  const show = comparable && marked;
  const matchesOld = same(result.old_section, asked);
  const exact = matchesOld || same(result.new_section, asked);

  const question = repealed
    ? `Why was ${act.from} Section ${result.old_section} (${result.old_heading}) left out of the ${act.to}?`
    : isNew
      ? `What does ${act.to} Section ${result.new_section} (${result.new_heading}) introduce?`
      : `What changed between ${act.from} Section ${result.old_section} and ${act.to} Section ${result.new_section}?`;

  return (
    <article className="result" aria-live="polite">
      {!exact && (
        <p className="notice">
          There is no exact entry for “{asked}”. This is the first section whose number contains it, so check that it is the one you want.
        </p>
      )}
      {exact && !matchesOld && !isNew && (
        <p className="notice">{asked} is the new {act.to} number. It came from {act.from} {result.old_section}.</p>
      )}

      <div className="facing">
        <section className="page old">
          <p className="act-name">{act.fromName}</p>
          <p className="numeral">{isNew ? 'None' : result.old_section}</p>
          <h2>{result.old_heading || 'No heading'}</h2>
          {isNew
            ? <p className="quiet">The {act.from} had no matching section.</p>
            : isRepealed(result.old_heading) && !oldText
              ? <p className="quiet">This section was repealed before the {act.to} replaced the {act.from}.</p>
              : <Statute text={oldText} runs={show ? diff.old : null} kind="old" />}
        </section>
        <section className="page new">
          <p className="act-name">{act.toName}</p>
          <p className="numeral">{repealed ? 'Repealed' : result.new_section}</p>
          <h2>{repealed ? `Not carried into the ${act.to}` : result.new_heading || 'No heading'}</h2>
          {repealed
            ? <p className="quiet">The {act.to} has no matching section.</p>
            : <Statute text={newText} runs={show ? diff.new : null} kind="new" />}
        </section>
      </div>

      <footer className="result-foot">
        <div>
          {comparable && (
            <label className="check">
              <input type="checkbox" checked={marked} onChange={(e) => setMarked(e.target.checked)} />
              Mark changed wording
            </label>
          )}
          {/\d\[/.test(oldText + newText) && <p className="quiet">A number before a square bracket, like 1[, is a footnote mark from the official text.</p>}
          {diff && !comparable && <p className="quiet">The two texts share little wording, so changes are not marked.</p>}
        </div>
        <button type="button" className="button" onClick={() => onAsk(question)}>
          Ask about this section <ArrowRight size={17} aria-hidden="true" />
        </button>
      </footer>
    </article>
  );
}

export default function Sections({ params, onAsk }) {
  const act = actById(params[0]);
  const asked = params[1] || '';
  const [input, setInput] = useState(asked);
  const [state, setState] = useState({ status: 'idle' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setInput(asked);
    if (!asked) { setState({ status: 'idle' }); return undefined; }
    let current = true;
    setState({ status: 'loading' });
    lookupSection(act.value, asked)
      .then((result) => current && setState({ status: result ? 'found' : 'missing', result }))
      .catch((e) => current && setState({ status: 'error', message: e.message }));
    return () => { current = false; };
  }, [act, asked, attempt]);

  const submit = (e) => {
    e.preventDefault();
    // Accept "section 302", "s. 302" and "65b"
    const number = input.trim().replace(/^(section|sec|s)\b\.?\s*/i, '').replace(/^(\d+)([a-z]+)/i, (_, n, l) => n + l.toUpperCase());
    if (!number) return;
    if (same(number, asked)) setAttempt((n) => n + 1);
    else go('sections', act.id, number);
  };

  const shelf = act.available || COMMON_SECTIONS.map(([name, a, b]) => [a, b, name]);

  return (
    <div className="wrap sections">
      <header className="page-head">
        <h1>Find the new section</h1>
      </header>

      <nav className="acts" aria-label="Choose a code">
        {ACTS.map((a) => (
          <a key={a.id} href={href('sections', a.id)} aria-current={a.id === act.id ? 'true' : undefined}>
            <b>{a.from} to {a.to}</b>
            <span>{a.subject}</span>
          </a>
        ))}
      </nav>

      <form className="lookup" onSubmit={submit}>
        <label htmlFor="section-number">{act.from} section</label>
        <input
          id="section-number"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={shelf[0][0]}
          autoComplete="off"
          spellCheck="false"
          maxLength={12}
        />
        <button type="submit" className="button" disabled={!input.trim() || state.status === 'loading'}>
          {state.status === 'loading' ? 'Looking…' : 'Find it'}
        </button>
        <p className="quiet">You can also enter a {act.to} number. Old numbers are checked first.</p>
      </form>

      {state.status === 'error' && (
        <p className="notice bad" role="alert">{state.message} <button type="button" className="link" onClick={() => setAttempt((n) => n + 1)}>Try again</button></p>
      )}
      {state.status === 'missing' && (
        <div className="notice" role="status">
          <p>“{asked}” is not in the {act.from} to {act.to} table. The assistant may still be able to answer from the question database.</p>
          <button type="button" className="link" onClick={() => onAsk(`What replaced ${act.from} Section ${asked} in the ${act.to}?`)}>Ask the assistant</button>
        </div>
      )}
      {state.status === 'found' && <Result key={`${act.id}${asked}`} act={act} asked={asked} result={state.result} onAsk={onAsk} />}

      <section className="shelf">
        <h2>{act.available ? `The ${shelf.length} ${act.from} mappings in the database` : 'Often looked up'}</h2>
        {act.available && <p className="quiet">For anything else in this code, ask the assistant. It can search a much larger set of questions and answers.</p>}
        <ul>
          {shelf.map(([before, after, name]) => (
            <li key={after}>
              <a href={href('sections', act.id, before || after)}>
                <span className="pair"><span className="old">{before || 'New'}</span><ArrowRight size={15} aria-hidden="true" /><span className="new">{after}</span></span>
                <span>{name}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
