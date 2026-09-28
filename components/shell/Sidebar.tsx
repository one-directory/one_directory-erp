'use client';

import React from 'react';
import {
  LayoutDashboard,
  Calendar,
  BookOpen,
  Users,
  PhoneCall,
  Target,
  FileText,
  Building2,
  BedDouble,
  Sparkles,
  Wrench,
  CheckSquare,
  CreditCard,
  Receipt,
  Wallet,
  Landmark,
  BarChart3,
  Settings,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Plus,
  MessageSquare,
  Star,
  Hotel,
  Globe2,
  Wifi,
} from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import { useAuth } from '@/context/AuthContext';
import { hasModuleAccess, ROLE_INFO_MAP } from '@/lib/rbac';

export type NavigationModule =
  | 'dashboard'
  | 'reservations'
  | 'calendar'
  | 'guests'
  | 'follow-ups'
  | 'leads'
  | 'quotations'
  | 'communications'
  | 'properties'
  | 'unit-types'
  | 'units'
  | 'housekeeping'
  | 'maintenance'
  | 'staff-tasks'
  | 'finance'
  | 'payments'
  | 'invoices'
  | 'expenses'
  | 'owner-settlements'
  | 'channels'
  | 'reviews'
  | 'reports'
  | 'audit'
  | 'settings';

