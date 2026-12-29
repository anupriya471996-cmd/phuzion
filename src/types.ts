export type MenuSection = 'Food Menu' | 'Cafe Menu';

export interface MenuVariant {
  label: string;
  price: number;
}

export type HighlightLabel = 'Bestseller' | "Chef's Pick" | 'Popular' | 'New';

export interface MenuItem {
  id: string;
  name: string;
  section: MenuSection;
  category: string;
  price: number;
  variants?: MenuVariant[];
  note?: string;
  emoji?: string;
  featured?: boolean;
  highlightLabel?: HighlightLabel;
  available: boolean;
}

export interface FloorZone {
  id: string;
  slug: string;
  label: string;
  subtitle: string;
}

export interface CafeSettings {
  name: string;
  tagline: string;
  countryCode: string;
  whatsappNumber: string;
  currency: string;
  address: string;
  greetingNote: string;
  zones: FloorZone[];
  publicBaseUrl: string;
  upiId?: string;
  adminPin: string;
}

export interface CartItem {
  key: string; // `${itemId}__${variantLabel || 'base'}`
  itemId: string;
  name: string;
  category: string;
  variantLabel?: string;
  unitPrice: number;
  quantity: number;
}

export type OrderStatus = 'Placed' | 'Received' | 'Preparing' | 'Served' | 'Cancelled';
export type PaymentStatus = 'Pending' | 'Paid';
export type PaymentMethod = 'UPI' | 'Cash' | 'Card';
export type PaymentChoice = 'UPI' | 'Cash';

export interface OrderRecord {
  id: string;
  ref: string;
  createdAt: string;
  orderDate?: string;
  zoneId: string;
  zoneLabel: string;
  tableLabel: string;
  customerName: string;
  customerPhone: string;
  note: string;
  items: CartItem[];
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  preferredPayment?: PaymentChoice;
  paymentApp?: string;
  whatsappMessage: string;
  whatsappUrl: string;
}

export type AppView = 'menu' | 'qr' | 'studio' | 'orders';
