import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  NotificationLog,
  StorageHistoryItem,
  StoredItem,
  UserProfile,
} from '../types';

export type FirestoreCursor = QueryDocumentSnapshot<DocumentData> | null;

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: FirestoreCursor;
  hasMore: boolean;
}

function makeClientId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`.slice(0, 80);
}

function isMissingIndexError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes('failed-precondition') || msg.includes('requires an index');
}

const inFlightProfiles = new Map<string, Promise<UserProfile>>();

// --- Firebase Firestore User Profile ---
export async function ensureFirebaseUserProfile(
  uid: string,
  email: string,
  displayName: string
): Promise<UserProfile> {
  const existingPromise = inFlightProfiles.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async (): Promise<UserProfile> => {
    const path = `users/${uid}`;
    const ref = doc(db, 'users', uid);

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (snap.exists()) {
      const data = snap.data();
      return {
        uid,
        fullName: String(data.fullName || displayName || 'Cold Storage User'),
        mobileNumber: String(data.mobileNumber || ''),
        email: String(data.email || email),
        pushEnabled: Boolean(data.pushEnabled ?? true),
        smsEnabled: Boolean(data.smsEnabled ?? true),
        authProvider: 'firebase',
      };
    }

    const safeEmail = (email || `${uid}@firebase.local`).slice(0, 160);
    const safeName = (displayName || safeEmail.split('@')[0] || 'Cold Storage User').slice(0, 100);
    const profilePayload = {
      uid,
      fullName: safeName,
      mobileNumber: '',
      email: safeEmail,
      pushEnabled: true,
      smsEnabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, profilePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return {
      uid,
      fullName: profilePayload.fullName,
      mobileNumber: '',
      email: profilePayload.email,
      pushEnabled: true,
      smsEnabled: true,
      authProvider: 'firebase',
    };
  })();

  inFlightProfiles.set(uid, run);
  try {
    return await run;
  } finally {
    inFlightProfiles.delete(uid);
  }
}

export async function saveUserProfile(
  profile: UserProfile,
  sessionToken: string | null
): Promise<UserProfile> {
  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}`;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        fullName: profile.fullName.trim().slice(0, 100),
        mobileNumber: profile.mobileNumber.trim().slice(0, 24),
        pushEnabled: profile.pushEnabled,
        smsEnabled: profile.smsEnabled,
        updatedAt: serverTimestamp(),
      });
      return profile;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const res = await fetch('/api/profile', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken ?? ''}`,
    },
    body: JSON.stringify({
      fullName: profile.fullName,
      mobileNumber: profile.mobileNumber,
      pushEnabled: profile.pushEnabled,
      smsEnabled: profile.smsEnabled,
    }),
  });
  const data = (await res.json()) as { user?: UserProfile; error?: string };
  if (!res.ok || !data.user) {
    throw new Error(data.error || 'Failed to save profile');
  }
  return data.user;
}

// --- Stored Items (Paginated + Server-Aggregated Count) ---
export async function fetchStoredItemsCount(
  profile: UserProfile,
  sessionToken: string | null
): Promise<number> {
  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/storedItems`;
    try {
      const q = query(
        collection(db, 'users', profile.uid, 'storedItems'),
        where('ownerId', '==', profile.uid)
      );
      const countSnap = await getCountFromServer(q);
      return countSnap.data().count;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  const res = await fetch('/api/items', {
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
  if (!res.ok) return 0;
  const data = (await res.json()) as { items?: StoredItem[] };
  return (data.items ?? []).length;
}

export async function fetchStoredItemsPage(
  profile: UserProfile,
  sessionToken: string | null,
  options: { pageSize?: number; cursor?: FirestoreCursor; categoryId?: string } = {}
): Promise<PaginatedResult<StoredItem>> {
  const pageSize = options.pageSize ?? 25;

  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/storedItems`;
    const colRef = collection(db, 'users', profile.uid, 'storedItems');
    const baseConstraints = [where('ownerId', '==', profile.uid)];
    if (options.categoryId && options.categoryId !== 'all') {
      baseConstraints.push(where('categoryId', '==', options.categoryId));
    }

    try {
      const q = options.cursor
        ? query(
            colRef,
            ...baseConstraints,
            orderBy('expectedEndTimestampMs', 'asc'),
            orderBy(documentId(), 'asc'),
            startAfter(options.cursor),
            limit(pageSize + 1)
          )
        : query(
            colRef,
            ...baseConstraints,
            orderBy('expectedEndTimestampMs', 'asc'),
            orderBy(documentId(), 'asc'),
            limit(pageSize + 1)
          );
      const snap = await getDocs(q);
      const hasMore = snap.docs.length > pageSize;
      const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
      return {
        items: docs.map((d) => d.data() as StoredItem),
        nextCursor: docs.length > 0 ? docs[docs.length - 1] : null,
        hasMore,
      };
    } catch (error) {
      if (isMissingIndexError(error) && !options.cursor) {
        try {
          const fallbackSnap = await getDocs(query(colRef, ...baseConstraints, limit(pageSize)));
          return {
            items: fallbackSnap.docs
              .map((d) => d.data() as StoredItem)
              .sort((a, b) => a.expectedEndTimestampMs - b.expectedEndTimestampMs),
            nextCursor: null,
            hasMore: false,
          };
        } catch (fallbackErr) {
          handleFirestoreError(fallbackErr, OperationType.LIST, path);
        }
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  const res = await fetch('/api/items', {
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
  const data = (await res.json()) as { items?: StoredItem[]; error?: string };
  if (!res.ok) throw new Error(data.error || 'Failed to load stored items');
  let list = (data.items ?? []).sort((a, b) => a.expectedEndTimestampMs - b.expectedEndTimestampMs);
  if (options.categoryId && options.categoryId !== 'all') {
    list = list.filter((it) => it.categoryId === options.categoryId);
  }
  return { items: list, nextCursor: null, hasMore: false };
}

export async function createStoredItem(
  profile: UserProfile,
  sessionToken: string | null,
  draft: Omit<StoredItem, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>
): Promise<StoredItem> {
  const id = makeClientId('itm');
  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/storedItems/${id}`;
    try {
      const payload = {
        ...draft,
        id,
        ownerId: profile.uid,
        itemName: draft.itemName.trim().slice(0, 120),
        quantity: draft.quantity.trim().slice(0, 60),
        notes: (draft.notes || '').trim().slice(0, 300),
        manufacturingDate: draft.manufacturingDate || '',
        expiryDate: draft.expiryDate || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', profile.uid, 'storedItems', id), payload);
      return {
        ...draft,
        id,
        ownerId: profile.uid,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const res = await fetch('/api/items', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken ?? ''}`,
    },
    body: JSON.stringify({ ...draft, id }),
  });
  const data = (await res.json()) as { item?: StoredItem; error?: string };
  if (!res.ok || !data.item) throw new Error(data.error || 'Failed to save item');
  return data.item;
}

export async function updateStoredItemRecord(
  profile: UserProfile,
  sessionToken: string | null,
  item: StoredItem
): Promise<StoredItem> {
  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/storedItems/${item.id}`;
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'storedItems', item.id), {
        itemName: item.itemName.trim().slice(0, 120),
        quantity: item.quantity.trim().slice(0, 60),
        storageDate: item.storageDate,
        storageTime: item.storageTime,
        storageTimestampMs: item.storageTimestampMs,
        durationTier: item.durationTier,
        durationLabel: item.durationLabel.slice(0, 80),
        expectedEndTimestampMs: item.expectedEndTimestampMs,
        expectedEndDate: item.expectedEndDate,
        expectedEndTime: item.expectedEndTime,
        manufacturingDate: item.manufacturingDate || '',
        expiryDate: item.expiryDate || '',
        notes: (item.notes || '').slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      return { ...item, updatedAtMs: Date.now() };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const res = await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken ?? ''}`,
    },
    body: JSON.stringify(item),
  });
  const data = (await res.json()) as { item?: StoredItem; error?: string };
  if (!res.ok || !data.item) throw new Error(data.error || 'Failed to update item');
  return data.item;
}

export async function deleteStoredItemRecord(
  profile: UserProfile,
  sessionToken: string | null,
  itemId: string
): Promise<void> {
  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/storedItems/${itemId}`;
    try {
      await deleteDoc(doc(db, 'users', profile.uid, 'storedItems', itemId));
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const res = await fetch(`/api/items/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
  if (!res.ok) throw new Error('Failed to delete item');
}

// --- Atomic Batch Move: Stored Item -> History ---
export async function moveStoredItemToHistory(
  profile: UserProfile,
  sessionToken: string | null,
  item: StoredItem,
  removedReason: 'consumed' | 'expired' | 'removed'
): Promise<StorageHistoryItem> {
  const historyId = makeClientId('hst');
  const entry: StorageHistoryItem = {
    id: historyId,
    ownerId: profile.uid,
    catalogItemId: item.catalogItemId,
    itemName: item.itemName,
    categoryId: item.categoryId,
    categoryName: item.categoryName,
    quantity: item.quantity,
    storageDate: item.storageDate,
    expectedEndDate: item.expectedEndDate,
    removedReason,
    removedAtMs: Date.now(),
  };

  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/history/${historyId}`;
    try {
      const batch = writeBatch(db);
      const historyRef = doc(db, 'users', profile.uid, 'history', historyId);
      const storedRef = doc(db, 'users', profile.uid, 'storedItems', item.id);
      batch.set(historyRef, {
        ...entry,
        createdAt: serverTimestamp(),
      });
      batch.delete(storedRef);
      await batch.commit();
      return entry;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  const res = await fetch('/api/history', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken ?? ''}`,
    },
    body: JSON.stringify(entry),
  });
  const data = (await res.json()) as { entry?: StorageHistoryItem; error?: string };
  if (!res.ok || !data.entry) throw new Error(data.error || 'Failed to record history');

  const delRes = await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
  if (!delRes.ok) throw new Error('Failed to remove item from active storage');
  return data.entry;
}

// --- Storage History (Lazy + Paginated) ---
export async function fetchHistoryPage(
  profile: UserProfile,
  sessionToken: string | null,
  options: { pageSize?: number; cursor?: FirestoreCursor } = {}
): Promise<PaginatedResult<StorageHistoryItem>> {
  const pageSize = options.pageSize ?? 20;

  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/history`;
    const colRef = collection(db, 'users', profile.uid, 'history');
    try {
      const q = options.cursor
        ? query(
            colRef,
            where('ownerId', '==', profile.uid),
            orderBy('removedAtMs', 'desc'),
            orderBy(documentId(), 'desc'),
            startAfter(options.cursor),
            limit(pageSize + 1)
          )
        : query(
            colRef,
            where('ownerId', '==', profile.uid),
            orderBy('removedAtMs', 'desc'),
            orderBy(documentId(), 'desc'),
            limit(pageSize + 1)
          );
      const snap = await getDocs(q);
      const hasMore = snap.docs.length > pageSize;
      const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
      return {
        items: docs.map((d) => d.data() as StorageHistoryItem),
        nextCursor: docs.length > 0 ? docs[docs.length - 1] : null,
        hasMore,
      };
    } catch (error) {
      if (isMissingIndexError(error) && !options.cursor) {
        try {
          const fallbackSnap = await getDocs(
            query(colRef, where('ownerId', '==', profile.uid), limit(pageSize))
          );
          return {
            items: fallbackSnap.docs
              .map((d) => d.data() as StorageHistoryItem)
              .sort((a, b) => b.removedAtMs - a.removedAtMs),
            nextCursor: null,
            hasMore: false,
          };
        } catch (fallbackErr) {
          handleFirestoreError(fallbackErr, OperationType.LIST, path);
        }
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  const res = await fetch('/api/history', {
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
  const data = (await res.json()) as { history?: StorageHistoryItem[]; error?: string };
  if (!res.ok) throw new Error(data.error || 'Failed to load history');
  return { items: data.history ?? [], nextCursor: null, hasMore: false };
}

export async function deleteHistoryRecord(
  profile: UserProfile,
  sessionToken: string | null,
  historyId: string
): Promise<void> {
  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/history/${historyId}`;
    try {
      await deleteDoc(doc(db, 'users', profile.uid, 'history', historyId));
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
  await fetch(`/api/history/${encodeURIComponent(historyId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
}

// --- Notifications (Paginated + Server Unread Count + Batched Mark-All-Read) ---
export async function fetchUnreadNotificationCount(
  profile: UserProfile,
  sessionToken: string | null
): Promise<number> {
  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/notifications`;
    try {
      const q = query(
        collection(db, 'users', profile.uid, 'notifications'),
        where('ownerId', '==', profile.uid),
        where('read', '==', false)
      );
      const countSnap = await getCountFromServer(q);
      return countSnap.data().count;
    } catch (error) {
      if (isMissingIndexError(error)) {
        return 0;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  const res = await fetch('/api/notifications', {
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
  if (!res.ok) return 0;
  const data = (await res.json()) as { notifications?: NotificationLog[] };
  return (data.notifications ?? []).filter((n) => !n.read).length;
}

export async function fetchNotificationsPage(
  profile: UserProfile,
  sessionToken: string | null,
  options: { pageSize?: number; cursor?: FirestoreCursor } = {}
): Promise<PaginatedResult<NotificationLog>> {
  const pageSize = options.pageSize ?? 20;

  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/notifications`;
    const colRef = collection(db, 'users', profile.uid, 'notifications');
    try {
      const q = options.cursor
        ? query(
            colRef,
            where('ownerId', '==', profile.uid),
            orderBy('createdAtMs', 'desc'),
            orderBy(documentId(), 'desc'),
            startAfter(options.cursor),
            limit(pageSize + 1)
          )
        : query(
            colRef,
            where('ownerId', '==', profile.uid),
            orderBy('createdAtMs', 'desc'),
            orderBy(documentId(), 'desc'),
            limit(pageSize + 1)
          );
      const snap = await getDocs(q);
      const hasMore = snap.docs.length > pageSize;
      const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
      return {
        items: docs.map((d) => d.data() as NotificationLog),
        nextCursor: docs.length > 0 ? docs[docs.length - 1] : null,
        hasMore,
      };
    } catch (error) {
      if (isMissingIndexError(error) && !options.cursor) {
        try {
          const fallbackSnap = await getDocs(
            query(colRef, where('ownerId', '==', profile.uid), limit(pageSize))
          );
          return {
            items: fallbackSnap.docs
              .map((d) => d.data() as NotificationLog)
              .sort((a, b) => b.createdAtMs - a.createdAtMs),
            nextCursor: null,
            hasMore: false,
          };
        } catch (fallbackErr) {
          handleFirestoreError(fallbackErr, OperationType.LIST, path);
        }
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  const res = await fetch('/api/notifications', {
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
  const data = (await res.json()) as { notifications?: NotificationLog[]; error?: string };
  if (!res.ok) throw new Error(data.error || 'Failed to load alerts');
  return { items: data.notifications ?? [], nextCursor: null, hasMore: false };
}

export async function createNotificationLog(
  profile: UserProfile,
  sessionToken: string | null,
  draft: Omit<NotificationLog, 'id' | 'ownerId' | 'createdAtMs'>
): Promise<NotificationLog> {
  const id = makeClientId('ntf');
  const createdAtMs = Date.now();
  const full: NotificationLog = {
    ...draft,
    id,
    ownerId: profile.uid,
    createdAtMs,
  };

  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/notifications/${id}`;
    try {
      await setDoc(doc(db, 'users', profile.uid, 'notifications', id), {
        ...full,
        createdAt: serverTimestamp(),
      });
      return full;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const res = await fetch('/api/notifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken ?? ''}`,
    },
    body: JSON.stringify(full),
  });
  const data = (await res.json()) as { notification?: NotificationLog };
  return data.notification ?? full;
}

export async function markNotificationRead(
  profile: UserProfile,
  sessionToken: string | null,
  notificationId: string
): Promise<void> {
  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/notifications/${notificationId}`;
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'notifications', notificationId), {
        read: true,
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  await fetch(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
  });
}

export async function markAllNotificationsRead(
  profile: UserProfile,
  sessionToken: string | null,
  unreadIds: string[]
): Promise<void> {
  if (unreadIds.length === 0) return;

  if (profile.authProvider === 'firebase') {
    const path = `users/${profile.uid}/notifications`;
    try {
      const chunkSize = 450;
      for (let i = 0; i < unreadIds.length; i += chunkSize) {
        const batch = writeBatch(db);
        const slice = unreadIds.slice(i, i + chunkSize);
        for (const id of slice) {
          batch.update(doc(db, 'users', profile.uid, 'notifications', id), { read: true });
        }
        await batch.commit();
      }
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  await Promise.all(
    unreadIds.map((id) =>
      fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${sessionToken ?? ''}` },
      })
    )
  );
}

// --- Push & SMS Dispatch ---
export function triggerBrowserPushNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body, tag: title });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function dispatchSmsAlert(
  profile: UserProfile,
  sessionToken: string | null,
  message: string
): Promise<'twilio' | 'simulated' | 'skipped'> {
  if (!profile.smsEnabled || !profile.mobileNumber.trim()) return 'skipped';

  let token = sessionToken;
  if (profile.authProvider === 'firebase' && auth.currentUser) {
    token = await auth.currentUser.getIdToken();
  }
  if (!token) return 'skipped';

  try {
    const res = await fetch('/api/notifications/sms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        mobileNumber: profile.mobileNumber.trim(),
        message,
      }),
    });
    if (!res.ok) return 'skipped';
    const data = (await res.json()) as { mode?: 'twilio' | 'simulated' };
    return data.mode ?? 'simulated';
  } catch {
    return 'skipped';
  }
}
