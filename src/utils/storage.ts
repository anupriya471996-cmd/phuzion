import {DEFAULT_MENU, DEFAULT_SETTINGS} from '../data/phuzionData';
import {CafeSettings, MenuItem, OrderRecord, OrderStatus} from '../types';

const KEYS = {
  settings: 'phuzion_settings_v1',
  menu: 'phuzion_menu_v1',
  orders: 'phuzion_orders_v1',
  adminSession: 'phuzion_admin_unlocked_v1',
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
    upiId:
      typeof stored.upiId === 'string' && stored.upiId.trim().length > 0
        ? stored.upiId.trim()
        : DEFAULT_SETTINGS.upiId,
    adminPin:
      typeof stored.adminPin === 'string' && stored.adminPin.trim().length >= 4
        ? stored.adminPin.trim()
        : DEFAULT_SETTINGS.adminPin,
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
    const defaultMap = new Map(DEFAULT_MENU.map((item) => [item.id, item]));
    return stored.map((item) => {
      const def = defaultMap.get(item.id);
      if (!def) return item;
      return {
        ...item,
        emoji: item.emoji ?? def.emoji,
      };
    });
  }
  return DEFAULT_MENU;
}

export function saveMenu(menu: MenuItem[]): void {
  safeWrite(KEYS.menu, menu);
}

export function loadOrders(): OrderRecord[] {
  const stored = safeRead<Array<Partial<OrderRecord> & {status?: string}>>(KEYS.orders, []);
  if (!Array.isArray(stored)) return [];

  return stored.map((raw) => {
    const legacyStatus = raw.status;
    let normalizedStatus: OrderStatus = 'Placed';
    if (
      legacyStatus === 'Placed' ||
      legacyStatus === 'Received' ||
      legacyStatus === 'Preparing' ||
      legacyStatus === 'Served' ||
      legacyStatus === 'Cancelled'
    ) {
      normalizedStatus = legacyStatus;
    } else if (legacyStatus === 'Sent') {
      normalizedStatus = 'Placed';
    }

    const createdAtIso = raw.createdAt || new Date().toISOString();
    const createdDate = new Date(createdAtIso);
    const fallbackDate = Number.isNaN(createdDate.getTime())
      ? new Date().toISOString().slice(0, 10)
      : `${createdDate.getFullYear()}-${String(createdDate.getMonth() + 1).padStart(2, '0')}-${String(createdDate.getDate()).padStart(2, '0')}`;

    return {
      id: raw.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ref: raw.ref || 'PHZ-0000',
      createdAt: createdAtIso,
      orderDate:
        typeof raw.orderDate === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(raw.orderDate)
          ? raw.orderDate
          : fallbackDate,
      zoneId: raw.zoneId || 'ground',
      zoneLabel: raw.zoneLabel || 'Ground',
      tableLabel: raw.tableLabel || '',
      customerName: raw.customerName || '',
      customerPhone: raw.customerPhone || '',
      note: raw.note || '',
      items: Array.isArray(raw.items) ? raw.items : [],
      total: typeof raw.total === 'number' ? raw.total : 0,
      status: normalizedStatus,
      paymentStatus: raw.paymentStatus === 'Paid' ? 'Paid' : 'Pending',
      paymentMethod: raw.paymentMethod,
      whatsappMessage: raw.whatsappMessage || '',
      whatsappUrl: raw.whatsappUrl || '',
    };
  });
}

export function saveOrders(orders: OrderRecord[]): void {
  safeWrite(KEYS.orders, orders);
}

export function isAdminSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(KEYS.adminSession) === 'true';
  } catch {
    return false;
  }
}

export function setAdminSessionUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(KEYS.adminSession, 'true');
    } else {
      sessionStorage.removeItem(KEYS.adminSession);
    }
  } catch {
    // Ignore sessionStorage errors
  }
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
  const headers = [
    'Order Ref',
    'Date & Time',
    'Floor',
    'Table / Spot',
    'Customer',
    'Phone',
    'Items',
    `Total (${currency})`,
    'Order Status',
    'Payment Status',
    'Payment Method',
    'Note',
  ];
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
      order.paymentStatus,
      order.paymentMethod || '',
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
