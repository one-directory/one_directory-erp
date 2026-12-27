'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Star, Trash2 } from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import type { Property, PropertyPhoto, UnitType } from '@/types/erp';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { FormModal } from '@/components/ui/FormModal';
import { firstError, readFields } from '@/lib/fields';
import { photoUrl } from '@/lib/photos';
import { PHOTO_CATEGORIES, PHOTO_FIELDS } from '@/lib/property-fields';
import { useForm } from '@/lib/use-form';

interface PhotoModalProps {
  property: Property;
  unitTypes: UnitType[];
  photo: PropertyPhoto;
  onOpen: (photoId: string) => void;
  onClose: () => void;
}

export function PhotoModal({ property, unitTypes, photo, onOpen, onClose }: PhotoModalProps) {
  const { savePhoto, deletePhoto, orderPhotos } = useERP();
  const { photos } = property;
  const place = photos.findIndex(({ id }) => id === photo.id);
  const nextToDescribe = photos.find(({ id, description }) => id !== photo.id && !description);
  const [working, setWorking] = useState(false);
  const [askBeforeDeleting, setAskBeforeDeleting] = useState(false);
  const { values, changed, setErrors, field } = useForm({
    description: photo.description,
    // Most photos of a property are by the same person.
    credit: photo.credit || (photos.find(({ credit }) => credit)?.credit ?? ''),
    category: (photo.category ?? '') as string,
    unitTypeId: photo.unitTypeId ?? '',
  });

  const save = async () => {
    const { errors } = readFields(PHOTO_FIELDS, values);
    setErrors(errors);
    if (firstError(errors)) return 'Check the fields marked in red.';

    const { error } = await savePhoto(property.id, photo.id, values);
    if (error) return error;
    if (nextToDescribe) onOpen(nextToDescribe.id);
    else onClose();
  };

  const moveTo = async (index: number) => {
    const others = photos.filter(({ id }) => id !== photo.id);
    setWorking(true);
    await orderPhotos(property.id, [...others.slice(0, index), photo, ...others.slice(index)]);
    setWorking(false);
  };

  const remove = async () => {
    setWorking(true);
    const deleted = await deletePhoto(property.id, photo.id);
    setWorking(false);
    if (deleted) onClose();
  };

  return (
    <FormModal
      title={`Photo ${place + 1} of ${photos.length}`}
      subtitle={property.name}
      saveLabel={nextToDescribe ? 'Save and next' : 'Save'}
      maxWidth="3xl"
      changed={changed}
      onSave={save}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">
        <div>
          <div className="relative aspect-[4/3] bg-[#1E2A32]">
            <Image src={photoUrl(photo, 'full')} alt="" fill unoptimized className="object-contain" />
          </div>
          {askBeforeDeleting ? (
            <div key="ask" className="mt-3 flex items-center gap-2 flex-wrap" role="alert">
              <p className="text-xs font-semibold text-[#1E2A32] mr-1">Delete this photo for good?</p>
              <Button type="button" variant="danger" size="xs" loading={working} onClick={remove}>
                Delete photo
              </Button>
              <Button type="button" variant="outline" size="xs" autoFocus disabled={working} onClick={() => setAskBeforeDeleting(false)}>
                Keep it
              </Button>
            </div>
          ) : (
            <div key="tools" className="mt-3 flex items-center gap-2 flex-wrap">
              <Button type="button" variant="outline" size="xs" icon={<Star className="w-3 h-3" />} disabled={working || place === 0} onClick={() => moveTo(0)}>
                {place === 0 ? 'This is the cover' : 'Make cover'}
              </Button>
              <Button type="button" variant="outline" size="xs" icon={<ChevronLeft className="w-3 h-3" />} disabled={working || place === 0} onClick={() => moveTo(place - 1)}>
                Move earlier
              </Button>
              <Button type="button" variant="outline" size="xs" icon={<ChevronRight className="w-3 h-3" />} disabled={working || place === photos.length - 1} onClick={() => moveTo(place + 1)}>
                Move later
              </Button>
              <Button type="button" variant="ghost" size="xs" icon={<Trash2 className="w-3 h-3" />} disabled={working} onClick={() => setAskBeforeDeleting(true)}>
                Delete
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div
            onKeyDown={(event) => {
              // A description is one sentence, so Enter saves it and moves on.
              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
              event.preventDefault();
              (event.target as HTMLTextAreaElement).form?.requestSubmit();
            }}
          >
            <Field
              label="What it shows"
              required
              rows={3}
              placeholder="Pool with loungers, facing the sea"
              hint="Read out to guests who can’t see the photo."
              {...field('description')}
            />
          </div>
          <Field
            label="Photo by"
            required
            hint="The owner, a photographer or your company."
            {...field('credit')}
          />
          <Field
            label="Belongs to"
            options={[
              { value: '', label: 'The whole property' },
              ...unitTypes.map((type) => ({ value: type.id, label: type.name })),
            ]}
            {...field('unitTypeId')}
          />
          <Field
            label="Photo group"
            options={[{ value: '', label: 'None' }, ...PHOTO_CATEGORIES]}
            {...field('category')}
          />
        </div>
      </div>
    </FormModal>
  );
}
