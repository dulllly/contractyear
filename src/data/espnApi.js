import axios from 'axios';
import { TEAMS } from './teams';

const BASE_URL = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba';
const STATS_BASE_URL = 'https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba';

function extractRosterPlayers(rosterData, teamAbbreviation) {
  const groups = rosterData?.athletes ?? [];
  const players = [];

  for (const group of groups) {
    const items = Array.isArray(group?.items) ? group.items : [group];
    for (const athlete of items) {
      if (!athlete?.id) continue;
      players.push({
        id: athlete.id,
        fullName: athlete.fullName ?? athlete.displayName ?? '',
        position: athlete.position?.abbreviation ?? athlete.position?.name ?? '',
        jersey: athlete.jersey ?? '',
        team: teamAbbreviation ?? '',
      });
    }
  }

  return players;
}

export async function fetchTeamRoster(teamId) {
  try {
    const { data } = await axios.get(`${BASE_URL}/teams/${teamId}/roster`);
    const team = TEAMS.find((t) => t.id === teamId);
    return extractRosterPlayers(data, team?.abbreviation);
  } catch (error) {
    console.error(`fetchTeamRoster(${teamId}) failed:`, error.message);
    return [];
  }
}

function zipStats(names, values) {
  const lookup = {};
  (names ?? []).forEach((name, i) => {
    lookup[name] = values?.[i];
  });
  return lookup;
}

function toNumber(value) {
  const num = Number(value);
  return Number.isNaN(num) ? 0 : num;
}

// Per-game shooting splits arrive as combined "made-attempted" strings
// (e.g. "9.5-20.6"); we only need the attempted half for true shooting %.
function attemptedFrom(madeAttempted) {
  if (typeof madeAttempted !== 'string') return 0;
  return toNumber(madeAttempted.split('-')[1]);
}

export async function fetchPlayerStats(athleteId) {
  try {
    const { data } = await axios.get(`${STATS_BASE_URL}/athletes/${athleteId}/stats`);

    const categories = data?.categories ?? [];
    const averages = categories.find((c) => c.name === 'averages') ?? categories[0];
    if (!averages) return [];

    return (averages.statistics ?? []).map((entry) => {
      const stats = zipStats(averages.names, entry.stats);
      const points = toNumber(stats.avgPoints);
      const fga = attemptedFrom(stats['avgFieldGoalsMade-avgFieldGoalsAttempted']);
      const fta = attemptedFrom(stats['avgFreeThrowsMade-avgFreeThrowsAttempted']);

      // ESPN doesn't expose true shooting % directly, so derive it:
      // TS% = PTS / (2 * (FGA + 0.44 * FTA)) * 100
      const shotVolume = fga + 0.44 * fta;
      const trueShootingPct =
        shotVolume > 0 ? Number(((points / (2 * shotVolume)) * 100).toFixed(1)) : 0;

      return {
        season: entry.season?.displayName ?? '',
        year: entry.season?.year ?? null,
        gamesPlayed: toNumber(stats.gamesPlayed),
        minutes: toNumber(stats.avgMinutes),
        points,
        rebounds: toNumber(stats.avgRebounds),
        assists: toNumber(stats.avgAssists),
        fieldGoalPct: toNumber(stats.fieldGoalPct),
        trueShootingPct,
      };
    });
  } catch (error) {
    console.error(`fetchPlayerStats(${athleteId}) failed:`, error.message);
    return [];
  }
}

export async function preloadAllRosters() {
  try {
    const rosters = await Promise.all(
      TEAMS.map((team) => fetchTeamRoster(team.id))
    );
    return rosters.flat();
  } catch (error) {
    console.error('preloadAllRosters failed:', error.message);
    return [];
  }
}
