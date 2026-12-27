import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { UnitStatus } from '@prisma/client';
import { firstError, readFields } from '@/lib/fields';
import { enumLabel, toPrismaUnitStatus } from '@/lib/prisma-enums';
import { UNIT_FIELDS, unitName } from '@/lib/property-fields';
import { refuse, saveFailed } from '@/lib/property-record';
import { rolesThatCan } from '@/lib/rbac';
import { unitNumberTaken } from '@/lib/unit-checks';

// GET /api/units
export async function GET(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get('propertyId');
    const unitTypeId = searchParams.get('unitTypeId');
    const rawStatus = searchParams.get('status');
    const status = rawStatus ? toPrismaUnitStatus(rawStatus) : undefined;

    const units = await prisma.unit.findMany({
      where: {
        ...(propertyId ? { propertyId } : {}),
        ...(unitTypeId ? { unitTypeId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        unitType: true,
        property: {
          select: { id: true, name: true, type: true },
        },
      },
      orderBy: [
        { propertyName: 'asc' },
        { number: 'asc' },
      ],
    });

    return NextResponse.json({
      success: true,
      count: units.length,
      data: units,
    });
  } catch (error: any) {
    console.error('Error fetching units:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch units',
        details: error?.message || String(error),
      },
      { status: 500 }
    );
  }
}

// POST /api/units
export async function POST(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const body = await request.json();
    const { data, errors } = readFields(UNIT_FIELDS, body);
    const problem = firstError(errors);
    if (problem) return refuse(400, problem);

    const propertyId = String(body.propertyId ?? '');
    const unitType = await prisma.unitType.findFirst({ where: { id: data.unitTypeId, propertyId } });
    if (!unitType) return refuse(404, 'This unit type no longer exists. Reload the page.');
    if (await unitNumberTaken(propertyId, data.number)) {
      return refuse(409, `${unitType.propertyName} already has a unit ${data.number}.`);
    }

    const newUnit = await prisma.unit.create({
      data: {
        propertyId,
        propertyName: unitType.propertyName,
        unitTypeId: unitType.id,
        unitTypeName: unitType.name,
        number: data.number,
        name: data.name || unitName(unitType.name, data.number),
        floor: data.floor,
        status: toPrismaUnitStatus(body.status),
      },
    });

    // Recalculate and sync property totalUnits count to match actual units in DB
    const actualUnitCount = await prisma.unit.count({ where: { propertyId } });
    await prisma.property.update({
      where: { id: propertyId },
      data: { totalUnits: actualUnitCount },
    });

    return NextResponse.json(
      {
        success: true,
        data: { ...newUnit, status: enumLabel(newUnit.status) },
        totalUnits: actualUnitCount,
      },
      { status: 201 }
    );
  } catch (error) {
    return saveFailed(error, 'unit');
  }
}
