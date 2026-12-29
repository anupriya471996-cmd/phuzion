import {useEffect, useMemo, useState} from 'react';
import {Menu, X} from 'lucide-react';
import {CustomerMenuView} from './components/CustomerMenuView';
import {MenuStudioView} from './components/MenuStudioView';
import {OrdersLogView} from './components/OrdersLogView';
import {QrStudioView} from './components/QrStudioView';
import {DEFAULT_MENU, DEFAULT_SETTINGS} from './data/phuzionData';
import {
  AppView,
  CafeSettings,
  CartItem,
  MenuItem,
  OrderRecord,
  OrderStatus,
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

  const [view, setView] = useState<AppView>('menu');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileBagOpen, setMobileBagOpen] = useState(false);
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

  // Persist to localStorage
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveMenu(menu);
  }, [menu]);

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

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

  const handleChangeZone = (zoneId: string) => {
    setActiveZoneId(zoneId);
    const zone = settings.zones.find((z) => z.id === zoneId);
    if (zone && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('zone', zone.slug);
      const nextUrl = `${window.location.pathname}?${params.toString()}`;
      window.history.replaceState({}, '', nextUrl);
    }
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

  const handleOrderSubmitted = (record: OrderRecord) => {
    setOrders((prev) => [record, ...prev]);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? {...order, status} : order))
    );
  };

  const handleResetDefaults = () => {
    setSettings(DEFAULT_SETTINGS);
    setMenu(DEFAULT_MENU);
    setActiveZoneId(DEFAULT_SETTINGS.zones[0].id);
  };

  const handleTestZoneMenu = (zoneId: string, testTable: string) => {
    handleChangeZone(zoneId);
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
            onChangeTableLabel={setTableLabel}
            onAddToCart={handleAddToCart}
            onUpdateQty={handleUpdateQty}
            onClearCart={handleClearCart}
            onOrderSubmitted={handleOrderSubmitted}
            onSetMobileBagOpen={setMobileBagOpen}
            onGoToQrCodes={() => handleNavigate('qr')}
            isCustomerQrMode={isCustomerQrMode}
          />
        )}

        {!isCustomerQrMode && view === 'qr' && (
          <QrStudioView
            settings={settings}
            onUpdateBaseUrl={(url) =>
              setSettings((prev) => ({...prev, publicBaseUrl: url}))
            }
            onTestZoneMenu={handleTestZoneMenu}
          />
        )}

        {!isCustomerQrMode && view === 'studio' && (
          <MenuStudioView
            settings={settings}
            menu={menu}
            onUpdateSettings={setSettings}
            onUpdateMenu={setMenu}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {!isCustomerQrMode && view === 'orders' && (
          <OrdersLogView
            settings={settings}
            orders={orders}
            onUpdateStatus={handleUpdateOrderStatus}
            onClearOrders={() => setOrders([])}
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
