import React from 'react';
import {
  Apple,
  Beef,
  Coffee,
  Croissant,
  Egg,
  Milk,
  Package,
  Pill,
  Snowflake,
  Utensils,
  Carrot,
} from 'lucide-react';
import { getCategoryById } from '../data/catalog';

interface ItemArtworkProps {
  catalogItemId?: string;
  categoryId: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  showPhoto?: boolean;
}

const ITEM_ACCENTS: Record<string, { bg: string; fg: string; ring: string }> = {
  vegetables: { bg: 'bg-emerald-50', fg: 'text-emerald-700', ring: 'border-emerald-200/80' },
  fruits: { bg: 'bg-sky-50', fg: 'text-sky-700', ring: 'border-sky-200/80' },
  medicines: { bg: 'bg-blue-50', fg: 'text-blue-700', ring: 'border-blue-200/80' },
  'boiled-food': { bg: 'bg-cyan-50', fg: 'text-cyan-800', ring: 'border-cyan-200/80' },
  'raw-food': { bg: 'bg-slate-100', fg: 'text-slate-700', ring: 'border-slate-200/90' },
  dairy: { bg: 'bg-sky-50', fg: 'text-blue-800', ring: 'border-sky-200/80' },
  'meat-fish': { bg: 'bg-indigo-50', fg: 'text-indigo-800', ring: 'border-indigo-200/80' },
  bakery: { bg: 'bg-blue-50', fg: 'text-slate-800', ring: 'border-blue-200/70' },
  beverages: { bg: 'bg-teal-50', fg: 'text-teal-700', ring: 'border-teal-200/80' },
  'frozen-food': { bg: 'bg-sky-100', fg: 'text-blue-900', ring: 'border-sky-300/80' },
  'other-food': { bg: 'bg-emerald-50', fg: 'text-teal-800', ring: 'border-emerald-200/80' },
};

function renderCustomVector(catalogItemId: string | undefined, categoryId: string, name: string) {
  const lower = (catalogItemId || name).toLowerCase();

  // Tailored SVG silhouettes for signature prompt items
  if (lower.includes('banana')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none" aria-hidden="true">
        <path d="M16 42c11 4 27-3 33-21 1-3 3-5 4-4 1 1-1 9-5 17-7 13-22 19-34 14-3-1-2-5 2-6Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.2" />
        <path d="M49 17l3-4" stroke="#713F12" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (lower.includes('apple')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none" aria-hidden="true">
        <path d="M32 19c-8-4-17 2-17 13 0 11 7 21 13 21 2 0 3-1 4-1s2 1 4 1c6 0 13-10 13-21 0-11-9-17-17-13Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="2" />
        <path d="M32 18c0-5 2-9 6-11" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M33 13c5-4 11-2 12 2-5 2-9 1-12-2Z" fill="#22C55E" />
      </svg>
    );
  }
  if (lower.includes('tomato')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none" aria-hidden="true">
        <circle cx="32" cy="35" r="17" fill="#EF4444" stroke="#B91C1C" strokeWidth="2" />
        <path d="M24 20l8 3 8-3-4-5-4 3-4-3-4 5Z" fill="#16A34A" />
      </svg>
    );
  }
  if (lower.includes('carrot')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none" aria-hidden="true">
        <path d="M20 48L39 20c3 0 7 4 7 7L20 48Z" fill="#F97316" stroke="#C2410C" strokeWidth="2" strokeLinejoin="round" />
        <path d="M41 19l5-7M44 21l8-3M39 17l1-7" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (lower.includes('milk')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none" aria-hidden="true">
        <path d="M25 13h14l2 8v29a3 3 0 0 1-3 3H26a3 3 0 0 1-3-3V21l2-8Z" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2.2" />
        <rect x="24" y="10" width="16" height="4" rx="1.5" fill="#1D4ED8" />
        <rect x="25" y="29" width="14" height="10" fill="#DBEAFE" />
      </svg>
    );
  }
  if (lower.includes('tablet') || lower.includes('capsule') || categoryId === 'medicines') {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none" aria-hidden="true">
        <rect x="15" y="14" width="34" height="36" rx="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2.2" />
        <circle cx="25" cy="25" r="4" fill="#3B82F6" />
        <circle cx="39" cy="25" r="4" fill="#3B82F6" />
        <circle cx="25" cy="39" r="4" fill="#10B981" />
        <circle cx="39" cy="39" r="4" fill="#10B981" />
      </svg>
    );
  }

  switch (categoryId) {
    case 'vegetables':
      return <Carrot className="w-6 h-6" />;
    case 'fruits':
      return <Apple className="w-6 h-6" />;
    case 'medicines':
      return <Pill className="w-6 h-6" />;
    case 'boiled-food':
      return <Utensils className="w-6 h-6" />;
    case 'raw-food':
      return <Egg className="w-6 h-6" />;
    case 'dairy':
      return <Milk className="w-6 h-6" />;
    case 'meat-fish':
      return <Beef className="w-6 h-6" />;
    case 'bakery':
      return <Croissant className="w-6 h-6" />;
    case 'beverages':
      return <Coffee className="w-6 h-6" />;
    case 'frozen-food':
      return <Snowflake className="w-6 h-6" />;
    default:
      return <Package className="w-6 h-6" />;
  }
}

export const ItemArtwork: React.FC<ItemArtworkProps> = ({
  catalogItemId,
  categoryId,
  name,
  size = 'md',
  showPhoto = false,
}) => {
  const category = getCategoryById(categoryId);
  const palette = ITEM_ACCENTS[categoryId] ?? ITEM_ACCENTS['other-food'];

  const sizeClass =
    size === 'sm'
      ? 'w-12 h-12 rounded-xl'
      : size === 'lg'
        ? 'w-20 h-20 rounded-2xl'
        : 'w-14 h-14 rounded-2xl';

  if (showPhoto) {
    return (
      <div className={`relative overflow-hidden border ${palette.ring} ${sizeClass} shrink-0 bg-[#EBF4FF]`}>
        <img
          src={category.coverImage}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A2540]/60 via-[#0A2540]/15 to-transparent flex items-end justify-center pb-1">
          <span className="text-[10px] font-semibold text-white tracking-tight truncate px-1">
            {name}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${palette.bg} ${palette.fg} border ${palette.ring} flex items-center justify-center shrink-0 shadow-xs`}
      aria-label={name}
    >
      {renderCustomVector(catalogItemId, categoryId, name)}
    </div>
  );
};
