export declare const VERSION: string;
export declare const BASE_URL: string;

/** The key's limits as an answer reported them. Null where the answer did not say. */
export interface RateLimit {
  /** Calls a minute on this plan. */
  limit: number | null;
  /** Calls left this minute. */
  remaining: number | null;
  /** `X-RateLimit-Reset`, as the API sent it. */
  reset: number | null;
  /** Calls left today on the free key, or this month on a paid plan. */
  quotaRemaining: number | null;
}

/** One answer: `data`, `meta`, and for lists every page after it. The documentation shows the fields of each one. */
export declare class Answer<T = any> implements AsyncIterable<any> {
  data: T;
  meta: Record<string, any>;
  readonly headers: Headers;
  readonly rateLimit: RateLimit;
  /** The rows of this page. */
  readonly rows: any[];
  /** Where the next page starts, or null on the last one. */
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
  /** The next page, or null on the last one. */
  nextPage(): Promise<Answer<T> | null>;
  /** Every page, this one first. */
  pages(): AsyncGenerator<Answer<T>, void, undefined>;
  /** Every row of every page, fetched as you go. */
  items(options?: { max?: number }): AsyncGenerator<any, void, undefined>;
  [Symbol.asyncIterator](): AsyncGenerator<any, void, undefined>;
  toJSON(): { data: T; meta: Record<string, any> };
}

export interface Options {
  baseUrl?: string;
  /** Milliseconds for one call. 30000 when left out. */
  timeout?: number;
  /** 2 when left out. */
  maxRetries?: number;
  /** Milliseconds. A longer wait is thrown instead. 60000 when left out. */
  maxRetryDelay?: number;
  /** Your own fetch, for a proxy or a test. */
  fetch?: typeof fetch;
}

export type Params = Record<string, string | number | boolean | Date | string[] | Record<string, any> | null | undefined>;

export declare class TableTennisAPI {
  /** Your key, or TABLE_TENNIS_API_KEY from the environment. Get one at https://tabletennisapi.com/signup */
  constructor(apiKey?: string, options?: Options);
  readonly baseUrl: string;
  /** The limits the last answer reported, or null before the first call. */
  lastRateLimit: RateLimit | null;
  readonly matches: Matches;
  readonly events: Events;
  readonly players: Players;
  readonly rankings: Rankings;
  readonly database: Database;
  readonly account: Account;
  /** Any GET path: `tt.get('/v1/players/{id}/stats', { id: 'pl_9gf3pw6t' })`. */
  get(path: string, params?: Params): Promise<Answer>;
  buildUrl(path: string, params?: Params): string;
}

/** Results, game scores, points and live scores. */
export interface Matches {
  /** `GET /v1/matches`: matches on a day, or between two days up to 31 apart. Today when no day is given. `updated_since` gives only what changed. Plan: Free. */
  list(options?: { date?: string | Date; from?: string | Date; to?: string | Date; league?: string; season?: string; round?: string; discipline?: string; age_group?: string; tier?: number; status?: string; has_points?: boolean; country?: string; sort?: string; updated_since?: string | Date; per_page?: number; page?: number; cursor?: string }): Promise<Answer>;
  /** `GET /v1/matches/{id}`: one match: players, every game, length, table, timeouts and cards, each side's world rank that day and its form. Plan: Free. */
  get(matchId: string): Promise<Answer>;
  /** `GET /v1/matches/{id}/points`: every score in every game, with who served. Plan: Free. */
  points(matchId: string): Promise<Answer>;
  /** `GET /v1/matches/{id}/statistics`: points won on serve and return, the longest run and games won from 10-10, over the match or one game. Plan: Live or Archive. */
  statistics(matchId: string, options?: { game?: number }): Promise<Answer>;
  /** `GET /v1/results/yesterday`: every match finished yesterday. Plan: Free. */
  yesterday(options?: { league?: string; discipline?: string; per_page?: number; page?: number; cursor?: string }): Promise<Answer>;
  /** `GET /v1/live`: matches being played now, with the game in progress, read about every 10 seconds. Plan: Live. */
  live(options?: { league?: string; discipline?: string }): Promise<Answer>;
}

