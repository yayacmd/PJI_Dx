import { useEffect, useMemo, useState } from 'react';
import { evaluate, nextStep, prevStep } from './lib/pjidxModel';
import { en, buildSummary, RANGES, UNITS } from './lib/pjidxText';
import {
  AlertDialog,
  ChoiceGroup,
  Dialog,
  Icon,
  NavBar,
  Numpad,
  Question,
  ValueToggle,
} from './components/primitives';
import './styles/pjidx.css';

const EMPTY = {
  microgen: false,
  microgenResult: null,
  previousSurgery: null,
  sinus: null,
  culturesDone: null,
  culturesResult: null,
  indexDays: '',
  esrDone: false,
  esr: null,
  crpDone: false,
  crp: null,
  dimerDone: false,
  dimer: null,
  wccDone: false,
  wcc: null,
  pmnDone: false,
  pmn: null,
  le: null,
  alpha: null,
  histology: null,
  purulence: null,
};

const HEADER_TONE = {
  infected: 'danger',
  likely: 'warning',
  not: 'success',
  insufficient: 'warning',
  error99: 'danger',
  errorNull: 'danger',
};

/**
 * @param {object}   props
 * @param {string}   props.logoSrc      small header logo (host-owned asset)
 * @param {string}   props.logoHomeSrc  large home logo
 * @param {object}   props.t            copy bundle; defaults to `en`
 * @param {function} props.onComplete   called with the result once computed
 */
