/**
 * All PJIDx copy, ported verbatim from www/pjidx_text.R.
 * Kept as a flat object so it can be swapped for a locale bundle later
 * (same shape as the ICM Assistant i18n module).
 */

export const UNITS = {
  esr: 'mm/hr',
  crp: 'mg/L',
  dimer: 'ng/ml',
  wcc: 'cells/\u00B5L',
  pmn: '%',
};

export const RANGES = {
  esr: { min: 0, max: 1000 },
  crp: { min: 0, max: 1000 },
  dimer: { min: 0, max: 10000 },
  wcc: { min: 0, max: 100000 },
  pmn: { min: 0, max: 100 },
};

const group = (n) => n.toLocaleString('en-US');

export const en = {
  appTitle: 'PJIDx',

  // Home
  home: {
    algorithm: 'PJI Diagnosis Algorithm',
    genomic: 'Interpret Genomic Results',
    disclaimer: 'Disclaimer',
    about: 'About',
    feedback: 'Feedback',
    home: 'Home',
  },

  disclaimer: {
    header: 'Disclaimer',
    text:
      'In 2018, the international consensus meeting on periprosthetic Joint Infection (PJI) was held in Philadelphia, United States. More than 650 experts from 150 societies across the world contributed to this effort. These experts discussed and voted on various aspects of care and management of periprosthetic joint infection. With knowledge capitalized from efforts by two other organizations, namely the American Academy of Orthopaedic Surgeons and the Musculoskeletal Infection Society the consensus meeting produced new diagnostic criteria and an algorithm for diagnosis of PJI. Based on this new criteria and algorithm we have created this application to aid in diagnosis and managing patients with painful prosthetic joints suspected of infection, regardless of their geographical location. This application works as a convenient tool to deliver expert knowledge to the patient bedside. This App has been developed to distribute the expert opinions from consensus meeting and should not be considered as a declaration of standard of care. Clinicians should exercise their knowledge and clinical acumen in making decisions related to each individual. In some circumstances, this may require implementation of care that differs from what may be suggested by this application. The ultimate decision regarding periprosthetic joint infection diagnosis must be made considering all circumstances presented by the patient and the needs and resources particular to the locality or institution. Therefore, we cannot accept any responsibility for unforeseen circumstances that might arise as a result of implementing the suggestions of this Application. Please note that the recommendations by this app do not apply to reimplantation cases.',
  },

  about: {
    header: 'About PJIDx',
    text:
      'Periprosthetic joint infection diagnosis (PJIDx) application is a calculator based on updated guidelines by 2018 international consensus meeting on periprosthetic joint infection. This calculator intended to use by healthcare professionals for diagnosing PJI following joint arthroplasty. Currently only hip and knee joints are addressed by this calculator. App uses various clinical and biomarker findings in its algorithm. App also helps interpret genomic results obtained from MicrogenDx. If you have any further question please send them to',
    email: 'icm.philadelphia@gmail.com',
  },

  // Questions
  q: {
    microgen: 'Microgen Testing Results:',
    previousSurgeries: 'Does this patient have previous arthroplasty on hip or knee?',
    sinus:
      'Does the patient have a sinus tract communicating with the prosthesis OR is the prosthesis visible?',
    culturesDone: 'Are microbiological cultures of tissue or synovial fluid done?',
    culturesResult: 'If yes, please select one of the following options:',
    indexDays: 'Approximately how far from index arthroplasty is this patient (days)?',
    serum: 'Which of the following <u>serum</u> testing have you performed? <br>Please select:',
    synovial:
      'Which of the following <u>synovial</u> testing have you performed? <br>Please select:',
    le: 'Synovial Leukocyte Esterase:',
    alpha: 'Synovial \u03B1-Defensin:',
    histology: 'Histology:',
    purulence: 'Was intraoperative purulence observed in the joint?',
  },

  // Answer sets — value is the numeric code the model expects.
  choices: {
    yesNo: [
      { value: 1, label: 'YES' },
      { value: 0, label: 'NO' },
    ],
    microgen: [
      { value: 1, label: 'Positive' },
      { value: 0, label: 'Negative' },
    ],
    cultures: [
      { value: 0, label: 'Culture(s) negative' },
      { value: 1, label: 'One positive culture' },
      { value: 2, label: '2+ positive cultures<br>of the same organism' },
      { value: 3, label: '2+ positive cultures<br>of two different organisms' },
    ],
    le: [
      { value: 99, label: 'Not done' },
      { value: 0, label: '-' },
      { value: 1, label: 'Trace' },
      { value: 2, label: '+' },
      { value: 3, label: '++' },
    ],
    posNeg: [
      { value: 99, label: 'Not done' },
      { value: 0, label: 'Negative' },
      { value: 1, label: 'Positive' },
    ],
    purulence: [
      { value: 99, label: 'Not available' },
      { value: 0, label: 'Negative' },
      { value: 1, label: 'Positive' },
    ],
  },

  labels: {
    esr: 'ESR',
    crp: 'CRP',
    dimer: 'D-dimer',
    wcc: 'WCC',
    pmn: 'PMN%',
    serumPage: 'Serum Testing',
    synovialA: 'Synovial Testing (page 1/3)',
    synovialLe: 'Synovial Testing (page 2/3)',
    synovialAlpha: 'Synovial Testing (page 3/3)',
    other: 'Others',
    purulencePage: 'Intraoperative Findings',
    resultsPage: 'Based on Information Provided',
    nothingEntered: 'Nothing entered',
  },

  prompts: {
    esr: `Enter ESR results (${UNITS.esr})`,
    crp: `Enter CRP results (${UNITS.crp})`,
    dimer: `Enter D-dimer results (${UNITS.dimer})`,
    wcc: `Enter WCC results (${UNITS.wcc})`,
    pmn: `Enter PMN results (${UNITS.pmn})`,
  },

  placeholders: Object.fromEntries(
    Object.entries(RANGES).map(([k, r]) => [
      k,
      `Enter value between ${r.min} and ${group(r.max)}`,
    ])
  ),

  errors: {
    ...Object.fromEntries(
      Object.entries(RANGES).map(([k, r]) => [
        k,
        `Must enter numeric value between ${r.min}-${group(r.max)}`,
      ])
    ),
    selection: 'Please make a selection',
    indexDays: 'Number must be greater than 0',
    noPriorArthroplasty:
      'Thank you for your interest in PJIDx. However, this app is only intended for patients with previous hip or knee arthroplasty.',
  },

  // Result banners
  headers: {
    infected: 'Infected',
    likely: 'More Information/Tests Needed',
    not: 'Not Infected',
    insufficient: 'Insufficient Information for Algorithm',
    error99: 'Error 99',
    errorNull: 'Error null',
  },

  results: {
    a_1: 'This patient is infected',
    a_2: 'Consider sending sample for NGS and doing all noted not done tests',
    a_3: 'This patient is not infected',
    ngs_1:
      'The joint is most likely infected. Organism(s) isolated most likely represent pathogen(s).',
    ngs_2:
      'The joint is most likely infected. Please contact MicrogenDx to reanalyze the sample as potential pathogen(s) may have been missed.',
    ngs_3:
      'The joint is likely not infected. Organism(s) isolated may represent commensals or microbiome.',
    ngs_4: 'The joint is not infected',
    error99: 'error 99',
    errorNull: 'error is NULL',
    insufficient: 'Not enough tests reported to assess likelihood of infection',
  },

  resultsIntro: 'Based on the information you entered:',
  scoreLine: (n) => `Minor criteria score is: ${n}`,
  majorPositive: 'Major criteria is positive',

  // Summary lines
  summary: {
    indexDays: (d) => `Prior arthroplasty (days): ${d}`,
    microgenNeg: 'Microgen results were negative',
    microgenPos: 'Microgen positive for single organism',
    microgenPosMulti: 'Microgen positive for multiple organisms',
    esr: (v) => `ESR: ${v} ${UNITS.esr}`,
    crp: (v) => `CRP: ${v} ${UNITS.crp}`,
    dimer: (v) => `D-Dimer: ${v} ${UNITS.dimer}`,
    wcc: (v) => `WCC: ${v} ${UNITS.wcc}`,
    pmn: (v) => `PMN: ${v}${UNITS.pmn}`,
    esrNa: 'Serum ESR not tested',
    crpNa: 'Serum CRP not tested',
    dimerNa: 'Serum D-dimer not tested',
    wccNa: 'Synovial WCC not tested',
    pmnNa: 'Synovial PMN not tested',
    le: {
      99: 'Synovial LE not tested',
      0: 'LE: Negative',
      1: 'LE: Trace',
      2: 'LE: +',
      3: 'LE: ++',
    },
    alpha: {
      99: 'Synovial \u03B1-Defensin not tested',
      0: '\u03B1-Defensin: Negative',
      1: '\u03B1-Defensin: Positive',
    },
    cultureSingle: 'Single positive culture',
    cultureDouble: '2+ positive cultures of two different organisms',
    cultureNeg: 'Cultures negative',
    cultureNa: 'Microbiological cultures of tissue or synovial fluid not tested',
    histologyPos: 'Positive histology',
    histologyNeg: 'Negative histology',
    histologyNa: 'Histology not performed',
    purulencePos: 'Intraoperative purulence observed',
    purulenceNeg: 'Negative for intraoperative purulence',
    purulenceNa: 'Evidence of intraoperative purulence not available',
    none: 'No positive results reported',
  },
};

