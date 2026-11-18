import { useEffect, useMemo, useState } from 'react';
import { CONTRACTS } from '../data/contracts';
import { fetchPlayerStats } from '../data/espnApi';
import { computeContractYearDelta, computeLeagueWideEffect } from '../analytics/contractYear';
import { mean, stdDev, zScore } from '../analytics/statistics';

// ESPN returns one row per team stint for seasons split by a mid-season
// trade, plus a combined row for the full season - all sharing the same
// year. The combined row's gamesPlayed sums the stints, so it's always the
// max; keeping only that row collapses each year back to a single point.
function collapseSeasonSplits(seasons) {
  const latestByYear = new Map();
  for (const season of seasons) {
    if (!season.year) continue;
    const existing = latestByYear.get(season.year);
    if (!existing || season.gamesPlayed > existing.gamesPlayed) {
      latestByYear.set(season.year, season);
    }
  }
  return [...latestByYear.values()];
}

const COLUMNS = [
  { key: 'name', label: 'Player' },
  { key: 'contractYears', label: 'Contract Year(s)' },
  { key: 'pointsDelta', label: 'Points Δ' },
  { key: 'pointsPer36Delta', label: 'Points Δ (per-36)' },
  { key: 'pointsZScore', label: 'Points Z-Score' },
  { key: 'tsDelta', label: 'TS% Δ' },
];

function formatSigned(value, digits = 1) {
  const rounded = value.toFixed(digits);
  return value > 0 ? `+${rounded}` : rounded;
}

function DeltaText({ value, digits = 1, suffix = '' }) {
  const color = value > 0 ? 'text-green-600' : value < 0 ? 'text-red-600' : 'text-gray-500';
  return (
    <span className={`font-semibold ${color}`}>
      {formatSigned(value, digits)}
      {suffix}
    </span>
  );
}

