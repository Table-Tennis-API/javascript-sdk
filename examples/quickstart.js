// Yesterday's table tennis results, event by event. Works on the free key.
//
// Run: TABLE_TENNIS_API_KEY=... node examples/quickstart.js
import { TableTennisAPI } from '../src/index.js';

const tt = new TableTennisAPI();
const byEvent = new Map();
for await (const m of (await tt.matches.yesterday()).items({ max: 200 })) {
  const { name } = m.event;
  if (!byEvent.has(name)) byEvent.set(name, []);
  byEvent.get(name).push(m);
}
for (const [name, matches] of byEvent) {
  console.log(`${name}: ${matches.length} matches`);
  for (const { sides: [a, b], score } of matches.slice(0, 10)) {
    console.log(`  ${(a.name ?? '?').padStart(28)} ${score?.a ?? '-'} - ${score?.b ?? '-'} ${b.name ?? '?'}`);
  }
}
