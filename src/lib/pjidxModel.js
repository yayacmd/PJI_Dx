/**
 * PJIDx clinical model — framework-agnostic.
 *
 * Direct port of www/pjidx_functions.R + the scoring/branching block in server.R
 * (ICM 2018 PJI definition, as implemented by the original Shiny app).
 *
 * PARITY RULE: this module reproduces the ORIGINAL app's behaviour exactly,
 * including the places where it diverges from the published 2018 table.
 * Those divergences are listed in PARITY.md and gated behind nothing — do not
 * "fix" them here without a decision from the clinical owner.
 */

/** Days since index arthroplasty below which the presentation is scored as acute. */
export const ACUTE_DAY_CUTOFF = 42;

/** Sentinel used by the original app for "not done / not available". */
export const NOT_DONE = 99;

/**
 * Cutoffs, as in pjidx_score(). `null` = not scored in that presentation.
 * NOTE: the R source sets esr_cut = 30 and dimer_cut = 0 in the acute branch
 * but never reads them; they are null here to make that explicit.
 */
export const THRESHOLDS = {
  acute: { crp: 100, esr: null, dimer: null, wcc: 10000, pmn: 90, le: 3, alpha: 1 },
  chronic: { crp: 10, esr: 30, dimer: 860, wcc: 3000, pmn: 70, le: 3, alpha: 1 },
};

/** Error codes returned in the score slot by the original function. */
export const SCORE_ERR_NULL_ACUTE = 901;
export const SCORE_ERR_BAD_ACUTE = 902;

const num = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v));

/**
 * @param {number} days  days since index arthroplasty
 * @returns {0|1} 1 = acute, 0 = chronic
 */
export function acuityFromDays(days) {
  return num(days) < ACUTE_DAY_CUTOFF ? 1 : 0;
}

/**
 * Minor-criteria score.
 *
 * Values for tests that were not performed are passed as 0 (numeric tests) or
 * 99 (categorical), matching how server.R collapses un-toggled inputs.
 *
 * @returns {{total:number, points:Object, error?:number}}
 */
export function pjidxScore({
  acute,
  esr = 0,
  crp = 0,
  dimer = 0,
  wcc = 0,
  pmn = 0,
  le = NOT_DONE,
  alpha = NOT_DONE,
  culture = NOT_DONE,
  histology = NOT_DONE,
  intraopPurulence = NOT_DONE,
}) {
  if (acute === null || acute === undefined) {
    return { total: SCORE_ERR_NULL_ACUTE, points: {}, error: SCORE_ERR_NULL_ACUTE };
  }
  const a = num(acute);
  if (a !== 1 && a !== 0) {
    return { total: SCORE_ERR_BAD_ACUTE, points: {}, error: SCORE_ERR_BAD_ACUTE };
  }

  const cut = a === 1 ? THRESHOLDS.acute : THRESHOLDS.chronic;
  const points = {};

  if (a === 1) {
    // Acute: CRP only. ESR and D-dimer are not scored.
    if (num(crp) > cut.crp) points.crp = 2;
  } else {
    if (num(crp) > cut.crp || num(dimer) > cut.dimer) points.crp = 2;
    if (num(esr) > cut.esr) points.esr = 1;
  }

  // Grouped 3-point item: synovial WCC OR leukocyte esterase OR alpha-defensin.
  // (Published table scores alpha-defensin separately — see PARITY.md #1.)
  if (num(wcc) > cut.wcc || num(le) === cut.le || num(alpha) === cut.alpha) {
    points.wle = 3;
  }
  if (num(pmn) > cut.pmn) points.pmn = 2;
  if (num(culture) === 1) points.culture = 2;
  if (num(histology) === 1) points.histology = 3;
  if (num(intraopPurulence) === 1) points.purulence = 3;

  const total = Object.values(points).reduce((s, v) => s + v, 0);
  return { total, points };
}