/**
 * Build the result summary list. Ported from output$input_summary in server.R,
 * with NULL-guards added (the original threw when an answer was skipped).
 */
export function buildSummary(answers, t = en) {
  const s = t.summary;
  const out = [];
  const n = (v) => Number(v);

  out.push(s.indexDays(n(answers.indexDays)));

  if (answers.microgen && answers.microgenResult !== null && answers.microgenResult !== undefined) {
    if (n(answers.microgenResult) === 1) out.push(s.microgenPos);
    else if (n(answers.microgenResult) === 2) out.push(s.microgenPosMulti);
    else if (n(answers.microgenResult) === 0) out.push(s.microgenNeg);
  }

  if (n(answers.culturesDone) !== 1) out.push(s.cultureNa);
  else if (n(answers.culturesResult) === 1) out.push(s.cultureSingle);
  else if (n(answers.culturesResult) === 3) out.push(s.cultureDouble);
  else if (n(answers.culturesResult) === 0) out.push(s.cultureNeg);
  else out.push(s.cultureNa);

  out.push(answers.esrDone ? s.esr(answers.esr) : s.esrNa);
  out.push(answers.crpDone ? s.crp(answers.crp) : s.crpNa);
  out.push(answers.dimerDone ? s.dimer(answers.dimer) : s.dimerNa);
  out.push(answers.wccDone ? s.wcc(answers.wcc) : s.wccNa);
  out.push(answers.pmnDone ? s.pmn(answers.pmn) : s.pmnNa);
  out.push(s.le[answers.le ?? 99] ?? s.le[99]);
  out.push(s.alpha[answers.alpha ?? 99] ?? s.alpha[99]);

  const h = answers.histology ?? 99;
  out.push(n(h) === 1 ? s.histologyPos : n(h) === 0 ? s.histologyNeg : s.histologyNa);

  const p = answers.purulence ?? 99;
  out.push(n(p) === 1 ? s.purulencePos : n(p) === 0 ? s.purulenceNeg : s.purulenceNa);

  return out;
}
