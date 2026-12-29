import {useMemo, useState} from 'react';
import {Download, ExternalLink, Search, Trash2} from 'lucide-react';
import {CafeSettings, OrderRecord, OrderStatus} from '../types';
import {downloadOrdersCsv} from '../utils/storage';
import {formatCurrency} from '../utils/whatsapp';

interface OrdersLogViewProps {
  settings: CafeSettings;
  orders: OrderRecord[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onClearOrders: () => void;
  onGoToMenu: () => void;
}

const STATUS_OPTIONS: OrderStatus[] = ['Sent', 'Preparing', 'Served', 'Cancelled'];

export function OrdersLogView({
  settings,
  orders,
  onUpdateStatus,
  onClearOrders,
  onGoToMenu,
}: OrdersLogViewProps) {
  const [zoneFilter, setZoneFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (zoneFilter !== 'All' && order.zoneId !== zoneFilter) return false;
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (q) {
        const itemsText = order.items.map((i) => i.name).join(' ');
        const hay = `${order.ref} ${order.zoneLabel} ${order.tableLabel} ${order.customerName} ${itemsText}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [orders, zoneFilter, statusFilter, search]);

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const revenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const avg = validOrders.length > 0 ? revenue / validOrders.length : 0;
    const floorCounts = new Map<string, number>();
    for (const o of validOrders) {
      floorCounts.set(o.zoneLabel, (floorCounts.get(o.zoneLabel) ?? 0) + 1);
    }
    let topFloor = '—';
    let maxCount = 0;
    for (const [floor, count] of floorCounts.entries()) {
      if (count > maxCount) {
        maxCount = count;
        topFloor = floor;
      }
    }
    return {
      totalOrders: orders.length,
      revenue,
      avg,
      topFloor,
    };
  }, [orders]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">
      <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-4xl font-semibold text-[#261E24] leading-tight">
            WhatsApp Order Log
          </h1>
          <p className="text-sm text-[#655B57] leading-relaxed">
            Orders initiated from this device are stored locally here for quick reference,
            status tracking, and CSV export. Live incoming alerts arrive directly inside WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={() => downloadOrdersCsv(orders, settings.currency)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#261E24] disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={onClearOrders}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#655B57] hover:text-[#B91C1C] disabled:opacity-45"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Log</span>
          </button>
        </div>
      </section>

      {/* Real Computed Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4DDD5] rounded-xl p-5">
          <p className="text-xs text-[#655B57]">Orders logged</p>
          <p className="text-2xl font-semibold font-mono-num text-[#261E24] mt-1">
            {metrics.totalOrders}
          </p>
        </div>
        <div className="bg-white border border-[#E4DDD5] rounded-xl p-5">
          <p className="text-xs text-[#655B57]">Order value</p>
          <p className="text-2xl font-semibold font-mono-num text-[#261E24] mt-1">
            {formatCurrency(metrics.revenue, settings.currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4DDD5] rounded-xl p-5">
          <p className="text-xs text-[#655B57]">Average ticket</p>
          <p className="text-2xl font-semibold font-mono-num text-[#261E24] mt-1">
            {formatCurrency(metrics.avg, settings.currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4DDD5] rounded-xl p-5">
          <p className="text-xs text-[#655B57]">Most active floor</p>
          <p className="text-2xl font-display font-semibold text-[#261E24] mt-0.5">
            {metrics.topFloor}
          </p>
        </div>
      </div>

      {/* Filters & Orders Table */}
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
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#261E24]">
              No orders logged yet
            </h2>
            <p className="text-sm text-[#655B57] max-w-md mx-auto">
              Once a guest selects items from the menu and taps Send Order on WhatsApp, it will
              appear here with its floor, table label, and itemized total.
            </p>
            <button
              type="button"
              onClick={onGoToMenu}
              className="mt-2 min-h-[42px] px-5 py-2 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium"
            >
              Browse Order Menu
            </button>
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
                  <th className="py-3 px-4 sm:px-5">Order &amp; Time</th>
                  <th className="py-3 px-3">Floor / Table</th>
                  <th className="py-3 px-3">Items</th>
                  <th className="py-3 px-3 text-right">Total</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 sm:px-5 text-right">WhatsApp</th>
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
                    <td className="py-3.5 px-3 min-w-[220px]">
                      <p className="text-xs text-[#261E24] leading-relaxed">
                        {order.items
                          .map(
                            (i) =>
                              `${i.quantity}x ${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ''}`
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
                        aria-label={`Status for order ${order.ref}`}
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
                    <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                      <a
                        href={order.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#166534] hover:underline underline-offset-4"
                      >
                        <span>Resend</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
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
