'use client';

import React from 'react';
import { useERP } from '@/context/ERPContext';
import type { UnitType } from '@/types/erp';
import { Field, labelStyles } from '@/components/ui/Field';
import { FormModal } from '@/components/ui/FormModal';
import { firstError } from '@/lib/fields';
import { UNIT_AMENITIES, amenityName, readUnitType } from '@/lib/property-fields';
import { useForm } from '@/lib/use-form';
import { AmenityPicker } from './AmenityPicker';

interface UnitTypeFormModalProps {
  propertyId: string;
  propertyName: string;
  /** The unit type to change. Leave it out to add a new one. */
  unitType?: UnitType;
  onClose: () => void;
}

const typedValues = (type?: UnitType) => ({
  name: type?.name ?? '',
  baseRate: `${type?.baseRate ?? ''}`,
  bedConfiguration: type?.bedConfiguration ?? '',
  capacity: `${type?.capacity ?? ''}`,
  maxAdults: `${type?.maxAdults ?? ''}`,
  maxChildren: `${type?.maxChildren ?? ''}`,
  bedrooms: `${type?.bedrooms ?? ''}`,
  bathrooms: `${type?.bathrooms ?? ''}`,
  amenities: [...new Set((type?.amenities ?? []).map(amenityName))],
  status: (type?.status ?? 'Active') as string,
});

const HALF = 'sm:col-span-3';
const THIRD = 'sm:col-span-2';

export function UnitTypeFormModal({
  propertyId,
  propertyName,
  unitType,
  onClose,
}: UnitTypeFormModalProps) {
  const { saveUnitType } = useERP();
  const { values, changed, setErrors, field } = useForm(typedValues(unitType));

  const save = async () => {
    const { errors } = readUnitType(values);
    setErrors(errors);
    if (firstError(errors)) return 'Check the fields marked in red.';

    const { error } = await saveUnitType(propertyId, values, unitType);
    if (error) return error;
    onClose();
  };

  return (
    <FormModal
      title={unitType ? `Edit ${unitType.name}` : 'Add a unit type'}
      subtitle={propertyName}
      saveLabel={unitType ? 'Save changes' : 'Add unit type'}
      changed={changed}
      onSave={save}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
        <Field className={HALF} label="Name" required placeholder="Sea-view cottage" {...field('name')} />
        <Field className={HALF} label="Price per night" required numeric prefix="₹" {...field('baseRate')} />
        <Field className={HALF} label="Beds" required placeholder="1 king bed" {...field('bedConfiguration')} />
        <Field
          className={HALF}
          label="Guests can book it"
          options={[
            { value: 'Active', label: 'Yes' },
            { value: 'Inactive', label: 'No, not at the moment' },
          ]}
          {...field('status')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
        <Field className={THIRD} label="Guests in total" required numeric {...field('capacity')} />
        <Field className={THIRD} label="Adults, at most" numeric {...field('maxAdults')} />
        <Field className={THIRD} label="Children, at most" numeric {...field('maxChildren')} />
        <p className="sm:col-span-6 -mt-2 text-xs text-[#6B7A87]">
          Shore offers a unit only when it knows both limits. Enter 0 for children if none can stay.
        </p>
        <Field className={HALF} label="Bedrooms" numeric {...field('bedrooms')} />
        <Field className={HALF} label="Bathrooms" numeric {...field('bathrooms')} />
      </div>

      <div>
        <p className={labelStyles}>Amenities</p>
        <AmenityPicker presets={UNIT_AMENITIES} {...field('amenities')} />
      </div>
    </FormModal>
  );
}
