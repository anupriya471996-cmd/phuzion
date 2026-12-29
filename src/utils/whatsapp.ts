import {CafeSettings, CartItem, FloorZone} from '../types';

export function getWhatsAppDigits(settings: CafeSettings): string {
  const cc = settings.countryCode.replace(/\D/g, '');
  const num = settings.whatsappNumber.replace(/\D/g, '');
  if (!num) return '';
  if (cc && num.startsWith(cc) && num.length > 10) {
    return num;
  }
  return `${cc}${num}`;
}

export function formatDisplayPhone(settings: CafeSettings): string {
  const cc = settings.countryCode.replace(/\D/g, '');
  const num = settings.whatsappNumber.replace(/\D/g, '');
  if (!num) return 'Not set';
  if (num.length === 10) {
    return `+${cc || '91'} ${num.slice(0, 5)} ${num.slice(5)}`;
  }
  return `+${cc}${num}`;
}

export function formatCurrency(amount: number, currency: string): string {
  return `${currency}${Math.round(amount)}`;
}

export function generateOrderRef(): string {
  const code = Math.floor(1000 + Math.random() * 9000);
  return `PHZ-${code}`;
}

export function getEffectiveBaseUrl(settings: CafeSettings): string {
  const custom = settings.publicBaseUrl.trim();
  if (custom) {
    return custom.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const cleanPath = window.location.pathname.replace(/\/+$/, '');
    return `${window.location.origin}${cleanPath}`;
  }
  return '';
}

export function buildZoneMenuUrl(baseUrl: string, zoneSlug: string, tableLabel?: string): string {
  const params = new URLSearchParams();
  params.set('zone', zoneSlug);
  const trimmedTable = tableLabel?.trim();
  if (trimmedTable) {
    params.set('table', trimmedTable);
  }
  const normalizedBase = baseUrl ? baseUrl.replace(/\/+$/, '') : '';
  return `${normalizedBase}/?${params.toString()}`;
}

export function buildOrderMessage(params: {
  settings: CafeSettings;
  ref: string;
  zone: FloorZone;
  tableLabel?: string;
  customerName?: string;
  customerPhone?: string;
  note?: string;
  items: CartItem[];
  total: number;
}): string {
  const {
    settings,
    ref,
    zone,
    tableLabel,
    customerName,
    customerPhone,
    note,
    items,
    total,
  } = params;

  const lines: string[] = [
    `*NEW ORDER — ${settings.name.toUpperCase()} (${settings.tagline})*`,
    `Order Ref: #${ref}`,
    `Floor / Zone: ${zone.label} Floor`,
  ];

  if (tableLabel && tableLabel.trim()) {
    lines.push(`Table / Spot: ${tableLabel.trim()}`);
  }
  if (customerName && customerName.trim()) {
    lines.push(`Name: ${customerName.trim()}`);
  }
  if (customerPhone && customerPhone.trim()) {
    lines.push(`Phone: ${customerPhone.trim()}`);
  }

  lines.push('');
  lines.push('*Items Ordered:*');
  for (const item of items) {
    const variantSuffix = item.variantLabel ? ` (${item.variantLabel})` : '';
    const lineTotal = item.unitPrice * item.quantity;
    lines.push(`• ${item.quantity}x ${item.name}${variantSuffix} — ${formatCurrency(lineTotal, settings.currency)}`);
  }

  lines.push('');
  lines.push(`*Total: ${formatCurrency(total, settings.currency)}*`);

  if (note && note.trim()) {
    lines.push(`Special Note: ${note.trim()}`);
  }

  return lines.join('\n');
}

export function buildPaidConfirmationMessage(params: {
  settings: CafeSettings;
  ref: string;
  zoneLabel: string;
  tableLabel?: string;
  total: number;
  paymentMethod?: string;
}): string {
  const {settings, ref, zoneLabel, tableLabel, total, paymentMethod} = params;
  const location = tableLabel && tableLabel.trim()
    ? `${zoneLabel} Floor · ${tableLabel.trim()}`
    : `${zoneLabel} Floor`;
  return [
    `*PAYMENT RECEIVED — ${settings.name.toUpperCase()}*`,
    `Order Ref: #${ref}`,
    `Location: ${location}`,
    `Amount Paid: ${formatCurrency(total, settings.currency)}`,
    `Method: ${paymentMethod || 'UPI'}`,
    `Status: PAID (Verified)`,
  ].join('\n');
}

export function buildUpiPayUrl(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  orderRef: string;
  appScheme?: 'gpay' | 'phonepe' | 'paytm' | 'upi';
}): string {
  // Keep '@' unencoded in pa and omit 'tr' so personal/merchant VPAs like @ptaxis open reliably across apps
  const pa = params.upiId.trim().replace(/\s+/g, '');
  const pn = encodeURIComponent(params.payeeName.trim() || 'Phuzion');
  const am = Math.max(1, Math.round(params.amount)).toFixed(2);
  const tn = encodeURIComponent(`Order ${params.orderRef}`);
  const query = `pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;

  const isAndroid =
    typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  if (isAndroid && params.appScheme && params.appScheme !== 'upi') {
    const pkgMap: Record<'gpay' | 'phonepe' | 'paytm', string> = {
      gpay: 'com.google.android.apps.nbu.paisa.user',
      phonepe: 'com.phonepe.app',
      paytm: 'net.one97.paytm',
    };
    const fallback = encodeURIComponent(`upi://pay?${query}`);
    return `intent://pay?${query}#Intent;scheme=upi;package=${pkgMap[params.appScheme]};S.browser_fallback_url=${fallback};end`;
  }

  return `upi://pay?${query}`;
}

export function buildSixHourSalesMessage(params: {
  settings: CafeSettings;
  ordersCount: number;
  totalSale: number;
  paidAmount: number;
  pendingAmount: number;
  topItems: {name: string; qty: number}[];
  windowLabel: string;
}): string {
  const {settings, ordersCount, totalSale, paidAmount, pendingAmount, topItems, windowLabel} =
    params;

  const lines = [
    `*6-HOUR SALES SUMMARY — ${settings.name.toUpperCase()}*`,
    `Window: ${windowLabel}`,
    `Total Orders: ${ordersCount}`,
    `Total Sale: ${formatCurrency(totalSale, settings.currency)}`,
    `Payment Received: ${formatCurrency(paidAmount, settings.currency)}`,
    `Payment Pending: ${formatCurrency(pendingAmount, settings.currency)}`,
  ];

  if (topItems.length > 0) {
    lines.push('');
    lines.push('*Top Items:*');
    for (const item of topItems.slice(0, 6)) {
      lines.push(`• ${item.qty}x ${item.name}`);
    }
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(settings: CafeSettings, message: string): string {
  const digits = getWhatsAppDigits(settings);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppZoneGreetingUrl(
  settings: CafeSettings,
  zone: FloorZone,
  menuUrl: string,
  tableLabel?: string
): string {
  const locationParts = [`${zone.label} Floor`];
  if (tableLabel && tableLabel.trim()) {
    locationParts.push(`Table: ${tableLabel.trim()}`);
  }
  const message = [
    `Hi ${settings.name} ${settings.tagline}!`,
    `I am ordering from *${locationParts.join(' · ')}*.`,
    '',
    `View menu & pick items here:`,
    menuUrl,
    '',
    `Please send confirmation once ready.`,
  ].join('\n');

  return buildWhatsAppUrl(settings, message);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'item';
}
