import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  History,
  LogOut,
  Mail,
  MessageSquare,
  PackageMinus,
  Phone,
  Plus,
  Search,
  Snowflake,
  ThermometerSnowflake,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  getCatalogItemById,
  STORAGE_CATEGORIES,
  STORAGE_TIPS,
  TEMPERATURE_ZONES,
} from '../data/catalog';
import type {
  ItemFreshnessStatus,
  NotificationLog,
  StorageHistoryItem,
  StoredItem,
  UserProfile,
} from '../types';
import {
  combineDateAndTimeMs,
  formatHumanDate,
  formatHumanTime,
  formatRemainingShort,
  getFreshnessStatus,
  getRemainingTimeParts,
  splitDateAndTime,
} from '../utils/countdown';
import { ItemArtwork } from './ItemArtwork';

// ==========================================
// 1. MY STORED ITEMS DASHBOARD
// ==========================================
interface DashboardViewProps {
  items: StoredItem[];
  totalCount?: number;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => Promise<void>;
  nowMs: number;
  onAddNew: () => void;
  onViewDetails: (item: StoredItem) => void;
  onEditSave: (updated: StoredItem) => Promise<void>;
  onDelete: (item: StoredItem) => Promise<void>;
  onMarkRemoved: (item: StoredItem, reason: 'consumed' | 'expired' | 'removed') => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  items,
  totalCount,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  nowMs,
  onAddNew,
  onViewDetails,
  onEditSave,
  onDelete,
  onMarkRemoved,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ItemFreshnessStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [editingItem, setEditingItem] = useState<StoredItem | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false;
      const st = getFreshnessStatus(item, nowMs);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (
        q &&
        !item.itemName.toLowerCase().includes(q) &&
        !item.categoryName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, categoryFilter, statusFilter, searchTerm, nowMs]);

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#1D4ED8]">
            Active Cold Storage Inventory
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
            MY STORED ITEMS
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor freshness, inspect countdowns, edit storage windows, or remove items.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors min-h-[46px] shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Item</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search saved items by name or category..."
            aria-label="Search stored items"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[44px]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-[#EBF4FF] rounded-xl">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'fresh', label: 'Fresh' },
                { id: 'near_end', label: 'Near End' },
                { id: 'completed', label: 'Completed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[36px] whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#0A2540] shadow-xs'
                    : 'text-[#1E3A8A]/75 hover:text-[#0A2540]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-xs font-semibold text-[#0A2540] min-h-[44px]"
          >
            <option value="all">All Categories</option>
            {STORAGE_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stored Item Cards */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-[#BFDBFE] p-10 text-center space-y-3">
          <Snowflake className="w-10 h-10 text-[#1D4ED8] mx-auto" />
          <h2 className="font-display text-lg font-bold text-[#0A2540]">
            {items.length === 0 ? 'No items in cold storage yet' : 'No matching stored items'}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {items.length === 0
              ? 'Select a category like Fruits, Vegetables, Dairy, or Medicines to begin tracking.'
              : 'Try adjusting your search query, status filter, or category selection.'}
          </p>
          {items.length === 0 && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Item</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const parts = getRemainingTimeParts(item, nowMs);
            const status = getFreshnessStatus(item, nowMs);

            return (
              <article
                key={item.id}
                className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Top Row: Artwork + Title + Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <ItemArtwork
                        catalogItemId={item.catalogItemId}
                        categoryId={item.categoryId}
                        name={item.itemName}
                        size="md"
                        showPhoto
                      />
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 truncate">
                          {item.categoryName} · {item.quantity}
                        </p>
                        <h2 className="font-display text-lg font-bold text-[#0A2540] truncate">
                          {item.itemName}
                        </h2>
                        <p className="text-xs font-mono text-[#1D4ED8] mt-0.5">
                          {item.recommendedTemp}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${
                        status === 'fresh'
                          ? 'text-emerald-700'
                          : status === 'near_end'
                            ? 'text-amber-700'
                            : 'text-rose-700'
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

                  {/* Live Remaining Time Strip */}
                  <div className="rounded-2xl bg-[#F4F8FD] border border-[#DBEAFE] p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        Remaining Time
                      </p>
                      <p className="font-mono text-base font-bold text-[#0A2540] tabular-nums mt-0.5">
                        {formatRemainingShort(parts)}
                      </p>
                    </div>
                    <div className="text-right text-xs text-slate-600">
                      <p>Stored {formatHumanDate(item.storageDate)}</p>
                      <p className="font-medium text-[#0A2540]">
                        Ends {formatHumanDate(item.expectedEndDate)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4 Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onViewDetails(item)}
                    className="px-3 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors min-h-[42px]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Details</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingItem(item)}
                    className="px-3 py-2.5 rounded-xl bg-[#EBF4FF] hover:bg-[#DBEAFE] text-[#0A2540] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors min-h-[42px]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Item</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void onMarkRemoved(
                        item,
                        status === 'completed' ? 'expired' : 'removed'
                      )
                    }
                    className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0A2540] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors min-h-[42px]"
                  >
                    <PackageMinus className="w-3.5 h-3.5" />
                    <span>Mark Removed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDelete(item)}
                    className="px-3 py-2.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors min-h-[42px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Item</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {hasMore && onLoadMore && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <p className="text-xs text-slate-500 tabular-nums">
            Showing {items.length} of {totalCount ?? items.length} stored items
          </p>
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void onLoadMore()}
            className="px-6 py-3 rounded-2xl bg-white border border-slate-200 hover:bg-[#EBF4FF] text-sm font-semibold text-[#0A2540] transition-colors disabled:opacity-60 min-h-[44px]"
          >
            {loadingMore ? 'Loading more items...' : 'Load More Items'}
          </button>
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <EditStoredItemModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSave={async (updated) => {
            await onEditSave(updated);
            setEditingItem(null);
          }}
        />
      )}
    </div>
  );
};

