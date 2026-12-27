import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { firstError } from '@/lib/fields';
import { readUnitType, unitName } from '@/lib/property-fields';
import { refuse, saveFailed } from '@/lib/property-record';
import { rolesThatCan } from '@/lib/rbac';
import { typeNameTaken } from '@/lib/unit-checks';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PUT /api/unit-types/[id] - replaces every detail of the unit type
export async function PUT(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const { data, errors } = readUnitType(await request.json());
    const problem = firstError(errors);
    if (problem) return refuse(400, problem);

    const before = await prisma.unitType.findUniqueOrThrow({ where: { id } });
    if (await typeNameTaken(before.propertyId, data.name, id)) {
      return refuse(409, `${before.propertyName} already has a unit type called ${data.name}.`);
    }

    const unitType = await prisma.$transaction(async (tx) => {
      if (data.name !== before.name) {
        // Units and bookings carry a copy of the name. As in renameUnit, a unit without a name of
        // its own is called after its type. One statement, because a type can have 200 units.
        await tx.$executeRaw`
          UPDATE units
          SET "unitTypeName" = ${data.name},
              name = CASE
                WHEN name = ${unitName(before.name, '')} || number
                THEN ${unitName(data.name, '')} || number
                ELSE name
              END,
              "updatedAt" = now() AT TIME ZONE 'UTC'
          WHERE "unitTypeId" = ${id}`;
        await tx.reservation.updateMany({
          where: { propertyId: before.propertyId, unitTypeName: before.name },
          data: { unitTypeName: data.name },
        });
      }

      return tx.unitType.update({ where: { id }, data });
    });

    return NextResponse.json({ success: true, data: unitType });
  } catch (error) {
    return saveFailed(error, 'unit type');
  }
}
