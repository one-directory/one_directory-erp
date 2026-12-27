import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { enumLabel } from '@/lib/prisma-enums';

export const photoDetails = {
  id: true,
  unitTypeId: true,
  description: true,
  credit: true,
  category: true,
  width: true,
  height: true,
} satisfies Prisma.PropertyPhotoSelect;

/** Everything the property screens show, loaded the same way for a list, a new one or a change. */
export const propertyDetails = {
  unitTypes: { orderBy: { createdAt: 'asc' } },
  units: { orderBy: { number: 'asc' } },
  photos: { orderBy: { sortOrder: 'asc' }, select: photoDetails },
  cancellationRules: {
    orderBy: { daysBefore: 'desc' },
    select: { daysBefore: true, refundPercent: true },
  },
} satisfies Prisma.PropertyInclude;

/** A property the way the screens expect it, with the names staff see for its type and status. */
export const propertyRecord = (
  property: Prisma.PropertyGetPayload<{ include: typeof propertyDetails }>
) => ({
  ...property,
  type: enumLabel(property.type),
  status: enumLabel(property.status),
  units: property.units.map((unit) => ({ ...unit, status: enumLabel(unit.status) })),
  totalUnits: property.units.length,
});

/** Turns a request down with a sentence the screens can show as it is. */
export const refuse = (status: number, error: string) =>
  NextResponse.json({ success: false, error }, { status });

/** The answer when saving fails. Something that no longer exists gets its own message. */
export function saveFailed(error: unknown, what: string) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
    return refuse(404, `This ${what} no longer exists. Reload the page.`);
  }
  console.error(`Saving the ${what} failed:`, error);
  return refuse(500, `The ${what} could not be saved. Try again in a moment.`);
}
