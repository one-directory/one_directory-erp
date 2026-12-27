import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { UnitStatus } from '@prisma/client';
import { firstError, readGivenFields } from '@/lib/fields';
import { enumLabel, toPrismaUnitStatus } from '@/lib/prisma-enums';
import { UNIT_FIELDS, renameUnit } from '@/lib/property-fields';
import { refuse, saveFailed } from '@/lib/property-record';
import { rolesThatCan } from '@/lib/rbac';
import { unitNumberTaken } from '@/lib/unit-checks';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/units/[id]
export async function GET(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;

    const unit = await prisma.unit.findUnique({
      where: { id },
      include: {
        property: true,
        unitType: true,
        housekeepingTasks: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        maintenanceTickets: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        reservations: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!unit) {
      return NextResponse.json({ success: false, error: 'Unit not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: unit });
  } catch (error: any) {
    console.error('Error fetching unit:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch unit', details: error?.message },
      { status: 500 }
    );
  }
}

// PATCH /api/units/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();

    const existingUnit = await prisma.unit.findUnique({ where: { id } });
    if (!existingUnit) {
      return NextResponse.json({ success: false, error: 'Unit not found' }, { status: 404 });
    }

    const { data, errors } = readGivenFields(UNIT_FIELDS, body);
    const hasDetails = Object.keys(data).length > 0;
    if (hasDetails || firstError(errors)) {
      // Anyone on shift can change a unit's status, but its details are for property managers.
      const notAllowed = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
      if (notAllowed) return notAllowed;
    }
    const problem = firstError(errors);
    if (problem) return refuse(400, problem);

    const { propertyId, propertyName } = existingUnit;
    if (data.number && (await unitNumberTaken(propertyId, data.number, id))) {
      return refuse(409, `${propertyName} already has a unit ${data.number}.`);
    }
    const unitType = data.unitTypeId
      ? await prisma.unitType.findFirst({ where: { id: data.unitTypeId, propertyId } })
      : null;
    if (data.unitTypeId && !unitType) {
      return refuse(404, 'This unit type no longer exists. Reload the page.');
    }

    const names = renameUnit(existingUnit, {
      ...data,
      ...(unitType ? { unitTypeName: unitType.name } : {}),
    });

    const updatedUnit = await prisma.$transaction(async (tx) => {
      if (names.number !== existingUnit.number) {
        // Bookings and tasks carry a copy of the number.
        const copies = { where: { unitId: id }, data: { unitNumber: names.number } };
        await tx.reservation.updateMany(copies);
        await tx.housekeepingTask.updateMany(copies);
        await tx.maintenanceTicket.updateMany(copies);
      }

      return tx.unit.update({
        where: { id },
        data: {
          ...(hasDetails ? { ...data, ...names } : {}),
          ...(body.status !== undefined ? { status: toPrismaUnitStatus(body.status) } : {}),
          ...(body.currentReservationId !== undefined ? { currentReservationId: body.currentReservationId } : {}),
          ...(body.currentGuestName !== undefined ? { currentGuestName: body.currentGuestName } : {}),
          ...(body.currentCheckOut !== undefined ? { currentCheckOut: body.currentCheckOut } : {}),
        },
      });
    });

    return NextResponse.json({
      success: true,
      data: { ...updatedUnit, status: enumLabel(updatedUnit.status) },
    });
  } catch (error) {
    return saveFailed(error, 'unit');
  }
}

// DELETE /api/units/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const { id } = await context.params;

    const unit = await prisma.unit.findUnique({
      where: { id },
      include: { _count: { select: { reservations: true } } },
    });
    if (!unit) {
      return NextResponse.json({ success: false, error: 'Unit not found' }, { status: 404 });
    }
    if (unit._count.reservations > 0) {
      return refuse(
        409,
        `Unit ${unit.number} has bookings, so it can’t be removed. Set its status to Out of Service instead.`
      );
    }

    await prisma.unit.delete({ where: { id } });

    // Recalculate and sync property totalUnits count to match actual units in DB
    const actualUnitCount = await prisma.unit.count({ where: { propertyId: unit.propertyId } });
    await prisma.property.update({
      where: { id: unit.propertyId },
      data: { totalUnits: actualUnitCount },
    });

    return NextResponse.json({
      success: true,
      message: 'Unit deleted successfully',
      totalUnits: actualUnitCount,
    });
  } catch (error) {
    return saveFailed(error, 'unit');
  }
}
