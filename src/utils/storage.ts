import {DEFAULT_MENU, DEFAULT_SETTINGS} from '../data/phuzionData';
import {CafeSettings, MenuItem, OrderRecord} from '../types';

const KEYS = {
  settings: 'phuzion_settings_v1',
  menu: 'phuzion_menu_v1',
  orders: 'phuzion_orders_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): CafeSettings {
  const stored = safeRead<Partial<CafeSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    zones:
      Array.isArray(stored.zones) && stored.zones.length > 0
        ? stored.zones
        : DEFAULT_SETTINGS.zones,
  };
}

export function saveSettings(settings: CafeSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadMenu(): MenuItem[] {
  const stored = safeRead<MenuItem[] | null>(KEYS.menu, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return DEFAULT_MENU;
}

export function saveMenu(menu: MenuItem[]): void {
  safeWrite(KEYS.menu, menu);
}

export function loadOrders(): OrderRecord[] {
  const stored = safeRead<OrderRecord[]>(KEYS.orders, []);
  return Array.isArray(stored) ? stored : [];
}

export function saveOrders(orders: OrderRecord[]): void {
  safeWrite(KEYS.orders, orders);
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadOrdersCsv(orders: OrderRecord[], currency: string): void {
  const headers = ['Order Ref', 'Date & Time', 'Floor', 'Table / Spot', 'Customer', 'Phone', 'Items', `Total (${currency})`, 'Status', 'Note'];
  const rows = orders.map((order) => {
    const itemsText = order.items
      .map((i) => `${i.quantity}x ${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ''}`)
      .join('; ');
    return [
      order.ref,
      new Date(order.createdAt).toLocaleString(),
      order.zoneLabel,
      order.tableLabel || '',
      order.customerName || '',
      order.customerPhone || '',
      itemsText,
      String(order.total),
      order.status,
      order.note || '',
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `phuzion-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
