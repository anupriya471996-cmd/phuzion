import {useMemo, useState} from 'react';
import {
  ExternalLink,
  Image as ImageIcon,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {CATEGORY_ORDER, getCategoryEmoji} from '../data/phuzionData';
import {
  CafeSettings,
  CartItem,
  FloorZone,
  MenuItem,
  MenuSection,
  OrderRecord,
} from '../types';
import {
  buildWhatsAppZoneGreetingUrl,
  buildZoneMenuUrl,
  formatCurrency,
  formatDisplayPhone,
  getEffectiveBaseUrl,
} from '../utils/whatsapp';
import {BotanicalSprig} from './BotanicalMark';
import {MenuPhotosModal} from './MenuPhotosModal';
import {OrderBagSheet} from './OrderBagSheet';

interface CustomerMenuViewProps {
  settings: CafeSettings;
  menu: MenuItem[];
  cart: CartItem[];
  activeZone: FloorZone;
  tableLabel: string;
  mobileBagOpen: boolean;
  onChangeZone: (zoneId: string) => void;
  onChangeTableLabel: (value: string) => void;
  onAddToCart: (item: MenuItem, variantLabel?: string, price?: number) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onClearCart: () => void;
  onOrderSubmitted: (record: OrderRecord) => void;
  onSetMobileBagOpen: (open: boolean) => void;
  onGoToQrCodes: () => void;
  isCustomerQrMode?: boolean;
}

export function CustomerMenuView({
  settings,
  menu,
  cart,
  activeZone,
  tableLabel,
  mobileBagOpen,
  onChangeZone,
  onChangeTableLabel,
  onAddToCart,
  onUpdateQty,
  onClearCart,
  onOrderSubmitted,
  onSetMobileBagOpen,
  onGoToQrCodes,
  isCustomerQrMode = false,
}: CustomerMenuViewProps) {
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState<'All' | MenuSection>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [photosOpen, setPhotosOpen] = useState(false);

  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const defaults: Record<string, string> = {};
    for (const item of menu) {
      if (item.variants && item.variants.length > 0) {
        defaults[item.id] = item.variants[0].label;
      }
    }
    return defaults;
  });

  const cartMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cart) {
      map.set(c.key, c.quantity);
    }
    return map;
  }, [cart]);

  const itemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const availableCategories = useMemo(() => {
    const orderedNames = CATEGORY_ORDER.filter(
      (c) => sectionFilter === 'All' || c.section === sectionFilter
    ).map((c) => c.name);
    const present = new Set(
      menu
        .filter((item) => sectionFilter === 'All' || item.section === sectionFilter)
        .map((item) => item.category)
    );
    const extras = Array.from(present).filter((name) => !orderedNames.includes(name));
    return [...orderedNames.filter((name) => present.has(name)), ...extras];
  }, [menu, sectionFilter]);

  const featuredItems = useMemo(
    () => menu.filter((item) => item.featured && item.available),
    [menu]
  );

  const groupedMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = menu.filter((item) => {
      if (sectionFilter !== 'All' && item.section !== sectionFilter) return false;
      if (categoryFilter === '__highlights__') {
        if (!item.featured) return false;
      } else if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.category} ${item.note || ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    const groups = new Map<string, {category: string; section: MenuSection; items: MenuItem[]}>();
    for (const item of filtered) {
      const existing = groups.get(item.category);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(item.category, {
          category: item.category,
          section: item.section,
          items: [item],
        });
      }
    }

    const orderIndex = new Map(CATEGORY_ORDER.map((c, idx) => [c.name, idx]));
    return Array.from(groups.values()).sort(
      (a, b) => (orderIndex.get(a.category) ?? 999) - (orderIndex.get(b.category) ?? 999)
    );
  }, [menu, search, sectionFilter, categoryFilter]);

  const baseUrl = getEffectiveBaseUrl(settings);
  const directZoneUrl = buildZoneMenuUrl(baseUrl, activeZone.slug, tableLabel);
  const directChatUrl = buildWhatsAppZoneGreetingUrl(
    settings,
    activeZone,
    directZoneUrl,
    tableLabel
  );

  const handleSectionChange = (next: 'All' | MenuSection) => {
    setSectionFilter(next);
    setCategoryFilter('All');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 pb-28 lg:pb-14">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 lg:gap-10 items-start">
        {/* Left: Cafe Header + Filter Bar + Editorial Menu Sheet */}
        <div className="min-w-0 space-y-6">
          {/* Cafe Editorial Hero Banner */}
          <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-2.5 max-w-xl">
                <div className="flex items-center gap-3 text-[#8E7F74]">
                  <BotanicalSprig className="w-11 h-4" />
                  <span className="text-xs font-medium text-[#655B57]">
                    {settings.tagline} · {settings.address}
                  </span>
                </div>
                <h1
                  className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#261E24] leading-[1.06]"
                  style={{textWrap: 'balance'}}
                >
                  {settings.name} Menu
                </h1>
                <p className="text-sm text-[#655B57] leading-relaxed">
                  {settings.greetingNote}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#655B57] pt-1">
                  <span>
                    Floor: {activeZone.label}
                    {tableLabel.trim() ? ` · ${tableLabel.trim()}` : ''}
                  </span>
                  {!isCustomerQrMode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{formatDisplayPhone(settings)}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{menu.filter((m) => m.available).length} items available</span>
                </div>
              </div>

              {!isCustomerQrMode && (
                <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2.5 shrink-0">
                  <a
                    href={directChatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Chat on WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPhotosOpen(true)}
                      className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-[#655B57] hover:text-[#261E24] underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Menu Photos</span>
                    </button>
                    <button
                      type="button"
                      onClick={onGoToQrCodes}
                      className="min-h-[36px] inline-flex items-center text-xs font-medium text-[#655B57] hover:text-[#261E24] underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      Floor QR Codes
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Active Floor Bar (owner preview only — locked automatically in customer QR mode) */}
            {!isCustomerQrMode && (
              <div className="mt-6 pt-5 border-t border-[#EFEAE4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-medium text-[#655B57]">Ordering from:</span>
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EDE7]">
                    {settings.zones.map((zone) => {
                      const active = zone.id === activeZone.id;
                      return (
                        <button
                          key={zone.id}
                          type="button"
                          onClick={() => onChangeZone(zone.id)}
                          className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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
                </div>

                <input
                  type="text"
                  value={tableLabel}
                  onChange={(e) => onChangeTableLabel(e.target.value)}
                  placeholder="Table / seat label (optional)"
                  className="w-full sm:w-56 min-h-[40px] px-3 py-1.5 text-xs bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] placeholder:text-[#8E837B] focus:outline-none focus:border-[#261E24]"
                />
              </div>
            )}
          </section>

          {/* Search & Category Filter Controls */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8E837B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search pizza, maggie, cold coffee, mojito..."
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-white border border-[#E4DDD5] rounded-lg text-[#261E24] placeholder:text-[#8E837B] focus:outline-none focus:border-[#261E24]"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EDE7] shrink-0 self-start sm:self-auto">
                {(['All', 'Food Menu', 'Cafe Menu'] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleSectionChange(sec)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      sectionFilter === sec
                        ? 'bg-white text-[#261E24] shadow-xs'
                        : 'text-[#655B57] hover:text-[#261E24]'
                    }`}
                  >
                    {sec === 'All' ? 'All Menu' : sec.replace(' Menu', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === 'All'
                    ? 'bg-[#261E24] border-[#261E24] text-white'
                    : 'bg-white border-[#E4DDD5] text-[#655B57] hover:text-[#261E24]'
                }`}
              >
                All Categories
              </button>
              {featuredItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCategoryFilter('__highlights__')}
                  className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    categoryFilter === '__highlights__'
                      ? 'bg-[#261E24] border-[#261E24] text-white'
                      : 'bg-[#FDF9F3] border-[#E5D7C3] text-[#7D6548] hover:text-[#261E24]'
                  }`}
                >
                  <span aria-hidden="true">⭐</span>
                  <span>Highlights</span>
                </button>
              )}
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    categoryFilter === cat
                      ? 'bg-[#261E24] border-[#261E24] text-white'
                      : 'bg-white border-[#E4DDD5] text-[#655B57] hover:text-[#261E24]'
                  }`}
                >
                  <span aria-hidden="true">{getCategoryEmoji(cat)}</span>
                  <span>{cat}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Aesthetic House Highlights Spotlight */}
          {featuredItems.length > 0 &&
            !search.trim() &&
            sectionFilter === 'All' &&
            categoryFilter === 'All' && (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#261E24] tracking-tight">
                    House Highlights
                  </h2>
                  <span className="text-xs text-[#655B57]">
                    {featuredItems.length} signature picks
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {featuredItems.map((item) => {
                    const hasVariants = Boolean(item.variants && item.variants.length > 0);
                    const activeVariantLabel = hasVariants
                      ? selectedVariants[item.id] || item.variants![0].label
                      : undefined;
                    const activeVariant = hasVariants
                      ? item.variants!.find((v) => v.label === activeVariantLabel) ||
                        item.variants![0]
                      : undefined;
                    const displayPrice = activeVariant ? activeVariant.price : item.price;
                    const cartKey = `${item.id}__${activeVariant ? activeVariant.label : 'base'}`;
                    const qty = cartMap.get(cartKey) || 0;
                    const itemEmoji = item.emoji || getCategoryEmoji(item.category);

                    return (
                      <article
                        key={`highlight-${item.id}`}
                        className="bg-[#FDF9F3] border border-[#E5D7C3] rounded-xl p-4 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#7D6548]">
                            <span>
                              {item.highlightLabel || 'Highlighted'} · {item.category}
                            </span>
                            <span aria-hidden="true" className="text-lg leading-none">
                              {itemEmoji}
                            </span>
                          </div>
                          <h3 className="text-[15px] font-semibold text-[#261E24] leading-snug">
                            {item.name}
                          </h3>
                          {item.note && (
                            <p className="text-xs text-[#655B57] leading-snug">{item.note}</p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#ECE2D4]">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm font-semibold font-mono-num text-[#261E24]">
                              {formatCurrency(displayPrice, settings.currency)}
                            </span>
                            {hasVariants && (
                              <span className="text-[11px] text-[#655B57] font-mono-num">
                                ({activeVariant?.label})
                              </span>
                            )}
                          </div>

                          {qty > 0 ? (
                            <div className="inline-flex items-center border border-[#261E24] rounded-md bg-white shrink-0">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(cartKey, -1)}
                                aria-label={`Remove one ${item.name}`}
                                className="min-h-[32px] min-w-[28px] flex items-center justify-center text-[#261E24] hover:bg-[#FAF8F6]"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-6 text-center text-xs font-semibold font-mono-num text-[#261E24]">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onAddToCart(item, activeVariant?.label, displayPrice)
                                }
                                aria-label={`Add one more ${item.name}`}
                                className="min-h-[32px] min-w-[28px] flex items-center justify-center text-[#261E24] hover:bg-[#FAF8F6]"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onAddToCart(item, activeVariant?.label, displayPrice)
                              }
                              className="min-h-[32px] px-3 py-1 rounded-md bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                            >
                              Add
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

          {/* Editorial 2-Column Menu Grid */}
          {groupedMenu.length === 0 ? (
            <div className="bg-white border border-[#E4DDD5] rounded-xl py-14 px-6 text-center">
              <p className="font-display text-2xl font-semibold text-[#261E24]">
                No menu items match
              </p>
              <p className="text-sm text-[#655B57] mt-1">
                Try another search term or switch back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSectionFilter('All');
                  setCategoryFilter('All');
                }}
                className="mt-4 min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#261E24]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {groupedMenu.map((group) => (
                <section
                  key={group.category}
                  className="bg-white border border-[#E4DDD5] rounded-xl p-5 sm:p-6"
                >
                  <div className="flex items-baseline justify-between gap-2 pb-3 mb-2 border-b border-[#E4DDD5]">
                    <h2 className="font-display text-2xl font-semibold text-[#261E24] tracking-tight inline-flex items-center gap-2">
                      <span aria-hidden="true" className="text-xl leading-none">
                        {getCategoryEmoji(group.category)}
                      </span>
                      <span>{group.category}</span>
                    </h2>
                    <span className="text-xs text-[#655B57] whitespace-nowrap shrink-0">
                      {group.section.replace(' Menu', '')} · {group.items.length}
                    </span>
                  </div>

                  <ul className="divide-y divide-[#F3EEE8]">
                    {group.items.map((item) => {
                      const hasVariants = Boolean(item.variants && item.variants.length > 0);
                      const activeVariantLabel = hasVariants
                        ? selectedVariants[item.id] || item.variants![0].label
                        : undefined;
                      const activeVariant = hasVariants
                        ? item.variants!.find((v) => v.label === activeVariantLabel) ||
                          item.variants![0]
                        : undefined;
                      const displayPrice = activeVariant ? activeVariant.price : item.price;
                      const cartKey = `${item.id}__${activeVariant ? activeVariant.label : 'base'}`;
                      const qty = cartMap.get(cartKey) || 0;

                      return (
                        <li
                          key={item.id}
                          className={`py-3.5 first:pt-2.5 last:pb-1.5 transition-colors ${
                            item.featured
                              ? 'bg-[#FDF9F3] -mx-2.5 px-2.5 rounded-lg my-1 border border-[#EDE2D2]'
                              : ''
                          } ${item.available ? '' : 'opacity-55'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex-1 min-w-0 flex items-baseline gap-2">
                              <span className="text-[15px] font-medium text-[#261E24] leading-snug">
                                {item.emoji ? `${item.emoji} ` : ''}
                                {item.name}
                              </span>
                              <span className="hidden sm:block flex-1 menu-leader h-3 min-w-[16px]" aria-hidden="true" />
                              <span className="text-sm font-medium font-mono-num text-[#261E24] shrink-0">
                                {formatCurrency(displayPrice, settings.currency)}
                              </span>
                            </div>

                            {!item.available ? (
                              <span className="text-xs text-[#655B57] whitespace-nowrap shrink-0 min-w-[68px] text-right">
                                Sold out
                              </span>
                            ) : qty > 0 ? (
                              <div className="inline-flex items-center border border-[#261E24] rounded-md bg-white shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(cartKey, -1)}
                                  aria-label={`Remove one ${item.name}`}
                                  className="min-h-[34px] min-w-[30px] flex items-center justify-center text-[#261E24] hover:bg-[#FAF8F6]"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-6 text-center text-xs font-semibold font-mono-num text-[#261E24]">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAddToCart(item, activeVariant?.label, displayPrice)
                                  }
                                  aria-label={`Add one more ${item.name}`}
                                  className="min-h-[34px] min-w-[30px] flex items-center justify-center text-[#261E24] hover:bg-[#FAF8F6]"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  onAddToCart(item, activeVariant?.label, displayPrice)
                                }
                                className="min-h-[34px] px-3 py-1 rounded-md border border-[#D8CFC6] bg-[#FAF8F6] hover:bg-[#261E24] hover:border-[#261E24] hover:text-white text-xs font-medium text-[#261E24] transition-colors whitespace-nowrap shrink-0"
                              >
                                Add
                              </button>
                            )}
                          </div>

                          {(hasVariants || item.note) && (
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              {hasVariants && (
                                <div className="inline-flex items-center gap-1 p-0.5 rounded-md bg-[#F2EDE7]">
                                  {item.variants!.map((variant) => {
                                    const selected = variant.label === activeVariant?.label;
                                    return (
                                      <button
                                        key={variant.label}
                                        type="button"
                                        onClick={() =>
                                          setSelectedVariants((prev) => ({
                                            ...prev,
                                            [item.id]: variant.label,
                                          }))
                                        }
                                        className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap font-mono-num ${
                                          selected
                                            ? 'bg-white text-[#261E24] shadow-xs'
                                            : 'text-[#655B57] hover:text-[#261E24]'
                                        }`}
                                      >
                                        {variant.label} {formatCurrency(variant.price, settings.currency)}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                              {item.note && (
                                <p className="text-xs text-[#655B57] leading-snug">
                                  {item.note}
                                </p>
                              )}
                            </div>
                          )}
                          {item.featured && (
                            <p className="text-[11px] font-medium text-[#7D6548] mt-1">
                              {item.highlightLabel || 'Highlighted'}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Right: Desktop Sticky Order Panel */}
        <aside className="hidden lg:block sticky top-24 bg-white border border-[#E4DDD5] rounded-xl p-6">
          <OrderBagSheet
            settings={settings}
            cart={cart}
            activeZone={activeZone}
            tableLabel={tableLabel}
            onChangeZone={onChangeZone}
            onChangeTableLabel={onChangeTableLabel}
            onUpdateQty={onUpdateQty}
            onClearCart={onClearCart}
            onOrderSubmitted={onOrderSubmitted}
            isCustomerQrMode={isCustomerQrMode}
          />
        </aside>
      </div>

      {/* Mobile Compact Sticky Bottom Order Bar (<= 15% viewport) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E4DDD5] px-4 py-2.5">
        <button
          type="button"
          onClick={() => onSetMobileBagOpen(true)}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white flex items-center justify-between gap-3 transition-colors"
        >
          <span className="inline-flex items-center gap-2 text-sm font-medium">
            <ShoppingBag className="w-4 h-4" />
            <span>
              {itemCount > 0
                ? `${itemCount} ${itemCount === 1 ? 'item' : 'items'} · ${activeZone.label}`
                : `View Order · ${activeZone.label}`}
            </span>
          </span>
          <span className="text-sm font-semibold font-mono-num">
            {itemCount > 0 ? `${formatCurrency(cartTotal, settings.currency)} →` : 'WhatsApp'}
          </span>
        </button>
      </div>

      {/* Mobile Slide-Up Order Drawer */}
      {mobileBagOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Order summary"
          onClick={() => onSetMobileBagOpen(false)}
        >
          <div
            className="w-full max-h-[88vh] bg-white rounded-t-2xl border-t border-[#E4DDD5] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-3 pb-2 flex items-center justify-between border-b border-[#EFEAE4]">
              <div className="w-10 h-1 bg-[#D8CFC6] rounded-full mx-auto absolute left-1/2 -translate-x-1/2 top-2" />
              <span className="text-xs font-medium text-[#655B57] mt-1">
                {settings.name} · {activeZone.label} Floor
              </span>
              <button
                type="button"
                onClick={() => onSetMobileBagOpen(false)}
                aria-label="Close order drawer"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#261E24]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <OrderBagSheet
                settings={settings}
                cart={cart}
                activeZone={activeZone}
                tableLabel={tableLabel}
                onChangeZone={onChangeZone}
                onChangeTableLabel={onChangeTableLabel}
                onUpdateQty={onUpdateQty}
                onClearCart={onClearCart}
                onOrderSubmitted={onOrderSubmitted}
                onCloseMobileSheet={() => onSetMobileBagOpen(false)}
                isCustomerQrMode={isCustomerQrMode}
              />
            </div>
          </div>
        </div>
      )}

      {!isCustomerQrMode && (
        <MenuPhotosModal open={photosOpen} onClose={() => setPhotosOpen(false)} />
      )}
    </div>
  );
}
