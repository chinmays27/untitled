import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Info,
  MapPin,
  PackageCheck,
  Search,
  Thermometer,
} from 'lucide-react';
import {
  CATALOG_ITEMS,
  getCategoryById,
  STORAGE_CATEGORIES,
} from '../data/catalog';
import type {
  CatalogItem,
  DurationTier,
  StoredItem,
} from '../types';
import {
  combineDateAndTimeMs,
  formatHumanDate,
  formatHumanTime,
  getNowTimeInput,
  getTodayDateInput,
  splitDateAndTime,
} from '../utils/countdown';
import { ItemArtwork } from './ItemArtwork';

interface CategorySelectionProps {
  onSelectCategory: (categoryId: string) => void;
  onQuickSelectItem: (item: CatalogItem) => void;
}

export const CategorySelectionView: React.FC<CategorySelectionProps> = ({
  onSelectCategory,
  onQuickSelectItem,
}) => {
  const [globalQuery, setGlobalQuery] = useState('');

  const matchingItems = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    return CATALOG_ITEMS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        getCategoryById(item.categoryId).name.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [globalQuery]);

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#1D4ED8]">
            Step 1 of 4 · Cold Storage Catalog
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
            Select Item Category
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Choose a storage category below or search directly for any food item or medicine.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="Search all items (e.g. Banana, Milk)..."
            aria-label="Search all catalog items"
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-white text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[46px]"
          />
        </div>
      </div>

      {/* Global Search Quick Results */}
      {globalQuery.trim().length > 0 && (
        <section className="bg-white rounded-3xl border border-[#BFDBFE] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0A2540]">
              Matching Items ({matchingItems.length})
            </h2>
            <button
              type="button"
              onClick={() => setGlobalQuery('')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline py-1"
            >
              Clear Search
            </button>
          </div>
          {matchingItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              No items found matching "{globalQuery}". Try browsing one of the 11 categories below.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {matchingItems.map((item) => {
                const cat = getCategoryById(item.categoryId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onQuickSelectItem(item)}
                    className="p-3.5 rounded-2xl border border-slate-200/80 hover:border-[#1D4ED8] bg-[#F8FBFF] hover:bg-[#EBF4FF] flex items-center justify-between gap-3 text-left transition-colors min-h-[68px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ItemArtwork
                        catalogItemId={item.id}
                        categoryId={item.categoryId}
                        name={item.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0A2540] truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {cat.name} · {item.recommendedTemp}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 11 Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {STORAGE_CATEGORIES.map((category) => {
          const itemCount = CATALOG_ITEMS.filter(
            (i) => i.categoryId === category.id
          ).length;
          return (
            <div
              key={category.id}
              className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="relative h-40 bg-[#EBF4FF] overflow-hidden">
                <img
                  src={category.coverImage}
                  alt={category.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A2540]/80 via-[#0A2540]/20 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-white">
                    {category.name}
                  </h2>
                  <span className="text-xs font-mono font-medium text-[#A7F3D0] whitespace-nowrap">
                    {category.idealTemp}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {category.tagline}
                  </p>
                  <p className="text-xs text-slate-500">
                    {itemCount} items · {category.zoneName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectCategory(category.id)}
                  className="w-full py-3 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors min-h-[46px]"
                >
                  <span>Explore {category.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ItemSelectionProps {
  categoryId: string;
  onBack: () => void;
  onSelectItem: (item: CatalogItem) => void;
}

export const ItemSelectionView: React.FC<ItemSelectionProps> = ({
  categoryId,
  onBack,
  onSelectItem,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const category = getCategoryById(categoryId);

  const items = useMemo(() => {
    const base = CATALOG_ITEMS.filter((i) => i.categoryId === categoryId);
    const q = searchTerm.trim().toLowerCase();
    if (!q) return base;
    return base.filter((i) => i.name.toLowerCase().includes(q));
  }, [categoryId, searchTerm]);

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Categories</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540]">
            {category.name}
          </h1>
          <p className="text-sm text-slate-600">
            Ideal zone: {category.idealTemp} · {category.zoneName}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search ${category.name.toLowerCase()}...`}
            aria-label={`Search items in ${category.name}`}
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-white text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[46px]"
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
          <p className="font-semibold text-[#0A2540]">
            No items matched "{searchTerm}" in {category.name}.
          </p>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="text-sm font-semibold text-[#1D4ED8] hover:underline py-2"
          >
            Show all {category.name}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-col justify-between gap-4 hover:border-[#93C5FD] transition-colors"
            >
              <div className="flex items-start gap-3.5">
                <ItemArtwork
                  catalogItemId={item.id}
                  categoryId={item.categoryId}
                  name={item.name}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display font-bold text-base text-[#0A2540]">
                    {item.name}
                  </h2>
                  <p className="text-xs font-mono text-[#1D4ED8] mt-0.5">
                    {item.recommendedTemp}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {item.storageLocation}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500 truncate">
                  {item.isMedicine
                    ? 'Expiry-date tracked'
                    : `${item.durations[1].durationText} standard`}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectItem(item)}
                  className="px-4 py-2.5 rounded-xl bg-[#0A2540] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors min-h-[42px] whitespace-nowrap shrink-0"
                >
                  Select
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export interface SelectedStorageConfig {
  item: CatalogItem;
  customItemName: string;
  durationTier: DurationTier;
  durationLabel: string;
  durationHours: number;
  manufacturingDate: string;
  expiryDate: string;
}

interface ItemInfoProps {
  item: CatalogItem;
  onBack: () => void;
  onProceed: (config: SelectedStorageConfig) => void;
}

export const ItemInfoView: React.FC<ItemInfoProps> = ({
  item,
  onBack,
  onProceed,
}) => {
  const category = getCategoryById(item.categoryId);
  const [selectedTier, setSelectedTier] = useState<'low' | 'medium' | 'max'>('medium');
  const [medicineName, setMedicineName] = useState(item.name);
  const [manufacturingDate, setManufacturingDate] = useState('');
  const [expiryDate, setExpiryDate] = useState(() => {
    const dt = new Date();
    dt.setMonth(dt.getMonth() + 3);
    return dt.toISOString().slice(0, 10);
  });
  const [formError, setFormError] = useState<string | null>(null);

  const selectedOption =
    item.durations.find((d) => d.tier === selectedTier) ?? item.durations[1];

  const handleContinue = () => {
    setFormError(null);
    if (item.isMedicine) {
      if (!medicineName.trim()) {
        setFormError('Please enter the medicine name.');
        return;
      }
      if (!expiryDate) {
        setFormError('Please enter the medicine expiry date.');
        return;
      }
      onProceed({
        item,
        customItemName: medicineName.trim(),
        durationTier: 'medicine_expiry',
        durationLabel: `Expires ${formatHumanDate(expiryDate)}`,
        durationHours: 0,
        manufacturingDate,
        expiryDate,
      });
      return;
    }

    onProceed({
      item,
      customItemName: item.name,
      durationTier: selectedOption.tier,
      durationLabel: `${selectedOption.label} (${selectedOption.durationText})`,
      durationHours: selectedOption.hours,
      manufacturingDate: '',
      expiryDate: '',
    });
  };

  return (
    <div className="space-y-6 page-enter max-w-4xl mx-auto">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to {category.name}</span>
      </button>

      {/* Item Header Summary Card */}
      <section className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs">
        <div className="relative h-44 sm:h-52 bg-[#EBF4FF]">
          <img
            src={category.coverImage}
            alt={item.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A2540]/90 via-[#0A2540]/35 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex items-end gap-4">
            <ItemArtwork
              catalogItemId={item.id}
              categoryId={item.categoryId}
              name={item.name}
              size="lg"
            />
            <div className="pb-1">
              <p className="text-xs font-medium text-[#A7F3D0]">
                {category.name} · Storage Guide
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {item.name}
              </h1>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F4F8FD] border border-[#DBEAFE] p-4 flex items-start gap-3">
              <Thermometer className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {item.isMedicine ? 'Recommended Storage Temperature' : 'Storage Temperature'}
                </p>
                <p className="font-mono text-base font-bold text-[#0A2540] mt-0.5">
                  {item.recommendedTemp}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F4F8FD] border border-[#DBEAFE] p-4 flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Recommended Storage Location
                </p>
                <p className="text-sm font-semibold text-[#0A2540] mt-0.5">
                  {item.storageLocation}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
            <p className="text-xs font-semibold text-[#0A2540] flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#1D4ED8]" />
              <span>Storage Instructions</span>
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              {item.instructions}
            </p>
          </div>

          {/* Medicine Specific Fields */}
          {item.isMedicine ? (
            <div className="space-y-4 pt-2">
              <h2 className="font-display text-lg font-bold text-[#0A2540]">
                Medicine Details & Expiry Tracking
              </h2>
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="med-name" className="block text-sm font-medium text-[#0A2540] mb-1.5">
                    Medicine Name
                  </label>
                  <input
                    id="med-name"
                    type="text"
                    required
                    value={medicineName}
                    onChange={(e) => setMedicineName(e.target.value)}
                    placeholder="e.g. Paracetamol 500mg"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[46px]"
                  />
                </div>
                <div>
                  <label htmlFor="med-mfg" className="block text-sm font-medium text-[#0A2540] mb-1.5">
                    Manufacturing Date (Optional)
                  </label>
                  <input
                    id="med-mfg"
                    type="date"
                    value={manufacturingDate}
                    onChange={(e) => setManufacturingDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[46px]"
                  />
                </div>
                <div>
                  <label htmlFor="med-exp" className="block text-sm font-medium text-[#0A2540] mb-1.5">
                    Expiry Date
                  </label>
                  <input
                    id="med-exp"
                    type="date"
                    required
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[46px]"
                  />
                </div>
              </div>
            </div>
          ) : (
            /* 3 Storage Duration Options for Food Items */
            <div className="space-y-3 pt-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0A2540]">
                  Select Estimated Storage Duration
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose one of the three recommended storage windows below
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {item.durations.map((opt) => {
                  const active = selectedTier === opt.tier;
                  return (
                    <button
                      key={opt.tier}
                      type="button"
                      onClick={() => setSelectedTier(opt.tier)}
                      className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 min-h-[120px] ${
                        active
                          ? 'border-[#1D4ED8] bg-[#EBF4FF] ring-2 ring-[#1D4ED8]/20'
                          : 'border-slate-200 bg-white hover:bg-[#F8FBFF]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1D4ED8]">
                          {opt.label}
                        </span>
                        {active && (
                          <span className="w-5 h-5 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-xl font-bold text-[#0A2540]">
                        {opt.durationText}
                      </p>
                      <p className="text-xs text-slate-600 leading-snug">
                        {opt.note}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reliable Storage Guidance Disclaimer */}
          <div className="rounded-2xl bg-amber-50/80 border border-amber-200/90 p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
              <strong>Storage Guidance Notice:</strong> Actual safe storage duration depends on temperature stability, initial freshness, airtight packaging, and handling hygiene. Do not treat a storage countdown as proof that an item is safe to consume—always inspect smell, color, texture, or medicine packaging before use.
            </p>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleContinue}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors min-h-[48px]"
            >
              <span>Continue to Date & Time</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

interface StorageFormProps {
  config: SelectedStorageConfig;
  onBack: () => void;
  onSaveItem: (
    draft: Omit<StoredItem, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>
  ) => Promise<void>;
}

export const StorageDateTimeFormView: React.FC<StorageFormProps> = ({
  config,
  onBack,
  onSaveItem,
}) => {
  const category = getCategoryById(config.item.categoryId);
  const [itemName, setItemName] = useState(config.customItemName);
  const [quantity, setQuantity] = useState(config.item.defaultUnit);
  const [storageDate, setStorageDate] = useState(getTodayDateInput);
  const [storageTime, setStorageTime] = useState(getNowTimeInput);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const calculated = useMemo(() => {
    const startMs = combineDateAndTimeMs(storageDate, storageTime);
    if (config.item.isMedicine && config.expiryDate) {
      const endMs = combineDateAndTimeMs(config.expiryDate, '23:59');
      const endParts = splitDateAndTime(endMs);
      return {
        startMs,
        endMs,
        endDate: endParts.date,
        endTime: endParts.time,
      };
    }
    const endMs = startMs + config.durationHours * 3600 * 1000;
    const endParts = splitDateAndTime(endMs);
    return {
      startMs,
      endMs,
      endDate: endParts.date,
      endTime: endParts.time,
    };
  }, [storageDate, storageTime, config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!itemName.trim() || !quantity.trim()) {
      setErrorMsg('Item Name and Quantity are required.');
      return;
    }
    setSaving(true);
    try {
      await onSaveItem({
        catalogItemId: config.item.id,
        itemName: itemName.trim(),
        categoryId: config.item.categoryId,
        categoryName: category.name,
        quantity: quantity.trim(),
        storageDate,
        storageTime,
        storageTimestampMs: calculated.startMs,
        durationTier: config.durationTier,
        durationLabel: config.durationLabel,
        expectedEndTimestampMs: calculated.endMs,
        expectedEndDate: calculated.endDate,
        expectedEndTime: calculated.endTime,
        recommendedTemp: config.item.recommendedTemp,
        storageLocation: config.item.storageLocation,
        isMedicine: config.item.isMedicine,
        manufacturingDate: config.manufacturingDate,
        expiryDate: config.expiryDate,
        notes: notes.trim(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 page-enter max-w-2xl mx-auto">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Storage Information</span>
      </button>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <ItemArtwork
            catalogItemId={config.item.id}
            categoryId={config.item.categoryId}
            name={itemName || config.item.name}
            size="md"
          />
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8]">
              {category.name} · {config.item.recommendedTemp}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0A2540]">
              Enter Storage Date & Time
            </h1>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="form-item-name" className="block text-sm font-medium text-[#0A2540] mb-1.5">
              Item Name
            </label>
            <input
              id="form-item-name"
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[46px]"
            />
          </div>

          <div>
            <label htmlFor="form-qty" className="block text-sm font-medium text-[#0A2540] mb-1.5">
              Quantity
            </label>
            <input
              id="form-qty"
              type="text"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="e.g. 6 pcs, 500 g, 1 L"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[46px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="form-date" className="block text-sm font-medium text-[#0A2540] mb-1.5">
              Date of Storage
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="form-date"
                type="date"
                required
                value={storageDate}
                onChange={(e) => setStorageDate(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[46px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="form-time" className="block text-sm font-medium text-[#0A2540] mb-1.5">
              Time of Storage
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="form-time"
                type="time"
                required
                value={storageTime}
                onChange={(e) => setStorageTime(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[46px]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#EBF4FF] border border-[#BFDBFE] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#1E3A8A]">
              Selected Storage Duration
            </span>
            <span className="text-sm font-bold text-[#0A2540]">
              {config.durationLabel}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#BFDBFE]">
            <div>
              <p className="text-xs text-slate-600">Expected End Date</p>
              <p className="font-mono text-base font-bold text-[#0A2540] mt-0.5">
                {formatHumanDate(calculated.endDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-600">Expected End Time</p>
              <p className="font-mono text-base font-bold text-[#0A2540] mt-0.5">
                {formatHumanTime(calculated.endTime)}
              </p>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="form-notes" className="block text-sm font-medium text-[#0A2540] mb-1.5">
            Storage Notes (Optional)
          </label>
          <input
            id="form-notes"
            type="text"
            maxLength={250}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Top crisper drawer, sealed glass container"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] min-h-[46px]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 px-6 rounded-2xl bg-[#10B981] hover:bg-[#059669] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 min-h-[50px]"
        >
          <PackageCheck className="w-5 h-5" />
          <span>{saving ? 'Saving Item...' : 'Save Item'}</span>
        </button>
      </form>
    </div>
  );
};