/**
 * Is there enough data on the table for the score to mean anything?
 * Mirrors the guard in server.R, including R's `&` binding tighter than `|`:
 *   (crpOff & dimerOff) | (chronic & esrOff) | (wccOff & le==99 & alpha==99)
 */
export function isInsufficient({ acute, crpDone, dimerDone, esrDone, wccDone, le, alpha }) {
  return (
    (!crpDone && !dimerDone) ||
    (num(acute) === 0 && !esrDone) ||
    (!wccDone && num(le) === NOT_DONE && num(alpha) === NOT_DONE)
  );
}

/**
 * Bucket the score. Reproduces server.R: the `< 3` short-circuit runs the
 * sufficiency guard first, otherwise cut(breaks = c(0,2,5,100,1000), right = TRUE).
 * @returns {'na'|'low'|'mid'|'high'|'error'}
 */
export function scoreGroup(total, sufficiencyCtx) {
  if (total < 3) {
    return isInsufficient(sufficiencyCtx) ? 'na' : 'low';
  }
  if (total <= 5) return 'mid';
  if (total <= 100) return 'high';
  if (total <= 1000) return 'error';
  return 'error'; // R yields NA above 1000; unreachable from real input
}

/** Header keys → the three result banners plus error/insufficient states. */
export const HEADERS = {
  infected: 'infected',
  likely: 'likely',
  not: 'not',
  insufficient: 'insufficient',
  error99: 'error99',
  errorNull: 'errorNull',
};

/**
 * Map a score group to {header, text} keys.
 * `microgen` = user chose the "Interpret Genomic Results" entry path.
 * `microgenResult` = 0 negative, 1 positive (the UI only offers these two).
 */
export function interpret({ group, microgen, microgenResult }) {
  if (group === 'error') return { header: 'error99', text: 'error99' };
  if (!group) return { header: 'errorNull', text: 'errorNull' };
  if (group === 'na') return { header: 'insufficient', text: 'insufficient' };

  if (!microgen) {
    return {
      header: { high: 'infected', mid: 'likely', low: 'not' }[group],
      text: { high: 'a_1', mid: 'a_2', low: 'a_3' }[group],
    };
  }
  if (num(microgenResult) > 0) {
    return {
      header: { high: 'infected', mid: 'likely', low: 'likely' }[group],
      text: { high: 'ngs_1', mid: 'ngs_3', low: 'ngs_3' }[group],
    };
  }
  return {
    header: { high: 'likely', mid: 'not', low: 'not' }[group],
    text: { high: 'ngs_2', mid: 'ngs_4', low: 'ngs_4' }[group],
  };
}

/**
 * Major criteria are met (sinus tract, or 2+ positive cultures of the same
 * organism) — the algorithm stops and reports infected without scoring.
 */
export function interpretMajor({ microgen, microgenResult }) {
  if (!microgen) return { header: 'infected', text: 'a_1' };
  return {
    header: 'infected',
    text: num(microgenResult) > 0 ? 'ngs_1' : 'ngs_2',
  };
}

/**
 * Collapse raw wizard answers into the shape pjidxScore() expects.
 * Mirrors the `observe({...})` block in server.R.
 */
export function deriveInputs(a) {
  const acute = acuityFromDays(a.indexDays);
  const singleCulture =
    num(a.culturesDone) === 1
      ? a.culturesResult === null || a.culturesResult === undefined
        ? NOT_DONE
        : num(a.culturesResult) === 1 || num(a.culturesResult) === 3
          ? 1
          : 0
      : NOT_DONE;

  return {
    acute,
    esr: a.esrDone ? num(a.esr) : 0,
    crp: a.crpDone ? num(a.crp) : 0,
    dimer: a.dimerDone ? num(a.dimer) : 0,
    wcc: a.wccDone ? num(a.wcc) : 0,
    pmn: a.pmnDone ? num(a.pmn) : 0,
    le: a.le ?? NOT_DONE,
    alpha: a.alpha ?? NOT_DONE,
    culture: singleCulture,
    histology: a.histology ?? NOT_DONE,
    intraopPurulence: a.purulence ?? NOT_DONE,
  };
}

