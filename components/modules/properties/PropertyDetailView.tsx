'use client';

import React, { useState } from 'react';
import { useERP } from '@/context/ERPContext';
import { useAuth } from '@/context/AuthContext';
import { canPerformAction } from '@/lib/rbac';
import type { Unit } from '@/types/erp';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Tabs } from '@/components/ui/Tabs';
import { ownUnitName } from '@/lib/property-fields';
import { shoreListingGaps, type ListingGap } from '@/lib/shore-listing';
import { PropertyDetailsTab } from './PropertyDetailsTab';
import { PropertyFormModal } from './PropertyFormModal';
import { PropertyPhotosTab } from './PropertyPhotosTab';
import { ShoreListingCard } from './ShoreListingCard';
import { UnitFormModal } from './UnitFormModal';
import { UnitTypeCard } from './UnitTypeCard';
import { UnitTypeFormModal } from './UnitTypeFormModal';
import {
  BedDouble,
  Building2,
  ChevronLeft,
  Pencil,
  Plus,
  Trash2,
  DoorClosed,
} from 'lucide-react';

interface PropertyDetailViewProps {
  propertyId: string;
  onBack: () => void;
}

export function PropertyDetailView({ propertyId, onBack }: PropertyDetailViewProps) {
  const { user } = useAuth();
  const canManage = user ? canPerformAction(user.role, 'manage_properties') : true;

  const {
    properties,
    units,
    unitTypes,
    reservations,
    housekeepingTasks,
    maintenanceTickets,
    reviews,
    updateUnitStatus,
    removeUnit,
    openDrawer,
  } = useERP();

  const [activeTab, setActiveTab] = useState('units');
  const [editing, setEditing] = useState<'property' | 'new unit type' | 'new unit' | Unit>();
  const [removingUnit, setRemovingUnit] = useState<Unit>();

  const property = properties.find((p) => p.id === propertyId);
  if (!property) {
    return (
      <EmptyState
        icon={<Building2 className="w-6 h-6" />}
        title="This property is no longer on your list"
        description="It was removed. You can bring it back from Removed properties, below the property list."
        actionLabel="Back to all properties"
        onAction={onBack}
      />
    );
  }

  const propUnits = units.filter((u) => u.propertyId === property.id);
  const propUnitTypes = unitTypes.filter((ut) => ut.propertyId === property.id);
  const propReservations = reservations.filter((r) => r.propertyId === property.id);
  const propHousekeeping = housekeepingTasks.filter((hk) => hk.propertyId === property.id);
  const propMaintenance = maintenanceTickets.filter((mt) => mt.propertyId === property.id);
  const propReviews = reviews.filter((rev) => rev.propertyId === property.id);

  const totalUnitsCount = propUnits.length > 0 ? propUnits.length : (property.totalUnits || 0);
  const availableUnitsCount = propUnits.filter((u) => u.status === 'Available').length;
  const occupiedUnitsCount = propUnits.filter((u) => u.status === 'Occupied').length;
  const currentOccupancyRate = totalUnitsCount > 0 ? Math.round((occupiedUnitsCount / totalUnitsCount) * 100) : property.occupancyRate;

  const shoreGaps = shoreListingGaps(property, propUnitTypes).length;
  const fixListing = (gap: ListingGap) =>
    gap.tab === 'details' ? setEditing('property') : setActiveTab(gap.tab);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Back Navigation & Property Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to All Properties</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {property.name}
              </h1>
              <Badge variant="neutral" size="xs">
                {property.type}
              </Badge>
              <Badge status={property.status} size="xs">
                {property.status}
              </Badge>
              <button type="button" onClick={() => setActiveTab('details')} className="cursor-pointer flex">
                <Badge variant={shoreGaps ? 'warning' : property.showInApp ? 'success' : 'neutral'} size="xs">
                  {shoreGaps
                    ? `Shore needs ${shoreGaps} thing${shoreGaps === 1 ? '' : 's'}`
                    : property.showInApp
                      ? 'Ready for Shore'
                      : 'Not shown in Shore'}
                </Badge>
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
              <span>{property.location}</span>
              {property.contact && (
                <>
                  <span>•</span>
                  <span>Contact: {property.contact}</span>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-5">
            <div className="md:text-right">
              <span className="text-xs text-slate-400 block font-medium">Owner</span>
              <span className="text-sm font-bold text-slate-800">{property.ownerName}</span>
            </div>
            {canManage && (
              <Button
                variant="outline"
                size="sm"
                icon={<Pencil className="w-3.5 h-3.5" />}
                onClick={() => setEditing('property')}
              >
                Edit property
              </Button>
            )}
          </div>
        </div>

        {/* 5 KPI Stat Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-100 text-center">
          <div className="p-2 bg-slate-50 rounded-xl">
            <p className="text-[10px] text-slate-400 font-semibold uppercase">Occupancy</p>
            <p className="text-lg font-bold text-teal-700 mt-0.5">{currentOccupancyRate}%</p>
          </div>
          <div className="p-2 bg-slate-50 rounded-xl">
            <p className="text-[10px] text-slate-400 font-semibold uppercase">Today Arrivals</p>
            <p className="text-lg font-bold text-slate-800 mt-0.5">{property.todayArrivals}</p>
          </div>
          <div className="p-2 bg-slate-50 rounded-xl">
            <p className="text-[10px] text-slate-400 font-semibold uppercase">Today Departures</p>
            <p className="text-lg font-bold text-slate-800 mt-0.5">{property.todayDepartures}</p>
          </div>
          <div className="p-2 bg-slate-50 rounded-xl">
            <p className="text-[10px] text-slate-400 font-semibold uppercase">Available Units</p>
            <p className="text-lg font-bold text-emerald-700 mt-0.5">
              {availableUnitsCount} / {totalUnitsCount}
            </p>
          </div>
          <div className="p-2 bg-slate-50 rounded-xl">
            <p className="text-[10px] text-slate-400 font-semibold uppercase">MTD Revenue</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 font-tabular">
              ₹{property.revenueThisMonth.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* TABS */}
      <Tabs
        tabs={[
          { id: 'units', label: `Units (${propUnits.length})` },
          { id: 'unit-types', label: `Unit types (${propUnitTypes.length})` },
          { id: 'photos', label: `Photos (${property.photos.length})` },
          { id: 'details', label: 'Details' },
          { id: 'reservations', label: `Bookings (${propReservations.length})` },
          { id: 'housekeeping', label: `Housekeeping (${propHousekeeping.length})` },
          { id: 'maintenance', label: `Maintenance (${propMaintenance.length})` },
          { id: 'reviews', label: `Reviews (${propReviews.length})` },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* TAB 1: UNITS STATUS GRID (Section 9 exact specification) */}
      {activeTab === 'units' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Unit Inventory & Live Status</h3>
              <p className="text-xs text-slate-500">
                Interactive room board with instant status modification
              </p>
            </div>
            {canManage && propUnitTypes.length > 0 && (
              <Button
                variant="primary"
                size="xs"
                onClick={() => setEditing('new unit')}
                className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white self-start sm:self-auto cursor-pointer"
                id="btn-add-unit"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Unit</span>
              </Button>
            )}
          </div>

          {propUnitTypes.length === 0 ? (
            <EmptyState
              icon={<BedDouble className="w-6 h-6" />}
              title="Start with a unit type"
              description="A unit type sets the price, beds and guests, such as a sea-view cottage for 2. After that you can add its units."
              actionLabel="Add a unit type"
              onAction={() => setEditing('new unit type')}
            />
          ) : propUnits.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl p-8 bg-slate-50/50">
              <DoorClosed className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-semibold text-slate-700">No units added yet</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Add rooms, villas, or cottages to this property to start managing inventory, bookings, and housekeeping.
              </p>
              {canManage && (
                <Button
                  variant="primary"
                  size="xs"
                  onClick={() => setEditing('new unit')}
                  className="mt-4 bg-teal-600 hover:bg-teal-700 text-white inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Unit
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {propUnits.map((unit) => (
                <div
                  key={unit.id}
                  className="group relative p-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-xs shadow-2xs space-y-3 bg-white transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{unit.unitTypeName}</h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-mono font-bold text-teal-800">{unit.number}</span>
                        {ownUnitName(unit) && unit.name !== unit.number && (
                          <span className="text-[11px] text-slate-400 truncate max-w-[120px]">
                            • {unit.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center shrink-0">
                      <Badge status={unit.status} size="xs" dot className="mr-1">
                        {unit.status}
                      </Badge>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditing(unit)}
                            className="p-1 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            title={`Edit unit ${unit.number}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemovingUnit(unit)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title={`Remove unit ${unit.number}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {(unit.floor || unit.currentGuestName) && (
                    <div className="text-xs text-slate-500 space-y-0.5 pt-1 border-t border-slate-100">
                      {unit.floor && <p>Floor / Zone: {unit.floor}</p>}
                      {unit.currentGuestName && (
                        <p className="font-semibold text-slate-800">
                          Guest: {unit.currentGuestName} (Out: {unit.currentCheckOut})
                        </p>
                      )}
                    </div>
                  )}

                  {/* Status Changer */}
                  <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Update:</span>
                    <select
                      value={unit.status}
                      onChange={(e) => updateUnitStatus(unit.id, e.target.value as any)}
                      className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    >
                      <option value="Available">Available</option>
                      <option value="Occupied">Occupied</option>
                      <option value="Dirty">Dirty</option>
                      <option value="Cleaning">Cleaning</option>
                      <option value="Inspection">Inspection</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Blocked">Blocked</option>
                      <option value="Out of Service">Out of Service</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'unit-types' && (
        <div className="space-y-4">
          {propUnitTypes.length === 0 ? (
            <EmptyState
              icon={<BedDouble className="w-6 h-6" />}
              title="No unit types yet"
              description="A unit type sets the price, beds and guests, such as a sea-view cottage for 2."
              actionLabel="Add a unit type"
              onAction={() => setEditing('new unit type')}
            />
          ) : (
            <>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setEditing('new unit type')}
              >
                Add a unit type
              </Button>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                {propUnitTypes.map((unitType) => (
                  <UnitTypeCard key={unitType.id} unitType={unitType} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Only hidden, so that an upload still shows its progress after a look at another tab */}
      <div className={activeTab === 'photos' ? '' : 'hidden'}>
        <PropertyPhotosTab property={property} unitTypes={propUnitTypes} />
      </div>

      {activeTab === 'details' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_20rem] gap-5 items-start">
          <div className="lg:order-2">
            <ShoreListingCard property={property} unitTypes={propUnitTypes} onFix={fixListing} />
          </div>
          <PropertyDetailsTab property={property} />
        </div>
      )}

      {/* TAB 3: RESERVATIONS */}
      {activeTab === 'reservations' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Recent Bookings for {property.name}</h3>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px]">
                <th className="pb-2">Booking ID</th>
                <th className="pb-2">Guest</th>
                <th className="pb-2">Unit</th>
                <th className="pb-2">Dates</th>
                <th className="pb-2">Total</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {propReservations.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-2.5 font-mono font-bold text-teal-800">{r.bookingId}</td>
                  <td className="py-2.5 font-semibold text-slate-900">{r.guestName}</td>
                  <td className="py-2.5 text-slate-700">{r.unitNumber}</td>
                  <td className="py-2.5 text-slate-600">{r.checkIn} → {r.checkOut}</td>
                  <td className="py-2.5 font-bold font-tabular">₹{r.total.toLocaleString('en-IN')}</td>
                  <td className="py-2.5">
                    <Badge status={r.status} size="xs">
                      {r.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: HOUSEKEEPING */}
      {activeTab === 'housekeeping' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Housekeeping Task Board</h3>
          <div className="space-y-2">
            {propHousekeeping.map((hk) => (
              <div
                key={hk.id}
                onClick={() => openDrawer('housekeeping', hk.id)}
                className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer flex items-center justify-between text-xs"
              >
                <div>
                  <h4 className="font-bold text-slate-900">
                    {hk.unitNumber} - {hk.taskType}
                  </h4>
                  <p className="text-slate-500">Assigned: {hk.assignedTo} • {hk.scheduledTime}</p>
                </div>
                <Badge status={hk.status} size="xs">
                  {hk.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: MAINTENANCE */}
      {activeTab === 'maintenance' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Maintenance Tickets</h3>
          <div className="space-y-2">
            {propMaintenance.map((mt) => (
              <div
                key={mt.id}
                onClick={() => openDrawer('maintenance', mt.id)}
                className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer flex items-center justify-between text-xs"
              >
                <div>
                  <h4 className="font-bold text-slate-900">
                    {mt.ticketNumber}: {mt.issue} ({mt.unitNumber})
                  </h4>
                  <p className="text-slate-500">{mt.description}</p>
                </div>
                <Badge status={mt.status} size="xs">
                  {mt.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: REVIEWS */}
      {activeTab === 'reviews' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Guest Reviews</h3>
          <div className="space-y-3">
            {propReviews.map((rev) => (
              <div key={rev.id} className="p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{rev.guestName}</span>
                    <span className="text-amber-600 font-bold">★ {rev.rating}</span>
                  </div>
                  <Badge variant="neutral" size="xs">
                    {rev.platform}
                  </Badge>
                </div>
                <p className="text-slate-700 italic">"{rev.comment}"</p>
                {rev.responseText && (
                  <div className="p-2.5 bg-teal-50/70 rounded-lg border border-teal-100 text-[11px] text-teal-900">
                    <strong>Response:</strong> {rev.responseText}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {removingUnit && (
        <ConfirmModal
          title={`Remove unit ${removingUnit.number}?`}
          confirmLabel="Remove unit"
          onConfirm={() => removeUnit(removingUnit)}
          onClose={() => setRemovingUnit(undefined)}
        >
          <p className="text-xs leading-relaxed">
            This can’t be undone. A unit that has bookings can’t be removed: set its status to Out
            of Service instead.
          </p>
        </ConfirmModal>
      )}
      {editing === 'property' && (
        <PropertyFormModal property={property} onClose={() => setEditing(undefined)} />
      )}
      {editing === 'new unit type' && (
        <UnitTypeFormModal
          propertyId={property.id}
          propertyName={property.name}
          onClose={() => setEditing(undefined)}
        />
      )}
      {(editing === 'new unit' || typeof editing === 'object') && (
        <UnitFormModal
          propertyId={property.id}
          propertyName={property.name}
          unitTypes={propUnitTypes}
          unit={typeof editing === 'object' ? editing : undefined}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}
