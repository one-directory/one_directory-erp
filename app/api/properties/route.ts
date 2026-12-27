import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { firstError, readFields } from '@/lib/fields';
import { toPrismaPropertyType, toPrismaPropertyStatus } from '@/lib/prisma-enums';
import { FIRST_UNITS_FIELDS, PROPERTY_FIELDS, unitName } from '@/lib/property-fields';
import { propertyDetails, propertyRecord, refuse, saveFailed } from '@/lib/property-record';
import { rolesThatCan } from '@/lib/rbac';

// GET /api/properties (add ?removed=true for the ones that were removed)
export async function GET(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const removed = searchParams.get('removed') === 'true';

    const properties = await prisma.property.findMany({
      where: {
        archivedAt: removed ? { not: null } : null,
        ...(status ? { status: toPrismaPropertyStatus(status) } : {}),
        ...(type ? { type: toPrismaPropertyType(type) } : {}),
      },
      include: propertyDetails,
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({
      success: true,
      count: properties.length,
      data: properties.map(propertyRecord),
    });
  } catch (error) {
    console.error('Error fetching properties:', error);
    return refuse(500, 'Failed to fetch properties');
  }
}

// POST /api/properties
export async function POST(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const body = await request.json();
    const { data, errors } = readFields(PROPERTY_FIELDS, body);
    const units = body.units ? readFields(FIRST_UNITS_FIELDS, body.units) : null;
    const problem = firstError(errors) ?? firstError(units?.errors ?? {});
    if (problem) return refuse(400, problem);

    const { type, status, mapPin, cancellationRules, ...details } = data;

    const property = await prisma.$transaction(async (tx) => {
      const { id, name } = await tx.property.create({
        data: {
          ...details,
          ...mapPin,
          type: toPrismaPropertyType(type),
          status: toPrismaPropertyStatus(status),
          cancellationRules: { create: cancellationRules },
        },
      });

      if (units) {
        const { count, ...firstType } = units.data;
        const unitType = await tx.unitType.create({
          data: { ...firstType, propertyId: id, propertyName: name, numberOfUnits: count },
        });
        await tx.unit.createMany({
          data: Array.from({ length: count }, (_, i) => ({
            propertyId: id,
            propertyName: name,
            unitTypeId: unitType.id,
            unitTypeName: unitType.name,
            number: `${101 + i}`,
            name: unitName(unitType.name, `${101 + i}`),
            floor: '',
          })),
        });
      }

      return tx.property.findUniqueOrThrow({ where: { id }, include: propertyDetails });
    });

    return NextResponse.json({ success: true, data: propertyRecord(property) }, { status: 201 });
  } catch (error) {
    return saveFailed(error, 'property');
  }
}
