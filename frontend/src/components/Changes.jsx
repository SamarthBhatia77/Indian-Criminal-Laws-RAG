import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ACTS, CHANGES } from '../lib/laws';
import { href } from '../lib/useRoute';

const LONGEST = 531;

// One line per section, drawn to the same scale for every Act.
function Ticks({ count, kind, label }) {
  const d = Array.from({ length: count }, (_, i) => `M${i + 0.5} 0V${i % 50 === 0 ? 26 : 17}`).join('');
  return (
    <div className={`ticks ${kind}`}>
      <div className="ticks-label"><span>{label}</span><b>{count}</b></div>
      <svg viewBox={`0 0 ${LONGEST} 26`} preserveAspectRatio="none" role="img" aria-label={`${label}: ${count} sections`}>
        <path d={d} />
      </svg>
    </div>
  );
}

export default function Changes() {
  return (
    <div className="wrap changes">
      <header className="page-head">
        <h1>What changed on 1 July 2024</h1>
        <p>Three new codes replaced three old ones. Each line below is one section, so you can see how much longer or shorter each code became.</p>
      </header>

      {ACTS.map((act) => (
        <section key={act.id} className="act">
          <div className="act-head">
            <h2>{act.subject}</h2>
            <a className="more" href={href('sections', act.id)}>{act.from} to {act.to} lookup <ArrowRight size={17} aria-hidden="true" /></a>
          </div>
          <Ticks count={act.fromCount} kind="old" label={act.fromName} />
          <Ticks count={act.toCount} kind="new" label={act.toName} />
          <ul className="points">{act.points.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      ))}

      <section className="ledger">
        <h2>Seven changes, before and after</h2>
        <dl>
          {CHANGES.map((c) => (
            <div key={c.theme} className="ledger-row">
              <dt>{c.theme}<span>{c.section}</span></dt>
              <dd className="old"><b>Before</b>{c.before}</dd>
              <dd className="new"><b>Now</b>{c.after}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
