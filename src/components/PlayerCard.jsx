import { TEAMS } from '../data/teams';
import { getContractYearForSeason } from '../analytics/contractYear';

// Primary color for each team's avatar background, keyed by the same
// abbreviations used in `src/data/teams.js`.
export const TEAM_COLORS = {
  ATL: '#E03A3E',
  BOS: '#007A33',
  BKN: '#000000',
  CHA: '#1D1160',
  CHI: '#CE1141',
  CLE: '#860038',
  DAL: '#00538C',
  DEN: '#0E2240',
  DET: '#C8102E',
  GS: '#1D428A',
  HOU: '#CE1141',
  IND: '#002D62',
  LAC: '#C8102E',
  LAL: '#552583',
  MEM: '#5D76A9',
  MIA: '#98002E',
  MIL: '#00471B',
  MIN: '#0C2340',
  NO: '#0C2340',
  NY: '#006BB6',
  OKC: '#007AC1',
  ORL: '#0077C0',
  PHI: '#006BB6',
  PHX: '#1D1160',
  POR: '#E03A3E',
  SAC: '#5A2D81',
  SA: '#000000',
  TOR: '#CE1141',
  UTAH: '#002B5C',
  WSH: '#002B5C',
};

const DEFAULT_AVATAR_COLOR = '#1d428a';
const CONTRACT_YEAR_GOLD = '#FFD700';

function getCurrentSeasonYear(date = new Date()) {
  const month = date.getMonth() + 1;
  // NBA seasons span Oct-June, so a season is named for the year it ends in.
  return month >= 10 ? date.getFullYear() + 1 : date.getFullYear();
}

function PlayerCard({ player }) {
  if (!player) return null;

  const teamName = TEAMS.find((team) => team.abbreviation === player.team)?.name;
  const avatarColor = TEAM_COLORS[player.team] ?? DEFAULT_AVATAR_COLOR;
  const isContractYear =
    getContractYearForSeason(player.id, getCurrentSeasonYear()) === 1;

  return (
    <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white"
        style={{ backgroundColor: avatarColor }}
      >
        {player.jersey ? `#${player.jersey}` : '—'}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="truncate text-lg font-semibold text-gray-900">
            {player.fullName}
          </h2>
          {isContractYear && (
            <span
              className="whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold text-gray-900"
              style={{ backgroundColor: CONTRACT_YEAR_GOLD }}
            >
              Contract year
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500">
          {teamName ?? player.team} · {player.position}
        </p>
      </div>
    </div>
  );
}

export default PlayerCard;
