import { useEffect, useRef, useState } from 'react';

/* --------------------------------------------------------------------------
   Icons — inline so the component carries no icon-font dependency.
   -------------------------------------------------------------------------- */
const PATHS = {
  home: 'M12 3 2 12h3v8h6v-6h2v6h6v-8h3z',
  left: 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z',
  right: 'M8.6 16.6 10 18l6-6-6-6-1.4 1.4L13.2 12z',
  gavel: 'M4 20h10v2H4zM6.3 9.9 9.1 7l7.1 7.1-2.9 2.8zM13.4 2.8l4.2 4.3-2.1 2.1-4.3-4.2zM17.7 7.1l4.2 4.2-2.1 2.1-4.2-4.2z',
  question:
    'M11 18h2v-2h-2zm1-16a8 8 0 0 0-8 8h2a6 6 0 1 1 6 6v-2.5c2.2 0 4-1.8 4-4a4 4 0 0 0-8 0h2a2 2 0 1 1 4 0c0 1.1-.9 2-2 2h-2V20h2a8 8 0 0 0 0-16z',
  comment: 'M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z',
  backspace:
    'M22 3H7L1 12l6 9h15a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-3.6 12L17 16.4 13.6 13 10.2 16.4 8.8 15l3.4-3.4L8.8 8.2 10.2 6.8l3.4 3.4L17 6.8l1.4 1.4-3.4 3.4z',
};

export function Icon({ name, title }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title ? <title>{title}</title> : null}
      <path d={PATHS[name]} />
    </svg>
  );
}

/* --------------------------------------------------------------------------
   ChoiceGroup — replaces shinyWidgets::radioGroupButtons.
   Some labels carry <br> from the original copy, hence the html escape hatch.
   -------------------------------------------------------------------------- */
export function ChoiceGroup({ name, question, choices, value, onChange }) {
  return (
    <div className="pjidx-choices" role="radiogroup" aria-label={stripTags(question)}>
      {choices.map((c) => (
        <button
          key={c.value}
          type="button"
          role="radio"
          aria-checked={value === c.value}
          className="pjidx-choice"
          onClick={() => onChange(c.value)}
          dangerouslySetInnerHTML={{ __html: c.label }}
        />
      ))}
    </div>
  );
}

export function Question({ html, children }) {
  if (html) return <h1 className="pjidx-question" dangerouslySetInnerHTML={{ __html: html }} />;
  return <h1 className="pjidx-question">{children}</h1>;
}

const stripTags = (s = '') => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/* --------------------------------------------------------------------------
   ValueToggle — replaces prettyToggle + modalDialog(numericInput).
   Toggling on opens a numeric prompt; cancel or an invalid value leaves the
   toggle off, matching the original esr_cancel / esr_ok behaviour.
   -------------------------------------------------------------------------- */
export function ValueToggle({ label, unit, value, done, range, prompt, placeholder, error, onCommit, onClear }) {
  const [open, setOpen] = useState(false);

  const display = done && value !== null && value !== '' ? `${Number(value).toLocaleString('en-US')} ${unit}` : '';

  return (
    <div className="pjidx-test-row">
      <span className="pjidx-test-label">{label}</span>
      <button
        type="button"
        className="pjidx-toggle"
        aria-pressed={!!done}
        aria-label={`${label}${done ? `: ${display}` : ''}`}
        onClick={() => (done ? onClear() : setOpen(true))}
      >
        <span className="pjidx-toggle-dot" />
        <span>{display}</span>
      </button>
      {open ? (
        <NumericDialog
          title={prompt}
          placeholder={placeholder}
          error={error}
          range={range}
          onCancel={() => setOpen(false)}
          onOk={(v) => {
            setOpen(false);
            onCommit(v);
          }}
        />
      ) : null}
    </div>
  );
}