interface SidebarProps {
  currentModule: NavigationModule;
  onSelectModule: (module: NavigationModule) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  currentModule,
  onSelectModule,
  isOpenMobile = false,
  onCloseMobile,
}: SidebarProps) {
  const { properties, followUps, housekeepingTasks, maintenanceTickets, openGlobalModal } = useERP();
  const { user } = useAuth();
  const role = user?.role;

  const allowed = (mod: NavigationModule) => hasModuleAccess(role, mod);

  const overdueFollowUpsCount = followUps.filter((f) => f.status === 'Overdue').length;
  const pendingHkCount = housekeepingTasks.filter((h) => h.status === 'Pending' || h.status === 'Cleaning').length;
  const openMtCount = maintenanceTickets.filter((m) => m.status === 'Open' || m.status === 'Assigned').length;

  const [expandedGroups, setExpandedGroups] = React.useState<Record<string, boolean>>({
    reservations: true,
    crm: true,
    properties: true,
    operations: true,
    finance: false,
  });

  const toggleGroup = (group: string) => {
    setExpandedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const handleNav = (mod: NavigationModule) => {
    onSelectModule(mod);
    if (onCloseMobile) onCloseMobile();
  };

  // Top-level nav item — icon + label, active has left rule + lighter bg
  const navItemClass = (isActive: boolean) =>
    `flex items-center justify-between w-full px-3 py-2 text-[15px] font-medium transition-colors duration-100 cursor-pointer select-none ${isActive
      ? 'bg-[#262626] text-[#FFFFFF] border-l-2 border-[#2E6E8E] pl-[10px]'
      : 'text-[#A1A1A1] hover:text-[#FFFFFF] hover:bg-[#1F1F1F] border-l-2 border-transparent pl-[10px]'
    }`;

  // Sub-nav items — slightly smaller, more indent
  const subNavItemClass = (isActive: boolean) =>
    `flex items-center justify-between w-full pl-8 pr-3 py-[5px] text-[15px] font-medium transition-colors duration-100 cursor-pointer select-none ${isActive
      ? 'text-[#FFFFFF] bg-[#262626]'
      : 'text-[#737373] hover:text-[#A1A1A1] hover:bg-[#1F1F1F]'
    }`;

  // Section header — letterpress labels, all-caps, tracked
  const groupHeaderClass =
    'flex items-center justify-between w-full px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#737373] hover:text-[#A1A1A1] transition-colors duration-100 cursor-pointer';

  // Badge for counts in sidebar
  const countBadge = (count: number, variant: 'alert' | 'warn') =>
    count > 0 ? (
      <span
        className={`text-[9px] font-bold px-1.5 py-[2px] rounded-[1px] min-w-[18px] text-center ${variant === 'alert'
            ? 'bg-[#5A2020] text-[#E8A0A0]'
            : 'bg-[#4A3A14] text-[#D4A850]'
          }`}
      >
        {count}
      </span>
    ) : null;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111111] text-[#A1A1A1] w-56 border-r border-[#262626] select-none">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-[#262626]">
        <div className="flex items-center gap-3">
          {/* Monogram — no rounded box, just typography */}
          <div className="w-7 h-7 flex items-center justify-center shrink-0">
            <span className="text-[#2E6E8E] font-bold text-sm tracking-widest leading-none">OD</span>
          </div>
          <div>
            <h1 className="font-bold text-[14px] tracking-[0.08em] uppercase text-[#FFFFFF]">
              One Directory
            </h1>
            <span className="text-[11px] text-[#737373] uppercase tracking-[0.12em] font-medium">
              Hospitality ERP
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-3 space-y-0">

        {/* Dashboard */}
        <button
          onClick={() => handleNav('dashboard')}
          className={navItemClass(currentModule === 'dashboard')}
        >
          <div className="flex items-center gap-2.5">
            <LayoutDashboard className="w-3.5 h-3.5 shrink-0 opacity-70" />
            <span>Dashboard</span>
          </div>
        </button>

        {/* ── RESERVATIONS ── */}
        {(allowed('calendar') || allowed('reservations') || allowed('guests')) && (
          <div className="pt-3">
            <button onClick={() => toggleGroup('reservations')} className={groupHeaderClass}>
              <span>Reservations</span>
              {expandedGroups.reservations
                ? <ChevronDown className="w-2.5 h-2.5" />
                : <ChevronRight className="w-2.5 h-2.5" />}
            </button>
            {expandedGroups.reservations && (
              <div className="mt-0.5">
                {allowed('calendar') && (
                  <button onClick={() => handleNav('calendar')} className={subNavItemClass(currentModule === 'calendar')}>
                    <span>Calendar Matrix</span>
                    <span className="text-[10px] text-[#737373] font-medium uppercase tracking-wider">Gantt</span>
                  </button>
                )}
                {allowed('reservations') && (
                  <button onClick={() => handleNav('reservations')} className={subNavItemClass(currentModule === 'reservations')}>
                    <span>All Bookings</span>
                  </button>
                )}
                {allowed('guests') && (
                  <button onClick={() => handleNav('guests')} className={subNavItemClass(currentModule === 'guests')}>
                    <span>Guests</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── CRM ── */}
        {(allowed('follow-ups') || allowed('leads') || allowed('quotations') || allowed('communications')) && (
          <div className="pt-3">
            <button onClick={() => toggleGroup('crm')} className={groupHeaderClass}>
              <span>CRM &amp; Follow-ups</span>
              {expandedGroups.crm
                ? <ChevronDown className="w-2.5 h-2.5" />
                : <ChevronRight className="w-2.5 h-2.5" />}
            </button>
            {expandedGroups.crm && (
              <div className="mt-0.5">
                {allowed('leads') && (
                  <button onClick={() => handleNav('leads')} className={subNavItemClass(currentModule === 'leads')}>
                    <span>Leads Pipeline</span>
                  </button>
                )}
                {allowed('follow-ups') && (
                  <button onClick={() => handleNav('follow-ups')} className={subNavItemClass(currentModule === 'follow-ups')}>
                    <span>Follow-up Center</span>
                    {countBadge(overdueFollowUpsCount, 'alert')}
                  </button>
                )}
                {allowed('quotations') && (
                  <button onClick={() => handleNav('quotations')} className={subNavItemClass(currentModule === 'quotations')}>
                    <span>Quotations</span>
                  </button>
                )}
                {allowed('communications') && (
                  <button onClick={() => handleNav('communications')} className={subNavItemClass(currentModule === 'communications')}>
                    <span>Communications Log</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── PROPERTIES ── */}
        {(allowed('properties') || allowed('unit-types') || allowed('units')) && (
          <div className="pt-3">
            <button onClick={() => toggleGroup('properties')} className={groupHeaderClass}>
              <span>Properties</span>
              {expandedGroups.properties
                ? <ChevronDown className="w-2.5 h-2.5" />
                : <ChevronRight className="w-2.5 h-2.5" />}
            </button>
            {expandedGroups.properties && (
              <div className="mt-0.5">
                {allowed('properties') && (
                  <button onClick={() => handleNav('properties')} className={subNavItemClass(currentModule === 'properties')}>
                    <span>Properties ({properties.length})</span>
                  </button>
                )}
                {allowed('unit-types') && (
                  <button onClick={() => handleNav('unit-types')} className={subNavItemClass(currentModule === 'unit-types')}>
                    <span>Unit Types</span>
                  </button>
                )}
                {allowed('units') && (
                  <button onClick={() => handleNav('units')} className={subNavItemClass(currentModule === 'units')}>
                    <span>Unit Inventory</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── OPERATIONS ── */}
        {(allowed('housekeeping') || allowed('maintenance') || allowed('staff-tasks')) && (
          <div className="pt-3">
            <button onClick={() => toggleGroup('operations')} className={groupHeaderClass}>
              <span>Operations</span>
              {expandedGroups.operations
                ? <ChevronDown className="w-2.5 h-2.5" />
                : <ChevronRight className="w-2.5 h-2.5" />}
            </button>
            {expandedGroups.operations && (
              <div className="mt-0.5">
                {allowed('housekeeping') && (
                  <button onClick={() => handleNav('housekeeping')} className={subNavItemClass(currentModule === 'housekeeping')}>
                    <span>Housekeeping</span>
                    {countBadge(pendingHkCount, 'warn')}
                  </button>
                )}
                {allowed('maintenance') && (
                  <button onClick={() => handleNav('maintenance')} className={subNavItemClass(currentModule === 'maintenance')}>
                    <span>Maintenance</span>
                    {countBadge(openMtCount, 'alert')}
                  </button>
                )}
                {allowed('staff-tasks') && (
                  <button onClick={() => handleNav('staff-tasks')} className={subNavItemClass(currentModule === 'staff-tasks')}>
                    <span>Staff Tasks</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── FINANCE ── */}
        {(allowed('payments') || allowed('invoices') || allowed('expenses') || allowed('owner-settlements')) && (
          <div className="pt-3">
            <button onClick={() => toggleGroup('finance')} className={groupHeaderClass}>
              <span>Finance</span>
              {expandedGroups.finance
                ? <ChevronDown className="w-2.5 h-2.5" />
                : <ChevronRight className="w-2.5 h-2.5" />}
            </button>
            {expandedGroups.finance && (
              <div className="mt-0.5">
                {allowed('payments') && (
                  <button onClick={() => handleNav('payments')} className={subNavItemClass(currentModule === 'payments')}>
                    <span>Payments</span>
                  </button>
                )}
                {allowed('invoices') && (
                  <button onClick={() => handleNav('invoices')} className={subNavItemClass(currentModule === 'invoices')}>
                    <span>Invoices</span>
                  </button>
                )}
                {allowed('expenses') && (
                  <button onClick={() => handleNav('expenses')} className={subNavItemClass(currentModule === 'expenses')}>
                    <span>Expenses</span>
                  </button>
                )}
                {allowed('owner-settlements') && (
                  <button onClick={() => handleNav('owner-settlements')} className={subNavItemClass(currentModule === 'owner-settlements')}>
                    <span>Owner Settlements</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Hairline separator */}
        <div className="mx-3 my-3 border-t border-[#262626]" />

        {/* Channel Manager */}
        {allowed('channels') && (
          <button onClick={() => handleNav('channels')} className={navItemClass(currentModule === 'channels')}>
            <div className="flex items-center gap-2.5">
              <Globe2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <span>Channel Manager</span>
            </div>
            <span className="text-[10px] font-bold tracking-widest uppercase text-[#737373]">OTA</span>
          </button>
        )}

        {/* Reviews */}
        {allowed('reviews') && (
          <button onClick={() => handleNav('reviews')} className={navItemClass(currentModule === 'reviews')}>
            <div className="flex items-center gap-2.5">
              <Star className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <span>Reviews &amp; Reputation</span>
            </div>
          </button>
        )}

        {/* Reports */}
        {allowed('reports') && (
          <button onClick={() => handleNav('reports')} className={navItemClass(currentModule === 'reports')}>
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <span>Reports &amp; Analytics</span>
            </div>
          </button>
        )}

        {/* Audit Trail */}
        {allowed('audit') && (
          <button onClick={() => handleNav('audit')} className={navItemClass(currentModule === 'audit')}>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <span>Audit Trail</span>
            </div>
          </button>
        )}

        {/* Settings */}
        {allowed('settings') && (
          <button onClick={() => handleNav('settings')} className={navItemClass(currentModule === 'settings')}>
            <div className="flex items-center gap-2.5">
              <Settings className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <span>Settings</span>
            </div>
          </button>
        )}
      </div>

      {/* User Footer — minimal, no avatar box */}
      <div className="px-4 py-3 border-t border-[#262626]">
        <div className="flex items-center gap-2.5">
          {/* Initials — just text, no box */}
          <span className="text-[13px] font-bold text-[#737373] shrink-0 w-6 text-center">
            {user?.name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'U'}
          </span>
          <div className="min-w-0 border-l border-[#262626] pl-2.5">
            <p className="text-[13px] font-semibold text-[#FFFFFF] truncate leading-tight">
              {user?.name || 'User'}
            </p>
            <p className="text-[11px] text-[#737373] truncate uppercase tracking-wider font-medium">
              {role ? (ROLE_INFO_MAP[role]?.label ?? role) : ''}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:block shrink-0 h-screen sticky top-0">{sidebarContent}</div>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#111111]/50 transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-56 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
