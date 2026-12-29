// Matches in play, printed as their score changes. Needs the Live plan.
//
// Run: TABLE_TENNIS_API_KEY=... node examples/live-scores.js
import { setTimeout as wait } from 'node:timers/promises';
import { TableTennisAPI } from '../src/index.js';

const tt = new TableTennisAPI();
const seen = new Map();

for (;;) {
  for await (const m of await tt.matches.live()) {
    const [a, b] = m.sides;
    const game = m.current_game ? `${m.current_game.a}-${m.current_game.b}` : '';
    const line = `${a.name ?? '?'} ${m.score.a} - ${m.score.b} ${b.name ?? '?'}  ${game}`;
    if (seen.get(m.id) !== line) console.log(line);
    seen.set(m.id, line);
  }
  await wait(10_000); // the scores are read about every 10 seconds
}
