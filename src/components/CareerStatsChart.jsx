import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchPlayerStats } from '../data/espnApi';
import { computeCareerBaseline, getContractYearForSeason } from '../analytics/contractYear';

const LINE_COLOR = '#1d428a';
const BASELINE_COLOR = '#9ca3af';
const CONTRACT_YEAR_COLOR = '#dc2626';

function ContractYearDot({ cx, cy, payload }) {
  if (payload.isContractYear) {
    return <circle cx={cx} cy={cy} r={5} fill={CONTRACT_YEAR_COLOR} stroke={CONTRACT_YEAR_COLOR} />;
  }
  return <circle cx={cx} cy={cy} r={3} fill={LINE_COLOR} stroke={LINE_COLOR} />;
}

// ESPN returns one row per team stint in seasons split by a mid-season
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

function CareerStatsChart({ espnId }) {
  const [seasons, setSeasons] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSeasons(null);

    fetchPlayerStats(espnId)
      .then((data) => {
        if (!cancelled) setSeasons(data);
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
  }, [espnId]);

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-gray-200 bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-nba-blue" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-sm text-red-600">
        Failed to load career stats. Please try again.
      </div>
    );
  }

  if (!seasons || seasons.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-gray-200 bg-white text-sm text-gray-500">
        No career stats available for this player.
      </div>
    );
  }

  const sortedSeasons = collapseSeasonSplits(seasons).sort((a, b) => a.year - b.year);
  const nonContractSeasons = sortedSeasons.filter(
    (season) => getContractYearForSeason(espnId, season.year) !== 1
  );
  const baseline = computeCareerBaseline(
    nonContractSeasons.length > 0 ? nonContractSeasons : sortedSeasons
  ).avgPoints;

  const chartData = sortedSeasons.map((season) => ({
    year: season.year,
    points: season.points,
    isContractYear: getContractYearForSeason(espnId, season.year) === 1,
  }));

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">Career Points Per Game</h3>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={chartData} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="year" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip />
          <ReferenceLine
            y={baseline}
            stroke={BASELINE_COLOR}
            strokeDasharray="6 6"
            label={{
              value: `Career avg: ${baseline.toFixed(1)}`,
              position: 'insideTopRight',
              fontSize: 11,
              fill: '#6b7280',
            }}
          />
          <Line
            type="monotone"
            dataKey="points"
            name="PPG"
            stroke={LINE_COLOR}
            strokeWidth={2}
            dot={<ContractYearDot />}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
      <p className="mt-2 text-xs text-gray-400">Red dots mark contract-year seasons.</p>
    </div>
  );
}

export default CareerStatsChart;
