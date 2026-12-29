import {FormEvent, useEffect, useMemo, useState} from 'react';
import {Calendar, Clock, Download, ExternalLink, Lock, Plus, Search, Send, Trash2, X} from 'lucide-react';
import {getLocalDateKey} from '../firebase';
import {
  CafeSettings,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../types';
import {downloadOrdersCsv} from '../utils/storage';
import {
  buildPaidConfirmationMessage,
  buildSixHourSalesMessage,
  buildWhatsAppUrl,
  formatCurrency,
  generateOrderRef,
} from '../utils/whatsapp';

interface OrdersLogViewProps {
  settings: CafeSettings;
  orders: OrderRecord[];
  ordersLoading?: boolean;
  onSelectDateQuery?: (dateKey: string) => void;
  onAddOrder: (record: OrderRecord, options?: {isAdminEntry?: boolean}) => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onUpdatePayment: (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentMethod?: PaymentMethod
  ) => void;
  onDeleteOrder: (orderId: string) => void;
  onLockAdmin: () => void;
  onGoToMenu: () => void;
}

const STATUS_OPTIONS: OrderStatus[] = [
  'Placed',
  'Received',
  'Preparing',
  'Served',
  'Cancelled',
];

const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Card'];

function getOrderDateKey(order: OrderRecord): string {
  if (order.orderDate && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(order.orderDate)) {
    return order.orderDate;
  }
  return getLocalDateKey(order.createdAt);
}

function getOffsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return getLocalDateKey(d);
}

