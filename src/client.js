import { Answer, limitsFrom } from './answer.js';
import { APIError, TableTennisAPIError, ConnectionError, errorFrom, QuotaExceededError, RateLimitError, ServerError } from './errors.js';
import * as resources from './resources.js';
import { VERSION } from './version.js';

export const BASE_URL = 'https://api.tabletennisapi.com';

const isBrowser = typeof document !== 'undefined';
// Read without naming process outright, so bundlers and Workers need no stand-in for it.
const fromEnvironment = name => globalThis.process?.env?.[name];

/** One value as the API reads it: a Date is its day in UTC, or the moment itself where the API asks for one. */
const text = (v, name) => {
  if (v instanceof Date) return name.endsWith('since') ? `${v.toISOString().slice(0, 19)}Z` : v.toISOString().slice(0, 10);
  if (Array.isArray(v)) return v.map(x => text(x, name)).join(',');
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
};

export class TableTennisAPI {
  #key;
  #options;

  /**
   * @param {string} [apiKey] Your key, or TABLE_TENNIS_API_KEY from the environment. Get one at https://tabletennisapi.com/signup
   * @param {object} [options]
   */
  constructor(apiKey = fromEnvironment('TABLE_TENNIS_API_KEY'), options = {}) {
    this.#key = String(apiKey ?? '').trim();
    if (!this.#key) {
      throw new TableTennisAPIError('No API key: pass it to new TableTennisAPI("..."), or set TABLE_TENNIS_API_KEY. Get a free key at https://tabletennisapi.com/signup');
    }
    this.#options = { timeout: 30000, maxRetries: 2, maxRetryDelay: 60000, fetch: (...a) => globalThis.fetch(...a), sleep: ms => new Promise(f => { setTimeout(f, ms); }), ...options };
    this.baseUrl = (options.baseUrl ?? BASE_URL).replace(/\/+$/, '');
    /** The limits the last answer reported, or null before the first call. */
    this.lastRateLimit = null;
    this.matches = new resources.Matches(this);
    this.events = new resources.Events(this);
    this.players = new resources.Players(this);
    this.rankings = new resources.Rankings(this);
    this.database = new resources.Database(this);
    this.account = new resources.Account(this);
  }

  /** The address for a path. Names in braces are filled from `params`; undefined and null are never sent. */
  buildUrl(path, params = {}) {
    const left = { ...params };
    const filled = (path.startsWith('/') ? path : `/${path}`).replace(/\{(\w+)\}/g, (_, name) => {
      const v = left[name];
      delete left[name];
      if (v === undefined || v === null || v === '') throw new TypeError(`${name} is required for this call.`);
      return encodeURIComponent(text(v, name));
    });
    const query = new URLSearchParams(Object.entries(left).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, text(v, k)]));
    return this.baseUrl + filled + (String(query) ? `?${query}` : '');
  }

  /** Any GET path: `tt.get('/v1/players/{id}/stats', { id: 'pl_9gf3pw6t' })`. */
  async get(path, params = {}) {
    const url = this.buildUrl(path, params);
    const headers = { Authorization: `Bearer ${this.#key}`, Accept: 'application/json' };
    // Browsers name themselves, and refuse to have it changed.
    if (!isBrowser) headers['User-Agent'] = `tabletennisapi-javascript/${VERSION}`;
    for (let attempt = 0; ; attempt += 1) {
      try {
        const answer = await this.#once(url, headers);
        const next = where => this.get(path, { ...params, page: undefined, cursor: undefined, ...where });
        const { meta } = answer.body;
        return new Answer(answer.body.data, meta && typeof meta === 'object' && !Array.isArray(meta) ? meta : {}, answer.headers, next);
      } catch (e) {
        const wait = this.#retryIn(e, attempt);
        if (wait === null) throw e;
        await this.#options.sleep(wait);
      }
    }
  }

  async #once(url, headers) {
    // Taken out first: some runtimes refuse a fetch that is called as a method of something else.
    const { fetch } = this.#options;
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), this.#options.timeout);
    let answer;
    let raw;
    try {
      // A redirect is never followed, so the key only ever goes to the API.
      answer = await fetch(url, { method: 'GET', headers, signal: stop.signal, redirect: 'manual' });
      raw = await answer.text();
    } catch (e) {
      throw new ConnectionError(stop.signal.aborted ? `No answer from the Table Tennis API within ${this.#options.timeout / 1000} seconds.` : `Could not reach the Table Tennis API: ${e?.cause?.message ?? e?.message ?? e}`, { cause: e });
    } finally {
      clearTimeout(timer);
    }
    this.lastRateLimit = limitsFrom(answer.headers);
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Dealt with below: an answer that is not JSON is an error whatever its status.
    }
    if (!answer.ok) throw errorFrom(answer.status, answer.headers, parsed);
    if (parsed === null || typeof parsed !== 'object' || !('data' in parsed)) {
      throw new APIError(`The API sent an answer this client could not read (HTTP ${answer.status}).`, { status: answer.status, code: 'bad_response', headers: answer.headers });
    }
    return { body: parsed, headers: answer.headers };
  }

  /**
   * Milliseconds to wait before trying again, or null to give up. Retried: the minute's limit (that call was refused
   * before it ran), a server error and a lost connection. Never: a spent quota, a bad request, a missing key or plan.
   */
  #retryIn(e, attempt) {
    const { maxRetries, maxRetryDelay } = this.#options;
    const busy = e instanceof RateLimitError && !(e instanceof QuotaExceededError);
    if (attempt >= maxRetries || !(busy || e instanceof ServerError || e instanceof ConnectionError)) return null;
    const asked = e.headers?.get('retry-after');
    if (asked && Number.isFinite(Number(asked))) {
      const ms = Math.max(0, Number(asked) * 1000);
      return ms <= maxRetryDelay ? ms : null;
    }
    return Math.min(maxRetryDelay, 500 * 2 ** attempt * (1 + Math.random() / 4));
  }
}
