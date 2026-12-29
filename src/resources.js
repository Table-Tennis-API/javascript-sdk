import { Resource } from './resource.js';

/** Results, game scores, points and live scores. */
export class Matches extends Resource {
  /**
   * `GET /v1/matches`: matches on a day, or between two days up to 31 apart. Today when no day is given. `updated_since` gives only what changed. Plan: Free.
   * @param {string | Date} [options.date]
   * @param {string | Date} [options.from]
   * @param {string | Date} [options.to]
   * @param {string} [options.league]
   * @param {string} [options.season]
   * @param {string} [options.round]
   * @param {string} [options.discipline]
   * @param {string} [options.age_group]
   * @param {number} [options.tier]
   * @param {string} [options.status]
   * @param {boolean} [options.has_points]
   * @param {string} [options.country]
   * @param {string} [options.sort]
   * @param {string | Date} [options.updated_since]
   * @param {number} [options.per_page]
   * @param {number} [options.page]
   * @param {string} [options.cursor]
   */
  list(options = {}) {
    return this._get('/v1/matches', options);
  }

  /**
   * `GET /v1/matches/{id}`: one match: players, every game, length, table, timeouts and cards, each side's world rank that day and its form. Plan: Free.
   */
  get(matchId) {
    return this._get('/v1/matches/{id}', { id: matchId });
  }

  /**
   * `GET /v1/matches/{id}/points`: every score in every game, with who served. Plan: Free.
   */
  points(matchId) {
    return this._get('/v1/matches/{id}/points', { id: matchId });
  }

  /**
   * `GET /v1/matches/{id}/statistics`: points won on serve and return, the longest run and games won from 10-10, over the match or one game. Plan: Live or Archive.
   * @param {number} [options.game]
   */
  statistics(matchId, options = {}) {
    return this._get('/v1/matches/{id}/statistics', { id: matchId, ...options });
  }

  /**
   * `GET /v1/results/yesterday`: every match finished yesterday. Plan: Free.
   * @param {string} [options.league]
   * @param {string} [options.discipline]
   * @param {number} [options.per_page]
   * @param {number} [options.page]
   * @param {string} [options.cursor]
   */
  yesterday(options = {}) {
    return this._get('/v1/results/yesterday', options);
  }

  /**
   * `GET /v1/live`: matches being played now, with the game in progress, read about every 10 seconds. Plan: Live.
   * @param {string} [options.league]
   * @param {string} [options.discipline]
   */
  live(options = {}) {
    return this._get('/v1/live', options);
  }
}

/** Tournaments and league seasons. */
export class Events extends Resource {
  /**
   * `GET /v1/events`: past, running and scheduled events, newest first. `tier` runs from 1, the top senior events, to 5. Plan: Free.
   * @param {string} [options.q]
   * @param {string | Date} [options.from]
   * @param {string | Date} [options.to]
   * @param {string} [options.league]
   * @param {string} [options.season]
   * @param {string} [options.country]
   * @param {number} [options.tier]
   * @param {number} [options.per_page]
   * @param {number} [options.page]
   * @param {string} [options.cursor]
   */
  list(options = {}) {
    return this._get('/v1/events', options);
  }

  /**
   * `GET /v1/events/{id}`: one event: dates, venue, and its disciplines with match counts. Plan: Free.
   */
  get(eventId) {
    return this._get('/v1/events/{id}', { id: eventId });
  }

  /**
   * `GET /v1/events/{id}/matches`: an event's matches, in order of play. Plan: Free.
   * @param {string} [options.discipline]
   * @param {string} [options.age_group]
   * @param {string} [options.para_class]
   * @param {string} [options.round]
   * @param {string} [options.status]
   * @param {boolean} [options.has_points]
   * @param {string | Date} [options.updated_since]
   * @param {number} [options.per_page]
   * @param {number} [options.page]
   * @param {string} [options.cursor]
   */
  matches(eventId, options = {}) {
    return this._get('/v1/events/{id}/matches', { id: eventId, ...options });
  }

  /**
   * `GET /v1/events/{id}/draw`: one draw: the knockout bracket, the group tables and any qualifying. `player_id` adds that player's path. Plan: Live or Archive.
   * @param {string} [options.discipline]
   * @param {string} [options.age_group]
   * @param {string} [options.para_class]
   * @param {string} [options.player_id]
   */
  draw(eventId, options = {}) {
    return this._get('/v1/events/{id}/draw', { id: eventId, ...options });
  }

  /**
   * `GET /v1/events/{id}/standings`: the table of a club league season. `team_id` adds the results behind one club's place. Plan: Live or Archive.
   * @param {string} [options.team_id]
   */
  standings(eventId, options = {}) {
    return this._get('/v1/events/{id}/standings', { id: eventId, ...options });
  }
}

