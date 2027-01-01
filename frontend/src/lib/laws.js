// `value` is the name the backend's lookup expects.
export const ACTS = [
  {
    id: 'ipc',
    value: 'IPC to BNS (Substantive)',
    from: 'IPC',
    to: 'BNS',
    fromName: 'Indian Penal Code, 1860',
    toName: 'Bharatiya Nyaya Sanhita, 2023',
    subject: 'Offences and punishments',
    fromCount: 511,
    toCount: 358,
    points: [
      'Sedition is dropped. Section 152 covers acts endangering sovereignty, unity and integrity.',
      'Community service becomes a punishment.',
      'Organised crime and murder by a group get their own provisions.',
    ],
  },
  {
    id: 'crpc',
    value: 'CrPC to BNSS (Procedural)',
    from: 'CrPC',
    to: 'BNSS',
    fromName: 'Code of Criminal Procedure, 1973',
    toName: 'Bharatiya Nagarik Suraksha Sanhita, 2023',
    subject: 'Investigation, arrest and trial',
    fromCount: 484,
    toCount: 531,
    points: [
      'A Zero FIR can be registered at any police station in India.',
      'Search and seizure must be recorded on audio and video.',
      'Charge sheets and judgments have tighter time limits.',
    ],
    // The local database only maps these sections for this Act
    available: [
      ['154', '173', 'First information report'],
      ['167', '187', 'Custody during investigation'],
      ['173(8)', '193(9)', 'Further investigation'],
      ['260', '283', 'Summary trials'],
      ['438', '482', 'Anticipatory bail'],
      [null, '530', 'Trials by electronic means'],
    ],
  },
  {
    id: 'iea',
    value: 'IEA to BSA (Evidence)',
    from: 'IEA',
    to: 'BSA',
    fromName: 'Indian Evidence Act, 1872',
    toName: 'Bharatiya Sakshya Adhiniyam, 2023',
    subject: 'What counts as proof',
    fromCount: 167,
    toCount: 170,
    points: [
      'Electronic records, including device logs and messages, can be primary evidence.',
      'Electronic evidence has a standard certificate format.',
      'Oral evidence can be given electronically.',
    ],
    available: [
      ['62', '57', 'Primary evidence'],
      ['63', '58', 'Secondary evidence'],
      ['65B', '63', 'Electronic records'],
      ['133', '138', 'Accomplice testimony'],
    ],
  },
];

export const actById = (id) => ACTS.find((a) => a.id === id) || ACTS[0];

// All pairs below are in the local database.
export const COMMON_SECTIONS = [
  ['Murder', '302', '103'],
  ['Attempt to murder', '307', '109'],
  ['Death by negligence', '304A', '106'],
  ['Dowry death', '304B', '80'],
  ['Rape', '376', '64'],
  ['Cruelty by husband or relatives', '498A', '85'],
  ['Theft', '379', '303'],
  ['Cheating', '420', '318(4)'],
  ['Common intention', '34', '3(5)'],
  ['Armed unlawful assembly', '144', '189(4)'],
];

export const HEADLINE_SECTIONS = [
  ['Murder', '302', '103'],
  ['Cheating', '420', '318(4)'],
  ['Theft', '379', '303'],
  ['Dowry death', '304B', '80'],
  ['Attempt to murder', '307', '109'],
];

export const CHANGES = [
  {
    theme: 'Filing an FIR',
    section: 'BNSS 173',
    before: 'Registered at the police station with jurisdiction. Zero FIRs existed in practice but were slow.',
    after: 'A Zero FIR is part of the statute. An FIR can be filed electronically and signed within 3 days.',
  },
  {
    theme: 'Sedition',
    section: 'BNS 152',
    before: 'IPC 124A punished exciting disaffection towards the government.',
    after: 'Dropped. Section 152 targets acts endangering the sovereignty, unity and integrity of India.',
  },
  {
    theme: 'Organised crime',
    section: 'BNS 111',
    before: 'No definition in the IPC. States relied on their own Acts, such as MCOCA.',
    after: 'Defined and punished in the general code, including crime syndicates.',
  },
  {
    theme: 'Terrorist acts',
    section: 'BNS 113',
    before: 'Handled under special laws such as the UAPA.',
    after: 'Also an offence under the general penal code.',
  },
  {
    theme: 'Electronic evidence',
    section: 'BSA 57, 63',
    before: 'Treated mainly as secondary evidence, with a certificate under Section 65B(4).',
    after: 'Electronic records from proper custody can be primary evidence. The certificate has a set format.',
  },
  {
    theme: 'Appearing at trial',
    section: 'BNSS 530',
    before: 'Physical presence was the norm. Video testimony was used unevenly.',
    after: 'Trials, inquiries and recording of evidence may be held electronically.',
  },
  {
    theme: 'Police custody',
    section: 'BNSS 187',
    before: 'Limited to the first 15 days after arrest.',
    after: 'The 15 days can be spread over the first 40 or 60 days, depending on the offence.',
  },
];

const isNumbered = (s) => /\d/.test(s || '');
export const isRepealed = (s) => /repeal|omitted|deleted/i.test(s || '') && !isNumbered(s);

// Turns a retrieved document into something short enough for a margin note.
export function describeSource(cite) {
  const meta = cite.metadata || {};
  const [from = '', to = ''] = (meta.law_type || '').split('-');
  const isQa = Boolean(meta.is_qa) || /-QA$/.test(meta.law_type || '');
  const act = ACTS.find((a) => a.from === from);
  const oldNo = isNumbered(meta.old_section) ? meta.old_section : null;
  const newNo = isNumbered(meta.new_section) ? meta.new_section : null;
  const heading = isRepealed(meta.new_heading) || !meta.new_heading ? meta.old_heading : meta.new_heading;
  const text = (cite.content || '')
    .replace(/^(Act|Law Type|Section):.*\n/gm, '')
    .trim();
  return { from, to, oldNo, newNo, isQa, act, heading, text, repealed: !isQa && !newNo };
}