/** Tournaments and league seasons. */
export interface Events {
  /** `GET /v1/events`: past, running and scheduled events, newest first. `tier` runs from 1, the top senior events, to 5. Plan: Free. */
  list(options?: { q?: string; from?: string | Date; to?: string | Date; league?: string; season?: string; country?: string; tier?: number; per_page?: number; page?: number; cursor?: string }): Promise<Answer>;
  /** `GET /v1/events/{id}`: one event: dates, venue, and its disciplines with match counts. Plan: Free. */
  get(eventId: string): Promise<Answer>;
  /** `GET /v1/events/{id}/matches`: an event's matches, in order of play. Plan: Free. */
  matches(eventId: string, options?: { discipline?: string; age_group?: string; para_class?: string; round?: string; status?: string; has_points?: boolean; updated_since?: string | Date; per_page?: number; page?: number; cursor?: string }): Promise<Answer>;
  /** `GET /v1/events/{id}/draw`: one draw: the knockout bracket, the group tables and any qualifying. `player_id` adds that player's path. Plan: Live or Archive. */
  draw(eventId: string, options?: { discipline?: string; age_group?: string; para_class?: string; player_id?: string }): Promise<Answer>;
  /** `GET /v1/events/{id}/standings`: the table of a club league season. `team_id` adds the results behind one club's place. Plan: Live or Archive. */
  standings(eventId: string, options?: { team_id?: string }): Promise<Answer>;
}

/** Players: search, results, figures, rankings and head to head. */
export interface Players {
  /** `GET /v1/players`: players by part of a name, by country, or all of them. Plan: Free. */
  list(options?: { q?: string; country?: string; per_page?: number; page?: number; cursor?: string }): Promise<Answer>;
  /** `GET /v1/players/{id}`: a player's country, birth date, record by discipline and world ranks. Plan: Free. */
  get(playerId: string): Promise<Answer>;
  /** `GET /v1/players/{id}/matches`: a player's matches, newest first, singles and doubles. Plan: Live or Archive. */
  matches(playerId: string, options?: { from?: string | Date; to?: string | Date; discipline?: string; opponent_id?: string; opponent_country?: string; league?: string; season?: string; event_id?: string; tier?: number; round?: string; status?: string; has_points?: boolean; per_page?: number; page?: number; cursor?: string }): Promise<Answer>;
  /** `GET /v1/players/{id}/stats`: matches, games and points won and lost, over any set of matches. `last_n` takes only the newest. Plan: Live or Archive. */
  stats(playerId: string, options?: { last_n?: number; opponent_id?: string; league?: string; tier?: number; discipline?: string; from?: string | Date; to?: string | Date }): Promise<Answer>;
  /** `GET /v1/players/{id}/rankings`: a player's world ranking week by week, newest first. Plan: Live or Archive. */
  rankings(playerId: string, options?: { discipline?: string; doubles?: string; list?: string; from?: string | Date; to?: string | Date; per_page?: number; page?: number; cursor?: string }): Promise<Answer>;
  /** `GET /v1/h2h/{a}/{b}`: every meeting of two players, with the record in `meta["summary"]`. Plan: Live or Archive. */
  headToHead(playerA: string, playerB: string, options?: { per_page?: number; page?: number; cursor?: string }): Promise<Answer>;
}

/** The world rankings. */
export interface Rankings {
  /** `GET /v1/rankings`: the top 100 of a list, with points and movement: this week's, or by `week` (`2026-41`) or `date`. `list` is `senior`, `youth` or `para`. Plan: Free. */
  list(options?: { discipline?: string; doubles?: string; list?: string; week?: string; date?: string | Date; para_class?: string; country?: string }): Promise<Answer>;
}

/** What is held, and what changed. */
export interface Database {
  /** `GET /v1/coverage`: how many matches a league, season, event or range of dates holds, and how many have game scores and points. Plan: Free. */
  coverage(options?: { league?: string; season?: string; event_id?: string; discipline?: string; from?: string | Date; to?: string | Date }): Promise<Answer>;
  /** `GET /v1/changes`: what was added, finished, moved, corrected or removed since a time, oldest first. The last 24 hours when left out. Plan: Live or Archive. */
  changes(options?: { since?: string | Date; type?: string; event_id?: string; league?: string; per_page?: number; cursor?: string }): Promise<Answer>;
}

/** Your key. */
export interface Account {
  /** `GET /v1/usage`: the plan, calls used today, the limits and the dates it reads. Not counted as a call. Plan: Free. */
  usage(): Promise<Answer>;
}

/** Every error this package throws extends this one. */
export declare class TableTennisAPIError extends Error {}
/** No answer came back. */
export declare class ConnectionError extends TableTennisAPIError {}
export declare class APIError extends TableTennisAPIError {
  readonly status: number;
  readonly code: string;
  readonly error: Record<string, any>;
  /** A link that explains the error. */
  readonly docs: string | null;
}
export declare class AuthenticationError extends APIError {}
export declare class UpgradeRequiredError extends APIError {
  /** The plan that opens it. */
  readonly planNeeded: any;
}
export declare class NotFoundError extends APIError {}
export declare class ValidationError extends APIError {}
export declare class RateLimitError extends APIError {
  readonly retryAfter: number | null;
}
export declare class QuotaExceededError extends RateLimitError {}
export declare class ServerError extends APIError {}
