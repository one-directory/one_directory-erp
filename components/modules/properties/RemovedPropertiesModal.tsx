'use client';

import React, { useEffect, useState } from 'react';
import { useERP } from '@/context/ERPContext';
import { apiFetch } from '@/lib/api-client';
import type { Property } from '@/types/erp';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

/** The properties that were taken off the lists, each with a way back. */
export function RemovedPropertiesModal({ onClose }: { onClose: () => void }) {
  const { restoreProperty } = useERP();
  const [removed, setRemoved] = useState<Property[] | 'loading' | 'failed'>('loading');
  const [restoringId, setRestoringId] = useState<string>();

  useEffect(() => {
    apiFetch('/api/properties?removed=true')
      .then(async (response) => (response.ok ? (await response.json()).data : 'failed'))
      .catch(() => 'failed' as const)
      .then(setRemoved);
  }, []);

  const restore = async (property: Property) => {
    setRestoringId(property.id);
    const restored = await restoreProperty(property);
    setRestoringId(undefined);
    if (restored && Array.isArray(removed)) setRemoved(removed.filter(({ id }) => id !== property.id));
  };

  return (
    <Modal isOpen onClose={onClose} title="Removed properties" maxWidth="lg">
      {removed === 'loading' && <p className="text-xs text-[#6B7A87]">Loading…</p>}
      {removed === 'failed' && (
        <p className="text-xs text-[#8B3A3A]">
          The list could not be loaded. Check your internet connection and open it again.
        </p>
      )}
      {Array.isArray(removed) && removed.length === 0 && (
        <p className="text-xs text-[#6B7A87]">No property is removed.</p>
      )}
      {Array.isArray(removed) && removed.length > 0 && (
        <ul className="divide-y divide-[#E2DDD6]">
          {removed.map((property) => (
            <li key={property.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div>
                <p className="text-sm font-bold text-[#1E2A32]">{property.name}</p>
                <p className="text-xs text-[#6B7A87] mt-0.5">{property.location}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                loading={restoringId === property.id}
                disabled={Boolean(restoringId)}
                aria-label={`Restore ${property.name}`}
                onClick={() => restore(property)}
              >
                Restore
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
