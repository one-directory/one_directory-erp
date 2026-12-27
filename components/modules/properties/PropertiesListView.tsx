'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useERP } from '@/context/ERPContext';
import type { Property } from '@/types/erp';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Building2,
  MapPin,
  ArrowUpRight,
  Plus,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { PropertyFormModal } from './PropertyFormModal';
import { RemovedPropertiesModal } from './RemovedPropertiesModal';
import { useAuth } from '@/context/AuthContext';
import { photoUrl } from '@/lib/photos';
import { canPerformAction } from '@/lib/rbac';

interface PropertiesListViewProps {
  onSelectProperty: (propertyId: string) => void;
}

export function PropertiesListView({ onSelectProperty }: PropertiesListViewProps) {
  const { properties, propertiesStatus, units, reservations, removeProperty } = useERP();
  const { user } = useAuth();
  const canManage = canPerformAction(user?.role, 'manage_properties');

  const [isAdding, setIsAdding] = useState(false);
  const [isRemovedOpen, setIsRemovedOpen] = useState(false);
  const [removing, setRemoving] = useState<Property>();
  const showCovers = properties.some((p) => p.photos.length > 0);
  const openBookings = reservations.filter(
    (booking) =>
      booking.propertyId === removing?.id &&
      ['Pending', 'Confirmed', 'Checked In', 'In House'].includes(booking.status)
  ).length;

  return (
    <>
      <div className="space-y-6 animate-fade-in">
        {/* Header Masthead */}
        <div className="bg-white p-5 border border-[#E2DDD6] shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-[#1E2A32] tracking-tight">Hospitality Properties</h1>
              {propertiesStatus === 'ready' && (
                <Badge variant="success" size="xs">
                  {properties.length} Active Portfolio
                </Badge>
              )}
            </div>
            <p className="text-xs text-[#6B7A87] mt-1">
              Resorts, homestays, luxury villas, and camps managed by One Directory
            </p>
          </div>
          {canManage && (
            <Button
              id="add-property-btn"
              variant="primary"
              size="sm"
              onClick={() => setIsAdding(true)}
              className="gap-2 shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Property
            </Button>
          )}
        </div>

        {propertiesStatus === 'loading' && (
          <p className="text-xs text-[#6B7A87]" role="status">Loading properties…</p>
        )}
        {propertiesStatus === 'failed' && (
          <EmptyState
            icon={<WifiOff className="w-6 h-6" />}
            title="Properties could not be loaded"
            description="They are still saved. Check your internet connection, then reload the page."
            actionLabel="Reload the page"
            onAction={() => window.location.reload()}
          />
        )}

        {/* Empty state */}
        {propertiesStatus === 'ready' && properties.length === 0 && (
          <div className="bg-white border border-dashed border-[#D8D2C8] p-12 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-12 h-12 bg-[#F0EDE6] border border-[#D8D2C8] flex items-center justify-center">
              <Building2 className="w-6 h-6 text-[#6B7A87]" />
            </div>
            <div>
              <p className="font-semibold text-[#1E2A32]">No properties yet</p>
              <p className="text-xs text-[#6B7A87] mt-1">Click "Add Property" to register your first hospitality property.</p>
            </div>
            {canManage && (
              <Button variant="primary" size="sm" onClick={() => setIsAdding(true)} className="gap-2">
                <Plus className="w-4 h-4" />
                Add Property
              </Button>
            )}
          </div>
        )}

        {/* Grid of Properties */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {properties.map((p) => (
            <div
              key={p.id}
              className="group bg-white border border-[#E2DDD6] shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:border-[#2E6E8E]/40 hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all flex flex-col justify-between relative overflow-hidden"
            >
              {/* Delete button (top-right, only if permitted) */}
              {canManage && (
                <button
                  id={`delete-property-${p.id}`}
                  onClick={(e) => { e.stopPropagation(); setRemoving(p); }}
                  className="absolute top-3 right-3 z-10 w-7 h-7 flex items-center justify-center bg-white/90 border border-[#E2DDD6] text-[#9AAAB6] hover:bg-[#F5EAEA] hover:text-[#8B3A3A] hover:border-[#DDB8B8] transition-all opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 rounded-[2px]"
                  title="Remove property"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              {showCovers && (
                <div
                  className="relative aspect-[16/9] bg-[#F0EDE6] flex items-center justify-center text-xs text-[#6B7A87] cursor-pointer"
                  onClick={() => onSelectProperty(p.id)}
                >
                  {p.photos.length > 0 ? (
                    <Image src={photoUrl(p.photos[0], 'small')} alt="" fill unoptimized className="object-cover" />
                  ) : (
                    'No photos yet'
                  )}
                </div>
              )}

              {/* Card body — clickable to open detail */}
              <div
                className="p-5 flex flex-col flex-1 cursor-pointer"
                onClick={() => onSelectProperty(p.id)}
              >
                <div className="flex items-start justify-between gap-2 pr-6">
                  <div>
                    <h3 className="text-base font-bold text-[#1E2A32] group-hover:text-[#2E6E8E] transition-colors">
                      {p.name}
                    </h3>
                    <p className="text-xs text-[#6B7A87] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#9AAAB6] shrink-0" />
                      <span>{p.location}</span>
                    </p>
                  </div>
                  <Badge variant="neutral" size="xs" className="shrink-0 mt-0.5">
                    {p.type}
                  </Badge>
                </div>

                <p className="text-xs text-[#6B7A87] mt-3 line-clamp-2">{p.description}</p>

                {/* Stats Bar */}
                {(() => {
                  const propUnits = units.filter((u) => u.propertyId === p.id);
                  const totalUnitsCount = propUnits.length > 0 ? propUnits.length : (p.totalUnits || 0);
                  const occupiedCount = propUnits.filter((u) => u.status === 'Occupied').length;
                  const currentOccRate = totalUnitsCount > 0 ? Math.round((occupiedCount / totalUnitsCount) * 100) : p.occupancyRate;

                  return (
                    <div className="grid grid-cols-3 gap-2 mt-4 p-2.5 bg-[#FAF9F7] border border-[#E2DDD6] text-center">
                      <div>
                        <p className="text-[10px] text-[#6B7A87] uppercase font-semibold">Units</p>
                        <p className="text-sm font-bold text-[#1E2A32]">{totalUnitsCount}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#6B7A87] uppercase font-semibold">Occupancy</p>
                        <p className="text-sm font-bold text-[#2E6E8E]">{currentOccRate}%</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#6B7A87] uppercase font-semibold">MTD Rev</p>
                        <p className="text-sm font-bold text-[#1E2A32] font-tabular">
                          ₹{(p.revenueThisMonth / 1000).toFixed(0)}k
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Footer */}
              <div
                className="px-5 py-3 border-t border-[#E2DDD6] bg-[#FAF9F7] flex items-center justify-between text-xs cursor-pointer"
                onClick={() => onSelectProperty(p.id)}
              >
                <span className="text-[#6B7A87]">
                  Today: <strong className="text-[#1E2A32]">{p.todayArrivals} arr</strong> / {p.todayDepartures} dep
                </span>
                <span className="font-semibold text-[#2E6E8E] flex items-center gap-1">
                  Open Details <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>

        {canManage && (
          <Button variant="ghost" size="xs" onClick={() => setIsRemovedOpen(true)}>
            Removed properties
          </Button>
        )}
      </div>

      {isAdding && (
        <PropertyFormModal onClose={() => setIsAdding(false)} onAdded={onSelectProperty} />
      )}
      {isRemovedOpen && <RemovedPropertiesModal onClose={() => setIsRemovedOpen(false)} />}
      {removing && (
        <ConfirmModal
          title={`Remove ${removing.name}?`}
          confirmLabel="Remove property"
          onConfirm={() => removeProperty(removing)}
          onClose={() => setRemoving(undefined)}
        >
          <p className="text-xs leading-relaxed">
            It is taken off your lists. Its bookings, payments and invoices are kept, and you can
            bring it back from “Removed properties” at the bottom of this page.
          </p>
          {openBookings > 0 && (
            <p className="text-xs leading-relaxed font-semibold text-[#6A4E22]">
              {openBookings === 1 ? '1 booking is' : `${openBookings} bookings are`} still open here.
              You would find {openBookings === 1 ? 'it' : 'them'} in All Bookings, but not on the calendar.
            </p>
          )}
        </ConfirmModal>
      )}
    </>
  );
}
