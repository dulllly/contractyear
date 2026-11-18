# Decisions

This logs the methodology decisions behind ContractYear and the reasoning for each one. It gets updated as the design changes, so anyone (including future me) can see what was decided and why without re-deriving it.

## Two bias problems with the original design

The first version of this project used 40 hand-picked notable players and compared each contract year to that player's whole-career average, including seasons that happened after the contract year.

- **Sample bias**: the 40 players were picked because they're recognizable, not through any objective rule. That skews the sample toward long, successful careers.
- **Look-ahead bias**: comparing a contract year to a career average that includes *later* seasons uses information that didn't exist yet at the time. The comparison has to use only what happened before.

Everything below replaces that original design.

## How the sample is built

**Start from the free agency class, not a hand-picked list.** The pool is built from players whose contract's final year falls in a given free agency class (a contract's free agency class is the year after its final season ends — a deal that ended after the 2019-20 season puts that player in the 2020 class), starting with the 2020 through 2026 classes.

**Target sample size: 35+ players. The free agency window expands backward, one year at a time, whenever a research pass can't turn up more qualifying players in the current window** — e.g. once the 2020-2026 window is thoroughly searched, the next pass adds the 2019 class, then 2018 if still short, and so on, rather than stopping at a fixed window. In practice, a large share of real candidates fail one of the rules below on close inspection, so reaching 35 verified players is taking several research passes — this is expected, not a sign the rules are too strict.

**A contract qualifies if:**
- It's 2 or more years long, **and at least 2 of those years were actually played**. A nominal "2-year" deal where the 2nd year was a player or team option that got declined after only 1 season leaves just 1 actually-played season — there's no prior season left within that same contract to build a baseline from, so it doesn't qualify no matter what the contract's label says. (Found this on two of Nicolas Batum's and one of Kevon Looney's claimed contracts — their real length was 1 played season, not 2.)
- It is **not the player's first contract** — this excludes any first deal, not only ones on the rookie scale, since second-round picks and undrafted players sign non-rookie first deals with the same under-market dynamics a rookie-scale deal has.
- It was **not extended before reaching its final year**. If a player already signed an extension before their walk year, that season wasn't actually played under free-agency pressure, so it doesn't count as a real contract year. This has to be checked against the actual transaction log, not a contract summary — a summary can state the wrong free-agency year if a player opted out of a deal early (found on Khris Middleton: summary said 2024, the transaction log showed he opted out and hit free agency in 2023). This check runs **both directions**: a contract is disqualified if it was itself signed as an early extension (found on Al Horford's and Clint Capela's 2025-class contracts, both labeled "VETERAN EXTENSION" and dropped after being wrongly included), and a contract's final season is also disqualified if the *next* contract is labeled an extension — that next-contract label is proof the player never actually reached free agency after the walk year in question (found on Joe Ingles's 2017-2020 Utah deal).
- Player options and team options on the final year are both fine to include, *as long as the contracted final season actually happened*. An exercised option year that the player was then waived out of before that season ever started does not count — see the exclusion rule below, which covers this case too.

**A contract is excluded entirely if the player was waived or bought out before that contracted final season either finished or started.** This covers two distinct cases found during research: a player cut *mid-season* (season started but didn't finish), and a player cut *between* seasons — an option year was exercised, but the player was waived in the following off-season before that season ever began (e.g. Taj Gibson's 2019 Knicks deal: option exercised, then waived in November 2020 mid-season after all; Garrett Temple's 2021 deal: waived in the off-season before the option year started). Neither produces a completed, real contract year, so both are excluded.

**Every season used — the contract year and every baseline season it's compared against — needs 50 or more games played.** This keeps an injury-shortened or otherwise tiny-sample season from skewing either side of the comparison.

## Building `contracts.py` / `contracts.js` from the research

Once 35 verified entries were reached, converting the raw research data into the actual data files caught one more bug: in 21 of the 35 entries, the recorded `endYear` was the calendar year the final season *started* in, not the year it *concluded* in — one year too low, inconsistent with the convention `contracts.js` already used (and inconsistent with the deal lengths reported alongside them, e.g. a contract labeled "4yr" with an `endYear` that only spanned 3 years on paper). The independently-verified free-agency year for each entry was correct, so `endYear` was corrected to match it rather than the other way around — confirmed against several real, known contract lengths (DeMar DeRozan's 2016 extension, Chris Paul's 2018 Houston deal, Jerami Grant's 2020 Detroit deal) before trusting the fix across all 21.

Also: only the verified qualifying contract(s) are stored per player, not a player's full contract history. The earlier "contract before" data collected during research isn't used by any of the math (the baseline only ever looks at seasons within the *same* contract as the walk year) and wasn't independently verified the way the qualifying contract was, so keeping it around risked shipping unverified dates for no actual benefit.

## Wiring the fix into the live app

`src/analytics/contractYear.js` now implements the corrected baseline directly: for each stored (already-verified) contract, every season gets compared only to that contract's strictly-earlier seasons, and both the season being measured and every season in its baseline must have 50+ games played or they're dropped from the analysis entirely. This replaced the original look-ahead-biased version, which averaged a player's *entire* non-contract-year career (including seasons after the one being measured) into a single baseline. Verified live against the real ESPN data: several players (Bobby Portis, Marc Gasol, Otto Porter Jr., Evan Fournier, one of Khris Middleton's two contract years) now correctly drop out of the Leaderboard and Correlation pages because their qualifying season fell just short of 50 games — confirmed by checking ESPN's actual `gamesPlayed` values for each (44–49 games, mostly real injuries or the COVID-shortened 2019-20 season), not a bug.

One known side effect: the separate "did the contract year hold up after signing" feature (`computePostSigningDeltas`) compares a contract's walk year to the player's *next* contract, which needs the player's full contract chain. Since only the verified contract(s) are stored now, that feature only produces a result for the few players in the sample who have two qualifying contracts recorded back-to-back (currently DeMar DeRozan and Khris Middleton) — it isn't broken, just has far less data to work with than before.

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

Implementation note on #1: the p-value is computed by treating the test statistic as a z-statistic (via the normal CDF) rather than a t-statistic, which is a normal approximation that's only accurate once the sample size is reasonably large. The contract-year sample (35+ qualifying seasons) is comfortably past that, so the simpler z-based math was used instead of implementing a full t-distribution CDF. The confidence interval and p-value both use the *sample* standard deviation (dividing by n-1), since they're estimating uncertainty about a true average from a sample — distinct from the z-scores in #2, which use the *population* standard deviation (dividing by n) because there the full set of season-to-season changes is being treated as the population itself, not a sample of some larger one.
