import {useMemo, useState} from 'react';
import {Check, Copy, ExternalLink, Minus, Plus, Trash2} from 'lucide-react';
import {CafeSettings, CartItem, FloorZone, OrderRecord} from '../types';
import {
  buildOrderMessage,
  buildWhatsAppUrl,
  formatCurrency,
  formatDisplayPhone,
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
}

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
}: OrderBagSheetProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [draftRef, setDraftRef] = useState(() => generateOrderRef());
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const itemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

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
        items: cart,
        total,
      }),
    [settings, draftRef, activeZone, tableLabel, customerName, customerPhone, note, cart, total]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(settings, orderMessage),
    [settings, orderMessage]
  );

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in some frames
    }
  };

  const handleSendOrder = () => {
    if (cart.length === 0) return;
    const record: OrderRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ref: draftRef,
      createdAt: new Date().toISOString(),
      zoneId: activeZone.id,
      zoneLabel: activeZone.label,
      tableLabel: tableLabel.trim(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      note: note.trim(),
      items: cart.map((item) => ({...item})),
      total,
      status: 'Sent',
      whatsappMessage: orderMessage,
      whatsappUrl,
    };
    onOrderSubmitted(record);
    setLastOrder(record);
    onClearCart();
    setNote('');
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
        </div>

        <p className="text-sm text-[#655B57] leading-relaxed">
          Tap send inside WhatsApp to notify {settings.name} at{' '}
          <span className="font-mono-num text-[#261E24]">{formatDisplayPhone(settings)}</span>.
          If WhatsApp did not open automatically, use the button below or copy the message.
        </p>

        <div className="space-y-2.5">
          <a
            href={lastOrder.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-medium transition-colors"
          >
            <span>Open WhatsApp Again</span>
            <ExternalLink className="w-4 h-4" />
          </a>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy(lastOrder.whatsappMessage)}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-xs font-medium text-[#261E24] transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Message'}</span>
            </button>

            <button
              type="button"
              onClick={handleStartNewOrder}
              className="min-h-[42px] inline-flex items-center justify-center px-3 py-2 rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-xs font-medium text-[#261E24] transition-colors"
            >
              New Order
            </button>
          </div>
        </div>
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

      {/* Floor & Optional Table */}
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
          <ul className="divide-y divide-[#EFEAE4] max-h-[260px] overflow-y-auto pr-1">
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

          {/* Total */}
          <div className="flex items-baseline justify-between pt-3 border-t border-[#E4DDD5]">
            <span className="text-sm font-medium text-[#261E24]">Total Amount</span>
            <span className="text-xl font-semibold font-mono-num text-[#261E24]">
              {formatCurrency(total, settings.currency)}
            </span>
          </div>

          {/* Live WhatsApp Message Preview Toggle */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowPreview((prev) => !prev)}
              className="text-xs font-medium text-[#655B57] hover:text-[#261E24] underline underline-offset-4"
            >
              {showPreview ? 'Hide WhatsApp message preview' : 'Preview WhatsApp message'}
            </button>
            {showPreview && (
              <pre className="p-3 rounded-lg bg-[#F5F1EC] border border-[#E4DDD5] text-[11px] leading-relaxed text-[#261E24] font-mono whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                {orderMessage}
              </pre>
            )}
          </div>

          {/* Actions */}
          <div className="space-y-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleSendOrder}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#166534] hover:bg-[#14532d] active:scale-[0.99] text-white text-sm font-semibold transition-all"
            >
              <span>Send Order on WhatsApp</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={() => handleCopy(orderMessage)}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-xs font-medium text-[#261E24] transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Order Message Copied' : 'Copy Order Message'}</span>
            </button>
            <p className="text-[11px] text-[#655B57] text-center">
              Sends directly to {formatDisplayPhone(settings)} via free WhatsApp chat.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
