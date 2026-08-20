# Parity notes

The port reproduces the Shiny app **exactly** — 50,000 fixture cases, zero mismatches.
Where the Shiny app itself appears to diverge from the published 2018 definition, the
port keeps the Shiny behaviour and flags it here rather than silently "fixing" clinical
logic. Each item needs a decision before this ships.

Reference: Parvizi J, Tan TL, Goswami K, et al. *The 2018 Definition of Periprosthetic
Hip and Knee Infection: An Evidence-Based and Validated Criteria.* J Arthroplasty 2018.

---

## 1. α-defensin is folded into the WCC/LE group — worth 3 points, not 6

`pjidx_functions.R`:

```r
if (wcc > wcc_cut | le == le_cut | alpha == alpha_cut) score$wle = 3
```

One 3-point award if **any** of synovial WBC, leukocyte esterase, or α-defensin is
positive. The published minor-criteria table lists *elevated synovial WBC or LE* (3) and
*positive α-defensin* (3) as **separate rows**, so a patient positive for both should
score 6.

Clinical impact: the largest of the four. A chronic patient with WBC 5,000, α-defensin
positive, CRP 15 scores 5 here (possibly infected) versus 8 published (infected).

`src/lib/pjidxModel.js` → the `points.wle` block.

## 2. Score of 2 is classified "not infected"

`server.R` buckets with `cut(breaks = c(0, 2, 5, 100, 1000))`, so **0–2 = low**, 3–5 =
mid, ≥6 = high. The published decision column is **0–1 not infected, 2–5 possibly
infected, ≥6 infected**. A score of exactly 2 is reported as *Not Infected* by this app
and as *possibly infected* by the paper.

`src/lib/pjidxModel.js` → `scoreGroup()`.

## 3. Acute/chronic split at 42 days

```r
rv$acute = ifelse(as.numeric(rv$numpad_output) < 42, 1, 0)
```

Six weeks. The acute-PJI thresholds are more commonly applied within 90 days of the index
procedure. Whichever is intended, note that the question asked on screen is
"approximately how far from index arthroplasty", so a patient answering "45" lands in the
chronic column and picks up ESR and D-dimer scoring that a "40" answer would not.

Exposed as `ACUTE_DAY_CUTOFF` — a one-line change if 90 is correct.

## 4. Synovial CRP is not collected

The published table includes synovial CRP (>6.9 mg/L) at 1 point. The app never asks for
it, so any patient with a positive synovial CRP is scored 1 point low. Adding it is a new
`ValueToggle` on the synovial page plus one line in `pjidxScore()` — say the word.

## 5. PMN% thresholds — confirm which source

The app uses >90% acute / >70% chronic. The derivation paper's weighting used >80%.
Different secondary sources cite 70% and 80%. Not a bug, but worth pinning to a single
source of truth since the calculator is the reference implementation.

---

# Behaviour intentionally not carried over

**Unreachable branch.** `output$input_summary` handles
`input$select_microgen_results == 2` ("Microgen positive for multiple organisms"), but
the microgen page only offers Positive (1) and Negative (0). The branch has never fired.
The copy is retained in `pjidxText.js` (`summary.microgenPosMulti`) and `buildSummary()`
still handles code 2, so if a three-way genomic answer was intended, only the choice list
needs to change.

**Crash on skipped answers.** The original summary reads `input$select_histology` and
`input$select_purulence` unguarded; skipping those pages with the forward arrow throws in
R and the summary silently fails to render. The port defaults them to 99 ("not
performed"), which is what the scoring function already assumed.

**Toggle-then-cancel.** In the original, opening the ESR modal and cancelling resets the
toggle to off but a previously entered `esr_value` survives in the Shiny session. The
port clears the value with the toggle. No scoring difference — un-toggled tests are
passed as 0 either way — but the displayed summary is now consistent with the toggle.

**Copy fixes.** "isloated" → "isolated" (results text `ngs_1`, `ngs_3`); "Serum CRP not
test" → "not tested". The MicrogenDx contact line in `ngs_2` pointed at
`icm.philadelphia@gmail.com` rather than MicrogenDx — left as plain text, no link, since
the address looks wrong for that message.

---

# What was verified

`test/reference_pjidx.py` is a mechanical line-by-line transcription of the R (R is not
installed in the build container, so this stands in as the oracle). `test/parity.mjs`
runs the JS model over 50,000 boundary-biased random cases and asserts exact equality on
`stop`, `score`, `group`, `header`, and `text`.

Sampling is biased to the decision boundaries — every numeric field draws from a set
straddling both the acute and chronic cutoffs (e.g. CRP from {0, 9, 10, 11, 99, 100, 101,
500}; days from {1, 2, 41, 42, 43, 90, 365, 4000}) — so each comparison is exercised from
below, at, and above. All fields are integer-valued, so the tolerance is exact equality,
not an error bound.

Additionally asserted explicitly: every threshold in both columns, the non-scoring of ESR
and D-dimer in the acute column, the non-stacking of the grouped 3-point item, the 901/902
error codes, all four group cut points, both arms of the insufficiency guard, the full
flow graph including the two major-criteria short circuits, and the NGS result mapping.
