# Decisions

This logs the methodology decisions behind ContractYear and the reasoning for each one. It gets updated as the design changes, so anyone (including future me) can see what was decided and why without re-deriving it.

## Two bias problems with the original design

The first version of this project used 40 hand-picked notable players and compared each contract year to that player's whole-career average, including seasons that happened after the contract year.

- **Sample bias**: the 40 players were picked because they're recognizable, not through any objective rule. That skews the sample toward long, successful careers.
- **Look-ahead bias**: comparing a contract year to a career average that includes *later* seasons uses information that didn't exist yet at the time. The comparison has to use only what happened before.

Everything below replaces that original design.

## How the sample is built

**Start from the free agency class, not a hand-picked list.** The pool starts with players whose contract's final year falls in the 2025 or 2026 free agency class.

**Target sample size: 35+ players.** If the 2025 and 2026 classes don't produce at least 35 qualifying players after the filters below, go back one additional free agency class at a time (2024, then 2023, and so on) until the sample reaches 35 or more. This caps the sample from getting too large (no need to pull in every free agency class in NBA history) while keeping it big enough to say something real.

**A contract qualifies if:**
- It's 2 or more years long.
- It is **not the player's first contract** — this excludes any first deal, not only ones on the rookie scale, since second-round picks and undrafted players sign non-rookie first deals with the same under-market dynamics a rookie-scale deal has.
- It was **not extended before reaching its final year**. If a player already signed an extension before their walk year, that season wasn't actually played under free-agency pressure, so it doesn't count as a real contract year.
- Player options and team options on the final year are both fine to include.

**A contract is excluded entirely if the player was waived or bought out before that season ended.** A cut-short season doesn't represent a completed contract year and would distort the comparison.

**Every season used — the contract year and every baseline season it's compared against — needs 50 or more games played.** This keeps an injury-shortened or otherwise tiny-sample season from skewing either side of the comparison.

## Stats

Per-36-minute averages are included alongside the raw per-game averages, to control for a player's minutes or role changing between seasons independent of a contract year.

The baseline for a contract year is still the average of only the *prior* seasons within that *same* contract — never a later season, never a different contract.

## Three questions, three separate methods

The analysis answers three distinct questions, each with the method that actually fits it — not one single number asked to answer all three.

1. **Do players score more on average in a contract year?**
   Reported as a 95% confidence interval on the average change, plus a p-value. The confidence interval gives the likely range for the true average effect; the p-value says how likely a result this size would be if there were no real effect at all.

2. **Are contract years unusual compared to a player's normal year-to-year swings?**
   Reported as a z-score per contract year. The z-score is computed from the spread of *all* players' season-to-season changes (a population-level spread), not each individual player's own spread. A player with only one prior season has no way to compute their own spread, so using the population spread means every qualifying player still gets a valid z-score.

3. **Is "contract year" linked to how much scoring changes?**
   Reported as a point-biserial correlation (r) between "is it a contract year" (yes/no) and the size of the scoring change. r is always reported next to the actual point difference, since r on its own says how strong a link is but not how many points that link is worth.
