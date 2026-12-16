import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock3,
  History,
  LayoutDashboard,
  Snowflake,
  ThermometerSnowflake,
} from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/catalog';
import type { AppRoute, StoredItem, UserProfile } from '../types';
import {
  formatHumanDate,
  formatRemainingShort,
  getFreshnessStatus,
  getRemainingTimeParts,
} from '../utils/countdown';
import { ItemArtwork } from './ItemArtwork';

interface WelcomeViewProps {
  user: UserProfile;
  items: StoredItem[];
  totalStoredCount?: number;
  nowMs: number;
  onNavigate: (route: AppRoute) => void;
  onViewCountdown: (item: StoredItem) => void;
}

export const WelcomeView: React.FC<WelcomeViewProps> = ({
  user,
  items,
  totalStoredCount,
  nowMs,
  onNavigate,
  onViewCountdown,
}) => {
  const counts = items.reduce(
    (acc, item) => {
      const st = getFreshnessStatus(item, nowMs);
      acc[st] += 1;
      return acc;
    },
    { fresh: 0, near_end: 0, completed: 0 }
  );

  const recentlyAdded = [...items]
    .sort((a, b) => (b.createdAtMs ?? b.storageTimestampMs) - (a.createdAtMs ?? a.storageTimestampMs))
    .slice(0, 4);

  return (
    <div className="space-y-8 page-enter">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-slate-200/80 shadow-md shadow-[#0A2540]/8 min-h-[340px] sm:min-h-[400px] flex items-end">
        <img
          src={HERO_IMAGE_URL}
          alt="Cold Storage System smart refrigerator interior"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A2540]/95 via-[#0A2540]/60 to-[#0A2540]/20" />

        <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-sm sm:text-base font-medium text-[#A7F3D0]">
              Welcome, {user.fullName}!
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              COLD STORAGE SYSTEM
            </h1>
            <p className="text-sm sm:text-base text-[#DBEAFE] leading-relaxed max-w-xl">
              Preserve food, fresh produce, dairy, cooked meals, and medicines with science-backed temperature zones, live countdown timers, and proactive expiry alerts.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#10B981] hover:bg-[#059669] text-white font-semibold text-sm shadow-sm transition-colors min-h-[48px] whitespace-nowrap"
            >
              <ThermometerSnowflake className="w-5 h-5" />
              <span>Get Information</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-white hover:bg-[#EBF4FF] text-[#0A2540] font-semibold text-sm shadow-sm transition-colors min-h-[48px] whitespace-nowrap"
            >
              <LayoutDashboard className="w-5 h-5 text-[#1D4ED8]" />
              <span>Dashboard</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Storage Overview Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Total Stored</p>
          <p className="font-mono text-3xl font-bold text-[#0A2540] mt-1 tabular-nums">
            {totalStoredCount ?? items.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Active tracked items</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-emerald-700">Fresh</p>
          <p className="font-mono text-3xl font-bold text-emerald-700 mt-1 tabular-nums">
            {counts.fresh}
          </p>
          <p className="text-xs text-slate-500 mt-1">Within optimal window</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-amber-700">Near End</p>
          <p className="font-mono text-3xl font-bold text-amber-700 mt-1 tabular-nums">
            {counts.near_end}
          </p>
          <p className="text-xs text-slate-500 mt-1">Inspect freshness soon</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-rose-700">Period Completed</p>
          <p className="font-mono text-3xl font-bold text-rose-700 mt-1 tabular-nums">
            {counts.completed}
          </p>
          <p className="text-xs text-slate-500 mt-1">Check & remove if needed</p>
        </div>
      </section>

      {/* Quick Tools & Recently Added */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recently Added Items */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0A2540]">
                Recently Added Items
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live countdown snapshots for your latest stored entries
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap min-h-[40px] px-2"
            >
              View All
            </button>
          </div>

          {recentlyAdded.length === 0 ? (
            <div className="rounded-2xl bg-[#F4F8FD] border border-dashed border-[#BFDBFE] p-8 text-center space-y-3">
              <Snowflake className="w-8 h-8 text-[#1D4ED8] mx-auto" />
              <p className="text-sm font-medium text-[#0A2540]">
                Your cold storage tracker is empty.
              </p>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Click Get Information to browse vegetables, fruits, medicines, dairy, or meals and start a live countdown.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('categories')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors min-h-[44px]"
              >
                <span>Browse Categories</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentlyAdded.map((item) => {
                const parts = getRemainingTimeParts(item, nowMs);
                const status = getFreshnessStatus(item, nowMs);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onViewCountdown(item)}
                    className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F8FBFF] rounded-xl px-2 transition-colors min-h-[64px]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <ItemArtwork
                        catalogItemId={item.catalogItemId}
                        categoryId={item.categoryId}
                        name={item.itemName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0A2540] truncate">
                          {item.itemName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {item.categoryName} · {item.quantity} · Ends {formatHumanDate(item.expectedEndDate)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-bold text-[#0A2540] tabular-nums">
                        {formatRemainingShort(parts)}
                      </p>
                      <p
                        className={`text-xs font-semibold flex items-center justify-end gap-1 mt-0.5 ${
                          status === 'fresh'
                            ? 'text-emerald-700'
                            : status === 'near_end'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>
                          {status === 'fresh'
                            ? 'Fresh'
                            : status === 'near_end'
                              ? 'Near End'
                              : 'Period Completed'}
                        </span>
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Navigation Shortcuts */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#0A2540]">
            Preservation Tools
          </h2>
          <p className="text-xs text-slate-500 pb-1">
            Quickly jump to temperature standards, expiry monitoring, and logs
          </p>

          <button
            type="button"
            onClick={() => onNavigate('expiry-tracker')}
            className="w-full p-4 rounded-2xl bg-[#F4F8FD] hover:bg-[#EBF4FF] border border-[#DBEAFE] flex items-center justify-between gap-3 text-left transition-colors min-h-[64px]"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white text-[#1D4ED8] flex items-center justify-center border border-[#DBEAFE]">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm text-[#0A2540]">Expiry Date Tracker</p>
                <p className="text-xs text-slate-600">Prioritized food & medicine expiry timeline</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="w-full p-4 rounded-2xl bg-[#F4F8FD] hover:bg-[#EBF4FF] border border-[#DBEAFE] flex items-center justify-between gap-3 text-left transition-colors min-h-[64px]"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white text-[#10B981] flex items-center justify-center border border-[#DBEAFE]">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm text-[#0A2540]">Temperature & Storage Tips</p>
                <p className="text-xs text-slate-600">Zone temperatures & best preservation practices</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="w-full p-4 rounded-2xl bg-[#F4F8FD] hover:bg-[#EBF4FF] border border-[#DBEAFE] flex items-center justify-between gap-3 text-left transition-colors min-h-[64px]"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white text-[#0A2540] flex items-center justify-center border border-[#DBEAFE]">
                <History className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm text-[#0A2540]">Storage History</p>
                <p className="text-xs text-slate-600">Review removed, consumed, or expired logs</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('alerts')}
            className="w-full p-4 rounded-2xl bg-[#F4F8FD] hover:bg-[#EBF4FF] border border-[#DBEAFE] flex items-center justify-between gap-3 text-left transition-colors min-h-[64px]"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white text-amber-600 flex items-center justify-center border border-[#DBEAFE]">
                <Clock3 className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm text-[#0A2540]">Alert & SMS Center</p>
                <p className="text-xs text-slate-600">Manage push notifications and SMS reminders</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          </button>
        </section>
      </div>
    </div>
  );
};
