'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, X } from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import type { Property, UnitType } from '@/types/erp';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { preparePhoto } from '@/lib/photo-resize';
import { MAX_PHOTOS, photoUrl } from '@/lib/photos';
import { PhotoModal } from './PhotoModal';

interface PropertyPhotosTabProps {
  property: Property;
  unitTypes: UnitType[];
}

const keepPageOpen = (event: BeforeUnloadEvent) => event.preventDefault();

export function PropertyPhotosTab({ property, unitTypes }: PropertyPhotosTabProps) {
  const { addPhoto, orderPhotos, showToast } = useERP();
  const { photos } = property;
  const picker = useRef<HTMLInputElement>(null);
  const [upload, setUpload] = useState<{ current: number; total: number }>();
  const [notAdded, setNotAdded] = useState<{ name: string; reason: string }[]>([]);
  const [isDropTarget, setIsDropTarget] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const [movingId, setMovingId] = useState<string>();
  const [placeId, setPlaceId] = useState<string>();

  const openPhoto = photos.find((photo) => photo.id === openId);

  const add = async (file: File) => {
    const photo = await preparePhoto(file).catch(() => null);
    if (!photo) return 'can’t be opened as a photo. Save it as a JPEG and add it again.';
    const { error } = await addPhoto(property.id, photo.full, photo.small);
    return error;
  };

  const addAll = async (files: File[]) => {
    if (files.length === 0 || upload) return;
    const free = MAX_PHOTOS - photos.length;
    const problems = files.slice(free).map((file) => ({
      name: file.name,
      reason: `doesn’t fit. A property can have up to ${MAX_PHOTOS} photos.`,
    }));
    const chosen = files.slice(0, free);

    setNotAdded([]);
    window.addEventListener('beforeunload', keepPageOpen);
    // One at a time, which keeps the order and is gentle on slow connections.
    for (const [index, file] of chosen.entries()) {
      setUpload({ current: index + 1, total: chosen.length });
      const reason = await add(file);
      if (reason) problems.push({ name: file.name, reason });
    }
    window.removeEventListener('beforeunload', keepPageOpen);
    setUpload(undefined);
    setNotAdded(problems);

    const added = files.length - problems.length;
    if (added > 0) showToast(added === 1 ? 'Photo added' : `${added} photos added`, 'Now describe what they show.');
    if (problems.length > 0) {
      showToast(problems.length === 1 ? '1 photo not added' : `${problems.length} photos not added`, property.name, 'error');
    }
  };

  const moveTo = async (index: number) => {
    const moving = photos.find((photo) => photo.id === movingId);
    if (moving) {
      const others = photos.filter((photo) => photo !== moving);
      await orderPhotos(property.id, [...others.slice(0, index), moving, ...others.slice(index)]);
    }
    setMovingId(undefined);
    setPlaceId(undefined);
  };

  return (
    <section
      className={`bg-white border shadow-[0_1px_3px_rgba(0,0,0,0.05)] p-5 ${
        isDropTarget ? 'border-[#2E6E8E] ring-2 ring-[#2E6E8E]/30' : 'border-[#E2DDD6]'
      }`}
      onDragOver={(event) => {
        if (movingId || !event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        setIsDropTarget(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsDropTarget(false);
      }}
      onDrop={(event) => {
        if (!isDropTarget) return;
        event.preventDefault();
        setIsDropTarget(false);
        addAll([...event.dataTransfer.files]);
      }}
    >
      <input
        ref={picker}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Photos to add"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = ''; // so that the same file can be chosen again
          addAll(files);
        }}
      />

      {notAdded.length > 0 && (
        <div className="mb-4 flex items-start gap-3 bg-[#F5EAEA] border border-[#DDB8B8] px-4 py-3 text-xs text-[#7A2E2E]">
          <ul className="grow space-y-1 max-h-40 overflow-y-auto">
            {notAdded.map(({ name, reason }, index) => (
              <li key={index}>
                <span className="font-semibold">{name}</span> {reason}
              </li>
            ))}
          </ul>
          <button
            type="button"
            aria-label="Hide this list"
            onClick={() => setNotAdded([])}
            className="p-0.5 cursor-pointer hover:text-[#1E2A32]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {photos.length === 0 && !upload ? (
        <div className="flex flex-col items-center text-center border border-dashed border-[#CEC9C1] bg-[#FAF9F7] px-6 py-14">
          <ImagePlus className="w-7 h-7 text-[#2E6E8E]" aria-hidden />
          <h3 className="mt-3 text-sm font-bold text-[#1E2A32]">Add the first photos</h3>
          <p className="mt-1 mb-5 max-w-sm text-xs text-[#6B7A87] leading-relaxed">
            Drop them here or choose them from this device. Straight from the phone or camera is
            fine: they’re made smaller for you, and where they were taken is left out.
          </p>
          <Button size="sm" onClick={() => picker.current?.click()}>
            Choose photos
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#1E2A32]">
                {photos.length} of {MAX_PHOTOS} photos
              </h3>
              <p className="text-xs text-[#6B7A87] mt-0.5">
                The first one is the cover. Drag photos to change the order, or open one to move it.
              </p>
            </div>
            <Button
              size="sm"
              icon={<ImagePlus className="w-3.5 h-3.5" />}
              disabled={Boolean(upload) || photos.length >= MAX_PHOTOS}
              onClick={() => picker.current?.click()}
            >
              Add photos
            </Button>
          </div>

          {upload && (
            <div className="mb-4" role="status">
              <p className="text-xs font-semibold text-[#1E2A32]">
                Adding photo {upload.current} of {upload.total}
              </p>
              <div className="mt-1.5 h-1 bg-[#E2DDD6]">
                <div
                  className="h-full bg-[#2E6E8E] transition-[width] duration-300"
                  style={{ width: `${((upload.current - 0.5) / upload.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          <ul className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {photos.map((photo, index) => (
              <li
                key={photo.id}
                draggable={!movingId && photos.length > 1}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move';
                  setMovingId(photo.id);
                }}
                onDragOver={(event) => {
                  if (!movingId) return;
                  event.preventDefault();
                  setPlaceId(photo.id);
                }}
                onDrop={() => moveTo(index)}
                onDragEnd={(event) => {
                  if (event.dataTransfer.dropEffect === 'none') {
                    setMovingId(undefined);
                    setPlaceId(undefined);
                  }
                }}
                onClick={() => setOpenId(photo.id)}
                className={`group flex flex-col cursor-pointer ${index === 0 ? 'col-span-2 row-span-2' : ''} ${
                  movingId === photo.id ? 'opacity-40' : ''
                }`}
              >
                <div
                  className={`relative grow aspect-[4/3] overflow-hidden bg-[#F0EDE6] ${
                    placeId === photo.id && movingId !== photo.id
                      ? 'outline-2 outline-offset-2 outline-[#2E6E8E]'
                      : ''
                  }`}
                >
                  <Image
                    src={photoUrl(photo, index === 0 ? 'full' : 'small')}
                    alt={photo.description}
                    fill
                    unoptimized
                    draggable={false}
                    className="object-cover"
                  />
                  {index === 0 && (
                    <Badge className="absolute top-2 left-2" size="xs">
                      Cover
                    </Badge>
                  )}
                </div>
                <button
                  type="button"
                  className={`mt-1.5 text-left text-xs truncate cursor-pointer group-hover:underline ${
                    photo.description ? 'text-[#3D4E5C]' : 'font-semibold text-[#6A4E22]'
                  }`}
                >
                  {photo.description || 'Needs a description'}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {openPhoto && (
        <PhotoModal
          key={openPhoto.id}
          property={property}
          unitTypes={unitTypes}
          photo={openPhoto}
          onOpen={setOpenId}
          onClose={() => setOpenId(undefined)}
        />
      )}
    </section>
  );
}
