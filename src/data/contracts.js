/**
 * Contract history for the ContractYear analysis sample.
 *
 * Replaces the original 40 hand-picked notable players (see docs/decisions.md
 * for the full writeup). This sample is instead built from real NBA free
 * agency classes (2019-2026 so far), and every contract stored here was
 * individually verified against Spotrac contract tables and transaction logs
 * to be a genuine, completed contract year: 2+ seasons actually played (not
 * just a nominal multi-year label), not the player's first NBA contract, not
 * signed as an early extension in either direction, and not interrupted by a
 * mid-season or between-seasons waiver/buyout.
 *
 * Only the verified contract(s) are stored, not a player's full contract
 * history - the baseline for a contract year only ever uses seasons from
 * within that SAME contract, never an earlier deal, so earlier contracts add
 * nothing to the analysis and risk shipping unverified dates.
 *
 * `espnId` matches the athlete id used by ESPN's public stats endpoints (see
 * `src/data/espnApi.js`). `endYear` is the calendar year the final season of
 * that contract concludes in, which is also the free-agency year used to find
 * these players in the first place. Team abbreviations match `TEAMS` in
 * `src/data/teams.js`.
 */
export const CONTRACTS = [
  {
    espnId: '3213',
    name: 'Al Horford',
    contracts: [
      { startYear: 2016, endYear: 2019, totalValue: 113000000, team: 'BOS' },
    ],
  },
  {
    espnId: '3064482',
    name: 'Bobby Portis',
    contracts: [
      { startYear: 2022, endYear: 2025, totalValue: 48578208, team: 'MIL' },
    ],
  },
  {
    espnId: '3593',
    name: 'Bojan Bogdanovic',
    contracts: [
      { startYear: 2017, endYear: 2019, totalValue: 21000000, team: 'IND' },
    ],
  },
  {
    espnId: '3448',
    name: 'Brook Lopez',
    contracts: [
      { startYear: 2023, endYear: 2025, totalValue: 48000000, team: 'MIL' },
    ],
  },
  {
    espnId: '2779',
    name: 'Chris Paul',
    contracts: [
      { startYear: 2018, endYear: 2022, totalValue: 159730592, team: 'HOU' },
    ],
  },
  {
    espnId: '6446',
    name: 'Cory Joseph',
    contracts: [
      { startYear: 2015, endYear: 2019, totalValue: 29890000, team: 'TOR' },
    ],
  },
  {
    espnId: '3428',
    name: 'Danilo Gallinari',
    contracts: [
      { startYear: 2017, endYear: 2020, totalValue: 64762737, team: 'LAC' },
    ],
  },
  {
    espnId: '3988',
    name: 'Danny Green',
    contracts: [
      { startYear: 2019, endYear: 2021, totalValue: 30000000, team: 'PHI' },
    ],
  },
  {
    espnId: '3978',
    name: 'DeMar DeRozan',
    contracts: [
      { startYear: 2016, endYear: 2021, totalValue: 139000000, team: 'TOR' },
      { startYear: 2021, endYear: 2024, totalValue: 81900000, team: 'CHI' },
    ],
  },
  {
    espnId: '3032979',
    name: 'Dennis Schroder',
    contracts: [
      { startYear: 2023, endYear: 2025, totalValue: 25430250, team: 'TOR' },
    ],
  },
  {
    espnId: '3936099',
    name: 'Derrick Jones Jr.',
    contracts: [
      { startYear: 2020, endYear: 2022, totalValue: 18978900, team: 'POR' },
    ],
  },
  {
    espnId: '6589',
    name: 'Draymond Green',
    contracts: [
      { startYear: 2023, endYear: 2026, totalValue: 100000000, team: 'GS' },
    ],
  },
  {
    espnId: '6588',
    name: 'Evan Fournier',
    contracts: [
      { startYear: 2016, endYear: 2021, totalValue: 85000000, team: 'ORL' },
    ],
  },
  {
    espnId: '2990969',
    name: 'Georges Niang',
    contracts: [
      { startYear: 2021, endYear: 2023, totalValue: 6765000, team: 'PHI' },
    ],
  },
  {
    espnId: '6578',
    name: 'Harrison Barnes',
    contracts: [
      { startYear: 2016, endYear: 2019, totalValue: 94400000, team: 'DAL' },
    ],
  },
  {
    espnId: '4262',
    name: 'Hassan Whiteside',
    contracts: [
      { startYear: 2016, endYear: 2020, totalValue: 98419538, team: 'MIA' },
    ],
  },
  {
    espnId: '4222252',
    name: 'Isaiah Hartenstein',
    contracts: [
      { startYear: 2022, endYear: 2024, totalValue: 16000000, team: 'NY' },
    ],
  },
  {
    espnId: '2991070',
    name: 'Jerami Grant',
    contracts: [
      { startYear: 2020, endYear: 2023, totalValue: 60007500, team: 'DEN' },
    ],
  },
  {
    espnId: '3102530',
    name: 'Jusuf Nurkic',
    contracts: [
      { startYear: 2018, endYear: 2022, totalValue: 48000000, team: 'POR' },
    ],
  },
  {
    espnId: '2489663',
    name: 'Kelly Olynyk',
    contracts: [
      { startYear: 2017, endYear: 2021, totalValue: 50000000, team: 'MIA' },
    ],
  },
  {
    espnId: '6609',
    name: 'Khris Middleton',
    contracts: [
      { startYear: 2019, endYear: 2023, totalValue: 177500000, team: 'MIL' },
      { startYear: 2023, endYear: 2026, totalValue: 93000000, team: 'MIL' },
    ],
  },
  {
    espnId: '6475',
    name: 'Klay Thompson',
    contracts: [
      { startYear: 2019, endYear: 2024, totalValue: 189903600, team: 'GS' },
    ],
  },
  {
    espnId: '2993874',
    name: 'Kyle Anderson',
    contracts: [
      { startYear: 2018, endYear: 2022, totalValue: 37156300, team: 'MEM' },
    ],
  },
  {
    espnId: '4066262',
    name: 'Malik Monk',
    contracts: [
      { startYear: 2022, endYear: 2024, totalValue: 19418049, team: 'SAC' },
    ],
  },
  {
    espnId: '3206',
    name: 'Marc Gasol',
    contracts: [
      { startYear: 2015, endYear: 2020, totalValue: 113211750, team: 'MEM' },
    ],
  },
  {
    espnId: '3195',
    name: 'Mike Conley',
    contracts: [
      { startYear: 2016, endYear: 2021, totalValue: 152605578, team: 'UTAH' },
    ],
  },
  {
    espnId: '2594922',
    name: 'Otto Porter Jr.',
    contracts: [
      { startYear: 2017, endYear: 2021, totalValue: 106524975, team: 'WSH' },
    ],
  },
  {
    espnId: '3964',
    name: 'Patrick Beverley',
    contracts: [
      { startYear: 2015, endYear: 2019, totalValue: 23027026, team: 'HOU' },
    ],
  },
  {
    espnId: '4004',
    name: 'Patty Mills',
    contracts: [
      { startYear: 2017, endYear: 2021, totalValue: 48000000, team: 'SA' },
    ],
  },
  {
    espnId: '3015',
    name: 'Paul Millsap',
    contracts: [
      { startYear: 2017, endYear: 2020, totalValue: 90000000, team: 'DEN' },
    ],
  },
  {
    espnId: '3005',
    name: 'Rudy Gay',
    contracts: [
      { startYear: 2019, endYear: 2021, totalValue: 32000000, team: 'SA' },
    ],
  },
  {
    espnId: '2326307',
    name: 'Seth Curry',
    contracts: [
      { startYear: 2019, endYear: 2023, totalValue: 32000000, team: 'DAL' },
    ],
  },
  {
    espnId: '3244',
    name: 'Thaddeus Young',
    contracts: [
      { startYear: 2015, endYear: 2019, totalValue: 54000000, team: 'BKN' },
    ],
  },
];
