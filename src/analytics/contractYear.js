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
import { mean } from './statistics.js';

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
 * Computes a player's career baseline averages from a list of seasons.
 * Callers typically pass only the non-contract-year seasons (see
 * `computeContractYearDelta`) so the baseline represents "typical"
 * performance to compare contract years against.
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

/**
 * Compares every season in a player's history against their non-contract-year
 * baseline, producing a per-season delta. This is the core building block
 * for measuring the contract-year effect for a single player.
 *
 * @param {Array<{year: number, points: number, rebounds: number, assists: number, trueShootingPct: number}>} seasons
 *   - The player's full season-by-season stat history.
 * @param {string} espnId - The player's ESPN athlete id, used to look up
 *   contract years from `src/data/contracts.js`.
 * @returns {Array<{year: number, team: string|null, pointsDelta: number, reboundsDelta: number, assistsDelta: number, tsDelta: number, isContractYear: boolean}>}
 *   One entry per season, with each stat delta expressed as
 *   `season stat - baseline stat`, and `isContractYear` true for seasons
 *   that are the final year of a contract.
 */
export function computeContractYearDelta(seasons, espnId) {
  const list = seasons ?? [];
  const player = findPlayer(espnId);

  const nonContractSeasons = list.filter(
    (season) => getContractYearForSeason(espnId, season.year) === 0
  );
  const baseline = computeCareerBaseline(nonContractSeasons);

  return list.map((season) => {
    const status = getContractYearForSeason(espnId, season.year);
    const contract = findContractForYear(player, season.year);

    return {
      year: season.year,
      team: contract?.team ?? null,
      pointsDelta: season.points - baseline.avgPoints,
      reboundsDelta: season.rebounds - baseline.avgRebounds,
      assistsDelta: season.assists - baseline.avgAssists,
      tsDelta: season.trueShootingPct - baseline.avgTrueShootingPct,
      isContractYear: status === 1,
    };
  });
}

/**
 * Computes a league-wide summary of the contract-year effect by fetching
 * live season stats for every player in `src/data/contracts.js`, computing
 * each player's contract-year deltas, and averaging the deltas across all
 * contract-year seasons found. This performs network requests (via
 * `fetchPlayerStats`) and should be awaited.
 *
 * @returns {Promise<{avgPointsDelta: number, avgReboundsDelta: number, avgAssistsDelta: number, avgTsDelta: number, playerCount: number, sampleSize: number}>}
 *   League-wide average deltas for contract-year seasons, the number of
 *   players who contributed at least one contract-year season, and the
 *   total number of contract-year seasons sampled.
 */
export async function computeLeagueWideEffect() {
  const contractYearDeltas = [];
  const contributingPlayerIds = new Set();

  for (const player of CONTRACTS) {
    const seasons = await fetchPlayerStats(player.espnId);
    const deltas = computeContractYearDelta(seasons, player.espnId);
    const playerContractYears = deltas.filter((delta) => delta.isContractYear);

    if (playerContractYears.length > 0) {
      contributingPlayerIds.add(player.espnId);
    }
    contractYearDeltas.push(...playerContractYears);
  }

  return {
    avgPointsDelta: mean(contractYearDeltas.map((d) => d.pointsDelta)),
    avgReboundsDelta: mean(contractYearDeltas.map((d) => d.reboundsDelta)),
    avgAssistsDelta: mean(contractYearDeltas.map((d) => d.assistsDelta)),
    avgTsDelta: mean(contractYearDeltas.map((d) => d.tsDelta)),
    playerCount: contributingPlayerIds.size,
    sampleSize: contractYearDeltas.length,
  };
}
