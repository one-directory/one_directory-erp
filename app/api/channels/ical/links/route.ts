import { NextRequest, NextResponse } from 'next/server';
import { denyUnlessSignedIn } from '@/lib/auth';
import { calendarLink } from '@/lib/calendar-link';
import type { OTAChannel } from '@/types/erp';

const CHANNELS: OTAChannel[] = ['Airbnb', 'Booking.com', 'Agoda', 'MakeMyTrip'];

// GET /api/channels/ical/links - the calendar address to paste into each booking site.
// The addresses open without signing in, so only the roles that see the Channel Manager get them.
export async function GET(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request, ['ADMIN', 'PROPERTY_MANAGER']);
  if (denied) return denied;

  const links = Object.fromEntries(CHANNELS.map((channel) => [channel, calendarLink(channel)]));
  return NextResponse.json({ success: true, data: links });
}
