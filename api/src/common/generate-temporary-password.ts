import { generateRandomString } from 'better-auth/crypto';
import type { IncomingHttpHeaders } from 'http';

/**
 * Generates a random temporary password that satisfies the account password
 * policy (min 8 chars, at least one uppercase, one lowercase, one digit) by
 * construction, then shuffles it so the guaranteed characters aren't in
 * predictable positions.
 */
export function generateTemporaryPassword(): string {
  const chars = [
    ...generateRandomString(4, 'A-Z'),
    ...generateRandomString(4, 'a-z'),
    ...generateRandomString(4, '0-9'),
  ];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** Converts Express IncomingHttpHeaders to the Web API Headers object expected by Better Auth. */
export function incomingToWebHeaders(incoming: IncomingHttpHeaders): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(incoming)) {
    if (value === undefined) continue;
    const vals = Array.isArray(value) ? value : [value];
    for (const v of vals) {
      headers.append(key, v);
    }
  }
  return headers;
}
