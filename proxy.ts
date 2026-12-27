import { NextResponse, type NextRequest } from 'next/server';
import { readToken, verifyToken } from '@/lib/session';

// The only API addresses that can be reached without signing in.
const OPEN_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/logout',
  '/api/channels/ical', // booking sites can't sign in, so the route checks the link's own key
]);

/**
 * Turns away anyone who isn't signed in before an API route runs, so a new route is closed from
 * the day it is added. Each route also calls denyUnlessSignedIn, which checks the staff list.
 */
export async function proxy(request: NextRequest) {
  if (OPEN_PATHS.has(request.nextUrl.pathname)) return NextResponse.next();

  const token = readToken(request);
  if (token && (await verifyToken(token))) return NextResponse.next();

  return NextResponse.json(
    { success: false, error: 'Authentication required. Please sign in.' },
    { status: 401 }
  );
}

export const config = { matcher: '/api/:path*' };
