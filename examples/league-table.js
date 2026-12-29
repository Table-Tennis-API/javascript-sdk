// The table of a club league. Needs the Live or Archive plan.
//
// Run: TABLE_TENNIS_API_KEY=... node examples/league-table.js t-league-men
import { TableTennisAPI, UpgradeRequiredError } from '../src/index.js';

const tt = new TableTennisAPI();
const league = process.argv[2] ?? 't-league-men';
const [season] = (await tt.events.list({ league })).data;
if (season) {
  try {
    const table = await tt.events.standings(season.id);
    const row = (rank, name, ...cells) => console.log(`${String(rank).padStart(4)}  ${name.padEnd(28)}`, ...cells.map(c => String(c ?? '-').padStart(4)));
    console.log(`${season.name}\n`);
    row('', '', 'P', 'W', 'D', 'L', 'Pts');
    for await (const r of table) row(r.rank, r.team.name, r.ties_played, r.won, r.drawn, r.lost, r.league_points);
  } catch (e) {
    if (!(e instanceof UpgradeRequiredError)) throw e;
    console.error(e.message);
    process.exitCode = 1;
  }
} else {
  console.error(`No season found for ${league}`);
  process.exitCode = 1;
}
