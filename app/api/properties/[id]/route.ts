import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { firstError, readGivenFields } from '@/lib/fields';
import { toPrismaPropertyType, toPrismaPropertyStatus } from '@/lib/prisma-enums';
import { PROPERTY_FIELDS } from '@/lib/property-fields';
import { propertyDetails, propertyRecord, refuse, saveFailed } from '@/lib/property-record';
import { rolesThatCan } from '@/lib/rbac';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/properties/[id]
export async function GET(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;

    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        unitTypes: true,
        units: true,
        reservations: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        reviews: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        housekeepingTasks: {
          where: { status: { not: 'Completed' } },
        },
        maintenanceTickets: {
          where: { status: { notIn: ['Resolved', 'Closed', 'Cancelled'] } },
        },
        _count: {
          select: {
            units: true,
            reservations: true,
            leads: true,
            reviews: true,
          },
        },
      },
    });

    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: property,
    });
  } catch (error: any) {
    console.error('Error fetching property:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch property',
        details: error?.message || String(error),
      },
      { status: 500 }
    );
  }
}

// PATCH /api/properties/[id] - send only what changes. `removed: false` brings a property back.
export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { data, errors } = readGivenFields(PROPERTY_FIELDS, body);
    const problem = firstError(errors);
    if (problem) return refuse(400, problem);

    const { type, status, mapPin, cancellationRules, ...details } = data;

    const property = await prisma.$transaction(async (tx) => {
      const { name } = await tx.property.findUniqueOrThrow({ where: { id }, select: { name: true } });

      if (details.name && details.name !== name) {
        // These lists carry a copy of the name. Quotations, payments, invoices and settlements
        // have one too, and keep the name they were issued with.
        const rename = { where: { propertyId: id }, data: { propertyName: details.name } };
        await tx.unitType.updateMany(rename);
        await tx.unit.updateMany(rename);
        await tx.lead.updateMany(rename);
        await tx.followUp.updateMany(rename);
        await tx.reservation.updateMany(rename);
        await tx.housekeepingTask.updateMany(rename);
        await tx.maintenanceTicket.updateMany(rename);
        await tx.staffTask.updateMany(rename);
        await tx.expense.updateMany(rename);
        await tx.review.updateMany(rename);
      }

      return tx.property.update({
        where: { id },
        data: {
          ...details,
          ...mapPin,
          ...(type ? { type: toPrismaPropertyType(type) } : {}),
          ...(status ? { status: toPrismaPropertyStatus(status) } : {}),
          ...(cancellationRules
            ? { cancellationRules: { deleteMany: {}, create: cancellationRules } }
            : {}),
          ...(body.removed === false ? { archivedAt: null } : {}),
        },
        include: propertyDetails,
      });
    });

    return NextResponse.json({ success: true, data: propertyRecord(property) });
  } catch (error) {
    return saveFailed(error, 'property');
  }
}

// DELETE /api/properties/[id] - takes the property off the lists. Nothing is erased: its bookings,
// payments and invoices refer to it, and it can be brought back.
export async function DELETE(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const { id } = await context.params;

    await prisma.property.update({
      where: { id },
      data: { archivedAt: new Date(), showInApp: false },
    });

    return NextResponse.json({
      success: true,
      message: 'Property removed successfully',
    });
  } catch (error) {
    return saveFailed(error, 'property');
  }
}
