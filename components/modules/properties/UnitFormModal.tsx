'use client';

import React from 'react';
import { useERP } from '@/context/ERPContext';
import type { Unit, UnitStatus, UnitType } from '@/types/erp';
import { Field } from '@/components/ui/Field';
import { FormModal } from '@/components/ui/FormModal';
import { firstError, readFields } from '@/lib/fields';
import { UNIT_FIELDS, ownUnitName } from '@/lib/property-fields';
import { useForm } from '@/lib/use-form';

interface UnitFormModalProps {
  propertyId: string;
  propertyName: string;
  unitTypes: UnitType[];
  /** The unit to change. Leave it out to add a new one. */
  unit?: Unit;
  onClose: () => void;
}

// A new unit can't be occupied yet: a booking does that.
const FIRST_STATUSES: UnitStatus[] = [
  'Available',
  'Dirty',
  'Cleaning',
  'Inspection',
  'Maintenance',
  'Blocked',
  'Out of Service',
];

export function UnitFormModal({
  propertyId,
  propertyName,
  unitTypes,
  unit,
  onClose,
}: UnitFormModalProps) {
  const { saveUnit } = useERP();
  const { values, changes, changed, setErrors, field } = useForm({
    number: unit?.number ?? '',
    unitTypeId: unit?.unitTypeId ?? unitTypes[0]?.id ?? '',
    floor: unit?.floor ?? '',
    name: unit ? ownUnitName(unit) : '',
    status: (unit?.status ?? 'Available') as string,
  });

  const save = async () => {
    const { errors } = readFields(UNIT_FIELDS, values);
    setErrors(errors);
    if (firstError(errors)) return 'Check the fields marked in red.';

    const { error } = await saveUnit(propertyId, unit ? changes : values, unit);
    if (error) return error;
    onClose();
  };

  return (
    <FormModal
      title={unit ? `Edit unit ${unit.number}` : 'Add a unit'}
      subtitle={propertyName}
      saveLabel={unit ? 'Save changes' : 'Add unit'}
      maxWidth="lg"
      changed={changed}
      onSave={save}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Unit number" required placeholder="101" {...field('number')} />
        <Field
          label="Unit type"
          required
          options={unitTypes.map((type) => ({
            value: type.id,
            label: `${type.name}, ₹${type.baseRate.toLocaleString('en-IN')}`,
          }))}
          {...field('unitTypeId')}
        />
        <Field label="Floor or area" placeholder="Ground floor" {...field('floor')} />
        <Field
          label="Name"
          hint="Left empty, it’s named after its type and number."
          {...field('name')}
        />
        {!unit && <Field label="Status now" options={FIRST_STATUSES} {...field('status')} />}
      </div>
    </FormModal>
  );
}