interface EditModalProps {
  item: StoredItem;
  onClose: () => void;
  onSave: (updated: StoredItem) => Promise<void>;
}

const EditStoredItemModal: React.FC<EditModalProps> = ({ item, onClose, onSave }) => {
  const catalog = getCatalogItemById(item.catalogItemId);
  const [itemName, setItemName] = useState(item.itemName);
  const [quantity, setQuantity] = useState(item.quantity);
  const [storageDate, setStorageDate] = useState(item.storageDate);
  const [storageTime, setStorageTime] = useState(item.storageTime);
  const [durationTier, setDurationTier] = useState(item.durationTier);
  const [expiryDate, setExpiryDate] = useState(item.expiryDate);
  const [notes, setNotes] = useState(item.notes);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const startMs = combineDateAndTimeMs(storageDate, storageTime);
      let endMs = item.expectedEndTimestampMs;
      let durationLabel = item.durationLabel;

      if (item.isMedicine && expiryDate) {
        endMs = combineDateAndTimeMs(expiryDate, '23:59');
        durationLabel = `Expires ${formatHumanDate(expiryDate)}`;
      } else if (catalog) {
        const opt =
          catalog.durations.find((d) => d.tier === durationTier) ?? catalog.durations[1];
        endMs = startMs + opt.hours * 3600 * 1000;
        durationLabel = `${opt.label} (${opt.durationText})`;
      }
      const endParts = splitDateAndTime(endMs);

      await onSave({
        ...item,
        itemName: itemName.trim() || item.itemName,
        quantity: quantity.trim() || item.quantity,
        storageDate,
        storageTime,
        storageTimestampMs: startMs,
        durationTier,
        durationLabel,
        expectedEndTimestampMs: endMs,
        expectedEndDate: endParts.date,
        expectedEndTime: endParts.time,
        expiryDate: item.isMedicine ? expiryDate : '',
        notes: notes.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A2540]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#0A2540]">
            Edit Stored Item
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#0A2540] mb-1">
                Item Name
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0A2540] mb-1">
                Quantity
              </label>
              <input
                type="text"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#0A2540] mb-1">
                Date of Storage
              </label>
              <input
                type="date"
                required
                value={storageDate}
                onChange={(e) => setStorageDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0A2540] mb-1">
                Time of Storage
              </label>
              <input
                type="time"
                required
                value={storageTime}
                onChange={(e) => setStorageTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[44px]"
              />
            </div>
          </div>

          {item.isMedicine ? (
            <div>
              <label className="block text-xs font-semibold text-[#0A2540] mb-1">
                Medicine Expiry Date
              </label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[44px]"
              />
            </div>
          ) : (
            catalog && (
              <div>
                <label className="block text-xs font-semibold text-[#0A2540] mb-1">
                  Storage Duration Option
                </label>
                <select
                  value={durationTier}
                  onChange={(e) =>
                    setDurationTier(e.target.value as 'low' | 'medium' | 'max')
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[44px]"
                >
                  {catalog.durations.map((d) => (
                    <option key={d.tier} value={d.tier}>
                      {d.label} ({d.durationText})
                    </option>
                  ))}
                </select>
              </div>
            )
          )}

          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[44px]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-[#0A2540] min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold min-h-[44px]"
            >
              {saving ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 2. EXPIRY DATE TRACKER
// ==========================================
export const ExpiryTrackerView: React.FC<{
  items: StoredItem[];
  nowMs: number;
  onViewDetails: (item: StoredItem) => void;
}> = ({ items, nowMs, onViewDetails }) => {
  const sorted = useMemo(
    () => [...items].sort((a, b) => a.expectedEndTimestampMs - b.expectedEndTimestampMs),
    [items]
  );

  return (
    <div className="space-y-6 page-enter">
      <div>
        <p className="text-xs font-semibold text-[#1D4ED8]">
          Chronological Freshness & Medicine Watch
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
          Expiry Date Tracker
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Items ordered from earliest expected end date to longest remaining duration.
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-600">
          No active items to track. Add food items or medicines to monitor expiry timelines.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden">
          {sorted.map((item) => {
            const parts = getRemainingTimeParts(item, nowMs);
            const status = getFreshnessStatus(item, nowMs);
            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FBFF] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <ItemArtwork
                    catalogItemId={item.catalogItemId}
                    categoryId={item.categoryId}
                    name={item.itemName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-base text-[#0A2540] truncate">
                      {item.itemName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.categoryName} · {item.quantity} · Ends{' '}
                      {formatHumanDate(item.expectedEndDate)} at{' '}
                      {formatHumanTime(item.expectedEndTime)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-sm font-bold text-[#0A2540] tabular-nums">
                      {formatRemainingShort(parts)}
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        status === 'fresh'
                          ? 'text-emerald-700'
                          : status === 'near_end'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }`}
                    >
                      {item.isMedicine
                        ? status === 'completed'
                          ? 'Medicine Expired'
                          : status === 'near_end'
                            ? 'Expiry Approaching'
                            : 'Valid'
                        : status === 'fresh'
                          ? 'Fresh'
                          : status === 'near_end'
                            ? 'Near End'
                            : 'Period Completed'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewDetails(item)}
                    className="px-4 py-2 rounded-xl bg-[#EBF4FF] hover:bg-[#DBEAFE] text-[#0A2540] text-xs font-semibold min-h-[40px] whitespace-nowrap"
                  >
                    Open Timer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ==========================================
// 3. STORAGE HISTORY
// ==========================================
export const HistoryView: React.FC<{
  history: StorageHistoryItem[];
  loading?: boolean;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => Promise<void>;
  onDeleteHistory: (id: string) => Promise<void>;
}> = ({
  history,
  loading = false,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onDeleteHistory,
}) => {
  return (
    <div className="space-y-6 page-enter">
      <div>
        <p className="text-xs font-semibold text-[#1D4ED8]">Past Records</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
          Storage History
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Log of items consumed, expired, or removed from cold storage.
        </p>
      </div>

      {loading && history.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-600">
          Loading storage history...
        </div>
      ) : history.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
          <History className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600">
            No storage history recorded yet. Items marked as removed will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 divide-y divide-slate-100">
          {history.map((entry) => (
            <div
              key={entry.id}
              className="p-4 sm:p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <ItemArtwork
                  catalogItemId={entry.catalogItemId}
                  categoryId={entry.categoryId}
                  name={entry.itemName}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#0A2540] truncate">
                    {entry.itemName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {entry.categoryName} · {entry.quantity} · Stored {formatHumanDate(entry.storageDate)} ·{' '}
                    {entry.removedReason === 'consumed'
                      ? 'Consumed'
                      : entry.removedReason === 'expired'
                        ? 'Expired'
                        : 'Removed'}{' '}
                    on {new Date(entry.removedAtMs).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void onDeleteHistory(entry.id)}
                aria-label={`Delete ${entry.itemName} from history`}
                className="w-10 h-10 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-500 hover:text-rose-700 flex items-center justify-center shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {hasMore && onLoadMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void onLoadMore()}
            className="px-6 py-3 rounded-2xl bg-white border border-slate-200 hover:bg-[#EBF4FF] text-sm font-semibold text-[#0A2540] transition-colors disabled:opacity-60 min-h-[44px]"
          >
            {loadingMore ? 'Loading more...' : 'Load More History'}
          </button>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 4. TEMPERATURE & STORAGE TIPS GUIDE
// ==========================================
export const GuideView: React.FC = () => {
  return (
    <div className="space-y-8 page-enter">
      <div>
        <p className="text-xs font-semibold text-[#1D4ED8]">
          Preservation Reference
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
          Temperature Zones & Storage Tips
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Proper shelf placement and temperature control extend freshness and safeguard medicines.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0A2540] flex items-center gap-2">
          <ThermometerSnowflake className="w-5 h-5 text-[#1D4ED8]" />
          <span>Recommended Temperature Zones</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEMPERATURE_ZONES.map((z) => (
            <div
              key={z.zone}
              className="bg-white rounded-3xl border border-slate-200/90 p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-[#0A2540]">
                  {z.zone}
                </h3>
                <span className="font-mono text-xs font-bold text-[#1D4ED8] whitespace-nowrap">
                  {z.range}
                </span>
              </div>
              <p className="text-xs font-medium text-emerald-800">{z.items}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{z.guidance}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0A2540]">
          Practical Storage Tips
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {STORAGE_TIPS.map((tip) => (
            <div
              key={tip.title}
              className="bg-white rounded-3xl border border-slate-200/90 p-5 space-y-1.5"
            >
              <p className="text-xs font-semibold text-[#1D4ED8]">{tip.category}</p>
              <h3 className="font-display font-bold text-base text-[#0A2540]">
                {tip.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{tip.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

// ==========================================
// 5. NOTIFICATIONS & ALERTS CENTER
// ==========================================
interface AlertsViewProps {
  user: UserProfile;
  notifications: NotificationLog[];
  unreadCount?: number;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => Promise<void>;
  pushPermission: string;
  onRequestPushPermission: () => Promise<void>;
  onSendTestAlert: () => Promise<void>;
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead?: () => Promise<void>;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  user,
  notifications,
  unreadCount = 0,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  pushPermission,
  onRequestPushPermission,
  onSendTestAlert,
  onMarkRead,
  onMarkAllRead,
}) => {
  return (
    <div className="space-y-6 page-enter max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#1D4ED8]">
            Push & SMS Alert Dispatch
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
            Notifications & Alerts
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Automatic reminders fire when food approaches end-of-storage or medicines near expiry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {unreadCount > 0 && onMarkAllRead && (
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#0A2540] text-xs font-semibold inline-flex items-center gap-2 min-h-[42px]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
              <span>Mark All Read</span>
            </button>
          )}
          {pushPermission !== 'granted' && (
            <button
              type="button"
              onClick={() => void onRequestPushPermission()}
              className="px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-2 min-h-[42px]"
            >
              <BellRing className="w-4 h-4" />
              <span>Enable Push Alerts</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onSendTestAlert()}
            className="px-4 py-2.5 rounded-xl bg-[#EBF4FF] hover:bg-[#DBEAFE] text-[#0A2540] text-xs font-semibold inline-flex items-center gap-2 min-h-[42px]"
          >
            <MessageSquare className="w-4 h-4 text-[#1D4ED8]" />
            <span>Test Push & SMS</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <Bell className="w-5 h-5 text-[#1D4ED8] shrink-0" />
          <div>
            <p className="text-xs text-slate-500">Mobile Push Status</p>
            <p className="text-sm font-bold text-[#0A2540]">
              {pushPermission === 'granted'
                ? 'Active (Browser Push Enabled)'
                : pushPermission === 'denied'
                  ? 'Blocked in Browser Settings'
                  : 'In-App Alerts Active (Click Enable for Push)'}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <Phone className="w-5 h-5 text-[#10B981] shrink-0" />
          <div>
            <p className="text-xs text-slate-500">SMS Target Number</p>
            <p className="text-sm font-bold text-[#0A2540]">
              {user.mobileNumber ? user.mobileNumber : 'Add mobile number in Profile'}
            </p>
          </div>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-600">
          No alerts triggered yet. You will be notified automatically before stored items or medicines reach expiry.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.read ? 'opacity-75' : 'bg-[#F8FBFF]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={
                      n.type.includes('expired') || n.type === 'completed'
                        ? 'text-rose-700'
                        : 'text-amber-700'
                    }
                  >
                    {n.type === 'near_end'
                      ? 'Reminder 1 · Approaching End'
                      : n.type === 'completed'
                        ? 'Reminder 2 · Period Ended'
                        : n.type === 'medicine_near_expiry'
                          ? 'Medicine Expiry Warning'
                          : 'Medicine Expired'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500">
                    {new Date(n.createdAtMs).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-[#0A2540] font-medium">{n.message}</p>
              </div>

              {!n.read && (
                <button
                  type="button"
                  onClick={() => void onMarkRead(n.id)}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0A2540] shrink-0 min-h-[38px]"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {hasMore && onLoadMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void onLoadMore()}
            className="px-6 py-3 rounded-2xl bg-white border border-slate-200 hover:bg-[#EBF4FF] text-sm font-semibold text-[#0A2540] transition-colors disabled:opacity-60 min-h-[44px]"
          >
            {loadingMore ? 'Loading more...' : 'Load More Alerts'}
          </button>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 6. USER PROFILE & LOGOUT
// ==========================================
interface ProfileViewProps {
  user: UserProfile;
  onSaveProfile: (updated: UserProfile) => Promise<void>;
  onLogout: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  onSaveProfile,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [mobileNumber, setMobileNumber] = useState(user.mobileNumber);
  const [pushEnabled, setPushEnabled] = useState(user.pushEnabled);
  const [smsEnabled, setSmsEnabled] = useState(user.smsEnabled);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    try {
      await onSaveProfile({
        ...user,
        fullName: fullName.trim() || user.fullName,
        mobileNumber: mobileNumber.trim(),
        pushEnabled,
        smsEnabled,
      });
      setSavedNotice('Profile and notification preferences saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 page-enter max-w-2xl mx-auto">
      <div>
        <p className="text-xs font-semibold text-[#1D4ED8]">Account & Preferences</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
          User Profile
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 space-y-5 shadow-xs"
      >
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <div className="w-14 h-14 rounded-2xl bg-[#EBF4FF] text-[#1D4ED8] flex items-center justify-center font-display font-bold text-xl">
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-display font-bold text-lg text-[#0A2540]">
              {user.fullName}
            </p>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>{user.email}</span>
            </p>
          </div>
        </div>

        {savedNotice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900">
            {savedNotice}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-[#0A2540] mb-1.5">
            Full Name
          </label>
          <div className="relative">
            <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[46px]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#0A2540] mb-1.5">
            Mobile Number (for SMS Alerts)
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm min-h-[46px]"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F4F8FD] border border-[#DBEAFE] cursor-pointer min-h-[54px]">
            <span className="text-sm font-medium text-[#0A2540]">
              Enable Push Notifications
            </span>
            <input
              type="checkbox"
              checked={pushEnabled}
              onChange={(e) => setPushEnabled(e.target.checked)}
              className="w-5 h-5 accent-[#1D4ED8]"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F4F8FD] border border-[#DBEAFE] cursor-pointer min-h-[54px]">
            <span className="text-sm font-medium text-[#0A2540]">
              Enable Mobile SMS Expiry Alerts
            </span>
            <input
              type="checkbox"
              checked={smsEnabled}
              onChange={(e) => setSmsEnabled(e.target.checked)}
              className="w-5 h-5 accent-[#1D4ED8]"
            />
          </label>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-sm font-semibold min-h-[46px]"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold min-h-[46px]"
          >
            <Clock className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