export default function PjidxCalculator({ logoSrc, logoHomeSrc, t = en, onComplete }) {
  const [step, setStep] = useState('home');
  const [a, setA] = useState(EMPTY);
  const [alert, setAlert] = useState(null);
  const [info, setInfo] = useState(null);

  const set = (patch) => setA((prev) => ({ ...prev, ...patch }));
  const reset = () => {
    setA(EMPTY);
    setStep('home');
  };

  const go = (answersOverride) => {
    const merged = { ...a, ...(answersOverride || {}) };
    const target = nextStep(step, merged);
    if (target) setStep(target);
  };

  // Answer + advance in one action, mirroring the original observeEvent(select_*).
  const answer = (patch) => {
    set(patch);
    const merged = { ...a, ...patch };
    const target = nextStep(step, merged);
    if (target) setStep(target);
    return merged;
  };

  const result = useMemo(() => (step === 'results' ? evaluate(a) : null), [step, a]);

  // Surface the result to the host (analytics / logging in the shell app).
  useEffect(() => {
    if (result && onComplete) onComplete(result);
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  const nav = (opts = {}) => (
    <NavBar
      onHome={reset}
      onBack={opts.back === false ? undefined : () => setStep(prevStep(step, a) || 'home')}
      onForward={opts.forward}
    />
  );

  const header = (
    <img className="pjidx-logo" src={logoSrc} alt="PJIDx" />
  );

  const screen = (children, className = '') => (
    <div className={`pjidx-screen ${className}`.trim()}>{children}</div>
  );

  /* ------------------------------------------------------------------ */
  let body;

  switch (step) {
    case 'home':
      body = screen(
        <>
          <div className="pjidx-hero-inner">
            <img className="pjidx-logo pjidx-logo--home" src={logoHomeSrc} alt="PJIDx" />
            <ChoiceGroup
              question="Select a mode"
              choices={[
                { value: 0, label: t.home.algorithm },
                { value: 1, label: t.home.genomic },
              ]}
              value={a.microgen ? 1 : null}
              onChange={(v) => {
                const merged = { ...a, microgen: v === 1 };
                setA(merged);
                setStep(nextStep('home', merged));
              }}
            />
          </div>
          <nav className="pjidx-nav">
            {[
              ['gavel', t.home.disclaimer, () => setInfo(t.disclaimer)],
              ['question', t.home.about, () => setInfo({ ...t.about, isAbout: true })],
              ['comment', t.home.feedback, () => setInfo({ header: t.home.feedback, text: '' })],
            ].map(([icon, label, onClick]) => (
              <button
                key={label}
                type="button"
                className="pjidx-btn pjidx-btn--label"
                onClick={onClick}
              >
                <span className="pjidx-btn--round pjidx-btn">
                  <Icon name={icon} />
                </span>
                {label}
              </button>
            ))}
          </nav>
        </>,
        'pjidx-screen--hero'
      );
      break;

    case 'microgen':
      body = screen(
        <>
          {header}
          <Question>{t.q.microgen}</Question>
          <ChoiceGroup
            question={t.q.microgen}
            choices={t.choices.microgen}
            value={a.microgenResult}
            onChange={(v) => answer({ microgenResult: v })}
          />
          {nav()}
        </>
      );
      break;

    case 'previous_surgeries':
      body = screen(
        <>
          {header}
          <Question>{t.q.previousSurgeries}</Question>
          <ChoiceGroup
            question={t.q.previousSurgeries}
            choices={t.choices.yesNo}
            value={a.previousSurgery}
            onChange={(v) => {
              if (v === 1) answer({ previousSurgery: 1 });
              else {
                set({ previousSurgery: 0 });
                setAlert({ text: t.errors.noPriorArthroplasty });
              }
            }}
          />
          {nav()}
        </>
      );
      break;

    case 'major_criteria_pt1':
      body = screen(
        <>
          {header}
          <Question>{t.q.sinus}</Question>
          <ChoiceGroup
            question={t.q.sinus}
            choices={t.choices.yesNo}
            value={a.sinus}
            onChange={(v) => answer({ sinus: v })}
          />
          {nav()}
        </>
      );
      break;

    case 'major_criteria_pt2a':
      body = screen(
        <>
          {header}
          <Question>{t.q.culturesDone}</Question>
          <ChoiceGroup
            question={t.q.culturesDone}
            choices={t.choices.yesNo}
            value={a.culturesDone}
            onChange={(v) => answer({ culturesDone: v })}
          />
          {nav({
            forward: () =>
              a.culturesDone === null ? setAlert({ text: t.errors.selection }) : go(),
          })}
        </>
      );
      break;

    case 'major_criteria_pt2b':
      body = screen(
        <>
          {header}
          <Question>{t.q.culturesResult}</Question>
          <ChoiceGroup
            question={t.q.culturesResult}
            choices={t.choices.cultures}
            value={a.culturesResult}
            onChange={(v) => answer({ culturesResult: v })}
          />
          {nav({
            forward: () =>
              a.culturesResult === null ? setAlert({ text: t.errors.selection }) : go(),
          })}
        </>
      );
      break;

    case 'index_days':
      body = screen(
        <>
          {header}
          <Question>{t.q.indexDays}</Question>
          <Numpad value={a.indexDays} onChange={(v) => set({ indexDays: v })} />
          {nav({
            forward: () =>
              Number(a.indexDays || 0) === 0 ? setAlert({ text: t.errors.indexDays }) : go(),
          })}
        </>
      );
      break;

    case 'minor_criteria_serum':
      body = screen(
        <>
          {header}
          <Question html={t.q.serum} />
          <div className="pjidx-tests">
            {['esr', 'crp', 'dimer'].map((k) => (
              <ValueToggle
                key={k}
                label={t.labels[k]}
                unit={UNITS[k]}
                range={RANGES[k]}
                prompt={t.prompts[k]}
                placeholder={t.placeholders[k]}
                error={t.errors[k]}
                done={a[`${k}Done`]}
                value={a[k]}
                onCommit={(v) => set({ [k]: v, [`${k}Done`]: true })}
                onClear={() => set({ [k]: null, [`${k}Done`]: false })}
              />
            ))}
          </div>
          {nav({ forward: () => go() })}
        </>
      );
      break;

    case 'minor_criteria_synovial_a':
      body = screen(
        <>
          {header}
          <Question html={t.q.synovial} />
          <div className="pjidx-tests">
            {['wcc', 'pmn'].map((k) => (
              <ValueToggle
                key={k}
                label={t.labels[k]}
                unit={UNITS[k]}
                range={RANGES[k]}
                prompt={t.prompts[k]}
                placeholder={t.placeholders[k]}
                error={t.errors[k]}
                done={a[`${k}Done`]}
                value={a[k]}
                onCommit={(v) => set({ [k]: v, [`${k}Done`]: true })}
                onClear={() => set({ [k]: null, [`${k}Done`]: false })}
              />
            ))}
          </div>
          {nav({ forward: () => go() })}
        </>
      );
      break;

    case 'minor_criteria_synovial_le':
      body = screen(
        <>
          {header}
          <Question>{t.q.le}</Question>
          <ChoiceGroup
            question={t.q.le}
            choices={t.choices.le}
            value={a.le}
            onChange={(v) => answer({ le: v })}
          />
          {nav({ forward: () => go() })}
        </>
      );
      break;

    case 'minor_criteria_synovial_alpha':
      body = screen(
        <>
          {header}
          <Question>{t.q.alpha}</Question>
          <ChoiceGroup
            question={t.q.alpha}
            choices={t.choices.posNeg}
            value={a.alpha}
            onChange={(v) => answer({ alpha: v })}
          />
          {nav({ forward: () => go() })}
        </>
      );
      break;

    case 'minor_criteria_other_b':
      body = screen(
        <>
          {header}
          <Question>{t.q.histology}</Question>
          <ChoiceGroup
            question={t.q.histology}
            choices={t.choices.posNeg}
            value={a.histology}
            onChange={(v) => answer({ histology: v })}
          />
          {nav({ forward: () => go() })}
        </>
      );
      break;

    case 'intraop_purulence':
      body = screen(
        <>
          {header}
          <Question>{t.q.purulence}</Question>
          <ChoiceGroup
            question={t.q.purulence}
            choices={t.choices.purulence}
            value={a.purulence}
            onChange={(v) => answer({ purulence: v })}
          />
          {nav({
            forward: () => (a.purulence === null ? setAlert({ text: t.errors.selection }) : go()),
          })}
        </>
      );
      break;

    case 'results': {
      const tone = HEADER_TONE[result.header] || 'danger';
      const showScore = !result.stop && result.group !== 'na';
      body = screen(
        <>
          {header}
          <div className="pjidx-card">
            <div className={`pjidx-card-header pjidx-card-header--${tone}`}>
              {t.headers[result.header]}
            </div>
            <div className="pjidx-card-body">
              <p className="pjidx-card-text">
                {t.resultsIntro} {t.results[result.text]}
              </p>
              {showScore ? (
                <>
                  <hr className="pjidx-divider" />
                  <p className="pjidx-score">{t.scoreLine(result.score)}</p>
                </>
              ) : null}
              <hr className="pjidx-divider" />
              {result.stop ? (
                <p className="pjidx-score">{t.majorPositive}</p>
              ) : (
                <ul className="pjidx-summary">
                  {buildSummary(a, t).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <NavBar onHome={reset} />
        </>
      );
      break;
    }

    default:
      body = null;
  }

  return (
    <div className="pjidx-root">
      {body}
      {alert ? <AlertDialog text={alert.text} onClose={() => setAlert(null)} /> : null}
      {info ? (
        <Dialog onDismiss={() => setInfo(null)} labelledBy="pjidx-info-title">
          <h2 id="pjidx-info-title">{info.header}</h2>
          <p>
            {info.text}
            {info.isAbout ? (
              <>
                {' '}
                <a href={`mailto:${t.about.email}`}>{t.about.email}</a>.
              </>
            ) : null}
          </p>
          <div className="pjidx-dialog-actions">
            <button type="button" className="pjidx-btn" onClick={() => setInfo(null)}>
              OK
            </button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
