// Two players' record against each other. Needs the Live or Archive plan.
//
// Run: TABLE_TENNIS_API_KEY=... node examples/head-to-head.js "Wang Yidi" "Sun Yingsha"
import { TableTennisAPI, UpgradeRequiredError } from '../src/index.js';

const tt = new TableTennisAPI();
const [first = 'Wang Yidi', second = 'Sun Yingsha'] = process.argv.slice(2);
const find = async name => {
  const [player] = (await tt.players.list({ q: name })).data;
  if (!player) throw new Error(`No player found for ${name}`);
  return player;
};

try {
  const a = await find(first);
  const b = await find(second);
  const meetings = await tt.players.headToHead(a.id, b.id);
  const s = meetings.meta.summary;
  console.log(`${a.name} ${s.wins_a} - ${s.wins_b} ${b.name}, games ${s.games_a} - ${s.games_b}\n`);
  for await (const m of meetings.items({ max: 20 })) {
    const [x, y] = m.sides;
    const games = (m.games ?? []).map(g => `${g.a}-${g.b}`).join(' ');
    console.log(`${m.date}  ${x.name ?? '?'} ${m.score?.a ?? '-'} - ${m.score?.b ?? '-'} ${y.name ?? '?'}  ${games}  ${m.event.name}`);
  }
} catch (e) {
  console.error(e instanceof UpgradeRequiredError ? e.message : String(e));
  process.exitCode = 1;
}
