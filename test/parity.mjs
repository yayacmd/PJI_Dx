/**
 * Parity harness. Runs the JS model over the fixtures produced by
 * reference_pjidx.py and asserts an exact match on score, group, header and
 * text. Integer arithmetic throughout, so the tolerance is zero — any
 * mismatch is a real divergence, not float drift.
 *
 *   python3 test/reference_pjidx.py && node test/parity.mjs
 */
import { readFileSync } from 'node:fs';
import {
  evaluate,
  nextStep,
  prevStep,
  pjidxScore,
  scoreGroup,
  acuityFromDays,
  ACUTE_DAY_CUTOFF,
} from '../src/lib/pjidxModel.js';

let failures = 0;
const fail = (msg) => {
  if (failures < 10) console.error('  FAIL', msg);
  failures += 1;
};

/* --- 1. Fixture parity against the R transcription ---------------------- */
const cases = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));

for (let i = 0; i < cases.length; i += 1) {
  const { in: a, out: want } = cases[i];
  const got = evaluate(a);
  if (
    got.stop !== want.stop ||
    (got.score ?? null) !== (want.score ?? null) ||
    (got.group ?? null) !== (want.group ?? null) ||
    got.header !== want.header ||
    got.text !== want.text
  ) {
    fail(
      `case ${i}: want ${JSON.stringify(want)} got ${JSON.stringify({
        stop: got.stop,
        score: got.score ?? null,
        group: got.group ?? null,
        header: got.header,
        text: got.text,
      })}\n    input ${JSON.stringify(a)}`
    );
  }
}
console.log(`fixtures:          ${cases.length - failures}/${cases.length} exact match`);

/* --- 2. Threshold spot checks ------------------------------------------- */
const eq = (label, got, want) => {
  if (got !== want) fail(`${label}: want ${want}, got ${got}`);
};

eq('acute at 41 days', acuityFromDays(41), 1);
eq('acute at 42 days', acuityFromDays(42), 0);
eq('acute at 43 days', acuityFromDays(43), 0);
eq('ACUTE_DAY_CUTOFF', ACUTE_DAY_CUTOFF, 42);

// Chronic: CRP 11 (2) + ESR 31 (1) + WCC 3001 (3) + PMN 71 (2) = 8 -> high
eq(
  'chronic composite',
  pjidxScore({ acute: 0, crp: 11, esr: 31, wcc: 3001, pmn: 71 }).total,
  8
);
// Acute: ESR and D-dimer are never scored, however high.
eq(
  'acute ignores esr/dimer',
  pjidxScore({ acute: 1, crp: 99, esr: 999, dimer: 9999 }).total,
  0
);
// The grouped 3-point item does not stack.
eq(
  'wcc+le+alpha score once',
  pjidxScore({ acute: 0, wcc: 999999, le: 3, alpha: 1 }).total,
  3
);
eq('null acuity error code', pjidxScore({ acute: null }).total, 901);
eq('bad acuity error code', pjidxScore({ acute: 7 }).total, 902);

// Group boundaries
const full = { acute: 0, crpDone: true, dimerDone: true, esrDone: true, wccDone: true, le: 0, alpha: 0 };
eq('score 2 -> low', scoreGroup(2, full), 'low');
eq('score 3 -> mid', scoreGroup(3, full), 'mid');
eq('score 5 -> mid', scoreGroup(5, full), 'mid');
eq('score 6 -> high', scoreGroup(6, full), 'high');
eq('score 901 -> error', scoreGroup(901, full), 'error');
eq(
  'no serum inflammatory marker -> insufficient',
  scoreGroup(0, { ...full, crpDone: false, dimerDone: false }),
  'na'
);
eq(
  'no synovial marker -> insufficient',
  scoreGroup(0, { ...full, wccDone: false, le: 99, alpha: 99 }),
  'na'
);

/* --- 3. Flow graph ------------------------------------------------------- */
eq('home -> algorithm', nextStep('home', { microgen: false }), 'previous_surgeries');
eq('home -> genomic', nextStep('home', { microgen: true }), 'microgen');
eq('no prior arthroplasty blocks', nextStep('previous_surgeries', { previousSurgery: 0 }), null);
eq('sinus positive short-circuits', nextStep('major_criteria_pt1', { sinus: 1 }), 'results');
eq('sinus negative continues', nextStep('major_criteria_pt1', { sinus: 0 }), 'major_criteria_pt2a');
eq('no cultures skips 2b', nextStep('major_criteria_pt2a', { culturesDone: 0 }), 'index_days');
eq(
  'two same-organism cultures short-circuit',
  nextStep('major_criteria_pt2b', { culturesResult: 2 }),
  'results'
);
eq(
  'other culture results continue',
  nextStep('major_criteria_pt2b', { culturesResult: 3 }),
  'index_days'
);
eq('back from index days', prevStep('index_days', {}), 'major_criteria_pt2a');
eq('purulence ends the wizard', nextStep('intraop_purulence', {}), 'results');

/* --- 4. Major-criteria result mapping ------------------------------------ */
const sinusCase = evaluate({ sinus: 1, microgen: false, indexDays: 10 });
eq('sinus header', sinusCase.header, 'infected');
eq('sinus text', sinusCase.text, 'a_1');
eq('sinus skips scoring', sinusCase.score, null);

const ngsNeg = evaluate({ sinus: 1, microgen: true, microgenResult: 0, indexDays: 10 });
eq('sinus + negative NGS -> reanalyse', ngsNeg.text, 'ngs_2');

/* ------------------------------------------------------------------------ */
if (failures) {
  console.error(`\n${failures} failure(s)`);
  process.exit(1);
}
console.log('spot checks:       all passed');
console.log('\nPARITY OK — max absolute error 0 (exact integer match on every case)');
