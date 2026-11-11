/**
 * Hardcoded contract history for 40 well-known NBA players, spanning the
 * early-2000s stars through the current generation.
 *
 * There is no free, reliable API for historical NBA contract data, so this
 * dataset is hand-curated for the MVP. Dollar values are approximate
 * (rounded, pre-tax, and do not include incentives/options) and are meant to
 * be representative rather than exact. `espnId` matches the athlete id used
 * by ESPN's public stats endpoints (see `src/data/espnApi.js`) so contract
 * data here can be joined with live per-season stats fetched at runtime.
 *
 * Team abbreviations match `TEAMS` in `src/data/teams.js`.
 */
export const CONTRACTS = [
  {
    espnId: '1966',
    name: 'LeBron James',
    contracts: [
      { startYear: 2010, endYear: 2014, totalValue: 109000000, team: 'MIA' },
      { startYear: 2014, endYear: 2018, totalValue: 128000000, team: 'CLE' },
      { startYear: 2018, endYear: 2022, totalValue: 154000000, team: 'LAL' },
      { startYear: 2022, endYear: 2024, totalValue: 97100000, team: 'LAL' },
    ],
  },
  {
    espnId: '110',
    name: 'Kobe Bryant',
    contracts: [
      { startYear: 2004, endYear: 2011, totalValue: 136400000, team: 'LAL' },
      { startYear: 2011, endYear: 2014, totalValue: 83500000, team: 'LAL' },
      { startYear: 2014, endYear: 2016, totalValue: 48500000, team: 'LAL' },
    ],
  },
  {
    espnId: '215',
    name: 'Tim Duncan',
    contracts: [
      { startYear: 2007, endYear: 2012, totalValue: 90000000, team: 'SA' },
      { startYear: 2012, endYear: 2016, totalValue: 30000000, team: 'SA' },
    ],
  },
  {
    espnId: '261',
    name: 'Kevin Garnett',
    contracts: [
      { startYear: 2008, endYear: 2012, totalValue: 100000000, team: 'BOS' },
      { startYear: 2012, endYear: 2015, totalValue: 34000000, team: 'BOS' },
    ],
  },
  {
    espnId: '609',
    name: 'Dirk Nowitzki',
    contracts: [
      { startYear: 2010, endYear: 2014, totalValue: 80000000, team: 'DAL' },
      { startYear: 2014, endYear: 2019, totalValue: 62000000, team: 'DAL' },
    ],
  },
  {
    espnId: '592',
    name: 'Steve Nash',
    contracts: [
      { startYear: 2010, endYear: 2012, totalValue: 22000000, team: 'PHX' },
      { startYear: 2012, endYear: 2015, totalValue: 27000000, team: 'LAL' },
    ],
  },
  {
    espnId: '614',
    name: "Shaquille O'Neal",
    contracts: [
      { startYear: 2000, endYear: 2003, totalValue: 88700000, team: 'LAL' },
      { startYear: 2003, endYear: 2006, totalValue: 60000000, team: 'LAL' },
    ],
  },
  {
    espnId: '366',
    name: 'Allen Iverson',
    contracts: [
      { startYear: 2001, endYear: 2006, totalValue: 76900000, team: 'PHI' },
    ],
  },
  {
    espnId: '532',
    name: 'Tracy McGrady',
    contracts: [
      { startYear: 2004, endYear: 2010, totalValue: 93000000, team: 'HOU' },
    ],
  },
  {
    espnId: '136',
    name: 'Vince Carter',
    contracts: [
      { startYear: 2005, endYear: 2010, totalValue: 61800000, team: 'NJ' },
      { startYear: 2011, endYear: 2014, totalValue: 12000000, team: 'DAL' },
    ],
  },
  {
    espnId: '3975',
    name: 'Stephen Curry',
    contracts: [
      { startYear: 2012, endYear: 2017, totalValue: 44000000, team: 'GS' },
      { startYear: 2017, endYear: 2021, totalValue: 201200000, team: 'GS' },
      { startYear: 2021, endYear: 2026, totalValue: 215400000, team: 'GS' },
    ],
  },
  {
    espnId: '3202',
    name: 'Kevin Durant',
    contracts: [
      { startYear: 2010, endYear: 2016, totalValue: 86000000, team: 'OKC' },
      { startYear: 2016, endYear: 2019, totalValue: 54300000, team: 'GS' },
      { startYear: 2019, endYear: 2023, totalValue: 164000000, team: 'BKN' },
    ],
  },
  {
    espnId: '3992',
    name: 'James Harden',
    contracts: [
      { startYear: 2012, endYear: 2017, totalValue: 80000000, team: 'HOU' },
      { startYear: 2017, endYear: 2023, totalValue: 228000000, team: 'HOU' },
    ],
  },
  {
    espnId: '3468',
    name: 'Russell Westbrook',
    contracts: [
      { startYear: 2013, endYear: 2017, totalValue: 85000000, team: 'OKC' },
      { startYear: 2017, endYear: 2023, totalValue: 205600000, team: 'OKC' },
    ],
  },
  {
    espnId: '2779',
    name: 'Chris Paul',
    contracts: [
      { startYear: 2013, endYear: 2017, totalValue: 107000000, team: 'LAC' },
      { startYear: 2017, endYear: 2021, totalValue: 159700000, team: 'HOU' },
    ],
  },
  {
    espnId: '6450',
    name: 'Kawhi Leonard',
    contracts: [
      { startYear: 2015, endYear: 2019, totalValue: 94300000, team: 'SA' },
      { startYear: 2019, endYear: 2021, totalValue: 32700000, team: 'TOR' },
      { startYear: 2021, endYear: 2026, totalValue: 176300000, team: 'LAC' },
    ],
  },
  {
    espnId: '3032977',
    name: 'Giannis Antetokounmpo',
    contracts: [
      { startYear: 2016, endYear: 2021, totalValue: 100500000, team: 'MIL' },
      { startYear: 2021, endYear: 2026, totalValue: 228200000, team: 'MIL' },
    ],
  },
  {
    espnId: '6606',
    name: 'Damian Lillard',
    contracts: [
      { startYear: 2015, endYear: 2021, totalValue: 139900000, team: 'POR' },
      { startYear: 2021, endYear: 2026, totalValue: 176300000, team: 'POR' },
    ],
  },
  {
    espnId: '6442',
    name: 'Kyrie Irving',
    contracts: [
      { startYear: 2014, endYear: 2019, totalValue: 94800000, team: 'CLE' },
      { startYear: 2019, endYear: 2023, totalValue: 136500000, team: 'BKN' },
    ],
  },
  {
    espnId: '6583',
    name: 'Anthony Davis',
    contracts: [
      { startYear: 2015, endYear: 2020, totalValue: 145000000, team: 'NO' },
      { startYear: 2020, endYear: 2024, totalValue: 190800000, team: 'LAL' },
    ],
  },
  {
    espnId: '6475',
    name: 'Klay Thompson',
    contracts: [
      { startYear: 2014, endYear: 2019, totalValue: 69300000, team: 'GS' },
      { startYear: 2019, endYear: 2024, totalValue: 190000000, team: 'GS' },
    ],
  },
  {
    espnId: '6589',
    name: 'Draymond Green',
    contracts: [
      { startYear: 2015, endYear: 2019, totalValue: 82000000, team: 'GS' },
      { startYear: 2019, endYear: 2023, totalValue: 99700000, team: 'GS' },
    ],
  },
  {
    espnId: '4251',
    name: 'Paul George',
    contracts: [
      { startYear: 2014, endYear: 2018, totalValue: 91500000, team: 'IND' },
      { startYear: 2018, endYear: 2019, totalValue: 20500000, team: 'OKC' },
      { startYear: 2019, endYear: 2024, totalValue: 190000000, team: 'LAC' },
    ],
  },
  {
    espnId: '6430',
    name: 'Jimmy Butler',
    contracts: [
      { startYear: 2015, endYear: 2019, totalValue: 92300000, team: 'CHI' },
      { startYear: 2019, endYear: 2023, totalValue: 141300000, team: 'MIA' },
    ],
  },
  {
    espnId: '3978',
    name: 'DeMar DeRozan',
    contracts: [
      { startYear: 2016, endYear: 2021, totalValue: 139000000, team: 'TOR' },
      { startYear: 2021, endYear: 2022, totalValue: 27000000, team: 'CHI' },
    ],
  },
  {
    espnId: '3213',
    name: 'Al Horford',
    contracts: [
      { startYear: 2012, endYear: 2016, totalValue: 48000000, team: 'ATL' },
      { startYear: 2016, endYear: 2020, totalValue: 113000000, team: 'BOS' },
    ],
  },
  {
    espnId: '6578',
    name: 'Harrison Barnes',
    contracts: [
      { startYear: 2012, endYear: 2016, totalValue: 9200000, team: 'GS' },
      { startYear: 2016, endYear: 2020, totalValue: 94000000, team: 'DAL' },
    ],
  },
  {
    espnId: '2594922',
    name: 'Otto Porter Jr.',
    contracts: [
      { startYear: 2013, endYear: 2017, totalValue: 9300000, team: 'WSH' },
      { startYear: 2017, endYear: 2021, totalValue: 106500000, team: 'WSH' },
    ],
  },
  {
    espnId: '3112335',
    name: 'Nikola Jokic',
    contracts: [
      { startYear: 2015, endYear: 2018, totalValue: 4700000, team: 'DEN' },
      { startYear: 2018, endYear: 2023, totalValue: 148000000, team: 'DEN' },
      { startYear: 2023, endYear: 2028, totalValue: 264600000, team: 'DEN' },
    ],
  },
  {
    espnId: '3059318',
    name: 'Joel Embiid',
    contracts: [
      { startYear: 2017, endYear: 2021, totalValue: 148000000, team: 'PHI' },
      { startYear: 2021, endYear: 2027, totalValue: 196000000, team: 'PHI' },
    ],
  },
  {
    espnId: '3945274',
    name: 'Luka Doncic',
    contracts: [
      { startYear: 2018, endYear: 2022, totalValue: 27300000, team: 'DAL' },
      { startYear: 2022, endYear: 2027, totalValue: 215600000, team: 'DAL' },
    ],
  },
  {
    espnId: '4277905',
    name: 'Trae Young',
    contracts: [
      { startYear: 2018, endYear: 2022, totalValue: 16400000, team: 'ATL' },
      { startYear: 2022, endYear: 2027, totalValue: 207000000, team: 'ATL' },
    ],
  },
  {
    espnId: '3136193',
    name: 'Devin Booker',
    contracts: [
      { startYear: 2016, endYear: 2019, totalValue: 21100000, team: 'PHX' },
      { startYear: 2019, endYear: 2024, totalValue: 158300000, team: 'PHX' },
    ],
  },
  {
    espnId: '4065648',
    name: 'Jayson Tatum',
    contracts: [
      { startYear: 2017, endYear: 2021, totalValue: 32500000, team: 'BOS' },
      { startYear: 2021, endYear: 2026, totalValue: 195600000, team: 'BOS' },
    ],
  },
  {
    espnId: '3908809',
    name: 'Donovan Mitchell',
    contracts: [
      { startYear: 2017, endYear: 2021, totalValue: 24300000, team: 'UTAH' },
      { startYear: 2021, endYear: 2025, totalValue: 163000000, team: 'CLE' },
    ],
  },
  {
    espnId: '4066261',
    name: 'Bam Adebayo',
    contracts: [
      { startYear: 2018, endYear: 2021, totalValue: 7300000, team: 'MIA' },
      { startYear: 2021, endYear: 2026, totalValue: 163300000, team: 'MIA' },
    ],
  },
  {
    espnId: '4395628',
    name: 'Zion Williamson',
    contracts: [
      { startYear: 2019, endYear: 2023, totalValue: 44200000, team: 'NO' },
      { startYear: 2023, endYear: 2028, totalValue: 193000000, team: 'NO' },
    ],
  },
  {
    espnId: '4279888',
    name: 'Ja Morant',
    contracts: [
      { startYear: 2019, endYear: 2023, totalValue: 39600000, team: 'MEM' },
      { startYear: 2023, endYear: 2028, totalValue: 193000000, team: 'MEM' },
    ],
  },
  {
    espnId: '3136195',
    name: 'Karl-Anthony Towns',
    contracts: [
      { startYear: 2015, endYear: 2019, totalValue: 22700000, team: 'MIN' },
      { startYear: 2019, endYear: 2024, totalValue: 158000000, team: 'MIN' },
    ],
  },
  {
    espnId: '3032976',
    name: 'Rudy Gobert',
    contracts: [
      { startYear: 2016, endYear: 2020, totalValue: 102000000, team: 'UTAH' },
      { startYear: 2020, endYear: 2025, totalValue: 205000000, team: 'UTAH' },
    ],
  },
];

export default CONTRACTS;
