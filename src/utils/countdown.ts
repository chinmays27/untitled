import type { ItemFreshnessStatus, StoredItem } from '../types';

export interface RemainingTimeParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  progressPercent: number;
}

export function getRemainingTimeParts(item: StoredItem, nowMs: number): RemainingTimeParts {
  const totalSpan = Math.max(1, item.expectedEndTimestampMs - item.storageTimestampMs);
  const diff = item.expectedEndTimestampMs - nowMs;
  if (diff <= 0) {
    return {
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isExpired: true,
      progressPercent: 100,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const elapsed = Math.max(0, nowMs - item.storageTimestampMs);
  const progressPercent = Math.min(100, Math.max(0, Math.round((elapsed / totalSpan) * 100)));

  return {
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
    isExpired: false,
    progressPercent,
  };
}

export function getFreshnessStatus(item: StoredItem, nowMs: number): ItemFreshnessStatus {
  const remaining = item.expectedEndTimestampMs - nowMs;
  if (remaining <= 0) return 'completed';

  if (item.isMedicine) {
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    if (remaining <= sevenDaysMs) return 'near_end';
    return 'fresh';
  }

  const totalDuration = Math.max(1, item.expectedEndTimestampMs - item.storageTimestampMs);
  const nearThreshold = Math.min(12 * 60 * 60 * 1000, totalDuration * 0.25);
  if (remaining <= nearThreshold) return 'near_end';
  return 'fresh';
}

export function formatPad(val: number): string {
  return String(val).padStart(2, '0');
}

export function formatRemainingShort(parts: RemainingTimeParts): string {
  if (parts.isExpired) return '00d 00h 00m 00s';
  return `${parts.days}d ${formatPad(parts.hours)}h ${formatPad(parts.minutes)}m ${formatPad(parts.seconds)}s`;
}

export function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNowTimeInput(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function combineDateAndTimeMs(dateStr: string, timeStr: string): number {
  const safeTime = timeStr && timeStr.length >= 4 ? timeStr : '09:00';
  const dt = new Date(`${dateStr}T${safeTime}:00`);
  if (Number.isNaN(dt.getTime())) {
    return Date.now();
  }
  return dt.getTime();
}

export function splitDateAndTime(ms: number): { date: string; time: string } {
  const dt = new Date(ms);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}

export function formatHumanDate(dateStr: string): string {
  if (!dateStr) return '—';
  const dt = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatHumanTime(timeStr: string): string {
  if (!timeStr) return '—';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function buildAlertMessage(
  item: StoredItem,
  type: 'near_end' | 'completed' | 'medicine_near_expiry' | 'medicine_expired'
): string {
  switch (type) {
    case 'near_end':
      return `Your stored item (${item.itemName}) is approaching the end of its recommended storage period. Please check its freshness.`;
    case 'completed':
      return `The recommended storage period for ${item.itemName} has ended. Please check the item and remove it from storage if necessary.`;
    case 'medicine_near_expiry':
      return `Warning! The expiry date of your medicine (${item.itemName}) is approaching. Please check the expiry date before use.`;
    case 'medicine_expired':
      return `Urgent! Your medicine (${item.itemName}) has reached its expiry date (${formatHumanDate(item.expiryDate)}). Do not use and dispose safely.`;
  }
}
