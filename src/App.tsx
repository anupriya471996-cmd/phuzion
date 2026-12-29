import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {onAuthStateChanged, type User} from 'firebase/auth';
import {Menu, X} from 'lucide-react';
import {AdminLockGate} from './components/AdminLockGate';
import {CustomerMenuView} from './components/CustomerMenuView';
import {MenuStudioView} from './components/MenuStudioView';
import {OrdersLogView} from './components/OrdersLogView';
import {QrStudioView} from './components/QrStudioView';
import {DEFAULT_MENU, DEFAULT_SETTINGS} from './data/phuzionData';
import {auth, signOutAdmin} from './firebase';
import {
  checkIsAdminUser,
  createOrderInCloud,
  deleteOrderInCloud,
  fetchOrdersByDateFromCloud,
  fetchPublicCatalog,
  saveCatalogMenuToCloud,
  saveCatalogSettingsToCloud,
  subscribeOrdersInCloud,
  updateOrderPaymentInCloud,
  updateOrderStatusInCloud,
} from './services/firestoreSync';
import {
  AppView,
  CafeSettings,
  CartItem,
  MenuItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from './types';
import {
  loadMenu,
  loadOrders,
  loadSettings,
  saveMenu,
  saveOrders,
  saveSettings,
} from './utils/storage';
import {formatDisplayPhone} from './utils/whatsapp';

const NAV_ITEMS: {id: AppView; label: string}[] = [
  {id: 'menu', label: 'Order Menu'},
  {id: 'qr', label: 'QR Codes'},
  {id: 'studio', label: 'Menu Studio'},
  {id: 'orders', label: 'Orders'},
];

const VIEW_LABELS: Record<AppView, string> = {
  menu: 'Order Menu',
  qr: 'QR Codes',
  studio: 'Menu Studio',
  orders: 'Orders & Daily Sales',
};

function getInitialQueryParams(): {
  zoneParam: string | null;
  tableParam: string;
  isAdminOverride: boolean;
} {
  if (typeof window === 'undefined') {
    return {zoneParam: null, tableParam: '', isAdminOverride: false};
  }
  const params = new URLSearchParams(window.location.search);
  return {
    zoneParam: params.get('zone')?.trim().toLowerCase() || null,
    tableParam: params.get('table')?.trim() || '',
    isAdminOverride: params.get('admin') === '1',
  };
}

export default function App() {
  const [settings, setSettings] = useState<CafeSettings>(() => loadSettings());
  const [menu, setMenu] = useState<MenuItem[]>(() => loadMenu());
  const [orders, setOrders] = useState<OrderRecord[]>(() => loadOrders());
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [view, setView] = useState<AppView>('menu');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileBagOpen, setMobileBagOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  const [isCustomerQrMode, setIsCustomerQrMode] = useState<boolean>(() => {
    const {zoneParam, isAdminOverride} = getInitialQueryParams();
    return Boolean(zoneParam) && !isAdminOverride;
  });

  const [activeZoneId, setActiveZoneId] = useState<string>(() => {
    const initialSettings = loadSettings();
    const {zoneParam} = getInitialQueryParams();
    if (zoneParam) {
      const matched = initialSettings.zones.find(
        (z) =>
          z.slug.toLowerCase() === zoneParam ||
          z.id.toLowerCase() === zoneParam ||
          z.label.toLowerCase() === zoneParam
      );
      if (matched) return matched.id;
    }
    return initialSettings.zones[0]?.id || 'ground';
  });

  const [tableLabel, setTableLabel] = useState<string>(() => getInitialQueryParams().tableParam);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Track user-initiated edits so cloud hydration never triggers write-backs
  const menuDirtyRef = useRef(false);
  const settingsDirtyRef = useRef(false);
  const queriedDatesRef = useRef<Set<string>>(new Set());

  // Persist locally as offline fallback
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveMenu(menu);
  }, [menu]);

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const isAdmin = await checkIsAdminUser(user);
        setAdminUnlocked(isAdmin);
      } else {
        setAdminUnlocked(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load live public catalog (menu & cafe settings) once on startup
  useEffect(() => {
    let active = true;
    void fetchPublicCatalog()
      .then(({menu: cloudMenu, settings: cloudSettings}) => {
        if (!active) return;
        if (cloudMenu && cloudMenu.length > 0 && !menuDirtyRef.current) {
          setMenu(cloudMenu);
        }
        if (cloudSettings && !settingsDirtyRef.current) {
          setSettings((prev) => ({
            ...prev,
            ...Object.fromEntries(
              Object.entries(cloudSettings).filter(([k, v]) =>
                k === 'upiId' ? typeof v === 'string' && v.trim().length > 0 : v !== undefined
              )
            ),
            zones: cloudSettings.zones || prev.zones,
          }));
        }
      })
      .catch(() => {
        // Keep cached/default menu cleanly if offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Live orders subscription strictly for authenticated admin
  useEffect(() => {
    if (!authReady || !adminUnlocked || isCustomerQrMode) return;
    setOrdersLoading(true);
    const unsubscribe = subscribeOrdersInCloud(
      (cloudOrders) => {
        setOrders((prev) => {
          const map = new Map<string, OrderRecord>();
          cloudOrders.forEach((o) => map.set(o.id, o));
          // Keep any previously queried historical dates not in the latest 300 window
          prev.forEach((o) => {
            if (!map.has(o.id) && o.orderDate && queriedDatesRef.current.has(o.orderDate)) {
              map.set(o.id, o);
            }
          });
          return Array.from(map.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );
        });
        setOrdersLoading(false);
      },
      (err) => {
        console.error('Live orders sync error:', err.message);
        setOrdersLoading(false);
      }
    );
    return unsubscribe;
  }, [authReady, adminUnlocked, isCustomerQrMode]);

  // Debounced cloud sync for admin menu edits
  useEffect(() => {
    if (!adminUnlocked || !menuDirtyRef.current) return;
    const timer = window.setTimeout(() => {
      void saveCatalogMenuToCloud(menu).catch((err) => {
        console.error('Failed to sync menu:', err);
      });
      menuDirtyRef.current = false;
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [menu, adminUnlocked]);

  // Debounced cloud sync for admin settings edits
  useEffect(() => {
    if (!adminUnlocked || !settingsDirtyRef.current) return;
    const timer = window.setTimeout(() => {
      void saveCatalogSettingsToCloud(settings).catch((err) => {
        console.error('Failed to sync settings:', err);
      });
      settingsDirtyRef.current = false;
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [settings, adminUnlocked]);

  // Fetch historical date orders on demand (quota-efficient, cached per date)
  const handleSelectDateQuery = useCallback(
    (dateKey: string) => {
      if (!adminUnlocked || queriedDatesRef.current.has(dateKey)) return;
      queriedDatesRef.current.add(dateKey);
      void fetchOrdersByDateFromCloud(dateKey)
        .then((dateOrders) => {
          if (dateOrders.length === 0) return;
          setOrders((prev) => {
            const map = new Map(prev.map((o) => [o.id, o]));
            dateOrders.forEach((o) => map.set(o.id, o));
            return Array.from(map.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
          });
        })
        .catch((err) => {
          queriedDatesRef.current.delete(dateKey);
          console.error('Failed to load orders for date:', dateKey, err);
        });
    },
    [adminUnlocked]
  );

  // Keep active zone valid if floors are edited
  const activeZone = useMemo(() => {
    return (
      settings.zones.find((z) => z.id === activeZoneId) ||
      settings.zones[0] ||
      DEFAULT_SETTINGS.zones[0]
    );
  }, [settings.zones, activeZoneId]);

  const itemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleUpdateMenu = (next: MenuItem[]) => {
    menuDirtyRef.current = true;
    setMenu(next);
  };

  const handleUpdateSettings = (next: CafeSettings) => {
    settingsDirtyRef.current = true;
    setSettings(next);
  };

  const handleUnlockAdmin = (user: User) => {
    setCurrentUser(user);
    setAdminUnlocked(true);
  };

  const handleLockAdmin = () => {
    void signOutAdmin();
    setAdminUnlocked(false);
    setView('menu');
  };

  const handleChangeZone = (zoneId: string) => {
    if (isCustomerQrMode) return;
    setActiveZoneId(zoneId);
    const zone = settings.zones.find((z) => z.id === zoneId);
    if (zone && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('zone', zone.slug);
      const nextUrl = `${window.location.pathname}?${params.toString()}`;
      window.history.replaceState({}, '', nextUrl);
    }
  };

  const handleChangeTableLabel = (value: string) => {
    if (isCustomerQrMode) return;
    setTableLabel(value);
  };

  const handleAddToCart = (item: MenuItem, variantLabel?: string, price?: number) => {
    const unitPrice = price ?? item.price;
    const key = `${item.id}__${variantLabel || 'base'}`;
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) =>
          c.key === key ? {...c, quantity: c.quantity + 1} : c
        );
      }
      return [
        ...prev,
        {
          key,
          itemId: item.id,
          name: item.name,
          category: item.category,
          variantLabel,
          unitPrice,
          quantity: 1,
        },
      ];
    });
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? {...c, quantity: c.quantity + delta} : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleClearCart = () => setCart([]);

  const handleOrderSubmitted = (
    record: OrderRecord,
    options?: {isAdminEntry?: boolean}
  ) => {
    setOrders((prev) => {
      if (prev.some((o) => o.id === record.id)) return prev;
      return [record, ...prev];
    });
    void createOrderInCloud(record, options).catch((err) => {
      console.error('Failed to save order to cloud:', err);
    });
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? {...order, status} : order))
    );
    if (adminUnlocked) {
      void updateOrderStatusInCloud(orderId, status).catch((err) => {
        console.error('Failed to update order status:', err);
      });
    }
  };

  const handleUpdateOrderPayment = (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentMethod?: PaymentMethod
  ) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              paymentStatus,
              paymentMethod: paymentStatus === 'Paid' ? paymentMethod || 'UPI' : undefined,
            }
          : order
      )
    );
    if (adminUnlocked) {
      void updateOrderPaymentInCloud(orderId, paymentStatus, paymentMethod).catch((err) => {
        console.error('Failed to update payment status:', err);
      });
    }
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((order) => order.id !== orderId));
    if (adminUnlocked) {
      void deleteOrderInCloud(orderId).catch((err) => {
        console.error('Failed to delete order:', err);
      });
    }
  };

  const handleResetDefaults = () => {
    settingsDirtyRef.current = true;
    menuDirtyRef.current = true;
    setSettings((prev) => ({...DEFAULT_SETTINGS, adminPin: prev.adminPin}));
    setMenu(DEFAULT_MENU);
    setActiveZoneId(DEFAULT_SETTINGS.zones[0].id);
  };

  const handleTestZoneMenu = (zoneId: string, testTable: string) => {
    setActiveZoneId(zoneId);
    setTableLabel(testTable);
    setIsCustomerQrMode(false);
    setView('menu');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    setMobileNavOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleHeaderCta = () => {
    if (view === 'menu') {
      if (window.innerWidth < 1024) {
        setMobileBagOpen(true);
      } else {
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
    } else {
      handleNavigate('menu');
    }
  };

  const needsAdminUnlock = !isCustomerQrMode && view !== 'menu' && !adminUnlocked;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F6] text-[#261E24]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="print-hide sticky top-0 z-40 bg-[#FAF8F6]/95 backdrop-blur-md border-b border-[#E4DDD5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('menu')}
            className="font-display text-2xl font-semibold tracking-tight text-[#261E24] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#261E24] rounded"
          >
            {settings.name}
          </button>

          {/* Zone 2: Clean single-line text nav links (hidden for QR customers) */}
          {!isCustomerQrMode && (
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium"
            >
              {NAV_ITEMS.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                      active
                        ? 'text-[#261E24] border-[#261E24]'
                        : 'text-[#655B57] border-transparent hover:text-[#261E24]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: 1 primary action (+ compact mobile menu toggle for owners only) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleHeaderCta}
              className="min-h-[38px] px-4 py-2 text-xs font-medium rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white transition-colors whitespace-nowrap shrink-0"
            >
              {view === 'menu'
                ? itemCount > 0
                  ? `Order Bag (${itemCount})`
                  : 'Order Bag'
                : 'Order Menu'}
            </button>

            {!isCustomerQrMode && (
              <button
                type="button"
                onClick={() => setMobileNavOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="md:hidden min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E4DDD5] bg-white text-[#261E24]"
              >
                {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Mobile navigation drawer (owners only) */}
        {!isCustomerQrMode && mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#E4DDD5] bg-white px-4 py-2 grid grid-cols-2 gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`min-h-[42px] px-3 py-2 text-left text-xs font-medium rounded-md whitespace-nowrap ${
                    active
                      ? 'bg-[#F2EDE7] text-[#261E24]'
                      : 'text-[#655B57] hover:bg-[#FAF8F6] hover:text-[#261E24]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {(view === 'menu' || isCustomerQrMode) && (
          <CustomerMenuView
            settings={settings}
            menu={menu}
            cart={cart}
            activeZone={activeZone}
            tableLabel={tableLabel}
            mobileBagOpen={mobileBagOpen}
            onChangeZone={handleChangeZone}
            onChangeTableLabel={handleChangeTableLabel}
            onAddToCart={handleAddToCart}
            onUpdateQty={handleUpdateQty}
            onClearCart={handleClearCart}
            onOrderSubmitted={handleOrderSubmitted}
            onSetMobileBagOpen={setMobileBagOpen}
            onGoToQrCodes={() => handleNavigate('qr')}
            isCustomerQrMode={isCustomerQrMode}
          />
        )}

        {needsAdminUnlock && (
          <AdminLockGate
            cafeName={settings.name}
            targetLabel={VIEW_LABELS[view]}
            currentUser={currentUser}
            authReady={authReady}
            onUnlock={handleUnlockAdmin}
            onBackToMenu={() => handleNavigate('menu')}
          />
        )}

        {!isCustomerQrMode && adminUnlocked && view === 'qr' && (
          <QrStudioView
            settings={settings}
            onUpdateBaseUrl={(url) => {
              settingsDirtyRef.current = true;
              setSettings((prev) => ({...prev, publicBaseUrl: url}));
            }}
            onTestZoneMenu={handleTestZoneMenu}
          />
        )}

        {!isCustomerQrMode && adminUnlocked && view === 'studio' && (
          <MenuStudioView
            settings={settings}
            menu={menu}
            onUpdateSettings={handleUpdateSettings}
            onUpdateMenu={handleUpdateMenu}
            onResetDefaults={handleResetDefaults}
            onLockAdmin={handleLockAdmin}
          />
        )}

        {!isCustomerQrMode && adminUnlocked && view === 'orders' && (
          <OrdersLogView
            settings={settings}
            orders={orders}
            ordersLoading={ordersLoading}
            onSelectDateQuery={handleSelectDateQuery}
            onAddOrder={handleOrderSubmitted}
            onUpdateStatus={handleUpdateOrderStatus}
            onUpdatePayment={handleUpdateOrderPayment}
            onDeleteOrder={handleDeleteOrder}
            onLockAdmin={handleLockAdmin}
            onGoToMenu={() => handleNavigate('menu')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="print-hide border-t border-[#E4DDD5] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#655B57]">
          <p>
            {settings.name} · {settings.tagline}
            {!isCustomerQrMode && (
              <>
                {' · '}WhatsApp{' '}
                <span className="font-mono-num text-[#261E24]">{formatDisplayPhone(settings)}</span>
              </>
            )}
          </p>
          {!isCustomerQrMode && (
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => handleNavigate('qr')}
                className="hover:text-[#261E24] whitespace-nowrap"
              >
                Print QR Tents
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('studio')}
                className="hover:text-[#261E24] whitespace-nowrap"
              >
                Edit Menu
              </button>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
