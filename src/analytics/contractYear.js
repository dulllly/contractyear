/**
 * Contract-year analytics: combines the hardcoded contract history in
 * `src/data/contracts.js` with per-season performance stats to measure
 * whether players statistically perform differently in the final year of a
 * contract (the "contract year effect").
 *
 * A "season" object, as used throughout this module, is expected to look
 * like the entries returned by `fetchPlayerStats` in `src/data/espnApi.js`:
 * `{ year, points, rebounds, assists, trueShootingPct, ... }`.
 */
import { CONTRACTS } from '../data/contracts.js';
import { fetchPlayerStats } from '../data/espnApi.js';
import { mean, stdDev, zScore, meanChangeSignificance } from './statistics.js';

function findPlayer(espnId) {
  return CONTRACTS.find((player) => player.espnId === espnId);
}

function findContractForYear(player, seasonYear) {
  return player?.contracts.find(
    (contract) => seasonYear >= contract.startYear && seasonYear <= contract.endYear
  );
}

/**
 * Determines whether a given season for a given player falls in a contract
 * year (the final season of one of their contracts).
 *
 * @param {string} espnId - The player's ESPN athlete id.
 * @param {number} seasonYear - The season year to check (e.g. 2016).
 * @returns {number} `1` if `seasonYear` is the last year of a contract,
 *   `0` if it falls within a contract but is not the last year, or `-1` if
 *   the player or a contract covering that year cannot be found.
 */
export function getContractYearForSeason(espnId, seasonYear) {
  const player = findPlayer(espnId);
  if (!player) return -1;

  const contract = findContractForYear(player, seasonYear);
  if (!contract) return -1;

  return seasonYear === contract.endYear ? 1 : 0;
}

/**
 * Computes average stats across a list of seasons. Used both as a simple
 * whole-career reference line in the UI (`CareerStatsChart`) and as the
 * building block for the bias-corrected baseline in `computeContractYearDelta`
 * below - in that second use, callers only ever pass seasons from strictly
 * before the season being measured, within the same contract.
 *
 * @param {Array<{points: number, rebounds: number, assists: number, trueShootingPct: number}>} seasons
 *   - The seasons to average.
 * @returns {{avgPoints: number, avgRebounds: number, avgAssists: number, avgTrueShootingPct: number}}
 *   Average stats across `seasons`, or all zeros if `seasons` is empty.
 */
export function computeCareerBaseline(seasons) {
  const list = seasons ?? [];
  return {
    avgPoints: mean(list.map((s) => s.points)),
    avgRebounds: mean(list.map((s) => s.rebounds)),
    avgAssists: mean(list.map((s) => s.assists)),
    avgTrueShootingPct: mean(list.map((s) => s.trueShootingPct)),
  };
}

const MIN_GAMES_PLAYED = 50;
const PER_36_MINUTES = 36;

/**
 * Converts a season's per-game stats to per-36-minutes rates, so a change in
 * a player's minutes or role between seasons doesn't get mistaken for a real
 * change in their production (see docs/decisions.md). Returns 0 for a season
 * with no recorded minutes rather than dividing by zero.
 *
 * @param {{minutes: number, points: number, rebounds: number, assists: number}} season
 * @returns {{pointsPer36: number, reboundsPer36: number, assistsPer36: number}}
 */
function toPer36(season) {
  const minutes = season.minutes ?? 0;
  if (!minutes) return { pointsPer36: 0, reboundsPer36: 0, assistsPer36: 0 };

  const scale = PER_36_MINUTES / minutes;
  return {
    pointsPer36: season.points * scale,
    reboundsPer36: season.rebounds * scale,
    assistsPer36: season.assists * scale,
  };
}

/**
 * Averages per-36 rates (see `toPer36`) across a list of seasons, the same
 * way `computeCareerBaseline` averages per-game stats.
 *
 * @param {Array<{minutes: number, points: number, rebounds: number, assists: number}>} seasons
 * @returns {{avgPointsPer36: number, avgReboundsPer36: number, avgAssistsPer36: number}}
 */
function computePer36Baseline(seasons) {
  const list = seasons ?? [];
  const per36List = list.map(toPer36);
  return {
    avgPointsPer36: mean(per36List.map((s) => s.pointsPer36)),
    avgReboundsPer36: mean(per36List.map((s) => s.reboundsPer36)),
    avgAssistsPer36: mean(per36List.map((s) => s.assistsPer36)),
  };
}

/**
 * Compares seasons against a bias-corrected baseline, per docs/decisions.md:
 * a season's baseline is the average of that SAME contract's strictly-prior
 * seasons only - never a later season, and never a season from a different
 * contract. `src/data/contracts.js` already stores only verified, qualifying
 * contracts, so every contract here is in scope for the analysis; a season
 * is skipped entirely (no delta produced) if it falls outside every stored
 * contract, if it or any season in its baseline had fewer than
 * `MIN_GAMES_PLAYED` games, or if it's the first actually-played season of
 * its contract (no prior season exists yet to build a baseline from).
 *
 * Per-game and per-36-minute deltas are both included: per-game is the
 * headline number, per-36 controls for a player's minutes changing between
 * seasons independent of a contract year.
 *
 * @param {Array<{year: number, points: number, rebounds: number, assists: number, trueShootingPct: number, gamesPlayed: number, minutes: number}>} seasons
 *   - The player's season-by-season stat history (already collapsed to one
 *   row per year by the caller).
 * @param {string} espnId - The player's ESPN athlete id, used to look up
 *   contracts from `src/data/contracts.js`.
 * @returns {Array<{year: number, team: string|null, pointsDelta: number, reboundsDelta: number, assistsDelta: number, tsDelta: number, pointsPer36Delta: number, reboundsPer36Delta: number, assistsPer36Delta: number, isContractYear: boolean}>}
 *   One entry per season that has a valid bias-corrected baseline, with each
 *   stat delta expressed as `season stat - baseline stat`, and
 *   `isContractYear` true only for the season that is the contract's final,
 *   qualifying year.
 */
