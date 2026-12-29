import type {User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  getLocalDateKey,
  handleFirestoreError,
  isBootstrappedAdminUser,
  OperationType,
} from '../firebase';
import type {
  CafeSettings,
  CartItem,
  FloorZone,
  MenuItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../types';

const ORDERS_COL = 'orders';
const CATALOG_COL = 'catalog';
const ADMINS_COL = 'admins';

function clip(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

function sanitizeId(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `ord-${Date.now()}`;
}

function sanitizeRef(value: string): string {
  const cleaned = value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
  return cleaned || 'PHZ-0000';
}

function sanitizeWhatsappUrl(url: string | undefined): string {
  const trimmed = (url ?? '').trim().slice(0, 4000);
  if (!trimmed) return '';
  return trimmed.startsWith('https://wa.me/') ? trimmed : '';
}

function toIsoString(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value) {
    try {
      return (value as Timestamp).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  if (typeof value === 'string' && value.trim()) return value;
  return new Date().toISOString();
}

function sanitizeCartItems(items: CartItem[]): CartItem[] {
  return items.slice(0, 40).map((item) => {
    const clean: CartItem = {
      key: clip(item.key, 120) || 'item',
      itemId: clip(item.itemId, 80) || 'item',
      name: clip(item.name, 120) || 'Menu Item',
      category: clip(item.category, 60) || 'General',
      unitPrice: Number.isFinite(item.unitPrice) ? Math.max(0, Math.round(item.unitPrice)) : 0,
      quantity: Number.isFinite(item.quantity) ? Math.max(1, Math.round(item.quantity)) : 1,
    };
    if (item.variantLabel && item.variantLabel.trim()) {
      clean.variantLabel = clip(item.variantLabel, 40);
    }
    return clean;
  });
}

function sanitizeMenuItems(items: MenuItem[]): MenuItem[] {
  return items.slice(0, 250).map((item) => {
    const clean: Record<string, unknown> = {
      id: sanitizeId(item.id),
      name: clip(item.name, 100) || 'Item',
      section: item.section === 'Cafe Menu' ? 'Cafe Menu' : 'Food Menu',
      category: clip(item.category, 60) || 'Specials',
      price: Number.isFinite(item.price) ? Math.max(0, Math.round(item.price)) : 0,
      available: Boolean(item.available),
    };
    if (item.note && item.note.trim()) clean.note = clip(item.note, 200);
    if (item.emoji && item.emoji.trim()) clean.emoji = clip(item.emoji, 12);
    if (item.featured) clean.featured = true;
    if (item.highlightLabel) clean.highlightLabel = item.highlightLabel;
    if (Array.isArray(item.variants) && item.variants.length > 0) {
      clean.variants = item.variants.slice(0, 10).map((v) => ({
        label: clip(v.label, 24) || 'Regular',
        price: Number.isFinite(v.price) ? Math.max(0, Math.round(v.price)) : 0,
      }));
    }
    return clean as unknown as MenuItem;
  });
}

function sanitizeZones(zones: FloorZone[]): FloorZone[] {
  return zones.slice(0, 20).map((z) => ({
    id: sanitizeId(z.id),
    slug: sanitizeId(z.slug || z.label.toLowerCase()),
    label: clip(z.label, 64) || 'Main',
    subtitle: clip(z.subtitle, 100) || 'Seating',
  }));
}

function mapDocToOrder(id: string, data: DocumentData): OrderRecord {
  const createdAt = toIsoString(data.createdAt);
  const statusRaw = String(data.status || 'Placed');
  const status: OrderStatus =
    statusRaw === 'Received' ||
    statusRaw === 'Preparing' ||
    statusRaw === 'Served' ||
    statusRaw === 'Cancelled'
      ? statusRaw
      : 'Placed';

  const paymentStatus: PaymentStatus = data.paymentStatus === 'Paid' ? 'Paid' : 'Pending';
  const methodRaw = data.paymentMethod;
  const paymentMethod: PaymentMethod | undefined =
    methodRaw === 'UPI' || methodRaw === 'Cash' || methodRaw === 'Card'
      ? methodRaw
      : undefined;

  return {
    id,
    ref: String(data.ref || 'PHZ-0000'),
    createdAt,
    orderDate:
      typeof data.orderDate === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(data.orderDate)
        ? data.orderDate
        : getLocalDateKey(createdAt),
    zoneId: String(data.zoneId || 'ground'),
    zoneLabel: String(data.zoneLabel || 'Ground'),
    tableLabel: String(data.tableLabel || ''),
    customerName: String(data.customerName || ''),
    customerPhone: String(data.customerPhone || ''),
    note: String(data.note || ''),
    items: Array.isArray(data.items) ? (data.items as CartItem[]) : [],
    total: typeof data.total === 'number' ? data.total : 0,
    status,
    paymentStatus,
    paymentMethod,
    preferredPayment:
      data.preferredPayment === 'UPI' || data.preferredPayment === 'Cash'
        ? data.preferredPayment
        : undefined,
    paymentApp: typeof data.paymentApp === 'string' && data.paymentApp ? data.paymentApp : undefined,
    whatsappMessage: String(data.whatsappMessage || ''),
    whatsappUrl: String(data.whatsappUrl || ''),
  };
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isBootstrappedAdminUser(user)) return true;

  const path = `${ADMINS_COL}/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COL, user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchPublicCatalog(): Promise<{
  menu: MenuItem[] | null;
  settings: Partial<CafeSettings> | null;
}> {
  const [menuResult, settingsResult] = await Promise.allSettled([
    getDoc(doc(db, CATALOG_COL, 'menu')),
    getDoc(doc(db, CATALOG_COL, 'settings')),
  ]);

  let menu: MenuItem[] | null = null;
  let settings: Partial<CafeSettings> | null = null;

  if (menuResult.status === 'fulfilled' && menuResult.value.exists()) {
    const data = menuResult.value.data();
    if (Array.isArray(data.items) && data.items.length > 0) {
      menu = data.items as MenuItem[];
    }
  }

  if (settingsResult.status === 'fulfilled' && settingsResult.value.exists()) {
    const data = settingsResult.value.data();
    settings = {
      name: typeof data.name === 'string' ? data.name : undefined,
      tagline: typeof data.tagline === 'string' ? data.tagline : undefined,
      countryCode: typeof data.countryCode === 'string' ? data.countryCode : undefined,
      whatsappNumber:
        typeof data.whatsappNumber === 'string' ? data.whatsappNumber : undefined,
      currency: typeof data.currency === 'string' ? data.currency : undefined,
      address: typeof data.address === 'string' ? data.address : undefined,
      greetingNote: typeof data.greetingNote === 'string' ? data.greetingNote : undefined,
      publicBaseUrl:
        typeof data.publicBaseUrl === 'string' ? data.publicBaseUrl : undefined,
      upiId: typeof data.upiId === 'string' ? data.upiId : undefined,
      zones:
        Array.isArray(data.zones) && data.zones.length > 0
          ? (data.zones as FloorZone[])
          : undefined,
    };
  }

  return {menu, settings};
}

export async function saveCatalogMenuToCloud(items: MenuItem[]): Promise<void> {
  const path = `${CATALOG_COL}/menu`;
  try {
    await setDoc(doc(db, CATALOG_COL, 'menu'), {
      items: sanitizeMenuItems(items),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCatalogSettingsToCloud(settings: CafeSettings): Promise<void> {
  const path = `${CATALOG_COL}/settings`;
  try {
    await setDoc(doc(db, CATALOG_COL, 'settings'), {
      name: clip(settings.name, 80) || 'Phuzion',
      tagline: clip(settings.tagline, 120),
      countryCode: clip(settings.countryCode.replace(/\D/g, ''), 8) || '91',
      whatsappNumber: clip(settings.whatsappNumber.replace(/\D/g, ''), 20) || '9783390253',
      currency: clip(settings.currency, 8) || '₹',
      address: clip(settings.address, 200),
      greetingNote: clip(settings.greetingNote, 200),
      publicBaseUrl: clip(settings.publicBaseUrl, 240),
      upiId: clip(settings.upiId, 100),
      zones: sanitizeZones(settings.zones),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createOrderInCloud(
  record: OrderRecord,
  options?: {isAdminEntry?: boolean}
): Promise<void> {
  const docId = sanitizeId(record.id);
  const path = `${ORDERS_COL}/${docId}`;
  const safeTotal = Number.isFinite(record.total)
    ? Math.min(500000, Math.max(1, Math.round(record.total)))
    : 1;
  const safeItems = sanitizeCartItems(record.items);
  if (safeItems.length === 0) return;

  const isAdminEntry = Boolean(options?.isAdminEntry);

  const payload: Record<string, unknown> = {
    ref: sanitizeRef(record.ref),
    orderDate:
      record.orderDate && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(record.orderDate)
        ? record.orderDate
        : getLocalDateKey(record.createdAt),
    zoneId: sanitizeId(record.zoneId),
    zoneLabel: clip(record.zoneLabel, 64) || 'Ground',
    tableLabel: clip(record.tableLabel, 64),
    customerName: clip(record.customerName, 100),
    customerPhone: clip(record.customerPhone, 32),
    note: clip(record.note, 300),
    items: safeItems,
    total: safeTotal,
    status: isAdminEntry ? record.status : 'Placed',
    paymentStatus: isAdminEntry ? record.paymentStatus : 'Pending',
    whatsappMessage: clip(record.whatsappMessage, 3000),
    whatsappUrl: sanitizeWhatsappUrl(record.whatsappUrl),
    createdAt: serverTimestamp(),
  };

  if (isAdminEntry && record.paymentStatus === 'Paid' && record.paymentMethod) {
    payload.paymentMethod = record.paymentMethod;
  }
  if (record.preferredPayment === 'UPI' || record.preferredPayment === 'Cash') {
    payload.preferredPayment = record.preferredPayment;
  }
  if (record.paymentApp && record.paymentApp.trim()) {
    payload.paymentApp = clip(record.paymentApp, 32);
  }

  try {
    await setDoc(doc(db, ORDERS_COL, docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeOrdersInCloud(
  onOrders: (orders: OrderRecord[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, ORDERS_COL),
    orderBy('createdAt', 'desc'),
    limit(300)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const orders = snapshot.docs.map((d) => mapDocToOrder(d.id, d.data()));
      onOrders(orders);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ORDERS_COL);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function fetchOrdersByDateFromCloud(
  dateKey: string
): Promise<OrderRecord[]> {
  try {
    const q = query(
      collection(db, ORDERS_COL),
      where('orderDate', '==', dateKey),
      limit(250)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => mapDocToOrder(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ORDERS_COL);
  }
}

export async function updateOrderStatusInCloud(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const docId = sanitizeId(orderId);
  const path = `${ORDERS_COL}/${docId}`;
  try {
    await updateDoc(doc(db, ORDERS_COL, docId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderPaymentInCloud(
  orderId: string,
  paymentStatus: PaymentStatus,
  paymentMethod?: PaymentMethod
): Promise<void> {
  const docId = sanitizeId(orderId);
  const path = `${ORDERS_COL}/${docId}`;
  try {
    await updateDoc(doc(db, ORDERS_COL, docId), {
      paymentStatus,
      paymentMethod:
        paymentStatus === 'Paid' ? paymentMethod || 'UPI' : deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderInCloud(orderId: string): Promise<void> {
  const docId = sanitizeId(orderId);
  const path = `${ORDERS_COL}/${docId}`;
  try {
    await deleteDoc(doc(db, ORDERS_COL, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
