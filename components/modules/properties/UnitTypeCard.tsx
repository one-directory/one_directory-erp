'use client';

import React, { useState } from 'react';
import { Pencil } from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import type { UnitType } from '@/types/erp';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { UnitTypeFormModal } from './UnitTypeFormModal';

const count = (number: number, one: string, many = `${one}s`) =>
  `${number} ${number === 1 ? one : many}`;

function guestLimits({ maxAdults, maxChildren }: UnitType) {
  if (maxAdults === null || maxChildren === null) return null;
  const children = maxChildren === 0 ? 'no children' : count(maxChildren, 'child', 'children');
  return `at most ${count(maxAdults, 'adult')}, ${children}`;
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-16 shrink-0 text-[#6B7A87]">{label}</dt>
      <dd className="text-[#1E2A32]">{children}</dd>
    </div>
  );
}

export function UnitTypeCard({ unitType, showProperty }: { unitType: UnitType; showProperty?: boolean }) {
  const { units } = useERP();
  const [isEditing, setIsEditing] = useState(false);
  const { bedrooms, bathrooms } = unitType;
  const limits = guestLimits(unitType);
  const rooms = [
    ...(bedrooms === null ? [] : [count(bedrooms, 'bedroom')]),
    ...(bathrooms === null ? [] : [count(bathrooms, 'bathroom')]),
  ];

  return (
    <article className="bg-white border border-[#E2DDD6] shadow-[0_1px_3px_rgba(0,0,0,0.05)] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#1E2A32]">{unitType.name}</h3>
          {showProperty && <p className="text-xs text-[#6B7A87] mt-0.5">{unitType.propertyName}</p>}
        </div>
        <Button
          variant="outline"
          size="xs"
          icon={<Pencil className="w-3 h-3" />}
          aria-label={`Edit ${unitType.name}`}
          onClick={() => setIsEditing(true)}
        >
          Edit
        </Button>
      </div>

      <p className="mt-3 text-[#6B7A87] text-xs">
        <span className="text-xl font-bold text-[#1E2A32] font-tabular">
          ₹{unitType.baseRate.toLocaleString('en-IN')}
        </span>{' '}
        per night
        {unitType.status !== 'Active' && (
          <Badge variant="warning" size="xs" className="ml-2">
            Not bookable
          </Badge>
        )}
      </p>

      <dl className="mt-4 space-y-1.5 text-xs">
        <Detail label="Guests">
          {unitType.capacity}{' '}
          {limits ? (
            `(${limits})`
          ) : (
            <span className="text-[#6A4E22]">(adult and child limits not set)</span>
          )}
        </Detail>
        <Detail label="Beds">{unitType.bedConfiguration}</Detail>
        {rooms.length > 0 && <Detail label="Rooms">{rooms.join(', ')}</Detail>}
        <Detail label="Units">{units.filter((unit) => unit.unitTypeId === unitType.id).length}</Detail>
        {unitType.amenities.length > 0 && (
          <Detail label="Amenities">{unitType.amenities.join(', ')}</Detail>
        )}
      </dl>

      {isEditing && (
        <UnitTypeFormModal
          propertyId={unitType.propertyId}
          propertyName={unitType.propertyName}
          unitType={unitType}
          onClose={() => setIsEditing(false)}
        />
      )}
    </article>
  );
}
