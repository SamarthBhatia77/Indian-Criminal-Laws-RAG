import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import CourtArt from './CourtArt';
import Composer from './Composer';
import { COMMON_SECTIONS, HEADLINE_SECTIONS } from '../lib/laws';
import { href } from '../lib/useRoute';

const EXAMPLES = [
  'What replaced sedition?',
  'Where can a Zero FIR be filed?',
  'How did the bail rules change?',
];

// Steps through the examples once, then rests on the first. Hovering or focusing holds it.
function Headline() {
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const last = HEADLINE_SECTIONS.length;

  useEffect(() => {
    if (held || step >= last || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setTimeout(() => setStep((s) => s + 1), 3200);
    return () => clearTimeout(id);
  }, [step, held, last]);

  const [name, before, after] = HEADLINE_SECTIONS[step % last];
  return (
    <h1 onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
      <span key={`a${step}`} className="swap">{name} was Section <s>{before}</s>.</span>
      <span key={`b${step}`} className="swap later">
        Now it is <a href={href('sections', 'ipc', before)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>Section {after}</a>.
      </span>
    </h1>
  );
}

export default function Home({ theme, draft, setDraft, onSend, ready }) {
  return (
    <>
      <section className="hero">
        <CourtArt theme={theme} />
        <div className="hero-copy">
          <Headline />
          <p className="lede">
            India replaced its criminal codes on 1 July 2024. Ask what changed, or look up an old section to find the new one.
          </p>
          <Composer value={draft} onChange={setDraft} onSend={onSend} disabled={!ready} placeholder="Ask about the old or new law" />
          <ul className="examples" aria-label="Example questions">
            {EXAMPLES.map((q) => (
              <li key={q}><button type="button" disabled={!ready} onClick={() => onSend(q)}>{q}</button></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap index-section">
        <header>
          <h2>Sections people still know by their old number</h2>
          <p>Open one to read both texts side by side, with the changes marked.</p>
          <a className="more" href={href('sections')}>Look up another section <ArrowRight size={17} aria-hidden="true" /></a>
        </header>
        <div className="index">
          <div className="index-head" aria-hidden="true"><span>Offence</span><span>IPC</span><span>BNS</span></div>
          <ol>
            {COMMON_SECTIONS.map(([name, before, after]) => (
              <li key={before}>
                <a href={href('sections', 'ipc', before)} aria-label={`${name}: IPC ${before}, now BNS ${after}`}>
                  <span className="name">{name}</span>
                  <span className="old">{before}</span>
                  <span className="new">{after}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
