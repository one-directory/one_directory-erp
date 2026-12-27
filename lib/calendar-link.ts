import { createHmac, timingSafeEqual } from 'node:crypto';
import { signingSecret } from '@/lib/session';

// The key covers every filter in the link, so a link edited to show something else stops working.
function keyFor(params: URLSearchParams): Buffer {
  const filters = ['channel', 'propertyId', 'unitId'].map((name) => params.get(name));
  return createHmac('sha256', signingSecret())
    .update(`calendar ${JSON.stringify(filters)}`)
    .digest();
}

/**
 * A calendar address that a booking site can open without signing in
 */
export function calendarLink(channel: string): string {
  const params = new URLSearchParams({ channel });
  params.set('key', keyFor(params).toString('base64url'));
  return `/api/channels/ical?${params}`;
}

/**
 * Whether a calendar address carries the key this server made for it
 */
export function hasCalendarKey(params: URLSearchParams): boolean {
  const given = Buffer.from(params.get('key') ?? '', 'base64url');
  const expected = keyFor(params);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