/** Players: search, results, figures, rankings and head to head. */
export class Players extends Resource {
  /**
   * `GET /v1/players`: players by part of a name, by country, or all of them. Plan: Free.
   * @param {string} [options.q]
   * @param {string} [options.country]
   * @param {number} [options.per_page]
   * @param {number} [options.page]
   * @param {string} [options.cursor]
   */
  list(options = {}) {
    return this._get('/v1/players', options);
  }

  /**
   * `GET /v1/players/{id}`: a player's country, birth date, record by discipline and world ranks. Plan: Free.
   */
  get(playerId) {
    return this._get('/v1/players/{id}', { id: playerId });
  }

  /**
   * `GET /v1/players/{id}/matches`: a player's matches, newest first, singles and doubles. Plan: Live or Archive.
   * @param {string | Date} [options.from]
   * @param {string | Date} [options.to]
   * @param {string} [options.discipline]
   * @param {string} [options.opponent_id]
   * @param {string} [options.opponent_country]
   * @param {string} [options.league]
   * @param {string} [options.season]
   * @param {string} [options.event_id]
   * @param {number} [options.tier]
   * @param {string} [options.round]
   * @param {string} [options.status]
   * @param {boolean} [options.has_points]
   * @param {number} [options.per_page]
   * @param {number} [options.page]
   * @param {string} [options.cursor]
   */
  matches(playerId, options = {}) {
    return this._get('/v1/players/{id}/matches', { id: playerId, ...options });
  }

  /**
   * `GET /v1/players/{id}/stats`: matches, games and points won and lost, over any set of matches. `last_n` takes only the newest. Plan: Live or Archive.
   * @param {number} [options.last_n]
   * @param {string} [options.opponent_id]
   * @param {string} [options.league]
   * @param {number} [options.tier]
   * @param {string} [options.discipline]
   * @param {string | Date} [options.from]
   * @param {string | Date} [options.to]
   */
  stats(playerId, options = {}) {
    return this._get('/v1/players/{id}/stats', { id: playerId, ...options });
  }

  /**
   * `GET /v1/players/{id}/rankings`: a player's world ranking week by week, newest first. Plan: Live or Archive.
   * @param {string} [options.discipline]
   * @param {string} [options.doubles]
   * @param {string} [options.list]
   * @param {string | Date} [options.from]
   * @param {string | Date} [options.to]
   * @param {number} [options.per_page]
   * @param {number} [options.page]
   * @param {string} [options.cursor]
   */
  rankings(playerId, options = {}) {
    return this._get('/v1/players/{id}/rankings', { id: playerId, ...options });
  }

  /**
   * `GET /v1/h2h/{a}/{b}`: every meeting of two players, with the record in `meta["summary"]`. Plan: Live or Archive.
   * @param {number} [options.per_page]
   * @param {number} [options.page]
   * @param {string} [options.cursor]
   */
  headToHead(playerA, playerB, options = {}) {
    return this._get('/v1/h2h/{a}/{b}', { a: playerA, b: playerB, ...options });
  }
}

/** The world rankings. */
export class Rankings extends Resource {
  /**
   * `GET /v1/rankings`: the top 100 of a list, with points and movement: this week's, or by `week` (`2026-41`) or `date`. `list` is `senior`, `youth` or `para`. Plan: Free.
   * @param {string} [options.discipline]
   * @param {string} [options.doubles]
   * @param {string} [options.list]
   * @param {string} [options.week]
   * @param {string | Date} [options.date]
   * @param {string} [options.para_class]
   * @param {string} [options.country]
   */
  list(options = {}) {
    return this._get('/v1/rankings', options);
  }
}

/** What is held, and what changed. */
export class Database extends Resource {
  /**
   * `GET /v1/coverage`: how many matches a league, season, event or range of dates holds, and how many have game scores and points. Plan: Free.
   * @param {string} [options.league]
   * @param {string} [options.season]
   * @param {string} [options.event_id]
   * @param {string} [options.discipline]
   * @param {string | Date} [options.from]
   * @param {string | Date} [options.to]
   */
  coverage(options = {}) {
    return this._get('/v1/coverage', options);
  }

  /**
   * `GET /v1/changes`: what was added, finished, moved, corrected or removed since a time, oldest first. The last 24 hours when left out. Plan: Live or Archive.
   * @param {string | Date} [options.since]
   * @param {string} [options.type]
   * @param {string} [options.event_id]
   * @param {string} [options.league]
   * @param {number} [options.per_page]
   * @param {string} [options.cursor]
   */
  changes(options = {}) {
    return this._get('/v1/changes', options);
  }
}

/** Your key. */
export class Account extends Resource {
  /**
   * `GET /v1/usage`: the plan, calls used today, the limits and the dates it reads. Not counted as a call. Plan: Free.
   */
  usage() {
    return this._get('/v1/usage');
  }
}
