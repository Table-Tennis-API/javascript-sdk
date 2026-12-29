# Table Tennis API: JavaScript and TypeScript client

The official JavaScript client for the [Table Tennis API](https://tabletennisapi.com): table tennis results with every game score, live scores, point by point, tournament draws, league tables, world rankings, players and head to head, from the world tour to the daily leagues.

[Website](https://tabletennisapi.com) · [Documentation](https://tabletennisapi.com/documentation) · [Get a free key](https://tabletennisapi.com/signup) · [Plans](https://tabletennisapi.com/pricing) · [Support](https://tabletennisapi.com/support)

```js
import { TableTennisAPI } from 'tabletennisapi';

const tt = new TableTennisAPI('your key');

for await (const { event, sides: [a, b], score } of await tt.matches.yesterday()) {
  console.log(event.name, a.name ?? '?', score?.a ?? '-', score?.b ?? '-', b.name ?? '?');
}
```

That runs on the free key.

## Contents

- [What the data covers](#what-the-data-covers)
- [Install](#install)
- [Quick start](#quick-start)
- [What the free key opens](#what-the-free-key-opens)
- [Recipes](#recipes): [find a player](#find-a-player) · [head to head](#head-to-head) · [a player's figures](#a-players-figures) · [a tournament draw](#a-tournament-draw) · [live scores](#live-scores) · [point by point](#point-by-point) · [world rankings](#world-rankings) · [a league table](#a-league-table) · [keep a copy current](#keep-a-copy-current)
- [Every endpoint](#every-endpoint)
- [Paging](#paging)
- [TypeScript](#typescript)
- [Errors](#errors)
- [Limits and retries](#limits-and-retries)
- [Settings](#settings)
- [Questions](#questions)

## What the data covers

| | |
|---|---|
| **World tour** | Senior and youth events with players and every game score since December 2024, and the calendar back to November 2021 |
| **Daily leagues** | Setka Cup, TT Elite Series, TT Cup and Czech Liga Pro, some of them since 2018 |
| **Club leagues** | The T.League for men and women, the Bundesliga and the German Cup, with league tables |
| **Points** | Every score in every game with who served, for matches that hold it |
| **Live** | Matches in play with the game in progress, read about every 10 seconds |
| **Draws** | Knockout brackets with byes and next matches, group tables and qualifying |
| **Rankings** | World rankings by week for singles, doubles, youth and para lists |
| **Players** | Profiles, records by discipline, figures over any set of matches, and head to head |

How much a match holds differs from league to league. `tt.database.coverage()` counts it, for a league, a season, an event or a range of dates.

## Install

```bash
npm install github:Table-Tennis-API/javascript-sdk
```

Node 18 or newer, Deno, Bun or Cloudflare Workers. No dependencies, and the types are included. It is an ES module, so use `import`.

## Quick start

1. Get a [free key](https://tabletennisapi.com/signup). No card is needed.
2. Set it as `TABLE_TENNIS_API_KEY`, or pass it to `new TableTennisAPI('your key')`.
3. Ask for something:

```js
import { TableTennisAPI } from 'tabletennisapi';

const tt = new TableTennisAPI();
for await (const m of await tt.matches.list({ date: '2026-12-24', league: 'setka-cup' })) {
  const [a, b] = m.sides;
  console.log(m.start_time ?? '', m.status, a.name ?? '?', 'v', b.name ?? '?', m.score ? `${m.score.a}-${m.score.b}` : '');
}
```

Every call gives an answer with the data in it, and what the API said about the call:

```js
const player = await tt.players.get('pl_9gf3pw6t');
player.data.name;                    // 'Wang Yidi'
player.meta;                         // paging, and notes on the answer
player.rateLimit.quotaRemaining;     // calls left today
```

What a call must have goes first; everything else goes in an object, under the API's own names: `tt.matches.list({ date: '2026-12-24', league: 'setka-cup' })`. Dates can be `YYYY-MM-DD` or a `Date`.

There are more ready-to-run scripts in [`examples/`](examples).

## What the free key opens

The calls marked **Free** in [the table below](#every-endpoint), at 50 calls a day and 10 a minute. Matches on it run from yesterday to the calendar ahead, and some details of a match may be left empty. World rankings, player profiles and events are open too.

A call your plan does not reach throws `UpgradeRequiredError`, which says what opens it.

## Recipes

### Find a player

```js
for await (const p of (await tt.players.list({ q: 'wang', country: 'CHN' })).items({ max: 10 })) {
  console.log(p.id, p.name, p.country);
}
```

Every match gives the same ids, so you only look one up once.

### Head to head

```js
const meetings = await tt.players.headToHead('pl_9gf3pw6t', 'pl_ccrw3f2k');
const { played, wins_a, wins_b } = meetings.meta.summary;
console.log(played, 'matches,', wins_a, 'to', wins_b);
for await (const m of meetings) {
  console.log(m.date, m.event.name, m.round_name ?? '', (m.games ?? []).map(g => `${g.a}-${g.b}`).join(' '));
}
```

### A player's figures

```js
const { data: stats } = await tt.players.stats('pl_9gf3pw6t', { last_n: 50 });
console.log(stats.matches.won, 'of', stats.matches.played, 'matches');
console.log(stats.deciding_games_won, 'of', stats.deciding_games_played, 'deciding games');

await tt.players.stats('pl_9gf3pw6t', { opponent_id: 'pl_ccrw3f2k' });      // against one player
await tt.players.stats('pl_9gf3pw6t', { discipline: 'WS', tier: 1 });       // singles at the top events
```

### A tournament draw

```js
const { data: draw } = await tt.events.draw('ev_rfbr6jms', { discipline: 'WS', player_id: 'pl_9gf3pw6t' });
for (const m of draw.knockout) {
  console.log(m.round_name, ...m.sides.map(s => s?.name ?? 'bye'), m.score ? `${m.score.a}-${m.score.b}` : '');
}
for (const step of draw.path) console.log(step.round, step.result);      // her way through it
```

### Live scores

```js
for await (const m of await tt.matches.live()) {
  const [a, b] = m.sides;
  console.log(a.name ?? '?', m.score.a, m.score.b, b.name ?? '?', m.current_game ? `${m.current_game.a}-${m.current_game.b}` : '');
}
```

`meta.seconds_behind` says how old the scores are.

### Point by point

```js
const day = await tt.matches.list({ date: '2026-12-23', has_points: true });
for await (const m of day.items({ max: 3 })) {
  for await (const p of await tt.matches.points(m.id)) {
    console.log(m.id, 'game', p.game, p.a, p.b, 'served by', p.server ?? '?');
  }
}
```

### World rankings

```js
for (const row of (await tt.rankings.list({ discipline: 'WS' })).data.slice(0, 10)) {
  console.log(row.rank, row.player.name, row.points, row.movement ?? 0);
}

await tt.rankings.list({ discipline: 'MS', date: '2026-12-01' });        // the list that stood that day
await tt.rankings.list({ discipline: 'XD', doubles: 'pair' });           // pairs ranked together

for await (const w of (await tt.players.rankings('pl_9gf3pw6t', { discipline: 'WS' })).items({ max: 52 })) {
  console.log(w.week, w.rank);
}
```

### A league table

```js
const [season] = (await tt.events.list({ league: 't-league-men' })).data;
for await (const row of await tt.events.standings(season.id)) {
  console.log(row.rank, row.team.name, row.league_points, row.won, row.lost);
}
```

### Keep a copy current

```js
let since = new Date(Date.now() - 3600 * 1000);
const changes = await tt.database.changes({ since, type: 'match' });
for await (const page of changes.pages()) {
  for (const c of page.data) console.log(c.changed_at, c.action, c.id);
  since = page.meta.next_since;           // ask again from here
}
```

Each page says how far it goes, so the time to ask from next is the one on the last page.

## Every endpoint

The 21 endpoints here each link to their own page in the documentation, with every parameter. **Live or Archive** is either paid plan, for the dates it reads. Complete opens everything.

### Matches and live scores

| Call | Endpoint | What it gives | Plan |
|---|---|---|---|
| `matches.list()` | [`GET /v1/matches`](https://tabletennisapi.com/documentation/endpoints/matches) | Matches on a day, or between two days up to 31 apart | Free |
| `matches.get()` | [`GET /v1/matches/{id}`](https://tabletennisapi.com/documentation/endpoints/match) | One match: players, every game, length, table, timeouts and cards, each side's world rank that day and its form | Free |
| `matches.points()` | [`GET /v1/matches/{id}/points`](https://tabletennisapi.com/documentation/endpoints/match-points) | Every score in every game, with who served | Free |
| `matches.statistics()` | [`GET /v1/matches/{id}/statistics`](https://tabletennisapi.com/documentation/endpoints/match-statistics) | Points won on serve and return, the longest run and games won from 10-10, over the match or one game | Live or Archive |
| `matches.yesterday()` | [`GET /v1/results/yesterday`](https://tabletennisapi.com/documentation/endpoints/results-yesterday) | Every match finished yesterday | Free |
| `matches.live()` | [`GET /v1/live`](https://tabletennisapi.com/documentation/endpoints/live) | Matches being played now, with the game in progress, read about every 10 seconds | Live |

### Events

| Call | Endpoint | What it gives | Plan |
|---|---|---|---|
| `events.list()` | [`GET /v1/events`](https://tabletennisapi.com/documentation/endpoints/events) | Past, running and scheduled events, newest first | Free |
| `events.get()` | [`GET /v1/events/{id}`](https://tabletennisapi.com/documentation/endpoints/event) | One event: dates, venue, and its disciplines with match counts | Free |
| `events.matches()` | [`GET /v1/events/{id}/matches`](https://tabletennisapi.com/documentation/endpoints/event-matches) | An event's matches, in order of play | Free |
| `events.draw()` | [`GET /v1/events/{id}/draw`](https://tabletennisapi.com/documentation/endpoints/event-draw) | One draw: the knockout bracket, the group tables and any qualifying | Live or Archive |
| `events.standings()` | [`GET /v1/events/{id}/standings`](https://tabletennisapi.com/documentation/endpoints/event-standings) | The table of a club league season | Live or Archive |

### Players

| Call | Endpoint | What it gives | Plan |
|---|---|---|---|
| `players.list()` | [`GET /v1/players`](https://tabletennisapi.com/documentation/endpoints/players) | Players by part of a name, by country, or all of them | Free |
| `players.get()` | [`GET /v1/players/{id}`](https://tabletennisapi.com/documentation/endpoints/player) | A player's country, birth date, record by discipline and world ranks | Free |
| `players.matches()` | [`GET /v1/players/{id}/matches`](https://tabletennisapi.com/documentation/endpoints/player-matches) | A player's matches, newest first, singles and doubles | Live or Archive |
| `players.stats()` | [`GET /v1/players/{id}/stats`](https://tabletennisapi.com/documentation/endpoints/player-stats) | Matches, games and points won and lost, over any set of matches | Live or Archive |
| `players.rankings()` | [`GET /v1/players/{id}/rankings`](https://tabletennisapi.com/documentation/endpoints/player-rankings) | A player's world ranking week by week, newest first | Live or Archive |
| `players.headToHead()` | [`GET /v1/h2h/{a}/{b}`](https://tabletennisapi.com/documentation/endpoints/h2h) | Every meeting of two players, with the record in `meta["summary"]` | Live or Archive |

### World rankings

| Call | Endpoint | What it gives | Plan |
|---|---|---|---|
| `rankings.list()` | [`GET /v1/rankings`](https://tabletennisapi.com/documentation/endpoints/rankings) | The top 100 of a list, with points and movement: this week's, or by `week` (`2026-41`) or `date` | Free |

### Coverage and changes

| Call | Endpoint | What it gives | Plan |
|---|---|---|---|
| `database.coverage()` | [`GET /v1/coverage`](https://tabletennisapi.com/documentation/endpoints/coverage) | How many matches a league, season, event or range of dates holds, and how many have game scores and points | Free |
| `database.changes()` | [`GET /v1/changes`](https://tabletennisapi.com/documentation/endpoints/changes) | What was added, finished, moved, corrected or removed since a time, oldest first | Live or Archive |

### Your key

| Call | Endpoint | What it gives | Plan |
|---|---|---|---|
| `account.usage()` | [`GET /v1/usage`](https://tabletennisapi.com/documentation/endpoints/usage) | The plan, calls used today, the limits and the dates it reads | Free |

## Paging

Long lists come a page at a time. Loop over an answer to walk all of them, fetching as you go:

```js
const matches = await tt.players.matches('pl_9gf3pw6t');

matches.data;                                           // this page
for await (const m of matches) { }                      // every match
for await (const m of matches.items({ max: 100 })) { }  // the last 100
for await (const page of matches.pages()) { }           // page by page
```

Each page is one call.

## TypeScript

The types come with the package: every call, its parameters, the answer and the errors. The rows themselves are `any`; the [documentation](https://tabletennisapi.com/documentation) shows the fields of each one.

```ts
import { TableTennisAPI, type Answer } from 'tabletennisapi';

const table: Answer = await new TableTennisAPI().rankings.list({ discipline: 'MS' });
```

## Errors

Every error extends `TableTennisAPIError`. Those the API sends also carry `status`, `code` and `docs`, a link that explains it. `error.reason` is more exact than the code.

| Error | When |
|---|---|
| `AuthenticationError` | No key, or one the API does not know |
| `UpgradeRequiredError` | The endpoint or the dates are on a bigger plan |
| `NotFoundError` | Nothing has that id |
| `ValidationError` | A parameter is missing, malformed or unknown; the message names it |
| `RateLimitError` | Too many calls this minute, and the retries ran out |
| `QuotaExceededError` | The day's calls are spent. They start again at 00:00 UTC |
| `ServerError` | Something went wrong on the API's side |
| `ConnectionError` | No answer came back |

```js
import { NotFoundError, UpgradeRequiredError } from 'tabletennisapi';

try {
  await tt.matches.get('mt_aw2ty7yt');
} catch (e) {
  if (e instanceof NotFoundError) console.log('No such match');
  else if (e instanceof UpgradeRequiredError) console.log(e.message);
  else throw e;
}
```

The API's own list is on the [errors page](https://tabletennisapi.com/documentation/errors).

## Limits and retries

- Over the minute's limit, the client waits as long as the API asks, then tries again.
- Server errors and lost connections are tried twice more, with a growing wait.
- A spent quota, a bad request or a missing plan is thrown at once.
- `tt.lastRateLimit` holds the limits from the last answer, and `tt.account.usage()` reads them in full without counting as a call.

The limits for each plan are on the [plans page](https://tabletennisapi.com/pricing).

## Settings

```js
new TableTennisAPI('your key', {       // or TABLE_TENNIS_API_KEY
  timeout: 30_000,               // milliseconds for one call
  maxRetries: 2,
  maxRetryDelay: 60_000,         // a longer wait is thrown instead
  fetch: myFetch,                // your own fetch, for a proxy
});
```

Any path can also be asked for directly: `tt.get('/v1/players/{id}/stats', { id: 'pl_9gf3pw6t' })`.

## Questions

**Is there a free table tennis API?** Yes. A [free key](https://tabletennisapi.com/signup) reads yesterday's results, today's matches and the calendar ahead, with the world rankings and player profiles, and no card.

**Does it have live table tennis scores?** Yes, on the Live and Complete plans, through `tt.matches.live()`.

**Does it cover Setka Cup, TT Cup and Czech Liga Pro?** Yes, with TT Elite Series, the T.League and the Bundesliga. Pass `league: 'setka-cup'` and so on.

**Does it cover women's and doubles events?** Yes. `discipline` is `WS`, `WD` or `XD`, and `MS` or `MD` for the men.

**Does it have youth and para table tennis?** Yes. Youth matches carry an age group from U11 to U19, and para matches a class.

**Is there a Python version?** Yes, the [Python client](https://github.com/Table-Tennis-API/python-sdk).

**Can I call it from a browser?** Call it from your server: a key in a web page can be copied by anyone who opens it.

**Can an AI assistant use it?** Yes. The API has its own [MCP server](https://tabletennisapi.com/mcp) for Claude and other assistants.

**Something is wrong or missing.** For the data or your account, use the [support page](https://tabletennisapi.com/support). For this client, open an [issue](https://github.com/Table-Tennis-API/javascript-sdk/issues).

## Licence

The code is MIT licensed, see [LICENSE](LICENSE). The data is under the [API's terms](https://tabletennisapi.com/terms).