/**
 * Full evaluation: answers in, result out. Single entry point for the UI.
 */
export function evaluate(answers) {
  if (answers.sinus === 1 || num(answers.culturesResult) === 2) {
    return {
      stop: true,
      score: null,
      group: null,
      ...interpretMajor(answers),
    };
  }
  const derived = deriveInputs(answers);
  const { total, points } = pjidxScore(derived);
  const group = scoreGroup(total, {
    acute: derived.acute,
    crpDone: !!answers.crpDone,
    dimerDone: !!answers.dimerDone,
    esrDone: !!answers.esrDone,
    wccDone: !!answers.wccDone,
    le: derived.le,
    alpha: derived.alpha,
  });
  return {
    stop: false,
    score: total,
    points,
    group,
    acute: derived.acute,
    derived,
    ...interpret({ group, microgen: answers.microgen, microgenResult: answers.microgenResult }),
  };
}

/* ------------------------------------------------------------------ */
/* Flow graph                                                          */
/* ------------------------------------------------------------------ */

export const STEPS = [
  'home',
  'microgen',
  'previous_surgeries',
  'major_criteria_pt1',
  'major_criteria_pt2a',
  'major_criteria_pt2b',
  'index_days',
  'minor_criteria_serum',
  'minor_criteria_synovial_a',
  'minor_criteria_synovial_le',
  'minor_criteria_synovial_alpha',
  'minor_criteria_other_b',
  'intraop_purulence',
  'results',
];

/**
 * Next step given the current step and the answers so far.
 * Returns 'results' when the algorithm terminates.
 */
export function nextStep(step, a) {
  switch (step) {
    case 'home':
      return a.microgen ? 'microgen' : 'previous_surgeries';
    case 'microgen':
      return 'previous_surgeries';
    case 'previous_surgeries':
      return num(a.previousSurgery) === 1 ? 'major_criteria_pt1' : null; // null = blocked
    case 'major_criteria_pt1':
      return num(a.sinus) === 1 ? 'results' : 'major_criteria_pt2a';
    case 'major_criteria_pt2a':
      return num(a.culturesDone) === 1 ? 'major_criteria_pt2b' : 'index_days';
    case 'major_criteria_pt2b':
      return num(a.culturesResult) === 2 ? 'results' : 'index_days';
    case 'index_days':
      return 'minor_criteria_serum';
    case 'minor_criteria_serum':
      return 'minor_criteria_synovial_a';
    case 'minor_criteria_synovial_a':
      return 'minor_criteria_synovial_le';
    case 'minor_criteria_synovial_le':
      return 'minor_criteria_synovial_alpha';
    case 'minor_criteria_synovial_alpha':
      return 'minor_criteria_other_b';
    case 'minor_criteria_other_b':
      return 'intraop_purulence';
    case 'intraop_purulence':
      return 'results';
    default:
      return null;
  }
}

/** Back target for each step (mirrors the original back buttons). */
export function prevStep(step, a) {
  switch (step) {
    case 'microgen':
      return 'home';
    case 'previous_surgeries':
      return a.microgen ? 'microgen' : 'home';
    case 'major_criteria_pt1':
      return 'previous_surgeries';
    case 'major_criteria_pt2a':
      return 'major_criteria_pt1';
    case 'major_criteria_pt2b':
      return 'major_criteria_pt2a';
    case 'index_days':
      return 'major_criteria_pt2a';
    case 'minor_criteria_serum':
      return 'index_days';
    case 'minor_criteria_synovial_a':
      return 'minor_criteria_serum';
    case 'minor_criteria_synovial_le':
      return 'minor_criteria_synovial_a';
    case 'minor_criteria_synovial_alpha':
      return 'minor_criteria_synovial_le';
    case 'minor_criteria_other_b':
      return 'minor_criteria_synovial_alpha';
    case 'intraop_purulence':
      return 'minor_criteria_other_b';
    default:
      return null;
  }
}
