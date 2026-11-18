import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { CONTRACTS } from '../data/contracts';
import { fetchPlayerStats } from '../data/espnApi';
import { computeContractYearDelta } from '../analytics/contractYear';
import { mean, pointBiserialCorrelation } from '../analytics/statistics';

const CONTRACT_YEAR_COLOR = '#1d428a';
const OTHER_YEAR_COLOR = '#9ca3af';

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

// Finds the contract covering a given season and expresses how many years
// out that season is from the end of the contract (1 = final/contract year,
// 2 = second-to-last year, etc.). Returns null if no contract covers it.
function contractYearNumber(player, seasonYear) {
  const contract = player.contracts.find(
    (c) => seasonYear >= c.startYear && seasonYear <= c.endYear
  );
  if (!contract) return null;
  return contract.endYear - seasonYear + 1;
}

async function buildScatterData() {
  const points = [];

  for (const player of CONTRACTS) {
    const seasons = await fetchPlayerStats(player.espnId);
    const deltas = computeContractYearDelta(collapseSeasonSplits(seasons), player.espnId);

    for (const delta of deltas) {
      const yearNumber = contractYearNumber(player, delta.year);
      if (yearNumber === null) continue;

      points.push({
        contractYearNumber: yearNumber,
        pointsDelta: delta.pointsDelta,
        isContractYear: delta.isContractYear,
        playerName: player.name,
        season: delta.year,
      });
    }
  }

  return points;
}

function interpretCorrelation(r) {
  const magnitude = Math.abs(r);
  const direction = r >= 0 ? 'positive' : 'negative';

  let strength = 'no meaningful';
  if (magnitude >= 0.5) strength = 'strong';
  else if (magnitude >= 0.3) strength = 'moderate';
  else if (magnitude >= 0.1) strength = 'weak';

  if (strength === 'no meaningful') {
    return `No meaningful correlation (r = ${r.toFixed(2)}): whether a season is a contract year doesn't appear to predict scoring changes.`;
  }

  const tendency = direction === 'positive' ? 'score more' : 'score less';
  const modifier = strength === 'strong' ? '' : strength === 'moderate' ? 'a noticeable' : 'a modest';

  return `${strength[0].toUpperCase()}${strength.slice(1)} ${direction} correlation (r = ${r.toFixed(2)}): players show ${modifier} tendency to ${tendency} in contract years.`;
}

function ScatterTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3 text-xs shadow-lg">
      <p className="font-semibold text-gray-900">{point.playerName}</p>
      <p className="text-gray-500">Season {point.season}</p>
      <p className="text-gray-500">
        {point.contractYearNumber === 1
          ? 'Final contract year'
          : `${point.contractYearNumber} years from contract end`}
      </p>
      <p className={`mt-1 font-semibold ${point.pointsDelta >= 0 ? 'text-green-600' : 'text-red-600'}`}>
        {point.pointsDelta >= 0 ? '+' : ''}
        {point.pointsDelta.toFixed(1)} pts vs baseline
      </p>
    </div>
  );
}

function CorrelationPage() {
  const [points, setPoints] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    buildScatterData()
      .then((data) => {
        if (!cancelled) setPoints(data);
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
        Failed to load correlation data. Please try again.
      </div>
    );
  }

  const contractYearPoints = points.filter((p) => p.isContractYear);
  const otherPoints = points.filter((p) => !p.isContractYear);

  // r on its own says how strong the link is, not how many points it's
  // worth, so it's always reported next to the actual point difference
  // between the two groups - see docs/decisions.md.
  const r = pointBiserialCorrelation(
    points.map((p) => (p.isContractYear ? 1 : 0)),
    points.map((p) => p.pointsDelta)
  );
  const rawPointDifference =
    mean(contractYearPoints.map((p) => p.pointsDelta)) - mean(otherPoints.map((p) => p.pointsDelta));

  return (
    <div className="mx-auto max-w-5xl">
      <h2 className="text-xl font-bold text-gray-900">Correlation Explorer</h2>
      <p className="mt-2 max-w-3xl text-sm text-gray-500">
        Each dot is one player-season. The x-axis shows how many years out that season was from
        the end of a contract (1 = the contract year itself), and the y-axis shows how far that
        season's scoring was above or below the player's own career baseline.
      </p>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <ResponsiveContainer width="100%" height={360}>
          <ScatterChart margin={{ top: 10, right: 24, left: 0, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              type="number"
              dataKey="contractYearNumber"
              name="Years from contract end"
              tick={{ fontSize: 12 }}
              allowDecimals={false}
              reversed
              label={{ value: 'Years from contract end', position: 'insideBottom', offset: -5, fontSize: 12 }}
            />
            <YAxis
              type="number"
              dataKey="pointsDelta"
              name="Points delta"
              tick={{ fontSize: 12 }}
              label={{ value: 'Points delta vs baseline', angle: -90, position: 'insideLeft', fontSize: 12 }}
            />
            <ZAxis range={[60, 60]} />
            <Tooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
            <Scatter name="Other seasons" data={otherPoints} fill={OTHER_YEAR_COLOR} />
            <Scatter name="Contract years" data={contractYearPoints} fill={CONTRACT_YEAR_COLOR} />
          </ScatterChart>
        </ResponsiveContainer>
        <p className="mt-2 text-xs text-gray-400">Blue dots mark contract-year seasons.</p>
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          Pearson Correlation (is contract year vs. points delta)
        </p>
        <p className="mt-2 text-lg font-semibold text-gray-900">r = {r.toFixed(3)}</p>
        <p className="mt-1 text-sm text-gray-600">{interpretCorrelation(r)}</p>
        <p className="mt-2 text-xs text-gray-400">
          Raw difference: contract years average{' '}
          <span className="font-semibold text-gray-600">
            {rawPointDifference >= 0 ? '+' : ''}
            {rawPointDifference.toFixed(1)} points
          </span>{' '}
          vs. baseline compared to other seasons.
        </p>
      </div>
    </div>
  );
}

export default CorrelationPage;
