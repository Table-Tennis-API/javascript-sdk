// The top of the world ranking. Works on the free key.
//
// Run: TABLE_TENNIS_API_KEY=... node examples/rankings.js WS
import { TableTennisAPI } from '../src/index.js';

const tt = new TableTennisAPI();
const table = await tt.rankings.list({ discipline: process.argv[2] ?? 'WS' });
console.log(`${table.meta.discipline}, week ${table.meta.week}\n`);
for (const { rank, movement, player, points } of table.data.slice(0, 20)) {
  const moved = movement ? (movement > 0 ? `+${movement}` : String(movement)) : '';
  console.log(`${String(rank).padStart(3)} ${moved.padStart(4)}  ${player.name.padEnd(28)} ${(player.country ?? '').padEnd(4)} ${points}`);
}
