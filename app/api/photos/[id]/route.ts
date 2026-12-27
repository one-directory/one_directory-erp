import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { firstError, readFields } from '@/lib/fields';
import { PHOTO_FIELDS } from '@/lib/property-fields';
import { photoDetails, refuse, saveFailed } from '@/lib/property-record';
import { rolesThatCan } from '@/lib/rbac';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/photos/[id] - the picture itself. Add ?size=small for lists.
export async function GET(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request);
  if (denied) return denied;

  const { id } = await context.params;
  const small = new URL(request.url).searchParams.get('size') === 'small';
  const file = await prisma.propertyPhotoFile.findUnique({
    where: { photoId: id },
    select: { full: !small, small },
  });
  const picture = small ? file?.small : file?.full;
  if (!picture) return refuse(404, 'This photo no longer exists.');

  return new NextResponse(picture, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
      // A photo is never replaced, only added or deleted, so browsers can keep it.
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}

// PATCH /api/photos/[id] - the description, credit, category and unit type
export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const { data, errors } = readFields(PHOTO_FIELDS, await request.json());
    const problem = firstError(errors);
    if (problem) return refuse(400, problem);

    if (data.unitTypeId) {
      const unitType = await prisma.unitType.findFirst({
        where: { id: data.unitTypeId, property: { photos: { some: { id } } } },
        select: { id: true },
      });
      if (!unitType) return refuse(404, 'This unit type no longer exists. Reload the page.');
    }

    const photo = await prisma.propertyPhoto.update({
      where: { id },
      data: { ...data, category: data.category || null, unitTypeId: data.unitTypeId || null },
      select: photoDetails,
    });
    return NextResponse.json({ success: true, data: photo });
  } catch (error) {
    return saveFailed(error, 'photo');
  }
}

// DELETE /api/photos/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const { id } = await context.params;
    await prisma.propertyPhoto.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return saveFailed(error, 'photo');
  }
}
