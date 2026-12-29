import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { test } from 'node:test';
import * as api from '../src/index.js';
import { serve } from './server.js';

const { TableTennisAPI } = api;
const KEY = 'key_test_only';
const ok = (data, meta = {}, headers = {}) => [200, { data, meta }, headers];
const fail = (status, code, headers = {}, more = {}) => [status, { error: { code, message: `Said ${code}.`, docs: 'https://docs.test', ...more } }, headers];

/** A client against our own server, whose waits are noted and not waited. */
async function make(t, answer, options = {}) {
  const { calls, baseUrl } = await serve(t, answer);
  const waits = [];
  return { calls, waits, tt: new TableTennisAPI(KEY, { baseUrl, sleep: async ms => { waits.push(ms); }, ...options }) };
}

test('sends the key and reads the answer', async t => {
  const { tt, calls } = await make(t, [ok({ name: 'A' }, { note: 'b' }, { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '59', 'x-quota-remaining': '49' })]);
  const a = await tt.matches.get('id_1');
  assert.deepEqual([a.data.name, a.meta.note, a.rows, a.hasMore], ['A', 'b', [], false]);
  assert.equal(calls[0].headers.authorization, `Bearer ${KEY}`);
  assert.match(calls[0].headers['user-agent'], /^tabletennisapi-javascript\//);
  assert.equal(calls[0].path, '/v1/matches/id_1');
  assert.deepEqual(a.rateLimit, { limit: 60, remaining: 59, reset: null, quotaRemaining: 49 });
  assert.deepEqual(tt.lastRateLimit, a.rateLimit);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), { data: { name: 'A' }, meta: { note: 'b' } });
});

test('the key is never shown when the client is printed', () => {
  assert.ok(!inspect(new TableTennisAPI(KEY), { depth: 9, showHidden: true }).includes(KEY));
  assert.ok(!JSON.stringify(new TableTennisAPI(KEY)).includes(KEY));
});

test('needs a key, and takes it from the environment', t => {
  const before = process.env.TABLE_TENNIS_API_KEY;
  t.after(() => { if (before === undefined) delete process.env.TABLE_TENNIS_API_KEY; else process.env.TABLE_TENNIS_API_KEY = before; });
  delete process.env.TABLE_TENNIS_API_KEY;
  assert.throws(() => new TableTennisAPI(), api.TableTennisAPIError);
  assert.throws(() => new TableTennisAPI('  '), api.TableTennisAPIError);
  process.env.TABLE_TENNIS_API_KEY = KEY;
  assert.ok(new TableTennisAPI());
});

test('dates, booleans, lists and blanks become what the API reads', () => {
  const tt = new TableTennisAPI(KEY, { baseUrl: 'https://x.test/' });
  const at = new Date('2026-01-02T23:04:05.678Z');
  assert.equal(tt.buildUrl('/v1/x/{id}/y', { id: 'a/b c', on: at, since: at, women: false, limit: 0, many: ['a', 'b'], q: null, x: undefined }),
    'https://x.test/v1/x/a%2Fb%20c/y?on=2026-01-02&since=2026-01-02T23%3A04%3A05Z&women=false&limit=0&many=a%2Cb');
  assert.throws(() => tt.buildUrl('/v1/x/{id}'), /id is required/);
});

test('walks every page by cursor, and stops at max', async t => {
  const pages = { '': ok([1, 2], { next_cursor: 'b' }), b: ok([3], { next_cursor: 'c' }), c: ok([4], { next_cursor: null }) };
  const { tt, calls } = await make(t, c => pages[c.query.cursor ?? '']);
  const all = [];
  for await (const x of await tt.matches.list({ from: '2026-01-01', per_page: 2, page: 1 })) all.push(x);
  assert.deepEqual(all, [1, 2, 3, 4]);
  assert.deepEqual(calls[1].query, { from: '2026-01-01', per_page: '2', cursor: 'b' });
  calls.length = 0;
  const some = [];
  for await (const x of (await tt.matches.list()).items({ max: 2 })) some.push(x);
  assert.deepEqual([some, calls.length], [[1, 2], 1]);
  for await (const x of (await tt.matches.list()).items({ max: 0 })) assert.fail(String(x));
});

