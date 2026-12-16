import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  MapPin,
  PackageMinus,
  Thermometer,
  Trash2,
} from 'lucide-react';
import type { StoredItem } from '../types';
import {
  formatHumanDate,
  formatHumanTime,
  formatPad,
  getFreshnessStatus,
  getRemainingTimeParts,
} from '../utils/countdown';
import { ItemArtwork } from './ItemArtwork';

interface CountdownViewProps {
  item: StoredItem;
  nowMs: number;
  onBackToDashboard: () => void;
  onMarkRemoved: (item: StoredItem, reason: 'consumed' | 'expired' | 'removed') => void;
  onDelete: (item: StoredItem) => void;
}

export const CountdownView: React.FC<CountdownViewProps> = ({
  item,
  nowMs,
  onBackToDashboard,
  onMarkRemoved,
  onDelete,
}) => {
  const parts = getRemainingTimeParts(item, nowMs);
  const status = getFreshnessStatus(item, nowMs);

  const ringRadius = 52;
  const circumference = 2 * Math.PI * ringRadius;
  const remainingFraction = Math.max(0, 100 - parts.progressPercent) / 100;
  const dashOffset = circumference * (1 - remainingFraction);

  const strokeColor =
    status === 'fresh'
      ? '#10B981'
      : status === 'near_end'
        ? '#D97706'
        : '#DC2626';

  return (
    <div className="space-y-6 page-enter max-w-3xl mx-auto">
      <button
        type="button"
        onClick={onBackToDashboard}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to My Stored Items</span>
      </button>

      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
        {/* Item Identity Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <ItemArtwork
              catalogItemId={item.catalogItemId}
              categoryId={item.categoryId}
              name={item.itemName}
              size="lg"
              showPhoto
            />
            <div>
              <p className="text-xs font-medium text-slate-500">
                {item.categoryName} · {item.quantity}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540]">
                {item.itemName}
              </h1>
              <p className="text-xs text-[#1D4ED8] font-medium mt-1">
                {item.durationLabel}
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold self-start sm:self-center ${
              status === 'fresh'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : status === 'near_end'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {status === 'fresh' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
            <span>
              {status === 'fresh'
                ? 'Fresh'
                : status === 'near_end'
                  ? 'Near End'
                  : 'Period Completed'}
            </span>
          </div>
        </div>

        {/* Live Countdown Display */}
        <div className="rounded-3xl bg-[#0A2540] text-white p-6 sm:p-8 flex flex-col md:flex-row items-center gap-8">
          <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r={ringRadius}
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="10"
                fill="none"
              />
              <circle
                cx="60"
                cy="60"
                r={ringRadius}
                stroke={strokeColor}
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-xl font-bold tabular-nums">
                {Math.max(0, 100 - parts.progressPercent)}%
              </span>
              <span className="text-[11px] text-[#BFDBFE]">Left</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-4">
            <p className="text-xs font-semibold text-[#A7F3D0] tracking-wide">
              LIVE REMAINING TIME
            </p>
            <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
              <div className="rounded-2xl bg-white/10 border border-white/10 p-3 text-center">
                <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums">
                  {formatPad(parts.days)}
                </p>
                <p className="text-xs text-[#BFDBFE] mt-1">Days</p>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/10 p-3 text-center">
                <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums">
                  {formatPad(parts.hours)}
                </p>
                <p className="text-xs text-[#BFDBFE] mt-1">Hours</p>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/10 p-3 text-center">
                <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums">
                  {formatPad(parts.minutes)}
                </p>
                <p className="text-xs text-[#BFDBFE] mt-1">Minutes</p>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/10 p-3 text-center">
                <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums">
                  {formatPad(parts.seconds)}
                </p>
                <p className="text-xs text-[#BFDBFE] mt-1">Seconds</p>
              </div>
            </div>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#F4F8FD] border border-[#DBEAFE] p-4">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Expected End Date & Time</span>
            </p>
            <p className="font-mono text-sm font-bold text-[#0A2540] mt-1">
              {formatHumanDate(item.expectedEndDate)}
            </p>
            <p className="font-mono text-xs text-slate-600">
              {formatHumanTime(item.expectedEndTime)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F4F8FD] border border-[#DBEAFE] p-4">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Thermometer className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Storage Temperature</span>
            </p>
            <p className="font-mono text-sm font-bold text-[#0A2540] mt-1">
              {item.recommendedTemp}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Stored {formatHumanDate(item.storageDate)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F4F8FD] border border-[#DBEAFE] p-4">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Storage Location</span>
            </p>
            <p className="text-sm font-semibold text-[#0A2540] mt-1">
              {item.storageLocation}
            </p>
            {item.isMedicine && item.expiryDate && (
              <p className="text-xs text-rose-700 font-medium mt-0.5">
                Exp: {formatHumanDate(item.expiryDate)}
              </p>
            )}
          </div>
        </div>

        {/* Safety Disclaimer */}
        <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <p>
            Do not treat a storage countdown as proof that an item is safe to consume. Always inspect odor, appearance, temperature consistency, and medicine expiry labels before use.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() =>
              onMarkRemoved(item, status === 'completed' ? 'expired' : 'consumed')
            }
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0A2540] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors min-h-[46px]"
          >
            <PackageMinus className="w-4 h-4" />
            <span>Mark as Removed</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(item)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-sm font-semibold transition-colors min-h-[46px]"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Item</span>
          </button>
        </div>
      </section>
    </div>
  );
};
