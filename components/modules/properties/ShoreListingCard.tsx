'use client';

import React, { useId, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import type { Property, UnitType } from '@/types/erp';
import { shoreListingGaps, type ListingGap } from '@/lib/shore-listing';

interface ShoreListingCardProps {
  property: Property;
  unitTypes: UnitType[];
  /** Takes staff to where a missing thing can be filled in. */
  onFix: (gap: ListingGap) => void;
}

export function ShoreListingCard({ property, unitTypes, onFix }: ShoreListingCardProps) {
  const { saveProperty, showToast } = useERP();
  const labelId = useId();
  const [saving, setSaving] = useState(false);
  const isOn = property.showInApp;
  const gaps = shoreListingGaps(property, unitTypes);

  const toggle = async () => {
    setSaving(true);
    const { error } = await saveProperty({ showInApp: !isOn }, property);
    setSaving(false);
    if (error) showToast('Change not saved', error, 'error');
  };

  return (
    <section className="bg-white border border-[#E2DDD6] shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
      <div className="p-5">
        <div className="flex items-center justify-between gap-4">
          <h3 id={labelId} className="text-sm font-bold text-[#1E2A32]">
            Show in the Shore app
          </h3>
          <button
            type="button"
            role="switch"
            aria-checked={isOn}
            aria-labelledby={labelId}
            disabled={saving}
            onClick={toggle}
            className={`relative shrink-0 w-11 h-6 rounded-[2px] transition-colors cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2E6E8E]/50 ${
              isOn ? 'bg-[#2A6B55]' : 'bg-[#B9B2A6]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-[1px] bg-white transition-transform ${
                isOn ? 'translate-x-5' : ''
              }`}
            />
          </button>
        </div>
        <p className="mt-2 text-xs text-[#6B7A87] leading-relaxed">
          Shore isn’t connected to this ERP yet. Once it is, only properties switched on here will
          appear in the app.
        </p>
      </div>

      <div className="border-t border-[#E2DDD6] py-3">
        {gaps.length === 0 ? (
          <p className="px-5 py-1 flex items-center gap-2 text-xs font-semibold text-[#1E5A44]">
            <Check className="w-4 h-4" aria-hidden />
            Everything Shore needs is filled in
          </p>
        ) : (
          <>
            <p className="px-5 pt-1 pb-2 text-xs font-semibold text-[#1E2A32]">Shore still needs</p>
            <ul>
              {gaps.map((gap) => (
                <li key={gap.text}>
                  <button
                    type="button"
                    onClick={() => onFix(gap)}
                    className="group w-full px-5 py-2 flex items-center justify-between gap-3 text-left text-xs text-[#3D4E5C] hover:bg-[#FAF9F7] hover:text-[#1E2A32] cursor-pointer"
                  >
                    {gap.text}
                    <ChevronRight
                      className="w-3.5 h-3.5 shrink-0 text-[#9AAAB6] group-hover:text-[#2E6E8E]"
                      aria-hidden
                    />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
