import type { PropertyPhoto } from '@/types/erp';

export const MAX_PHOTOS = 40; // for each property
// Vercel turns away requests over 4.5 MB, and both sizes of a photo travel in one request.
export const MAX_FULL_BYTES = 3_500_000;
export const MAX_SMALL_BYTES = 400_000;

export const photoUrl = (photo: PropertyPhoto, size: 'small' | 'full') =>
  `/api/photos/${photo.id}?size=${size}`;
