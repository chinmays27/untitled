export type AuthProviderMode = 'firebase' | 'password';

export interface UserProfile {
  uid: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  pushEnabled: boolean;
  smsEnabled: boolean;
  authProvider: AuthProviderMode;
}

export type DurationTier = 'low' | 'medium' | 'max' | 'medicine_expiry';

export interface DurationOption {
  tier: 'low' | 'medium' | 'max';
  label: string;
  durationText: string;
  hours: number;
  note: string;
}

export interface StorageCategory {
  id: string;
  name: string;
  tagline: string;
  idealTemp: string;
  zoneName: string;
  coverImage: string;
  accentBg: string;
  accentText: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  categoryId: string;
  isMedicine: boolean;
  recommendedTemp: string;
  storageLocation: string;
  instructions: string;
  durations: DurationOption[];
  defaultUnit: string;
}

export interface StoredItem {
  id: string;
  ownerId: string;
  catalogItemId: string;
  itemName: string;
  categoryId: string;
  categoryName: string;
  quantity: string;
  storageDate: string;
  storageTime: string;
  storageTimestampMs: number;
  durationTier: DurationTier;
  durationLabel: string;
  expectedEndTimestampMs: number;
  expectedEndDate: string;
  expectedEndTime: string;
  recommendedTemp: string;
  storageLocation: string;
  isMedicine: boolean;
  manufacturingDate: string;
  expiryDate: string;
  notes: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type ItemFreshnessStatus = 'fresh' | 'near_end' | 'completed';

export interface StorageHistoryItem {
  id: string;
  ownerId: string;
  catalogItemId: string;
  itemName: string;
  categoryId: string;
  categoryName: string;
  quantity: string;
  storageDate: string;
  expectedEndDate: string;
  removedReason: 'consumed' | 'expired' | 'removed';
  removedAtMs: number;
}

export interface NotificationLog {
  id: string;
  ownerId: string;
  itemId: string;
  itemName: string;
  type: 'near_end' | 'completed' | 'medicine_near_expiry' | 'medicine_expired';
  message: string;
  channel: 'push' | 'sms' | 'in_app';
  read: boolean;
  createdAtMs: number;
}

export type AppRoute =
  | 'welcome'
  | 'categories'
  | 'items'
  | 'item-info'
  | 'storage-form'
  | 'countdown'
  | 'dashboard'
  | 'expiry-tracker'
  | 'history'
  | 'guide'
  | 'alerts'
  | 'profile';
