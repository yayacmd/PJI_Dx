# pjidx-react

PJIDx — the 2018 ICM periprosthetic joint infection diagnosis calculator — ported from
the R/Shiny app to framework-agnostic logic plus React components.

```
src/
  lib/pjidxModel.js     clinical logic: thresholds, scoring, classification, flow graph  (no React)
  lib/pjidxText.js      all copy + summary builder, i18n-shaped                          (no React)
  components/           ChoiceGroup, ValueToggle, Numpad, Dialog, NavBar                 (React)
  PjidxCalculator.jsx   wizard state machine over the model                              (React)
  styles/pjidx.css      --pjidx-* token layer
test/
  reference_pjidx.py    line-by-line transcription of the R source (parity oracle)
  parity.mjs            50k-case fixture harness + threshold/flow assertions
```

Same split as the DAIR and VTE conversions: `pjidxModel.js` has no React import, so the
scoring can be reused unchanged in the Next.js site, the Capacitor build, or a server-side
check.

## Use

```jsx
import { PjidxCalculator } from 'pjidx-react';
import 'pjidx-react/styles.css';

<PjidxCalculator
  logoSrc="/img/pjidx-logo-small.png"
  logoHomeSrc="/img/pjidx-logo.png"
  onComplete={(r) => analytics.track('pjidx_result', { group: r.group, score: r.score })}
/>
```

Logos are host-owned assets — the four PNGs from `www/` need to move into Ali's `public/`.
`onComplete` is the replacement for the S3 feedback write (see Security below).

Headless use, if the site wants the score without the wizard:

```js
import { evaluate } from 'pjidx-react/model';
const { score, group, header, text } = evaluate(answers);
```

## Theming

Every visual value resolves through a `--pjidx-*` token that reads the host's shadcn
variable first and falls back to the original bootswatch PJIDx palette:

```css
--pjidx-primary: var(--primary, #813790);
```

Dropped into the new ICM app it picks up the demo theme (`--primary: #1D3A52` navy,
`--radius: .875rem`, Geist) and follows `.dark` automatically, because the host flips
those variables. Served standalone from GitHub Pages with no host variables, it renders
in the legacy purple. No build flag, no theme prop.

| token | inherits | fallback |
| --- | --- | --- |
| `--pjidx-primary` | `--primary` | `#813790` |
| `--pjidx-on-primary` | `--primary-foreground` | `#fff` |
| `--pjidx-bg` / `--pjidx-fg` | `--background` / `--foreground` | `#fff` / `#1a1a1a` |
| `--pjidx-card` | `--card` | `#fff` |
| `--pjidx-muted-fg` | `--muted-foreground` | `#b3b5bc` |
| `--pjidx-border` | `--border` | `#dee2e6` |
| `--pjidx-radius` | `--radius` | `0.5rem` |
| `--pjidx-font` | `--font-sans` | system stack |
| `--pjidx-danger` | `--destructive` | `#d9534f` |
| `--pjidx-warning` | `--chart-4` | `#f0ad4e` |
| `--pjidx-success` | `--secondary` | `#4BBF73` |

The three result banners are the one place the mapping needed a judgement call: the new
theme ships `--destructive` but no warning or success token, so *More Information Needed*
chains to `--chart-4` (the gold `#b89456`) and *Not Infected* to `--secondary` (the teal
`#2d7a6f`). Both read correctly against white, but if the design has dedicated status
colours, override the two tokens on `.pjidx-root` and nothing else changes.

`--pjidx-primary-dark` and `--pjidx-primary-tint` use `color-mix()` with a plain-colour
declaration immediately before them, so older WKWebView falls back rather than dropping
the rule.

## Tests

```
npm test     # python3 test/reference_pjidx.py 50000 && node test/parity.mjs
```

50,000 boundary-biased random cases, exact integer match on score, group, header and
text against the R transcription — max absolute error 0. Plus explicit assertions on
every threshold, the group cut points, the insufficiency guard, the flow graph, and the
two major-criteria short circuits.

See **PARITY.md** for the four behavioural notes that need your sign-off.

## Security — act on this before the repo goes anywhere

Both archives carry live secrets in plaintext:

- `app.R` — two `rsconnect::setAccountInfo()` calls with shinyapps.io tokens and secrets
  for the `knicholsonphd` and `pjirisk` accounts.
- `server.R` — an AWS access key and secret for the `pjidx-app-feedback` S3 bucket,
  shipped to every browser that loaded the app.

Treat all four as compromised: rotate the shinyapps tokens, deactivate the IAM key, and
audit the bucket. The React port has no credentials in it — feedback should go through
whatever endpoint the new app already uses, via `onComplete`.

## The two archives

`pjidx.tar` and `pjidx_app_archive.tar` are the same application. Three differences:

| | `pjidx.tar` | `pjidx_app_archive.tar` |
| --- | --- | --- |
| Google Analytics | enabled (`gtag.html` + `google-analytics.js`) | commented out, `gtag.html` absent |
| `load_db()` S3 reader | absent | present in `server.R` (15 lines) |
| extras | — | `.RData` workspace, fuller `README.md` |

`app.R`, `ui.R` (bar the analytics include), and all of `www/` — including the 223 KB
bootswatch theme, both helper R files, and all five logos — are byte-identical.

So: **`pjidx.tar` is the deployed production copy** and `pjidx_app_archive.tar` is the
working/dev snapshot, kept around for the admin helper that pulls the feedback CSVs back
out of S3. Nothing clinical differs between them. This port is built from `pjidx.tar`;
the `load_db` helper has no analogue in the React version and was not carried over.
