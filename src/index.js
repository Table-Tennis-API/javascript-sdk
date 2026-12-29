/**
 * The official JavaScript client for the Table Tennis API: https://tabletennisapi.com
 *
 * Runs on Node 18 or newer, Deno, Bun and Cloudflare Workers, with no dependencies.
 */
export { TableTennisAPI, BASE_URL } from './client.js';
export { Answer } from './answer.js';
export {
  TableTennisAPIError, ConnectionError, APIError, AuthenticationError, UpgradeRequiredError,
  NotFoundError, ValidationError, RateLimitError, QuotaExceededError, ServerError,
} from './errors.js';
export { VERSION } from './version.js';