test('walks the lists that count their pages', async t => {
  const { tt, calls } = await make(t, c => (c.query.page ? ok([2], { next_page: null }) : ok([1], { next_page: 2 })));
  const all = [];
  for await (const x of await tt.matches.list()) all.push(x);
  assert.deepEqual([all, calls.length, calls[1].query.page], [[1, 2], 2, '2']);
});

test('a cursor that never moves on does not loop for ever', async t => {
  const { tt, calls } = await make(t, c => (c.query.cursor ? ok([], { next_cursor: 'y' }) : ok([1], { next_cursor: 'y' })));
  const all = [];
  for await (const x of await tt.matches.list()) all.push(x);
  assert.deepEqual([all, calls.length], [[1], 2]);
});

for (const [status, code, kind] of [
  [401, 'unauthorized', 'AuthenticationError'], [403, 'upgrade_required', 'UpgradeRequiredError'], [404, 'not_found', 'NotFoundError'],
  [400, 'bad_request', 'ValidationError'], [422, 'invalid', 'ValidationError'], [429, 'quota_exceeded', 'QuotaExceededError'], [418, 'teapot', 'APIError'],
]) {
  test(`${status} ${code} throws ${kind} at once`, async t => {
    const { tt, calls } = await make(t, [fail(status, code, { 'retry-after': '1' }, { plan_needed: 'archive' })]);
    const e = await tt.account.usage().catch(x => x);
    assert.equal(e.name, kind);
    assert.ok(e instanceof api[kind] && e instanceof api.TableTennisAPIError);
    assert.deepEqual([e.status, e.code, e.docs, e.message, calls.length], [status, code, 'https://docs.test', `Said ${code}.`, 1]);
    if (kind === 'UpgradeRequiredError') assert.equal(e.planNeeded, 'archive');
  });
}

test('waits as long as the minute limit asks, then answers', async t => {
  const { tt, waits } = await make(t, [fail(429, 'rate_limited', { 'retry-after': '7' }), ok([])]);
  await tt.account.usage();
  assert.deepEqual(waits, [7000]);
});

test('a wait longer than allowed is thrown', async t => {
  const { tt, waits } = await make(t, [fail(429, 'rate_limited', { 'retry-after': '120' })]);
  const e = await tt.account.usage().catch(x => x);
  assert.deepEqual([e.name, e.retryAfter, waits.length], ['RateLimitError', 120, 0]);
});

test('server errors and lost connections are tried twice more', async t => {
  const { tt, calls, waits } = await make(t, [[500, 'oops'], [0], ok([])]);
  await tt.account.usage();
  assert.equal(calls.length, 3);
  assert.ok(waits[0] >= 500 && waits[1] >= 1000);
  const down = await make(t, [[502, '<html>']]);
  const e = await down.tt.account.usage().catch(x => x);
  assert.deepEqual([e.name, e.code, down.calls.length], ['ServerError', 'http_502', 3]);
});

test('no answer in time is a ConnectionError', async () => {
  const hang = (url, { signal }) => new Promise((_, no) => { signal.addEventListener('abort', () => no(signal.reason)); });
  const tt = new TableTennisAPI(KEY, { fetch: hang, timeout: 20, maxRetries: 0 });
  await assert.rejects(tt.account.usage(), e => e instanceof api.ConnectionError && /within 0.02 seconds/.test(e.message));
});

test('an answer that is not the API is refused', async t => {
  for (const body of ['<html>', 'null', '[]', '{}']) {
    const { tt } = await make(t, [[200, body]]);
    await assert.rejects(tt.account.usage(), e => e.code === 'bad_response');
  }
});

test('the key is not carried along a redirect', async t => {
  const { tt, calls } = await make(t, [[302, '', { location: '/elsewhere' }]]);
  await assert.rejects(tt.account.usage(), e => e.status === 302);
  assert.equal(calls.length, 1);
});
