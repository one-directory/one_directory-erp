import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { denyUnlessSignedIn } from '@/lib/auth';
import { cleanJpeg } from '@/lib/jpeg';
import { MAX_FULL_BYTES, MAX_PHOTOS, MAX_SMALL_BYTES } from '@/lib/photos';
import { photoDetails, refuse, saveFailed } from '@/lib/property-record';
import { rolesThatCan } from '@/lib/rbac';

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function readJpeg(entry: FormDataEntryValue | null, maxBytes: number) {
  if (!(entry instanceof File) || entry.size > maxBytes) return null;
  return cleanJpeg(new Uint8Array(await entry.arrayBuffer()));
}

// POST /api/properties/[id]/photos - adds one photo at the end, as two JPEGs: `full` and `small`
export async function POST(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const form = await request.formData().catch(() => null);
    const full = await readJpeg(form?.get('full') ?? null, MAX_FULL_BYTES);
    const small = await readJpeg(form?.get('small') ?? null, MAX_SMALL_BYTES);
    if (!full || !small) return refuse(400, 'This photo could not be read. Add it from the Photos tab.');

    const property = await prisma.property.findFirst({
      where: { id, archivedAt: null },
      select: { photos: { select: { sortOrder: true }, orderBy: { sortOrder: 'desc' } } },
    });
    if (!property) return refuse(404, 'This property no longer exists. Reload the page.');
    if (property.photos.length >= MAX_PHOTOS) {
      return refuse(409, `A property can have up to ${MAX_PHOTOS} photos. Delete one first.`);
    }

    const photo = await prisma.propertyPhoto.create({
      data: {
        propertyId: id,
        width: full.width,
        height: full.height,
        sortOrder: (property.photos[0]?.sortOrder ?? -1) + 1,
        file: { create: { full: full.bytes, small: small.bytes } },
      },
      select: photoDetails,
    });

    return NextResponse.json({ success: true, data: photo }, { status: 201 });
  } catch (error) {
    return saveFailed(error, 'photo');
  }
}

// PUT /api/properties/[id]/photos - puts the photos in the given order: { order: [photo ids] }
export async function PUT(request: NextRequest, context: RouteContext) {
  const denied = await denyUnlessSignedIn(request, rolesThatCan('manage_properties'));
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const { order } = await request.json();
    const photos = await prisma.propertyPhoto.findMany({ where: { propertyId: id }, select: { id: true } });

    const sameSet =
      Array.isArray(order) &&
      order.length === photos.length &&
      photos.every((photo) => order.includes(photo.id));
    if (!sameSet) {
      return refuse(409, 'Someone else has changed these photos. Reload the page and try again.');
    }

    await prisma.$executeRaw`
      UPDATE property_photos
      SET "sortOrder" = array_position(${order}::text[], id) - 1, "updatedAt" = now() AT TIME ZONE 'UTC'
      WHERE id = ANY(${order}::text[])`;
    return NextResponse.json({ success: true });
  } catch (error) {
    return saveFailed(error, 'photo order');
  }
}
