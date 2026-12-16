import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Bell,
  BookOpen,
  CalendarClock,
  Grid,
  Home,
  LayoutDashboard,
  Snowflake,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import {
  CategorySelectionView,
  ItemInfoView,
  ItemSelectionView,
  StorageDateTimeFormView,
  type SelectedStorageConfig,
} from './components/CatalogFlow';
import { CountdownView } from './components/CountdownView';
import {
  AlertsView,
  DashboardView,
  ExpiryTrackerView,
  GuideView,
  HistoryView,
  ProfileView,
} from './components/DashboardAndTools';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator, PWAInstallButton } from './components/PWAPrompts';
import { WelcomeView } from './components/WelcomeView';
import { auth } from './firebase';
import {
  createNotificationLog,
  createStoredItem,
  deleteHistoryRecord,
  deleteStoredItemRecord,
  dispatchSmsAlert,
  ensureFirebaseUserProfile,
  fetchHistoryPage,
  fetchNotificationsPage,
  fetchStoredItemsCount,
  fetchStoredItemsPage,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  moveStoredItemToHistory,
  saveUserProfile,
  triggerBrowserPushNotification,
  updateStoredItemRecord,
  type FirestoreCursor,
} from './services/storageService';
import type {
  AppRoute,
  CatalogItem,
  NotificationLog,
  StorageHistoryItem,
  StoredItem,
  UserProfile,
} from './types';
import { buildAlertMessage, getFreshnessStatus } from './utils/countdown';

function ColdStorageApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  const [route, setRoute] = useState<AppRoute>('welcome');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('fruits');
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<CatalogItem | null>(null);
  const [storageConfig, setStorageConfig] = useState<SelectedStorageConfig | null>(null);
  const [activeCountdownItem, setActiveCountdownItem] = useState<StoredItem | null>(null);

  const [items, setItems] = useState<StoredItem[]>([]);
  const [itemsCursor, setItemsCursor] = useState<FirestoreCursor>(null);
  const [hasMoreItems, setHasMoreItems] = useState(false);
  const [loadingMoreItems, setLoadingMoreItems] = useState(false);
  const [totalStoredCount, setTotalStoredCount] = useState(0);

  const [history, setHistory] = useState<StorageHistoryItem[]>([]);
  const [historyCursor, setHistoryCursor] = useState<FirestoreCursor>(null);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);
  const [historyLoadedOnce, setHistoryLoadedOnce] = useState(false);

  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [alertsCursor, setAlertsCursor] = useState<FirestoreCursor>(null);
  const [hasMoreAlerts, setHasMoreAlerts] = useState(false);
  const [loadingMoreAlerts, setLoadingMoreAlerts] = useState(false);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);

  const [loadingData, setLoadingData] = useState(false);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [liveToast, setLiveToast] = useState<string | null>(null);
  const [pushPermission, setPushPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const dispatchedAlertsRef = useRef<Set<string>>(new Set());

  // 1-second real-time clock for live countdowns
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Listen to Firebase Auth state changes (Google Sign-In persistence across reloads)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await ensureFirebaseUserProfile(
            fbUser.uid,
            fbUser.email || '',
            fbUser.displayName || 'Cold Storage User'
          );
          setUser(profile);
          setSessionToken(null);
        } catch (err) {
          setLiveToast(
            err instanceof Error
              ? 'Unable to sync your cloud profile right now. Please try signing in again.'
              : 'Unable to sync your cloud profile.'
          );
          setUser(null);
        }
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load only first page of active items, counts, and alerts at boot (history is lazy-loaded)
  const loadUserWorkspace = useCallback(
    async (profile: UserProfile, token: string | null) => {
      setLoadingData(true);
      setHistory([]);
      setHistoryCursor(null);
      setHasMoreHistory(false);
      setHistoryLoadedOnce(false);

      try {
        const [itemsPage, storedCount, alertsPage, unreadCount] = await Promise.all([
          fetchStoredItemsPage(profile, token, { pageSize: 25 }),
          fetchStoredItemsCount(profile, token),
          fetchNotificationsPage(profile, token, { pageSize: 20 }),
          fetchUnreadNotificationCount(profile, token),
        ]);

        setItems(itemsPage.items);
        setItemsCursor(itemsPage.nextCursor);
        setHasMoreItems(itemsPage.hasMore);
        setTotalStoredCount(
          storedCount > 0 ? storedCount : itemsPage.items.length
        );

        setNotifications(alertsPage.items);
        setAlertsCursor(alertsPage.nextCursor);
        setHasMoreAlerts(alertsPage.hasMore);
        const loadedUnread = alertsPage.items.filter((n) => !n.read).length;
        setUnreadAlertsCount(unreadCount > 0 ? unreadCount : loadedUnread);

        // Seed already-logged alert keys so we don't re-fire duplicates on reload
        const seen = new Set<string>();
        for (const n of alertsPage.items) {
          seen.add(`${n.itemId}:${n.type}`);
        }
        dispatchedAlertsRef.current = seen;
      } catch (err) {
        setLiveToast(
          err instanceof Error ? err.message : 'Unable to load your stored items.'
        );
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!user) return;
    void loadUserWorkspace(user, sessionToken);
  }, [user, sessionToken, loadUserWorkspace]);

  // Lazy-load history only when the user opens the History route
  useEffect(() => {
    if (!user || route !== 'history' || historyLoadedOnce) return;

    let cancelled = false;
    const loadHistory = async () => {
      setLoadingHistory(true);
      try {
        const page = await fetchHistoryPage(user, sessionToken, { pageSize: 20 });
        if (cancelled) return;
        setHistory(page.items);
        setHistoryCursor(page.nextCursor);
        setHasMoreHistory(page.hasMore);
        setHistoryLoadedOnce(true);
      } catch (err) {
        if (!cancelled) {
          setLiveToast(
            err instanceof Error ? err.message : 'Unable to load storage history.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      }
    };

    void loadHistory();
    return () => {
      cancelled = true;
    };
  }, [user, sessionToken, route, historyLoadedOnce]);

  // Background Alert Monitor: checks approaching end & expired food/medicine items
  useEffect(() => {
    if (!user || items.length === 0) return;

    const checkAlerts = async () => {
      const currentMs = Date.now();
      for (const item of items) {
        const status = getFreshnessStatus(item, currentMs);
        if (status === 'fresh') continue;

        const alertType: NotificationLog['type'] = item.isMedicine
          ? status === 'completed'
            ? 'medicine_expired'
            : 'medicine_near_expiry'
          : status === 'completed'
            ? 'completed'
            : 'near_end';

        const key = `${item.id}:${alertType}`;
        if (dispatchedAlertsRef.current.has(key)) continue;
        dispatchedAlertsRef.current.add(key);

        const msg = buildAlertMessage(item, alertType);
        setLiveToast(msg);

        if (user.pushEnabled) {
          triggerBrowserPushNotification(
            item.isMedicine ? 'Medicine Expiry Alert' : 'Cold Storage Alert',
            msg
          );
        }
        if (user.smsEnabled && user.mobileNumber) {
          void dispatchSmsAlert(user, sessionToken, msg);
        }

        try {
          const created = await createNotificationLog(user, sessionToken, {
            itemId: item.id,
            itemName: item.itemName,
            type: alertType,
            message: msg,
            channel: user.pushEnabled ? 'push' : 'in_app',
            read: false,
          });
          setNotifications((prev) => [created, ...prev]);
          setUnreadAlertsCount((c) => c + 1);
        } catch {
          // Ignore transient alert log errors
        }
      }
    };

    void checkAlerts();
    const interval = window.setInterval(() => {
      void checkAlerts();
    }, 10000);
    return () => window.clearInterval(interval);
  }, [user, sessionToken, items]);

  const handleAuthenticated = (profile: UserProfile, token: string | null) => {
    setUser(profile);
    setSessionToken(token);
    setRoute('welcome');
  };

  const handleLogout = async () => {
    if (user?.authProvider === 'firebase') {
      await signOut(auth);
    }
    dispatchedAlertsRef.current.clear();
    setUser(null);
    setSessionToken(null);
    setItems([]);
    setItemsCursor(null);
    setHasMoreItems(false);
    setTotalStoredCount(0);
    setHistory([]);
    setHistoryCursor(null);
    setHasMoreHistory(false);
    setHistoryLoadedOnce(false);
    setNotifications([]);
    setAlertsCursor(null);
    setHasMoreAlerts(false);
    setUnreadAlertsCount(0);
    setActiveCountdownItem(null);
    setRoute('welcome');
  };

  const handleLoadMoreItems = async () => {
    if (!user || !itemsCursor || loadingMoreItems) return;
    setLoadingMoreItems(true);
    try {
      const page = await fetchStoredItemsPage(user, sessionToken, {
        pageSize: 25,
        cursor: itemsCursor,
      });
      setItems((prev) => {
        const existingIds = new Set(prev.map((it) => it.id));
        const next = page.items.filter((it) => !existingIds.has(it.id));
        return [...prev, ...next];
      });
      setItemsCursor(page.nextCursor);
      setHasMoreItems(page.hasMore);
    } catch (err) {
      setLiveToast(err instanceof Error ? err.message : 'Failed to load more stored items.');
    } finally {
      setLoadingMoreItems(false);
    }
  };

  const handleLoadMoreHistory = async () => {
    if (!user || !historyCursor || loadingMoreHistory) return;
    setLoadingMoreHistory(true);
    try {
      const page = await fetchHistoryPage(user, sessionToken, {
        pageSize: 20,
        cursor: historyCursor,
      });
      setHistory((prev) => {
        const existingIds = new Set(prev.map((h) => h.id));
        const next = page.items.filter((h) => !existingIds.has(h.id));
        return [...prev, ...next];
      });
      setHistoryCursor(page.nextCursor);
      setHasMoreHistory(page.hasMore);
    } catch (err) {
      setLiveToast(err instanceof Error ? err.message : 'Failed to load more history records.');
    } finally {
      setLoadingMoreHistory(false);
    }
  };

  const handleLoadMoreAlerts = async () => {
    if (!user || !alertsCursor || loadingMoreAlerts) return;
    setLoadingMoreAlerts(true);
    try {
      const page = await fetchNotificationsPage(user, sessionToken, {
        pageSize: 20,
        cursor: alertsCursor,
      });
      for (const n of page.items) {
        dispatchedAlertsRef.current.add(`${n.itemId}:${n.type}`);
      }
      setNotifications((prev) => {
        const existingIds = new Set(prev.map((n) => n.id));
        const next = page.items.filter((n) => !existingIds.has(n.id));
        return [...prev, ...next];
      });
      setAlertsCursor(page.nextCursor);
      setHasMoreAlerts(page.hasMore);
    } catch (err) {
      setLiveToast(err instanceof Error ? err.message : 'Failed to load more notifications.');
    } finally {
      setLoadingMoreAlerts(false);
    }
  };

  const handleSaveNewItem = async (
    draft: Omit<StoredItem, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>
  ) => {
    if (!user) return;
    const saved = await createStoredItem(user, sessionToken, draft);
    setItems((prev) => [saved, ...prev]);
    setTotalStoredCount((c) => c + 1);
    setActiveCountdownItem(saved);
    setRoute('countdown');
  };

  const handleEditItem = async (updated: StoredItem) => {
    if (!user) return;
    const saved = await updateStoredItemRecord(user, sessionToken, updated);
    setItems((prev) => prev.map((it) => (it.id === saved.id ? saved : it)));
    if (activeCountdownItem?.id === saved.id) {
      setActiveCountdownItem(saved);
    }
  };

  const handleDeleteItem = async (item: StoredItem) => {
    if (!user) return;
    await deleteStoredItemRecord(user, sessionToken, item.id);
    setItems((prev) => prev.filter((it) => it.id !== item.id));
    setTotalStoredCount((c) => Math.max(0, c - 1));
    if (activeCountdownItem?.id === item.id) {
      setActiveCountdownItem(null);
      setRoute('dashboard');
    }
  };

  const handleMarkRemoved = async (
    item: StoredItem,
    reason: 'consumed' | 'expired' | 'removed'
  ) => {
    if (!user) return;
    const entry = await moveStoredItemToHistory(user, sessionToken, item, reason);
    if (historyLoadedOnce) {
      setHistory((prev) => [entry, ...prev]);
    }
    setItems((prev) => prev.filter((it) => it.id !== item.id));
    setTotalStoredCount((c) => Math.max(0, c - 1));
    if (activeCountdownItem?.id === item.id) {
      setActiveCountdownItem(null);
      setRoute('dashboard');
    }
  };

  const handleRequestPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setPushPermission(perm);
    if (perm === 'granted') {
      triggerBrowserPushNotification(
        'COLD STORAGE SYSTEM',
        'Push notifications are now active for freshness and medicine expiry alerts.'
      );
    }
  };

  const handleSendTestAlert = async () => {
    if (!user) return;
    const sampleMsg =
      'Your stored item (Banana) is approaching the end of its recommended storage period. Please check its freshness.';
    setLiveToast(sampleMsg);
    if (pushPermission === 'granted') {
      triggerBrowserPushNotification('COLD STORAGE SYSTEM Test', sampleMsg);
    }
    const smsResult = await dispatchSmsAlert(user, sessionToken, sampleMsg);
    const logged = await createNotificationLog(user, sessionToken, {
      itemId: 'test_alert',
      itemName: 'Banana (Test)',
      type: 'near_end',
      message: `${sampleMsg}${smsResult !== 'skipped' ? ` [SMS: ${smsResult}]` : ''}`,
      channel: smsResult !== 'skipped' ? 'sms' : 'in_app',
      read: false,
    });
    setNotifications((prev) => [logged, ...prev]);
    setUnreadAlertsCount((c) => c + 1);
  };

  const handleMarkAllAlertsRead = async () => {
    if (!user) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await markAllNotificationsRead(user, sessionToken, unreadIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadAlertsCount((c) => (hasMoreAlerts ? Math.max(0, c - unreadIds.length) : 0));
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F8FD] flex items-center justify-center">
        <div className="flex items-center gap-3 text-[#0A2540] font-display font-semibold">
          <Snowflake className="w-6 h-6 text-[#1D4ED8] animate-spin" />
          <span>Loading COLD STORAGE SYSTEM...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen onAuthenticated={handleAuthenticated} />
        <div className="fixed top-4 right-4 z-40">
          <PWAInstallButton />
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F8FD] text-[#0A2540] pb-24 md:pb-12">
      {/* Desktop & Mobile Top Navigation Header (3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setRoute('welcome')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Snowflake className="w-5 h-5 text-[#1D4ED8] shrink-0" />
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-[#0A2540]">
              COLD STORAGE SYSTEM
            </span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {(
              [
                { id: 'welcome', label: 'Home' },
                { id: 'categories', label: 'Categories' },
                { id: 'dashboard', label: 'My Items' },
                { id: 'expiry-tracker', label: 'Tracker' },
                { id: 'guide', label: 'Guide' },
              ] as const
            ).map((link) => {
              const active =
                route === link.id ||
                (link.id === 'categories' &&
                  ['items', 'item-info', 'storage-form'].includes(route));
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setRoute(link.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-[#1D4ED8] text-[#0A2540] font-semibold'
                      : 'border-transparent hover:text-[#0A2540]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Install, Alerts & Profile access) */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setRoute('alerts')}
              aria-label="Open notifications and alerts"
              className="relative w-11 h-11 rounded-xl hover:bg-[#EBF4FF] flex items-center justify-center text-[#0A2540] transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadAlertsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadAlertsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setRoute('profile')}
              className="px-4 py-2 rounded-xl bg-[#0A2540] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Profile
            </button>
          </div>
        </div>
      </header>

      {/* Live In-App Alert Banner */}
      {liveToast && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
          <div
            role="alert"
            className="rounded-2xl bg-[#0A2540] text-white p-4 shadow-md flex items-start justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Bell className="w-5 h-5 text-[#A7F3D0] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#A7F3D0]">
                  Storage Alert Notification
                </p>
                <p className="text-sm font-medium">{liveToast}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              aria-label="Dismiss notification"
              className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Canvas */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {loadingData && items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-600">
            Syncing your cold storage records...
          </div>
        ) : (
          <>
            {route === 'welcome' && (
              <WelcomeView
                user={user}
                items={items}
                totalStoredCount={totalStoredCount}
                nowMs={nowMs}
                onNavigate={(next) => setRoute(next)}
                onViewCountdown={(item) => {
                  setActiveCountdownItem(item);
                  setRoute('countdown');
                }}
              />
            )}

            {route === 'categories' && (
              <CategorySelectionView
                onSelectCategory={(catId) => {
                  setSelectedCategoryId(catId);
                  setRoute('items');
                }}
                onQuickSelectItem={(item) => {
                  setSelectedCategoryId(item.categoryId);
                  setSelectedCatalogItem(item);
                  setRoute('item-info');
                }}
              />
            )}

            {route === 'items' && (
              <ItemSelectionView
                categoryId={selectedCategoryId}
                onBack={() => setRoute('categories')}
                onSelectItem={(item) => {
                  setSelectedCatalogItem(item);
                  setRoute('item-info');
                }}
              />
            )}

            {route === 'item-info' && selectedCatalogItem && (
              <ItemInfoView
                item={selectedCatalogItem}
                onBack={() => setRoute('items')}
                onProceed={(config) => {
                  setStorageConfig(config);
                  setRoute('storage-form');
                }}
              />
            )}

            {route === 'storage-form' && storageConfig && (
              <StorageDateTimeFormView
                config={storageConfig}
                onBack={() => setRoute('item-info')}
                onSaveItem={handleSaveNewItem}
              />
            )}

            {route === 'countdown' && activeCountdownItem && (
              <CountdownView
                item={activeCountdownItem}
                nowMs={nowMs}
                onBackToDashboard={() => setRoute('dashboard')}
                onMarkRemoved={handleMarkRemoved}
                onDelete={handleDeleteItem}
              />
            )}

            {route === 'dashboard' && (
              <DashboardView
                items={items}
                totalCount={totalStoredCount}
                hasMore={hasMoreItems}
                loadingMore={loadingMoreItems}
                onLoadMore={handleLoadMoreItems}
                nowMs={nowMs}
                onAddNew={() => setRoute('categories')}
                onViewDetails={(item) => {
                  setActiveCountdownItem(item);
                  setRoute('countdown');
                }}
                onEditSave={handleEditItem}
                onDelete={handleDeleteItem}
                onMarkRemoved={handleMarkRemoved}
              />
            )}

            {route === 'expiry-tracker' && (
              <ExpiryTrackerView
                items={items}
                nowMs={nowMs}
                onViewDetails={(item) => {
                  setActiveCountdownItem(item);
                  setRoute('countdown');
                }}
              />
            )}

            {route === 'history' && (
              <HistoryView
                history={history}
                loading={loadingHistory}
                hasMore={hasMoreHistory}
                loadingMore={loadingMoreHistory}
                onLoadMore={handleLoadMoreHistory}
                onDeleteHistory={async (id) => {
                  await deleteHistoryRecord(user, sessionToken, id);
                  setHistory((prev) => prev.filter((h) => h.id !== id));
                }}
              />
            )}

            {route === 'guide' && <GuideView />}

            {route === 'alerts' && (
              <AlertsView
                user={user}
                notifications={notifications}
                unreadCount={unreadAlertsCount}
                hasMore={hasMoreAlerts}
                loadingMore={loadingMoreAlerts}
                onLoadMore={handleLoadMoreAlerts}
                pushPermission={pushPermission}
                onRequestPushPermission={handleRequestPush}
                onSendTestAlert={handleSendTestAlert}
                onMarkRead={async (id) => {
                  const target = notifications.find((n) => n.id === id);
                  await markNotificationRead(user, sessionToken, id);
                  setNotifications((prev) =>
                    prev.map((n) => (n.id === id ? { ...n, read: true } : n))
                  );
                  if (target && !target.read) {
                    setUnreadAlertsCount((c) => Math.max(0, c - 1));
                  }
                }}
                onMarkAllRead={handleMarkAllAlertsRead}
              />
            )}

            {route === 'profile' && (
              <ProfileView
                user={user}
                onSaveProfile={async (updated) => {
                  const saved = await saveUserProfile(updated, sessionToken);
                  setUser(saved);
                }}
                onLogout={handleLogout}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (4 primary thumb-zone tabs) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          <button
            type="button"
            onClick={() => setRoute('welcome')}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              route === 'welcome' ? 'text-[#1D4ED8]' : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-1">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('categories')}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              ['categories', 'items', 'item-info', 'storage-form'].includes(route)
                ? 'text-[#1D4ED8]'
                : 'text-slate-500'
            }`}
          >
            <Grid className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-1">Browse</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              route === 'dashboard' || route === 'countdown'
                ? 'text-[#1D4ED8]'
                : 'text-slate-500'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-1">Stored</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('expiry-tracker')}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              route === 'expiry-tracker' ? 'text-[#1D4ED8]' : 'text-slate-500'
            }`}
          >
            <CalendarClock className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-1">Expiry</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('guide')}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              route === 'guide' || route === 'history' || route === 'profile'
                ? 'text-[#1D4ED8]'
                : 'text-slate-500'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-1">Guide</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ColdStorageApp />
      <OfflineIndicator />
    </ErrorBoundary>
  );
}
