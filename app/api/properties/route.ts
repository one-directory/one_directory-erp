import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { PropertyType, PropertyStatus } from '@prisma/client';
import { toPrismaPropertyType, toPrismaPropertyStatus } from '@/lib/prisma-enums';

// GET /api/properties
export async function GET(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const rawStatus = searchParams.get('status');
    const rawType = searchParams.get('type');
    const includeUnits = searchParams.get('includeUnits') === 'true';

    const status = rawStatus ? toPrismaPropertyStatus(rawStatus) : undefined;
    const type = rawType ? toPrismaPropertyType(rawType) : undefined;

    const properties = await prisma.property.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(type ? { type } : {}),
      },
      include: {
        unitTypes: includeUnits,
        units: includeUnits,
        _count: {
          select: {
            units: true,
            reservations: true,
            leads: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    const mappedProperties = properties.map((p) => ({
      ...p,
      totalUnits: p._count.units,
    }));

    return NextResponse.json({
      success: true,
      count: mappedProperties.length,
      data: mappedProperties,
    });
  } catch (error: any) {
    console.error('Error fetching properties:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch properties',
        details: error?.message || String(error),
      },
      { status: 500 }
    );
  }
}

// POST /api/properties
export async function POST(request: NextRequest) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  try {
    const body = await request.json();

    const {
      name,
      type,
      location,
      contact,
      totalUnits = 0,
      ownerName,
      ownerEmail,
      ownerPhone,
      description = '',
      amenities = [],
      status = 'Active',
    } = body;

    if (!name || !type || !location || !contact || !ownerName) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: name, type, location, contact, and ownerName are required.',
        },
        { status: 400 }
      );
    }

    const prismaType = toPrismaPropertyType(type);
    const prismaStatus = toPrismaPropertyStatus(status);
    const parsedTotalUnits = totalUnits ? parseInt(String(totalUnits), 10) : 0;
    const initialUnitsCount = isNaN(parsedTotalUnits) ? 0 : Math.max(0, parsedTotalUnits);

    const newProperty = await prisma.property.create({
      data: {
        name: name.trim(),
        type: prismaType,
        location: location.trim(),
        contact: contact.trim(),
        totalUnits: initialUnitsCount,
        ownerName: ownerName.trim(),
        ownerEmail: ownerEmail ? ownerEmail.trim() : '',
        ownerPhone: ownerPhone ? ownerPhone.trim() : '',
        description: description ? description.trim() : '',
        amenities: Array.isArray(amenities) ? amenities : [],
        status: prismaStatus,
      },
    });

    // Auto-create a primary unit type for this property so units can be attached right away
    const primaryUnitType = await prisma.unitType.create({
      data: {
        propertyId: newProperty.id,
        propertyName: newProperty.name,
        name: 'Standard Room',
        capacity: 2,
        bedConfiguration: '1 King / Queen Bed',
        baseRate: 3500,
        numberOfUnits: initialUnitsCount || 1,
        amenities: ['WiFi', 'Air Conditioning', 'En-suite Bathroom'],
        status: 'Active',
      },
    });

    // Create the actual unit records if initialUnitsCount > 0
    if (initialUnitsCount > 0) {
      const unitsData = Array.from({ length: initialUnitsCount }, (_, i) => ({
        propertyId: newProperty.id,
        propertyName: newProperty.name,
        unitTypeId: primaryUnitType.id,
        unitTypeName: primaryUnitType.name,
        number: `${101 + i}`,
        name: `${primaryUnitType.name} ${101 + i}`,
        floor: i < 4 ? 'Ground Floor' : '1st Floor',
        status: 'Available' as const,
      }));
      await prisma.unit.createMany({
        data: unitsData,
      });
    }

    const createdProperty = await prisma.property.findUnique({
      where: { id: newProperty.id },
      include: {
        units: true,
        unitTypes: true,
        _count: {
          select: {
            units: true,
            reservations: true,
            leads: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          ...createdProperty,
          totalUnits: createdProperty?._count?.units ?? initialUnitsCount,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating property:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create property',
        details: error?.message || String(error),
      },
      { status: 500 }
    );
  }
}
