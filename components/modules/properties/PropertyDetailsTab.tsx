'use client';

import React from 'react';
import type { Property } from '@/types/erp';
import { GST_STATES } from '@/lib/property-fields';
import { cancellationText } from '@/lib/shore-listing';

/** "13:00" the way people say it: "1:00 pm". */
const clockLabel = (time: string) =>
  new Date(`2000-01-01T${time}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

function Row({ label, children }: { label: string; children?: React.ReactNode }) {
  return (
    <div className="grid sm:grid-cols-[8.5rem_1fr] gap-x-6 gap-y-1 px-5 py-4">
      <dt className="text-xs font-semibold text-[#6B7A87] sm:pt-0.5">{label}</dt>
      <dd className="text-sm text-[#1E2A32] leading-relaxed max-w-[70ch] whitespace-pre-line">
        {children || <span className="text-[#6B7A87]">Not added yet</span>}
      </dd>
    </div>
  );
}

/** Everything about a property that is typed in, the way it reads. */
export function PropertyDetailsTab({ property }: { property: Property }) {
  const { address, postalCode, stateCode, latitude, longitude } = property;
  const stateAndCode = [GST_STATES[stateCode], postalCode].filter(Boolean).join(' ');
  const owner = [property.ownerName, property.ownerPhone, property.ownerEmail].filter(Boolean);

  return (
    <dl className="bg-white border border-[#E2DDD6] shadow-[0_1px_3px_rgba(0,0,0,0.05)] divide-y divide-[#E2DDD6]">
      <Row label="Description">{property.description}</Row>
      <Row label="Address">{[address, stateAndCode].filter(Boolean).join('\n')}</Row>
      <Row label="Map location">
        {latitude !== null && (
          <a
            href={`https://www.google.com/maps?q=${latitude},${longitude}`}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[#2E6E8E] hover:underline"
          >
            Open in Google Maps
          </a>
        )}
      </Row>
      <Row label="Check-in and out">
        From {clockLabel(property.checkInTime)}, out by {clockLabel(property.checkOutTime)}
      </Row>
      <Row label="Cancellation">{cancellationText(property.cancellationRules)}</Row>
      <Row label="House rules">{property.houseRules}</Row>
      <Row label="Amenities">{property.amenities.join(', ')}</Row>
      <Row label="Owner">{owner.join('\n')}</Row>
      <Row label="Property phone">{property.contact}</Row>
    </dl>
  );
}
