import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { firstError } from '@/lib/fields';
import { readUnitType } from '@/lib/property-fields';
import { refuse, saveFailed } from '@/lib/property-record';
import { rolesThatCan } from '@/lib/rbac';
import { typeNameTaken } from '@/lib/unit-checks';

// GET /api/unit-types
export async function GET(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get('propertyId');

    const unitTypes = await prisma.unitType.findMany({
      where: {
        ...(propertyId ? { propertyId } : {}),
      },
      include: {
        units: true,
        _count: {
          select: { units: true },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return NextResponse.json({
      success: true,
      count: unitTypes.length,
      data: unitTypes,
    });
  } catch (error: any) {
    console.error('Error fetching unit types:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch unit types',
        details: error?.message || String(error),
      },
      { status: 500 }
    );
  }
}

// POST /api/unit-types
export async function POST(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const body = await request.json();
    const { data, errors } = readUnitType(body);
    const problem = firstError(errors);
    if (problem) return refuse(400, problem);

    const property = await prisma.property.findUnique({
      where: { id: String(body.propertyId ?? '') },
      select: { id: true, name: true },
    });
    if (!property) return refuse(404, 'This property no longer exists. Reload the page.');
    if (await typeNameTaken(property.id, data.name)) {
      return refuse(409, `${property.name} already has a unit type called ${data.name}.`);
    }

    const unitType = await prisma.unitType.create({
      data: { ...data, propertyId: property.id, propertyName: property.name, numberOfUnits: 0 },
    });

    return NextResponse.json({ success: true, data: unitType }, { status: 201 });
  } catch (error) {
    return saveFailed(error, 'unit type');
  }
}