function NumericDialog({ title, placeholder, error, range, onCancel, onOk }) {
  const [raw, setRaw] = useState('');
  const [invalid, setInvalid] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submit = () => {
    const v = Number(raw);
    if (raw === '' || Number.isNaN(v) || v < range.min || v > range.max) {
      setInvalid(true);
      return;
    }
    onOk(v);
  };

  return (
    <Dialog onDismiss={onCancel} labelledBy="pjidx-numeric-title">
      <h2 id="pjidx-numeric-title">{title}</h2>
      <input
        ref={inputRef}
        className="pjidx-input"
        type="number"
        inputMode="decimal"
        min={range.min}
        max={range.max}
        value={raw}
        onChange={(e) => {
          setRaw(e.target.value);
          setInvalid(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
      />
      <p className="pjidx-hint">{placeholder}</p>
      {invalid ? <p className="pjidx-error">{error}</p> : null}
      <div className="pjidx-dialog-actions">
        <button type="button" className="pjidx-btn pjidx-btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="pjidx-btn" onClick={submit}>
          OK
        </button>
      </div>
    </Dialog>
  );
}

/* --------------------------------------------------------------------------
   Numpad — replaces the 12 actionButtons + rv$numpad_output accumulator.
   -------------------------------------------------------------------------- */
export function Numpad({ value, onChange, maxDigits = 5 }) {
  const press = (d) => {
    const next = value === '0' || value === '' ? String(d) : value + String(d);
    if (next.length <= maxDigits) onChange(next);
  };
  return (
    <>
      <div className="pjidx-readout" aria-live="polite">
        {value === '' ? '0' : value}
      </div>
      <div className="pjidx-keypad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button key={d} type="button" className="pjidx-key" onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button
          type="button"
          className="pjidx-key pjidx-key--fn"
          aria-label="Backspace"
          onClick={() => onChange(value.slice(0, -1))}
        >
          <Icon name="backspace" />
        </button>
        <button type="button" className="pjidx-key" onClick={() => press(0)}>
          0
        </button>
        <button
          type="button"
          className="pjidx-key pjidx-key--fn"
          aria-label="Clear"
          onClick={() => onChange('')}
        >
          CL
        </button>
      </div>
    </>
  );
}

/* --------------------------------------------------------------------------
   Dialog / AlertDialog — replace modalDialog and sendSweetAlert.
   -------------------------------------------------------------------------- */
export function Dialog({ children, onDismiss, labelledBy, dismissOnBackdrop = true }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onDismiss?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  return (
    <div
      className="pjidx-backdrop"
      onClick={dismissOnBackdrop ? (e) => e.target === e.currentTarget && onDismiss?.() : undefined}
    >
      <div className="pjidx-dialog" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>
  );
}

export function AlertDialog({ title, html, text, onClose }) {
  return (
    <Dialog onDismiss={onClose} labelledBy="pjidx-alert-title" dismissOnBackdrop={false}>
      {title ? <h2 id="pjidx-alert-title">{title}</h2> : null}
      {html ? <p dangerouslySetInnerHTML={{ __html: html }} /> : <p>{text}</p>}
      <div className="pjidx-dialog-actions">
        <button type="button" className="pjidx-btn" onClick={onClose}>
          OK
        </button>
      </div>
    </Dialog>
  );
}

/* --------------------------------------------------------------------------
   NavBar — back / home / forward.
   -------------------------------------------------------------------------- */
export function NavBar({ onBack, onHome, onForward }) {
  return (
    <nav className="pjidx-nav">
      <span>
        {onBack ? (
          <button type="button" className="pjidx-btn" aria-label="Back" onClick={onBack}>
            <Icon name="left" />
          </button>
        ) : null}
      </span>
      <button type="button" className="pjidx-btn" aria-label="Start over" onClick={onHome}>
        <Icon name="home" />
      </button>
      <span>
        {onForward ? (
          <button type="button" className="pjidx-btn" aria-label="Forward" onClick={onForward}>
            <Icon name="right" />
          </button>
        ) : null}
      </span>
    </nav>
  );
}
