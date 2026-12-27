'use client';

import React from 'react';
import { useERP } from '@/context/ERPContext';
import type { Property } from '@/types/erp';
import { Field } from '@/components/ui/Field';
import { FormModal } from '@/components/ui/FormModal';
import { firstError, readFields } from '@/lib/fields';
import {
  FIRST_UNITS_FIELDS,
  GST_STATES,
  PROPERTY_AMENITIES,
  PROPERTY_FIELDS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  amenityName,
} from '@/lib/property-fields';
import { useForm } from '@/lib/use-form';
import { AmenityPicker } from './AmenityPicker';
import { CancellationEditor, type TypedRule } from './CancellationEditor';

interface PropertyFormModalProps {
  /** The property to change. Leave it out to add a new one. */
  property?: Property;
  onClose: () => void;
  onAdded?: (propertyId: string) => void;
}

const STATE_OPTIONS = [
  { value: '', label: 'Choose a state' },
  ...Object.entries(GST_STATES)
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label)),
];

const typedValues = (property?: Property) => ({
  name: property?.name ?? '',
  type: (property?.type ?? 'Hotel') as string,
  status: (property?.status ?? 'Active') as string,
  description: property?.description ?? '',
  location: property?.location ?? '',
  address: property?.address ?? '',
  postalCode: property?.postalCode ?? '',
  stateCode: property?.stateCode ?? '',
  mapPin: property?.latitude != null ? `${property.latitude}, ${property.longitude}` : '',
  contact: property?.contact ?? '',
  checkInTime: property?.checkInTime ?? '13:00',
  checkOutTime: property?.checkOutTime ?? '11:00',
  cancellationRules: (property?.cancellationRules ?? []).map(
    (rule): TypedRule => ({
      daysBefore: `${rule.daysBefore}`,
      refundPercent: `${rule.refundPercent}`,
    })
  ),
  houseRules: property?.houseRules ?? '',
  amenities: [...new Set((property?.amenities ?? []).map(amenityName))],
  ownerName: property?.ownerName ?? '',
  ownerEmail: property?.ownerEmail ?? '',
  ownerPhone: property?.ownerPhone ?? '',
});

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-[#E2DDD6] pt-5 first:border-0 first:pt-0">
      <legend className="float-left w-full text-sm font-bold text-[#1E2A32]">{title}</legend>
      {hint && <p className="clear-left text-xs text-[#6B7A87] pt-0.5">{hint}</p>}
      <div className="clear-left grid grid-cols-1 sm:grid-cols-6 gap-x-4 gap-y-4 pt-4">{children}</div>
    </fieldset>
  );
}

const HALF = 'sm:col-span-3';
const THIRD = 'sm:col-span-2';
const FULL = 'sm:col-span-6';

export function PropertyFormModal({ property, onClose, onAdded }: PropertyFormModalProps) {
  const { saveProperty } = useERP();
  const form = useForm(typedValues(property));
  const units = useForm({ name: 'Standard Room', baseRate: '', capacity: '2', bedConfiguration: '', count: '' });
  const { field } = form;

  const save = async () => {
    const { errors } = readFields(PROPERTY_FIELDS, form.values);
    const addsUnits = !property && Boolean(units.values.baseRate || units.values.count);
    const unitErrors = addsUnits ? readFields(FIRST_UNITS_FIELDS, units.values).errors : {};
    form.setErrors(errors);
    units.setErrors(unitErrors);
    if (firstError(errors) || firstError(unitErrors)) return 'Check the fields marked in red.';

    // Only what was changed goes to the server, so that two people can edit a property at once.
    const { saved, error } = property
      ? await saveProperty(form.changes, property)
      : await saveProperty({ ...form.values, ...(addsUnits ? { units: units.values } : {}) });
    if (error) return error;
    onClose();
    if (!property && saved) onAdded?.(saved.id);
  };

  return (
    <FormModal
      title={property ? `Edit ${property.name}` : 'Add a property'}
      subtitle="Fields with a star are needed to save. The rest can wait."
      saveLabel={property ? 'Save changes' : 'Add property'}
      maxWidth="3xl"
      changed={form.changed || units.changed}
      onSave={save}
      onClose={onClose}
    >
      <Section title="About">
        <Field className={FULL} label="Property name" required placeholder="Ivory Beach House" {...field('name')} />
        <Field className={HALF} label="Type" options={PROPERTY_TYPES} {...field('type')} />
        <Field className={HALF} label="Status" options={PROPERTY_STATUSES} {...field('status')} />
        <Field
          className={FULL}
          label="Description"
          rows={4}
          hint="Guests read this first. Say what the place is like and what is close by."
          {...field('description')}
        />
      </Section>

      <Section title="Location">
        <Field
          className={FULL}
          label="Town and state, as guests see it"
          required
          placeholder="Gokarna, Karnataka"
          {...field('location')}
        />
        <Field className={FULL} label="Full address" rows={2} placeholder="House or plot, street, area" {...field('address')} />
        <Field className={THIRD} label="PIN code" numeric placeholder="581326" {...field('postalCode')} />
        <Field className="sm:col-span-4" label="State" options={STATE_OPTIONS} {...field('stateCode')} />
        <Field
          className={FULL}
          label="Map location"
          placeholder="14.5479, 74.3188"
          hint="In Google Maps, right-click the building and click the numbers to copy them."
          {...field('mapPin')}
        />
      </Section>

      <Section title="Owner and contact" hint="Only staff see these.">
        <Field className={HALF} label="Owner name" required {...field('ownerName')} />
        <Field className={HALF} label="Owner phone" type="tel" {...field('ownerPhone')} />
        <Field className={HALF} label="Owner email" type="email" {...field('ownerEmail')} />
        <Field className={HALF} label="Property phone" type="tel" {...field('contact')} />
      </Section>

      {!property && (
        <Section
          title="First units"
          hint="Leave the price and the number of units empty to add them later. You can add more unit types afterwards."
        >
          <Field className={HALF} label="Unit type" {...units.field('name')} />
          <Field className={HALF} label="Beds" placeholder="1 king bed" {...units.field('bedConfiguration')} />
          <Field className={THIRD} label="Price per night" numeric prefix="₹" {...units.field('baseRate')} />
          <Field className={THIRD} label="Guests per unit" numeric {...units.field('capacity')} />
          <Field className={THIRD} label="Number of units" numeric {...units.field('count')} />
        </Section>
      )}

      <Section title="Stay rules">
        <Field className={HALF} label="Check-in from" type="time" {...field('checkInTime')} />
        <Field className={HALF} label="Check-out by" type="time" {...field('checkOutTime')} />
        <div className={FULL}>
          <CancellationEditor {...field('cancellationRules')} />
        </div>
        <Field
          className={FULL}
          label="House rules"
          rows={4}
          hint="One rule per line, such as: Pets are welcome."
          {...field('houseRules')}
        />
      </Section>

      <Section title="Amenities">
        <div className={FULL}>
          <AmenityPicker presets={PROPERTY_AMENITIES} {...field('amenities')} />
        </div>
      </Section>
    </FormModal>
  );
}
