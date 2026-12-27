import { prisma } from '@/lib/prisma';

/** Whether another unit of the property already has this number. */
export async function unitNumberTaken(propertyId: string, number: string, exceptId?: string) {
  const other = await prisma.unit.findFirst({
    where: {
      propertyId,
      number: { equals: number, mode: 'insensitive' },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  return other !== null;
}

/** Whether another unit type of the property already has this name. Capital letters don't matter. */
export async function typeNameTaken(propertyId: string, name: string, exceptId?: string) {
  const other = await prisma.unitType.findFirst({
    where: {
      propertyId,
      name: { equals: name, mode: 'insensitive' },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  return other !== null;
}
