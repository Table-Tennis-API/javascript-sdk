// Read by tsc, never run: the types agree with how the client is used.
import { TableTennisAPI, UpgradeRequiredError, type Answer, type RateLimit } from 'tabletennisapi';

const tt = new TableTennisAPI('...', { timeout: 5000 });
const answer: Answer = await tt.matches.list({ from: new Date(), to: '2026-01-31', per_page: 5 });
for await (const x of answer.items({ max: 3 })) console.log(x.id);
for await (const page of answer.pages()) console.log(page.rows.length, page.nextCursor);
const limits: RateLimit | null = tt.lastRateLimit;
await tt.matches.get('a');
// @ts-expect-error an id is required
await tt.matches.get();
// @ts-expect-error not a parameter this endpoint takes
await tt.matches.list({ nonsense: 3 });
try {
  await tt.get('/v1/players/{id}/stats', { id: 'pl_9gf3pw6t' });
} catch (e) {
  if (e instanceof UpgradeRequiredError) console.log(e.planNeeded, limits?.remaining);
}