export function computeContractYearDelta(seasons, espnId) {
  const list = (seasons ?? []).filter((season) => (season.gamesPlayed ?? 0) >= MIN_GAMES_PLAYED);
  const player = findPlayer(espnId);
  if (!player) return [];

  const results = [];

  for (const contract of player.contracts) {
    const contractSeasons = list
      .filter((season) => season.year >= contract.startYear && season.year <= contract.endYear)
      .sort((a, b) => a.year - b.year);

    for (let i = 1; i < contractSeasons.length; i += 1) {
      const priorSeasons = contractSeasons.slice(0, i);
      const season = contractSeasons[i];
      const baseline = computeCareerBaseline(priorSeasons);
      const per36Baseline = computePer36Baseline(priorSeasons);
      const seasonPer36 = toPer36(season);

      results.push({
        year: season.year,
        team: contract.team,
        pointsDelta: season.points - baseline.avgPoints,
        reboundsDelta: season.rebounds - baseline.avgRebounds,
        assistsDelta: season.assists - baseline.avgAssists,
        tsDelta: season.trueShootingPct - baseline.avgTrueShootingPct,
        pointsPer36Delta: seasonPer36.pointsPer36 - per36Baseline.avgPointsPer36,
        reboundsPer36Delta: seasonPer36.reboundsPer36 - per36Baseline.avgReboundsPer36,
        assistsPer36Delta: seasonPer36.assistsPer36 - per36Baseline.avgAssistsPer36,
        isContractYear: season.year === contract.endYear,
      });
    }
  }

  return results;
}

/**
 * Computes a league-wide summary of the contract-year effect by fetching
 * live season stats for every player in `src/data/contracts.js`, computing
 * each player's contract-year deltas, and averaging the deltas across all
 * contract-year seasons found. This performs network requests (via
 * `fetchPlayerStats`) and should be awaited.
 *
 * Besides the average deltas, this answers two of the three questions in
 * docs/decisions.md's "Three questions, three separate methods":
 * - "Do players score more on average?" -> `pointsCILower`/`pointsCIUpper`
 *   (a 95% confidence interval) and `pointsPValue`, from
 *   `meanChangeSignificance` on just the contract-year seasons.
 * - "Are contract years unusual for that player?" -> `avgPointsZScore`,
 *   the average z-score of each contract-year season's point change
 *   against the spread of *every* season-to-season change found across
 *   the whole sample (contract years and non-contract years alike) - a
 *   population-level spread, not each player's own, so a player with only
 *   one prior season still gets a valid z-score.
 * (The third question, the point-biserial correlation between contract-year
 * status and scoring change, is answered in `CorrelationPage.jsx`.)
 *
 * @returns {Promise<{avgPointsDelta: number, avgReboundsDelta: number, avgAssistsDelta: number, avgTsDelta: number, avgPointsPer36Delta: number, pointsCILower: number, pointsCIUpper: number, pointsPValue: number, avgPointsZScore: number, playerCount: number, sampleSize: number}>}
 *   League-wide average deltas for contract-year seasons, the number of
 *   players who contributed at least one contract-year season, and the
 *   total number of contract-year seasons sampled.
 */
export async function computeLeagueWideEffect() {
  const contractYearDeltas = [];
  const everySeasonToSeasonChange = [];
  const contributingPlayerIds = new Set();

  for (const player of CONTRACTS) {
    const seasons = await fetchPlayerStats(player.espnId);
    const deltas = computeContractYearDelta(seasons, player.espnId);
    const playerContractYears = deltas.filter((delta) => delta.isContractYear);

    if (playerContractYears.length > 0) {
      contributingPlayerIds.add(player.espnId);
    }
    contractYearDeltas.push(...playerContractYears);
    everySeasonToSeasonChange.push(...deltas.map((d) => d.pointsDelta));
  }

  const pointsSignificance = meanChangeSignificance(contractYearDeltas.map((d) => d.pointsDelta));
  const populationMean = mean(everySeasonToSeasonChange);
  const populationStdDev = stdDev(everySeasonToSeasonChange);

  return {
    avgPointsDelta: mean(contractYearDeltas.map((d) => d.pointsDelta)),
    avgReboundsDelta: mean(contractYearDeltas.map((d) => d.reboundsDelta)),
    avgAssistsDelta: mean(contractYearDeltas.map((d) => d.assistsDelta)),
    avgTsDelta: mean(contractYearDeltas.map((d) => d.tsDelta)),
    avgPointsPer36Delta: mean(contractYearDeltas.map((d) => d.pointsPer36Delta)),
    pointsCILower: pointsSignificance.lower,
    pointsCIUpper: pointsSignificance.upper,
    pointsPValue: pointsSignificance.pValue,
    avgPointsZScore: mean(
      contractYearDeltas.map((d) => zScore(d.pointsDelta, populationMean, populationStdDev))
    ),
    playerCount: contributingPlayerIds.size,
    sampleSize: contractYearDeltas.length,
  };
}
