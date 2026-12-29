import {useMemo, useState} from 'react';
import {Banknote, Minus, Plus, Send, Smartphone, Trash2} from 'lucide-react';
import {CafeSettings, CartItem, FloorZone, OrderRecord, PaymentChoice} from '../types';
import {
  buildOrderMessage,
  buildUpiPayUrl,
  buildWhatsAppUrl,
  formatCurrency,
  generateOrderRef,
} from '../utils/whatsapp';

interface OrderBagSheetProps {
  settings: CafeSettings;
  cart: CartItem[];
  activeZone: FloorZone;
  tableLabel: string;
  onChangeZone: (zoneId: string) => void;
  onChangeTableLabel: (value: string) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onClearCart: () => void;
  onOrderSubmitted: (record: OrderRecord) => void;
  onCloseMobileSheet?: () => void;
  isCustomerQrMode?: boolean;
}

const UPI_APPS: {id: 'gpay' | 'phonepe' | 'paytm' | 'upi'; label: string}[] = [
  {id: 'gpay', label: 'Google Pay'},
  {id: 'phonepe', label: 'PhonePe'},
  {id: 'paytm', label: 'Paytm'},
  {id: 'upi', label: 'Other UPI'},
];

export function OrderBagSheet({
  settings,
  cart,
  activeZone,
  tableLabel,
  onChangeZone,
  onChangeTableLabel,
  onUpdateQty,
  onClearCart,
  onOrderSubmitted,
  onCloseMobileSheet,
  isCustomerQrMode = false,
}: OrderBagSheetProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [draftRef, setDraftRef] = useState(() => generateOrderRef());
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);

  const hasUpiId = Boolean(settings.upiId && settings.upiId.trim());
  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>(() =>
    hasUpiId ? 'UPI' : 'Cash'
  );
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>('');

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const itemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const effectivePaymentChoice: PaymentChoice = hasUpiId ? paymentChoice : 'Cash';

  const orderMessage = useMemo(
    () =>
      buildOrderMessage({
        settings,
        ref: draftRef,
        zone: activeZone,
        tableLabel,
        customerName,
        customerPhone,
        note,
        preferredPayment: effectivePaymentChoice,
        paymentApp: effectivePaymentChoice === 'UPI' ? selectedUpiApp : undefined,
        items: cart,
        total,
      }),
    [
      settings,
      draftRef,
      activeZone,
      tableLabel,
      customerName,
      customerPhone,
      note,
      effectivePaymentChoice,
      selectedUpiApp,
      cart,
      total,
    ]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(settings, orderMessage),
    [settings, orderMessage]
  );

  const handleSendOrder = () => {
    if (cart.length === 0) return;
    const now = new Date();
    const record: OrderRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ref: draftRef,
      createdAt: now.toISOString(),
      orderDate: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
      zoneId: activeZone.id,
      zoneLabel: activeZone.label,
      tableLabel: tableLabel.trim(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      note: note.trim(),
      items: cart.map((item) => ({...item})),
      total,
      status: 'Placed',
      paymentStatus: 'Pending',
      preferredPayment: effectivePaymentChoice,
      paymentApp:
        effectivePaymentChoice === 'UPI' && selectedUpiApp ? selectedUpiApp : undefined,
      whatsappMessage: orderMessage,
      whatsappUrl,
    };
    onOrderSubmitted(record);
    setLastOrder(record);
    onClearCart();
    setNote('');
    setSelectedUpiApp('');
    setDraftRef(generateOrderRef());
  };

  const handleStartNewOrder = () => {
    setLastOrder(null);
    if (onCloseMobileSheet) {
      onCloseMobileSheet();
    }
  };

  if (lastOrder && cart.length === 0) {
    return (
      <div className="space-y-5">
        <div className="pb-4 border-b border-[#E4DDD5]">
          <p className="text-xs font-medium text-[#166534]">Order ready in WhatsApp</p>
          <h3 className="font-display text-2xl font-semibold text-[#261E24] mt-1">
            Order #{lastOrder.ref}
          </h3>
          <p className="text-sm text-[#655B57] mt-1">
            {lastOrder.zoneLabel} Floor
            {lastOrder.tableLabel ? ` · ${lastOrder.tableLabel}` : ''}
            {' · '}
            <span className="font-mono-num text-[#261E24]">
              {formatCurrency(lastOrder.total, settings.currency)}
            </span>
          </p>
          <p className="text-xs text-[#655B57] mt-1">
            Payment:{' '}
            <span className="font-medium text-[#261E24]">
              {lastOrder.preferredPayment === 'UPI'
                ? `UPI${lastOrder.paymentApp ? ` (${lastOrder.paymentApp})` : ''} — awaiting cafe confirmation`
                : 'Cash on Table'}
            </span>
          </p>
        </div>

        <p className="text-sm text-[#655B57] leading-relaxed">
          WhatsApp opened with your order ready. Tap <strong>Send</strong> inside WhatsApp to
          complete your order.
        </p>

        <button
          type="button"
          onClick={handleStartNewOrder}
          className="w-full min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-sm font-medium text-[#261E24] transition-colors"
        >
          New Order
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-[#E4DDD5]">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#261E24] leading-tight">
            Your Order
          </h2>
          <p className="text-xs text-[#655B57] mt-0.5">
            {itemCount} {itemCount === 1 ? 'item' : 'items'} · {activeZone.label} Floor
            {tableLabel.trim() ? ` · ${tableLabel.trim()}` : ''}
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-xs text-[#655B57] hover:text-[#261E24] inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Floor & Optional Table (locked automatically when scanned via QR code) */}
      {!isCustomerQrMode && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#261E24]">Select Floor</label>
            <span className="text-xs text-[#655B57]">Sent in WhatsApp alert</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#F2EDE7]">
            {settings.zones.map((zone) => {
              const active = zone.id === activeZone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => onChangeZone(zone.id)}
                  className={`min-h-[38px] px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-white text-[#261E24] shadow-xs'
                      : 'text-[#655B57] hover:text-[#261E24]'
                  }`}
                >
                  {zone.label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={tableLabel}
            onChange={(e) => onChangeTableLabel(e.target.value)}
            placeholder="Optional table or seat (e.g. Table 4, Window)"
            className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-[#E4DDD5] rounded-lg text-[#261E24] placeholder:text-[#8E837B] focus:outline-none focus:border-[#261E24]"
          />
        </div>
      )}

      {/* Cart Items */}
      {cart.length === 0 ? (
        <div className="py-8 text-center border-y border-dashed border-[#E4DDD5]">
          <p className="text-sm font-medium text-[#261E24]">Your bag is empty</p>
          <p className="text-xs text-[#655B57] mt-1 max-w-[220px] mx-auto leading-relaxed">
            Tap any item from the menu to build your order and send it straight to WhatsApp.
          </p>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-[#EFEAE4] max-h-[240px] overflow-y-auto pr-1">
            {cart.map((item) => (
              <li key={item.key} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#261E24] truncate">
                    {item.name}
                    {item.variantLabel ? ` (${item.variantLabel})` : ''}
                  </p>
                  <p className="text-xs text-[#655B57] font-mono-num">
                    {formatCurrency(item.unitPrice, settings.currency)} each
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="inline-flex items-center border border-[#E4DDD5] rounded-md bg-white">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.key, -1)}
                      aria-label={`Decrease ${item.name}`}
                      className="min-h-[32px] min-w-[30px] flex items-center justify-center text-[#261E24] hover:bg-[#FAF8F6]"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-medium font-mono-num">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.key, 1)}
                      aria-label={`Increase ${item.name}`}
                      className="min-h-[32px] min-w-[30px] flex items-center justify-center text-[#261E24] hover:bg-[#FAF8F6]"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="w-12 text-right text-sm font-medium font-mono-num text-[#261E24]">
                    {formatCurrency(item.unitPrice * item.quantity, settings.currency)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          {/* Guest details & instructions */}
          <div className="space-y-2.5 pt-2 border-t border-[#E4DDD5]">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Name (optional)"
                className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-[#E4DDD5] rounded-lg text-[#261E24] placeholder:text-[#8E837B] focus:outline-none focus:border-[#261E24]"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-[#E4DDD5] rounded-lg text-[#261E24] placeholder:text-[#8E837B] focus:outline-none focus:border-[#261E24]"
              />
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Special note (less spicy, no onion, extra sugar...)"
              className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-[#E4DDD5] rounded-lg text-[#261E24] placeholder:text-[#8E837B] focus:outline-none focus:border-[#261E24]"
            />
          </div>

          {/* Payment Option (UPI locked amount or Cash) */}
          <div className="space-y-2.5 pt-2 border-t border-[#E4DDD5]">
            <p className="text-xs font-medium text-[#261E24]">Payment Option</p>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#F2EDE7]">
              {hasUpiId && (
                <button
                  type="button"
                  onClick={() => setPaymentChoice('UPI')}
                  className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    effectivePaymentChoice === 'UPI'
                      ? 'bg-white text-[#261E24] shadow-xs'
                      : 'text-[#655B57] hover:text-[#261E24]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Pay via UPI</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPaymentChoice('Cash');
                  setSelectedUpiApp('');
                }}
                className={`${hasUpiId ? '' : 'col-span-2'} min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  effectivePaymentChoice === 'Cash'
                    ? 'bg-white text-[#261E24] shadow-xs'
                    : 'text-[#655B57] hover:text-[#261E24]'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Pay by Cash</span>
              </button>
            </div>

            {hasUpiId && effectivePaymentChoice === 'UPI' && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#655B57]">
                  Opens your app with exact amount{' '}
                  <span className="font-mono-num font-medium text-[#261E24]">
                    {formatCurrency(total, settings.currency)}
                  </span>{' '}
                  locked, then tap <strong>Send</strong> below.
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {UPI_APPS.map((app) => {
                    const href = buildUpiPayUrl({
                      upiId: settings.upiId || '',
                      payeeName: settings.name,
                      amount: total,
                      orderRef: draftRef,
                      appScheme: app.id,
                    });
                    const chosen = selectedUpiApp === app.label;
                    return (
                      <a
                        key={app.id}
                        href={href}
                        onClick={() => setSelectedUpiApp(app.label)}
                        className={`min-h-[36px] inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          chosen
                            ? 'bg-[#FDF9F3] border-[#B48A4A] text-[#261E24]'
                            : 'bg-white border-[#E4DDD5] text-[#261E24] hover:bg-[#FAF8F6]'
                        }`}
                      >
                        {app.label}
                      </a>
                    );
                  })}
                </div>
                {selectedUpiApp && (
                  <p className="text-[11px] text-[#166534]">
                    {selectedUpiApp} selected — after paying, tap Send below to notify the cafe.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Total */}
          <div className="flex items-baseline justify-between pt-3 border-t border-[#E4DDD5]">
            <span className="text-sm font-medium text-[#261E24]">Total Amount</span>
            <span className="text-xl font-semibold font-mono-num text-[#261E24]">
              {formatCurrency(total, settings.currency)}
            </span>
          </div>

          {/* Single Direct Send Action */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleSendOrder}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#166534] hover:bg-[#14532d] active:scale-[0.99] text-white text-sm font-semibold transition-all"
          >
            <span>Send</span>
            <Send className="w-4 h-4" />
          </a>
        </>
      )}
    </div>
  );
}
