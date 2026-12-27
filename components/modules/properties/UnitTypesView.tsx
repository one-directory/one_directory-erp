'use client';

import React from 'react';
import { useERP } from '@/context/ERPContext';
import { EmptyState } from '@/components/ui/EmptyState';
import { BedDouble } from 'lucide-react';
import { UnitTypeCard } from './UnitTypeCard';

export function UnitTypesView() {
  const { unitTypes, selectedPropertyId } = useERP();

  const filtered = unitTypes.filter(
    (ut) => selectedPropertyId === 'all' || ut.propertyId === selectedPropertyId
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Unit Types & Categories</h1>
        <p className="text-xs text-slate-500 mt-1">
          Master room categories, capacities, bed specifications, base tariffs, and room amenities
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BedDouble className="w-6 h-6" />}
          title="No unit types yet"
          description="Open a property and add them on its Unit types tab. They set the price, beds and guests of its units."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {filtered.map((unitType) => (
            <UnitTypeCard key={unitType.id} unitType={unitType} showProperty />
          ))}
        </div>
      )}
    </div>
  );
}
