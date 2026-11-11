# ContractYear

Does an NBA player actually play better in the last year of their contract, right before they hit free agency? Announcers bring this up all the time like it's obvious, but nobody ever actually checks it with real numbers. So I checked it.

Live site: https://dulllly.github.io/contractyear

## What it does

I picked 40 notable NBA players from the early 2000s to today and pulled their real season by season stats. For each player, I took their stats in the final season of each contract (the "contract year") and compared it to their average in every other season of their career. Then I did that for all 40 players and ran a correlation to see if being in a contract year actually lines up with scoring more, or if that's just something people repeat without checking.

I also looked at the follow up question people usually skip: does the bump actually hold up once the player gets paid? For anyone who signed a new deal after one of these contracts, I compared their stats in that walk year to their first season on the new contract, and labeled it "Held up" if it stuck or "Outlier" if it was just a one time spike.

## Tech stack

- React 18
- Vite
- Axios, to call the ESPN API
- Recharts, for the charts
- Lodash
- Tailwind CSS

## How it works

There's no backend, everything runs in the browser.

1. `src/data/espnApi.js` calls ESPN's public roster and stats endpoints.
2. `src/hooks/useRosterCache.js` loads all 30 team rosters once and saves them in the browser for 24 hours so it doesn't refetch every time.
3. `src/analytics/contractYear.js` and `statistics.js` do the actual math: each player's average, how far off their contract year was from that average, the walk year vs new contract check, and the correlation.
4. The three pages (Player Lookup, Leaderboard, Correlation Explorer) just show whatever that math comes out to.

## What I found

Across the 40 players, the average player scored about 1 point less per game in their contract year than they normally did, and shot a little better on true shooting percentage (up about 0.7%). When I ran the correlation between "is this a contract year" and "did scoring go up," it came out basically at zero (r = -0.03 out of a possible -1 to 1).

So in this sample, there's no real evidence that players score more just because it's a contract year. The scoring and efficiency changes were small and went in different directions, which looks more like normal season to season noise than a real pattern.

## Where the data comes from

Stats and rosters come straight from ESPN's public NBA API.

The contract history (`src/data/contracts.js`, when each player's contract started and ended) was entered by hand from public reporting. There's no free API for that, so I can't call it official, just a solid best effort.

## Limitations

The 40 players were picked because they're well known, long career players, not a random sample of the league. A real conclusion about every NBA player would need a much bigger and less hand-picked group.

This project also doesn't use real salary numbers, so it can't say anything about whether a player was overpaid or underpaid. It only looks at whether their performance changed, not what they got paid for it.

The comparisons here are simple before and after averages, and the correlation is a single number between two variables. It doesn't control for things like injuries, trades, role changes, or a player getting fewer or more minutes.

## What I want to fix next

Two things about the current setup bother me, and here's the plan for both.

First, the 40 players were picked because I recognize them, not through any real rule. That means the sample is mostly long career stars, which leaves out anyone whose career didn't work out. I'm planning to switch to an objective rule instead: include any player on a contract of 2 years or more that isn't their rookie deal, famous or not. That way who gets included depends on the contract, not on who I've heard of.

Second, right now a contract year gets compared to a player's average across their entire career, including seasons that happened after that contract year. That's comparing a season to information that didn't exist yet at the time. The fix is to only compare a contract year to the seasons that came before it, within that same contract, so nothing from the future gets mixed in.

Once both of those are in place, I also want to stop leading with just the league wide average and show the spread of results instead, plus call out the specific players and seasons that were the biggest outliers either way.

## Run it locally

```bash
git clone https://github.com/dulllly/contractyear.git
cd contractyear
npm install
npm run dev
```

Opens at `http://localhost:5173`.