function MetricCard({ label, value, suffix = '' }) {
  const color = value > 0 ? 'text-green-600' : value < 0 ? 'text-red-600' : 'text-gray-500';
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${color}`}>
        {formatSigned(value, 2)}
        {suffix}
      </p>
    </div>
  );
}

async function buildPlayerRows() {
  const playerData = [];
  const everySeasonToSeasonChange = [];

  for (const player of CONTRACTS) {
    const seasons = await fetchPlayerStats(player.espnId);
    const deltas = computeContractYearDelta(collapseSeasonSplits(seasons), player.espnId);
    const contractYearDeltas = deltas.filter((d) => d.isContractYear);

    if (contractYearDeltas.length === 0) continue;

    playerData.push({ player, contractYearDeltas });
    everySeasonToSeasonChange.push(...deltas.map((d) => d.pointsDelta));
  }

  // The z-score per contract year is measured against the spread of *every*
  // season-to-season change found across the whole sample (contract years
  // and non-contract years alike, from every player above) rather than each
  // player's own spread - see docs/decisions.md.
  const populationMean = mean(everySeasonToSeasonChange);
  const populationStdDev = stdDev(everySeasonToSeasonChange);

  return playerData.map(({ player, contractYearDeltas }) => ({
    espnId: player.espnId,
    name: player.name,
    contractYears: contractYearDeltas.map((d) => d.year).sort((a, b) => a - b),
    pointsDelta: mean(contractYearDeltas.map((d) => d.pointsDelta)),
    pointsPer36Delta: mean(contractYearDeltas.map((d) => d.pointsPer36Delta)),
    pointsZScore: mean(
      contractYearDeltas.map((d) => zScore(d.pointsDelta, populationMean, populationStdDev))
    ),
    tsDelta: mean(contractYearDeltas.map((d) => d.tsDelta)),
  }));
}

function LeaderboardPage() {
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortKey, setSortKey] = useState('pointsDelta');
  const [sortDir, setSortDir] = useState('desc');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([computeLeagueWideEffect(), buildPlayerRows()])
      .then(([summaryResult, playerRows]) => {
        if (cancelled) return;
        setSummary(summaryResult);
        setRows(playerRows);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const sortedRows = useMemo(() => {
    if (!rows) return [];
    const list = [...rows];
    const dir = sortDir === 'asc' ? 1 : -1;

    list.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];

      if (sortKey === 'contractYears') {
        aVal = aVal[aVal.length - 1];
        bVal = bVal[bVal.length - 1];
      }
      if (sortKey === 'name') {
        return aVal.localeCompare(bVal) * dir;
      }
      return (aVal - bVal) * dir;
    });

    return list;
  }, [rows, sortKey, sortDir]);

  function handleSort(key) {
    if (key === sortKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-nba-blue" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
        Failed to load leaderboard data. Please try again.
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
        <span className="text-4xl">🏀</span>
        <h3 className="text-lg font-semibold text-gray-900">No leaderboard data available</h3>
        <p className="max-w-sm text-sm text-gray-500">
          We couldn't find any contract-year seasons in the current dataset. Check back once
          player stats have synced.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h2 className="text-xl font-bold text-gray-900">League-Wide Contract Year Effect</h2>
      <p className="mt-2 max-w-3xl text-sm text-gray-500">
        The "contract year effect" is the theory that players elevate their performance in the
        final season of their contract, ahead of hitting free agency, in order to maximize their
        next payday. The metrics below compare every player's stats in their contract-ending
        seasons against their own career baseline (their average performance in all other
        seasons) to see whether the effect shows up in the numbers.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
        <MetricCard label="Avg Points Delta" value={summary.avgPointsDelta} />
        <MetricCard label="Avg Points Delta (per-36)" value={summary.avgPointsPer36Delta} />
        <MetricCard label="Avg Rebounds Delta" value={summary.avgReboundsDelta} />
        <MetricCard label="Avg Assists Delta" value={summary.avgAssistsDelta} />
        <MetricCard label="Avg TS% Delta" value={summary.avgTsDelta} suffix="%" />
      </div>

      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          Is the average points change real, or could it be noise?
        </p>
        <p className="mt-1 text-sm text-gray-700">
          95% confidence interval: <span className="font-semibold">
            {formatSigned(summary.pointsCILower)} to {formatSigned(summary.pointsCIUpper)}
          </span>{' '}
          &middot; p-value: <span className="font-semibold">{summary.pointsPValue.toFixed(3)}</span>
          {summary.pointsPValue >= 0.05 && (
            <span className="text-gray-400"> (not statistically significant at the 0.05 level)</span>
          )}
        </p>
        <p className="mt-2 text-xs text-gray-400">
          Avg points z-score (vs. the spread of every season-to-season change in the sample):{' '}
          <span className="font-semibold text-gray-600">{summary.avgPointsZScore.toFixed(2)}</span>
        </p>
      </div>

      <div className="mt-8 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              {COLUMNS.map((col) => (
                <th key={col.key} className="px-4 py-3 text-left">
                  <button
                    type="button"
                    onClick={() => handleSort(col.key)}
                    className="flex items-center gap-1 font-semibold text-gray-600 hover:text-gray-900"
                  >
                    {col.label}
                    {sortKey === col.key && (
                      <span className="text-xs">{sortDir === 'asc' ? '▲' : '▼'}</span>
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => {
              const tint =
                row.pointsDelta > 0
                  ? 'bg-green-50'
                  : row.pointsDelta < 0
                  ? 'bg-red-50'
                  : '';
              return (
                <tr key={row.espnId} className={`border-b border-gray-100 last:border-0 ${tint}`}>
                  <td className="px-4 py-3 font-medium text-gray-900">{row.name}</td>
                  <td className="px-4 py-3 text-gray-500">{row.contractYears.join(', ')}</td>
                  <td className="px-4 py-3">
                    <DeltaText value={row.pointsDelta} />
                  </td>
                  <td className="px-4 py-3">
                    <DeltaText value={row.pointsPer36Delta} />
                  </td>
                  <td className="px-4 py-3">
                    <DeltaText value={row.pointsZScore} digits={2} />
                  </td>
                  <td className="px-4 py-3">
                    <DeltaText value={row.tsDelta} suffix="%" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default LeaderboardPage;