function formatReadableDate(dateKey: string, todayKey: string, yesterdayKey: string): string {
  if (dateKey === todayKey) return 'Today';
  if (dateKey === yesterdayKey) return 'Yesterday';
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function OrdersLogView({
  settings,
  orders,
  ordersLoading = false,
  onSelectDateQuery,
  onAddOrder,
  onUpdateStatus,
  onUpdatePayment,
  onDeleteOrder,
  onLockAdmin,
  onGoToMenu,
}: OrdersLogViewProps) {
  const todayKey = useMemo(() => getLocalDateKey(), []);
  const yesterdayKey = useMemo(() => getOffsetDateKey(-1), []);

  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateKey());
  const [zoneFilter, setZoneFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [paymentFilter, setPaymentFilter] = useState<'All' | PaymentStatus>('All');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // 6-hour automated sales summary state
  const REPORT_INTERVAL_MS = 6 * 60 * 60 * 1000;
  const LAST_REPORT_KEY = 'phuzion_last_6h_report_at';
  const [lastReportAt, setLastReportAt] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(LAST_REPORT_KEY));
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Quick manual/WhatsApp order log form
  const [manualZoneId, setManualZoneId] = useState(settings.zones[0]?.id || 'ground');
  const [manualDate, setManualDate] = useState(todayKey);
  const [manualTable, setManualTable] = useState('');
  const [manualCustomer, setManualCustomer] = useState('');
  const [manualItemsText, setManualItemsText] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualStatus, setManualStatus] = useState<OrderStatus>('Received');
  const [manualPaymentStatus, setManualPaymentStatus] = useState<PaymentStatus>('Paid');
  const [manualMethod, setManualMethod] = useState<PaymentMethod>('UPI');
  const [manualError, setManualError] = useState('');

  useEffect(() => {
    if (selectedDate !== 'ALL' && onSelectDateQuery) {
      onSelectDateQuery(selectedDate);
    }
  }, [selectedDate, onSelectDateQuery]);

  // Orders scoped to selected date (or all loaded orders)
  const dayOrders = useMemo(() => {
    if (selectedDate === 'ALL') return orders;
    return orders.filter((o) => getOrderDateKey(o) === selectedDate);
  }, [orders, selectedDate]);

  // Filtered table rows within selected date
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dayOrders.filter((order) => {
      if (zoneFilter !== 'All' && order.zoneId !== zoneFilter) return false;
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (paymentFilter !== 'All' && order.paymentStatus !== paymentFilter) return false;
      if (q) {
        const itemsText = order.items.map((i) => i.name).join(' ');
        const hay = `${order.ref} ${order.zoneLabel} ${order.tableLabel} ${order.customerName} ${order.note} ${itemsText}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [dayOrders, zoneFilter, statusFilter, paymentFilter, search]);

  // KPI metrics for selected day / scope
  const metrics = useMemo(() => {
    const nonCancelled = dayOrders.filter((o) => o.status !== 'Cancelled');
    const ordersPlaced = nonCancelled.length;
    const cancelledCount = dayOrders.length - nonCancelled.length;
    const totalSale = nonCancelled.reduce((sum, o) => sum + o.total, 0);
    const ordersReceived = nonCancelled.filter(
      (o) =>
        o.status === 'Received' ||
        o.status === 'Preparing' ||
        o.status === 'Served'
    ).length;

    const paidOrders = nonCancelled.filter((o) => o.paymentStatus === 'Paid');
    const paymentReceived = paidOrders.reduce((sum, o) => sum + o.total, 0);

    const unpaidOrders = nonCancelled.filter((o) => o.paymentStatus !== 'Paid');
    const paymentPending = unpaidOrders.reduce((sum, o) => sum + o.total, 0);

    return {
      totalSale,
      ordersPlaced,
      cancelledCount,
      ordersReceived,
      paidCount: paidOrders.length,
      paymentReceived,
      unpaidCount: unpaidOrders.length,
      paymentPending,
    };
  }, [dayOrders]);

  // Exact item-by-item breakdown for the selected day
  const itemsBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {key: string; name: string; variantLabel?: string; category: string; qty: number; revenue: number}
    >();
    const nonCancelled = dayOrders.filter((o) => o.status !== 'Cancelled');
    let totalUnits = 0;

    for (const order of nonCancelled) {
      for (const item of order.items) {
        const key = `${item.name.trim().toLowerCase()}__${(item.variantLabel || '').trim().toLowerCase()}`;
        const existing = map.get(key);
        const qty = Number.isFinite(item.quantity) ? item.quantity : 1;
        const revenue = (Number.isFinite(item.unitPrice) ? item.unitPrice : 0) * qty;
        totalUnits += qty;
        if (existing) {
          existing.qty += qty;
          existing.revenue += revenue;
        } else {
          map.set(key, {
            key,
            name: item.name,
            variantLabel: item.variantLabel,
            category: item.category,
            qty,
            revenue,
          });
        }
      }
    }

    const rows = Array.from(map.values()).sort(
      (a, b) => b.qty - a.qty || b.revenue - a.revenue
    );
    return {rows, totalUnits};
  }, [dayOrders]);

  // Daily Sales History across all loaded dates
  const dailyHistory = useMemo(() => {
    const map = new Map<
      string,
      {dateKey: string; ordersCount: number; unitsCount: number; paid: number; pending: number; totalSale: number}
    >();

    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      const dateKey = getOrderDateKey(order);
      const entry = map.get(dateKey) || {
        dateKey,
        ordersCount: 0,
        unitsCount: 0,
        paid: 0,
        pending: 0,
        totalSale: 0,
      };
      entry.ordersCount += 1;
      entry.unitsCount += order.items.reduce((s, i) => s + (i.quantity || 1), 0);
      entry.totalSale += order.total;
      if (order.paymentStatus === 'Paid') {
        entry.paid += order.total;
      } else {
        entry.pending += order.total;
      }
      map.set(dateKey, entry);
    }

    return Array.from(map.values())
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .slice(0, 14);
  }, [orders]);

  // Real last-6-hours sales report
  const sixHourReport = useMemo(() => {
    const cutoff = nowMs - REPORT_INTERVAL_MS;
    const recentOrders = orders.filter((o) => {
      if (o.status === 'Cancelled') return false;
      const t = new Date(o.createdAt).getTime();
      return Number.isFinite(t) && t >= cutoff;
    });
    const totalSale = recentOrders.reduce((s, o) => s + o.total, 0);
    const paidAmount = recentOrders
      .filter((o) => o.paymentStatus === 'Paid')
      .reduce((s, o) => s + o.total, 0);
    const pendingAmount = totalSale - paidAmount;

    const itemMap = new Map<string, {name: string; qty: number}>();
    for (const order of recentOrders) {
      for (const item of order.items) {
        const key = `${item.name}${item.variantLabel ? ` (${item.variantLabel})` : ''}`;
        const prev = itemMap.get(key);
        if (prev) prev.qty += item.quantity || 1;
        else itemMap.set(key, {name: key, qty: item.quantity || 1});
      }
    }
    const topItems = Array.from(itemMap.values()).sort((a, b) => b.qty - a.qty);

    const startTime = new Date(cutoff).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const endTime = new Date(nowMs).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const windowLabel = `${startTime} – ${endTime}`;
    const message = buildSixHourSalesMessage({
      settings,
      ordersCount: recentOrders.length,
      totalSale,
      paidAmount,
      pendingAmount,
      topItems,
      windowLabel,
    });
    const whatsappUrl = buildWhatsAppUrl(settings, message);

    const elapsed = lastReportAt > 0 ? nowMs - lastReportAt : REPORT_INTERVAL_MS;
    const isDue = elapsed >= REPORT_INTERVAL_MS;
    const remainingMs = Math.max(0, REPORT_INTERVAL_MS - elapsed);
    const remHrs = Math.floor(remainingMs / (60 * 60 * 1000));
    const remMins = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));

    return {
      ordersCount: recentOrders.length,
      totalSale,
      paidAmount,
      pendingAmount,
      windowLabel,
      whatsappUrl,
      isDue,
      nextLabel: `${remHrs}h ${remMins}m`,
    };
  }, [orders, nowMs, lastReportAt, settings, REPORT_INTERVAL_MS]);

  const handleMarkReportSent = () => {
    const ts = Date.now();
    setLastReportAt(ts);
    setNowMs(ts);
    try {
      localStorage.setItem(LAST_REPORT_KEY, String(ts));
    } catch {
      // ignore storage errors
    }
  };

  const activeScopeLabel =
    selectedDate === 'ALL'
      ? 'All Days'
      : formatReadableDate(selectedDate, todayKey, yesterdayKey);

  const handleAddManualOrder = (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(manualAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setManualError('Enter a valid order amount.');
      return;
    }
    const zone =
      settings.zones.find((z) => z.id === manualZoneId) || settings.zones[0];
    const itemsSummary = manualItemsText.trim() || 'WhatsApp order';
    const orderDate =
      /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(manualDate) ? manualDate : todayKey;

    const record: OrderRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ref: generateOrderRef(),
      createdAt: new Date().toISOString(),
      orderDate,
      zoneId: zone.id,
      zoneLabel: zone.label,
      tableLabel: manualTable.trim(),
      customerName: manualCustomer.trim(),
      customerPhone: '',
      note: '',
      items: [
        {
          key: 'manual-order',
          itemId: 'manual',
          name: itemsSummary,
          category: 'Manual Entry',
          unitPrice: Math.round(amount),
          quantity: 1,
        },
      ],
      total: Math.round(amount),
      status: manualStatus,
      paymentStatus: manualPaymentStatus,
      paymentMethod: manualPaymentStatus === 'Paid' ? manualMethod : undefined,
      whatsappMessage: '',
      whatsappUrl: '',
    };

    onAddOrder(record, {isAdminEntry: true});
    setManualTable('');
    setManualCustomer('');
    setManualItemsText('');
    setManualAmount('');
    setManualError('');
    setShowAddForm(false);
    if (selectedDate !== 'ALL') {
      setSelectedDate(orderDate);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">
      {/* Header */}
      <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-4xl font-semibold text-[#261E24] leading-tight">
            Orders &amp; Daily Sales
          </h1>
          <p className="text-sm text-[#655B57] leading-relaxed">
            Live backend tracking of total sales, payments collected, and exact items ordered on
            any day. Pick a date below to inspect that day&apos;s orders and item totals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setManualDate(selectedDate === 'ALL' ? todayKey : selectedDate);
              setShowAddForm((prev) => !prev);
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white whitespace-nowrap"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showAddForm ? 'Close Form' : 'Log WhatsApp Order'}</span>
          </button>
          <button
            type="button"
            disabled={dayOrders.length === 0}
            onClick={() => downloadOrdersCsv(dayOrders, settings.currency)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#261E24] disabled:opacity-45 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onLockAdmin}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#655B57] hover:text-[#261E24] whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Date Picker Bar */}
      <div className="bg-white border border-[#E4DDD5] rounded-xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EDE7]">
            {[
              {key: todayKey, label: 'Today'},
              {key: yesterdayKey, label: 'Yesterday'},
              {key: 'ALL', label: 'All Days'},
            ].map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setSelectedDate(option.key)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  selectedDate === option.key
                    ? 'bg-white text-[#261E24] shadow-xs'
                    : 'text-[#655B57] hover:text-[#261E24]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[40px] rounded-lg border border-[#E4DDD5] bg-[#FAF8F6] text-xs text-[#261E24]">
            <Calendar className="w-3.5 h-3.5 text-[#655B57]" />
            <input
              type="date"
              aria-label="Select sales date"
              value={selectedDate === 'ALL' ? todayKey : selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="bg-transparent font-mono-num text-xs focus:outline-none"
            />
          </label>
        </div>

        <p className="text-xs text-[#655B57]">
          Showing <span className="font-medium text-[#261E24]">{activeScopeLabel}</span>
          {selectedDate !== 'ALL' && selectedDate !== todayKey && selectedDate !== yesterdayKey
            ? ` (${selectedDate})`
            : ''}
          {ordersLoading ? ' · Loading...' : ''}
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4DDD5] rounded-xl p-5">
          <p className="text-xs text-[#655B57]">Total Sale ({activeScopeLabel})</p>
          <p className="text-3xl font-semibold font-mono-num text-[#261E24] mt-1">
            {formatCurrency(metrics.totalSale, settings.currency)}
          </p>
          <p className="text-[11px] text-[#655B57] mt-1 font-mono-num">
            {metrics.ordersPlaced} {metrics.ordersPlaced === 1 ? 'order' : 'orders'} placed
            {metrics.cancelledCount > 0 ? ` · ${metrics.cancelledCount} cancelled` : ''}
          </p>
        </div>

        <div className="bg-white border border-[#E4DDD5] rounded-xl p-5">
          <p className="text-xs text-[#655B57]">Payment Received</p>
          <p className="text-3xl font-semibold font-mono-num text-[#166534] mt-1">
            {formatCurrency(metrics.paymentReceived, settings.currency)}
          </p>
          <p className="text-[11px] text-[#655B57] mt-1 font-mono-num">
            {metrics.paidCount} paid {metrics.paidCount === 1 ? 'order' : 'orders'}
          </p>
        </div>

        <div className="bg-white border border-[#E4DDD5] rounded-xl p-5">
          <p className="text-xs text-[#655B57]">Payment Pending</p>
          <p className="text-3xl font-semibold font-mono-num text-[#261E24] mt-1">
            {formatCurrency(metrics.paymentPending, settings.currency)}
          </p>
          <p className="text-[11px] text-[#655B57] mt-1 font-mono-num">
            {metrics.unpaidCount} unpaid {metrics.unpaidCount === 1 ? 'order' : 'orders'}
          </p>
        </div>

        <div className="bg-white border border-[#E4DDD5] rounded-xl p-5">
          <p className="text-xs text-[#655B57]">Orders Received</p>
          <p className="text-3xl font-semibold font-mono-num text-[#261E24] mt-1">
            {metrics.ordersReceived}
          </p>
          <p className="text-[11px] text-[#655B57] mt-1 font-mono-num">
            {itemsBreakdown.totalUnits} total {itemsBreakdown.totalUnits === 1 ? 'item' : 'items'} ordered
          </p>
        </div>
      </div>

      {/* 6-Hour Sales Report Strip */}
      <section className="bg-[#FDF9F3] border border-[#E4D5BF] rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7D6548]">
            <Clock className="w-3.5 h-3.5" />
            <span>
              6-Hour Sales Report · {sixHourReport.windowLabel}
            </span>
          </div>
          <p className="text-sm text-[#261E24] font-mono-num">
            <span className="font-semibold">
              {formatCurrency(sixHourReport.totalSale, settings.currency)}
            </span>{' '}
            across {sixHourReport.ordersCount}{' '}
            {sixHourReport.ordersCount === 1 ? 'order' : 'orders'}
            <span className="text-[#655B57]">
              {' · '}Paid {formatCurrency(sixHourReport.paidAmount, settings.currency)}
              {' · '}Pending {formatCurrency(sixHourReport.pendingAmount, settings.currency)}
            </span>
          </p>
          <p className="text-[11px] text-[#655B57]">
            {sixHourReport.isDue
              ? 'Your 6-hour report is ready to send on WhatsApp.'
              : `Next 6-hour reminder in ${sixHourReport.nextLabel}.`}
          </p>
        </div>

        <a
          href={sixHourReport.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleMarkReportSent}
          className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send 6-Hr Report on WhatsApp</span>
        </a>
      </section>

      {/* Add Manual / WhatsApp Order Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddManualOrder}
          className="bg-white border border-[#E4DDD5] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#261E24]">
              Log Received WhatsApp Order
            </h2>
            <span className="text-xs text-[#655B57]">Saves directly to live backend</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              className="min-h-[42px] px-3 py-2 text-sm font-mono-num bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            />

            <select
              value={manualZoneId}
              onChange={(e) => setManualZoneId(e.target.value)}
              className="min-h-[42px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            >
              {settings.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label} Floor
                </option>
              ))}
            </select>

            <input
              type="text"
              value={manualTable}
              onChange={(e) => setManualTable(e.target.value)}
              placeholder="Table (e.g. Table 3)"
              className="min-h-[42px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            />

            <input
              type="text"
              value={manualCustomer}
              onChange={(e) => setManualCustomer(e.target.value)}
              placeholder="Customer name (optional)"
              className="min-h-[42px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            />

            <input
              type="number"
              min={1}
              value={manualAmount}
              onChange={(e) => {
                setManualAmount(e.target.value);
                if (manualError) setManualError('');
              }}
              placeholder={`Total Amount (${settings.currency})`}
              className="min-h-[42px] px-3 py-2 text-sm font-mono-num bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={manualItemsText}
              onChange={(e) => setManualItemsText(e.target.value)}
              placeholder="Items summary (e.g. 2x Masala Maggie, 1x Paneer Pizza)"
              className="sm:col-span-2 min-h-[42px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            />

            <select
              value={manualStatus}
              onChange={(e) => setManualStatus(e.target.value as OrderStatus)}
              className="min-h-[42px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  Status: {s}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <select
                value={manualPaymentStatus}
                onChange={(e) => setManualPaymentStatus(e.target.value as PaymentStatus)}
                className="flex-1 min-h-[42px] px-2.5 py-2 text-xs bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
              {manualPaymentStatus === 'Paid' && (
                <select
                  value={manualMethod}
                  onChange={(e) => setManualMethod(e.target.value as PaymentMethod)}
                  className="w-20 min-h-[42px] px-2 py-2 text-xs bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {manualError && <p className="text-xs text-[#B91C1C]">{manualError}</p>}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#261E24]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 text-xs font-medium rounded-lg bg-[#166534] hover:bg-[#14532d] text-white"
            >
              Save Order
            </button>
          </div>
        </form>
      )}

      {/* Items Ordered Breakdown + Daily History */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6 items-start">
        <section className="bg-white border border-[#E4DDD5] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFEAE4] flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#261E24]">
              What Was Ordered · {activeScopeLabel}
            </h2>
            <span className="text-xs font-mono-num text-[#655B57] shrink-0">
              {itemsBreakdown.totalUnits} qty sold
            </span>
          </div>

          {itemsBreakdown.rows.length === 0 ? (
            <div className="py-10 px-5 text-center text-sm text-[#655B57]">
              No items ordered for {activeScopeLabel}.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#FAF8F6]">
                  <tr className="border-b border-[#E4DDD5] text-xs font-medium text-[#655B57]">
                    <th className="py-2.5 px-5">Item</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-5 text-right">Sale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EEE8] text-sm">
                  {itemsBreakdown.rows.map((row) => (
                    <tr key={row.key} className="hover:bg-[#FAF8F6]/70">
                      <td className="py-2.5 px-5">
                        <p className="font-medium text-[#261E24]">
                          {row.name}
                          {row.variantLabel ? ` (${row.variantLabel})` : ''}
                        </p>
                        <p className="text-[11px] text-[#655B57]">{row.category}</p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#261E24]">
                        {row.qty}
                      </td>
                      <td className="py-2.5 px-5 text-right font-mono-num text-[#261E24]">
                        {formatCurrency(row.revenue, settings.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-[#E4DDD5] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFEAE4] flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#261E24]">
              Daily Sales Summary
            </h2>
            <span className="text-xs text-[#655B57] shrink-0">Click a day to inspect</span>
          </div>

          {dailyHistory.length === 0 ? (
            <div className="py-10 px-5 text-center text-sm text-[#655B57]">
              Daily totals will appear here once orders are placed.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#FAF8F6]">
                  <tr className="border-b border-[#E4DDD5] text-xs font-medium text-[#655B57]">
                    <th className="py-2.5 px-5">Date</th>
                    <th className="py-2.5 px-2 text-right">Orders</th>
                    <th className="py-2.5 px-2 text-right">Paid</th>
                    <th className="py-2.5 px-5 text-right">Total Sale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EEE8] text-sm">
                  {dailyHistory.map((day) => {
                    const active = selectedDate === day.dateKey;
                    return (
                      <tr
                        key={day.dateKey}
                        onClick={() => setSelectedDate(day.dateKey)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#FDF9F3]' : 'hover:bg-[#FAF8F6]'
                        }`}
                      >
                        <td className="py-2.5 px-5 whitespace-nowrap">
                          <p className="font-medium text-[#261E24]">
                            {formatReadableDate(day.dateKey, todayKey, yesterdayKey)}
                          </p>
                          <p className="text-[11px] font-mono-num text-[#655B57]">
                            {day.dateKey}
                          </p>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-num text-[#261E24]">
                          {day.ordersCount}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-num text-[#166534]">
                          {formatCurrency(day.paid, settings.currency)}
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono-num font-semibold text-[#261E24]">
                          {formatCurrency(day.totalSale, settings.currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Filters & Itemized Orders Table */}
      <section className="bg-white border border-[#E4DDD5] rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#EFEAE4] flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8E837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ref, floor, table, or item..."
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EDE7]">
              <button
                type="button"
                onClick={() => setZoneFilter('All')}
                className={`px-3 py-1 text-xs font-medium rounded-md ${
                  zoneFilter === 'All' ? 'bg-white text-[#261E24] shadow-xs' : 'text-[#655B57]'
                }`}
              >
                All Floors
              </button>
              {settings.zones.map((zone) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setZoneFilter(zone.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md ${
                    zoneFilter === zone.id ? 'bg-white text-[#261E24] shadow-xs' : 'text-[#655B57]'
                  }`}
                >
                  {zone.label}
                </button>
              ))}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[38px] px-3 py-1.5 text-xs bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            >
              <option value="All">All Statuses</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) =>
                setPaymentFilter(e.target.value as 'All' | PaymentStatus)
              }
              className="min-h-[38px] px-3 py-1.5 text-xs bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
            >
              <option value="All">All Payments</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>

        {dayOrders.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#261E24]">
              No orders recorded for {activeScopeLabel}
            </h2>
            <p className="text-sm text-[#655B57] max-w-md mx-auto">
              Orders placed by customers from any phone appear here automatically in real time. You
              can also log a WhatsApp order manually above.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium"
              >
                Log WhatsApp Order
              </button>
              <button
                type="button"
                onClick={onGoToMenu}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#261E24] text-xs font-medium"
              >
                Browse Order Menu
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-[#655B57]">
            No orders match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DDD5] bg-[#FAF8F6] text-xs font-medium text-[#655B57]">
                  <th className="py-3 px-4 sm:px-5">Order &amp; Date</th>
                  <th className="py-3 px-3">Floor / Table</th>
                  <th className="py-3 px-3">Items</th>
                  <th className="py-3 px-3 text-right">Total</th>
                  <th className="py-3 px-3">Order Status</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EEE8] text-sm align-top">
                {filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FAF8F6]/60">
                    <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
                      <p className="font-mono-num font-medium text-[#261E24]">#{order.ref}</p>
                      <p className="text-xs text-[#655B57]">
                        {new Date(order.createdAt).toLocaleString([], {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <p className="font-medium text-[#261E24]">{order.zoneLabel}</p>
                      <p className="text-xs text-[#655B57]">
                        {order.tableLabel || 'General seating'}
                        {order.customerName ? ` · ${order.customerName}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 min-w-[200px]">
                      <p className="text-xs text-[#261E24] leading-relaxed">
                        {order.items
                          .map(
                            (i) =>
                              `${i.quantity > 1 ? `${i.quantity}x ` : ''}${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ''}`
                          )
                          .join(', ')}
                      </p>
                      {order.note && (
                        <p className="text-xs text-[#655B57] mt-0.5">Note: {order.note}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num font-medium text-[#261E24] whitespace-nowrap">
                      {formatCurrency(order.total, settings.currency)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <select
                        value={order.status}
                        aria-label={`Order status for ${order.ref}`}
                        onChange={(e) =>
                          onUpdateStatus(order.id, e.target.value as OrderStatus)
                        }
                        className="min-h-[34px] px-2 py-1 text-xs bg-white border border-[#E4DDD5] rounded-md text-[#261E24] focus:outline-none focus:border-[#261E24]"
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePayment(
                                order.id,
                                order.paymentStatus === 'Paid' ? 'Pending' : 'Paid',
                                order.paymentStatus === 'Paid'
                                  ? undefined
                                  : order.paymentMethod ||
                                    (order.preferredPayment === 'Cash' ? 'Cash' : 'UPI')
                              )
                            }
                            className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                              order.paymentStatus === 'Paid'
                                ? 'bg-[#166534] border-[#166534] text-white'
                                : 'bg-white border-[#D8CFC6] text-[#261E24] hover:bg-[#FAF8F6]'
                            }`}
                          >
                            {order.paymentStatus === 'Paid' ? 'Paid' : 'Mark Paid'}
                          </button>
                          {order.paymentStatus === 'Paid' && (
                            <select
                              value={order.paymentMethod || 'UPI'}
                              aria-label={`Payment method for ${order.ref}`}
                              onChange={(e) =>
                                onUpdatePayment(
                                  order.id,
                                  'Paid',
                                  e.target.value as PaymentMethod
                                )
                              }
                              className="min-h-[32px] px-1.5 py-1 text-xs bg-white border border-[#E4DDD5] rounded-md text-[#261E24] focus:outline-none focus:border-[#261E24]"
                            >
                              {PAYMENT_METHODS.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {order.paymentStatus === 'Paid' && (
                          <a
                            href={(() => {
                              const msg = buildPaidConfirmationMessage({
                                settings,
                                ref: order.ref,
                                zoneLabel: order.zoneLabel,
                                tableLabel: order.tableLabel,
                                total: order.total,
                                paymentMethod: order.paymentMethod || 'UPI',
                              });
                              const customerDigits = (order.customerPhone || '').replace(/\D/g, '');
                              if (customerDigits.length >= 10) {
                                const cc = settings.countryCode.replace(/\D/g, '') || '91';
                                const fullPhone =
                                  customerDigits.length === 10
                                    ? `${cc}${customerDigits}`
                                    : customerDigits;
                                return `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`;
                              }
                              return buildWhatsAppUrl(settings, msg);
                            })()}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Send verified PAID confirmation on WhatsApp"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#166534] hover:underline underline-offset-4"
                          >
                            <span>Send Paid</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {order.paymentStatus !== 'Paid' && order.whatsappUrl && (
                          <a
                            href={order.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open order in WhatsApp"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#655B57] hover:text-[#261E24] hover:underline underline-offset-4"
                          >
                            <span>Order</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteOrder(order.id)}
                          aria-label={`Delete order ${order.ref}`}
                          className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-md text-[#655B57] hover:text-[#B91C1C] hover:bg-[#FAF8F6]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
