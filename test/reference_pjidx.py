"""
Reference implementation of the PJIDx algorithm, transcribed line-by-line from
the original R sources (www/pjidx_functions.R + the observe() block in
server.R). R is not available in this container, so this stands in as the
oracle: it is a mechanical translation, not a reinterpretation.

Emits test/fixtures.json — cases + expected outputs — for parity.mjs to check
the JavaScript port against.
"""

import json
import random
import sys

ACUTE_CUT = 42
NOT_DONE = 99


def pjidx_score(acute, esr, crp, dimer, wcc, pmn, le, alpha, culture, histology, purulence):
    """pjidx_score() from pjidx_functions.R"""
    if acute is None:
        return 901
    if acute != 1 and acute != 0:
        return 902

    score = {}
    if acute == 1:
        crp_cut, wcc_cut, pmn_cut, le_cut, alpha_cut = 100, 10000, 90, 3, 1
        if crp > crp_cut:
            score["crp"] = 2
    else:
        crp_cut, esr_cut, dimer_cut = 10, 30, 860
        wcc_cut, pmn_cut, le_cut, alpha_cut = 3000, 70, 3, 1
        if crp > crp_cut or dimer > dimer_cut:
            score["crp"] = 2
        if esr > esr_cut:
            score["esr"] = 1

    if wcc > wcc_cut or le == le_cut or alpha == alpha_cut:
        score["wle"] = 3
    if pmn > pmn_cut:
        score["pmn"] = 2
    if culture == 1:
        score["culture"] = 2
    if histology == 1:
        score["histology"] = 3
    if purulence == 1:
        score["purulence"] = 3

    if not score:
        score["none"] = 0
    return sum(score.values())


def r_cut(x):
    """cut(x, breaks = c(0,2,5,100,1000), labels = c(low,mid,high,error), right = TRUE)"""
    if 0 <= x <= 2:
        return "low"
    if 2 < x <= 5:
        return "mid"
    if 5 < x <= 100:
        return "high"
    if 100 < x <= 1000:
        return "error"
    return None


def evaluate(a):
    """The observe() block in server.R, plus the major-criteria short circuits."""
    microgen = a["microgen"]
    mg_result = a["microgenResult"]

    # Major criteria: sinus tract, or 2+ positive cultures of the same organism.
    if a["sinus"] == 1 or a["culturesResult"] == 2:
        if not microgen:
            return {"stop": True, "score": None, "group": None, "header": "infected", "text": "a_1"}
        return {
            "stop": True,
            "score": None,
            "group": None,
            "header": "infected",
            "text": "ngs_1" if mg_result > 0 else "ngs_2",
        }

    acute = 1 if float(a["indexDays"]) < ACUTE_CUT else 0

    if a["culturesDone"] == 1:
        cr = a["culturesResult"]
        single_culture = NOT_DONE if cr is None else (1 if cr in (1, 3) else 0)
    else:
        single_culture = NOT_DONE

    esr = a["esr"] if a["esrDone"] else 0
    crp = a["crp"] if a["crpDone"] else 0
    dimer = a["dimer"] if a["dimerDone"] else 0
    wcc = a["wcc"] if a["wccDone"] else 0
    pmn = a["pmn"] if a["pmnDone"] else 0
    le = NOT_DONE if a["le"] is None else a["le"]
    alpha = NOT_DONE if a["alpha"] is None else a["alpha"]
    histology = NOT_DONE if a["histology"] is None else a["histology"]
    purulence = NOT_DONE if a["purulence"] is None else a["purulence"]

    score = pjidx_score(acute, esr, crp, dimer, wcc, pmn, le, alpha,
                        single_culture, histology, purulence)

    if score < 3:
        # NB: in R, `&` binds tighter than `|`, so this is (A&B) | C | D.
        insufficient = (
            (not a["crpDone"] and not a["dimerDone"])
            or (acute == 0 and not a["esrDone"])
            or (not a["wccDone"] and le == NOT_DONE and alpha == NOT_DONE)
        )
        group = "na" if insufficient else "low"
    else:
        group = r_cut(score)

    if group == "error":
        header = text = "error99"
    elif group is None:
        header = text = "errorNull"
    elif not microgen:
        text = {"high": "a_1", "mid": "a_2", "low": "a_3", "na": "insufficient"}[group]
        header = {"high": "infected", "mid": "likely", "low": "not", "na": "insufficient"}[group]
    elif mg_result > 0:
        text = {"high": "ngs_1", "mid": "ngs_3", "low": "ngs_3", "na": "insufficient"}[group]
        header = {"high": "infected", "mid": "likely", "low": "likely", "na": "insufficient"}[group]
    else:
        text = {"high": "ngs_2", "mid": "ngs_4", "low": "ngs_4", "na": "insufficient"}[group]
        header = {"high": "likely", "mid": "not", "low": "not", "na": "insufficient"}[group]

    return {"stop": False, "score": score, "group": group, "header": header, "text": text}


# --- case generation -------------------------------------------------------
# Boundary-biased sampling: every numeric field draws from values straddling
# both the acute and chronic cutoffs, so each threshold comparison is exercised
# from below, at, and above.
BOUNDARIES = {
    "esr": [0, 29, 30, 31, 500],
    "crp": [0, 9, 10, 11, 99, 100, 101, 500],
    "dimer": [0, 859, 860, 861, 5000],
    "wcc": [0, 2999, 3000, 3001, 9999, 10000, 10001, 50000],
    "pmn": [0, 69, 70, 71, 89, 90, 91, 100],
}
DAYS = [1, 2, 41, 42, 43, 90, 365, 4000]


def sample(rng):
    a = {
        "microgen": rng.random() < 0.5,
        "microgenResult": rng.choice([0, 1]),
        "sinus": rng.choice([0, 0, 0, 1]),
        "culturesDone": rng.choice([0, 1]),
        "culturesResult": rng.choice([None, 0, 1, 2, 3]),
        "indexDays": rng.choice(DAYS),
        "le": rng.choice([None, 99, 0, 1, 2, 3]),
        "alpha": rng.choice([None, 99, 0, 1]),
        "histology": rng.choice([None, 99, 0, 1]),
        "purulence": rng.choice([None, 99, 0, 1]),
    }
    for k, vals in BOUNDARIES.items():
        a[k + "Done"] = rng.random() < 0.6
        a[k] = rng.choice(vals)
    return a


def main(n=50000, seed=20260819):
    rng = random.Random(seed)
    cases = []
    for _ in range(n):
        a = sample(rng)
        cases.append({"in": a, "out": evaluate(a)})
    with open("test/fixtures.json", "w") as f:
        json.dump(cases, f)
    print(f"wrote {len(cases)} fixtures")


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 50000)
