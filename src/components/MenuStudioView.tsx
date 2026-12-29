import {ChangeEvent, useMemo, useRef, useState} from 'react';
import {Download, Plus, RotateCcw, Search, Trash2, Upload} from 'lucide-react';
import {CATEGORY_ORDER} from '../data/phuzionData';
import {CafeSettings, FloorZone, MenuItem, MenuSection} from '../types';
import {downloadJson} from '../utils/storage';
import {formatCurrency, formatDisplayPhone, slugify} from '../utils/whatsapp';

interface MenuStudioViewProps {
  settings: CafeSettings;
  menu: MenuItem[];
  onUpdateSettings: (next: CafeSettings) => void;
  onUpdateMenu: (next: MenuItem[]) => void;
  onResetDefaults: () => void;
}

export function MenuStudioView({
  settings,
  menu,
  onUpdateSettings,
  onUpdateMenu,
  onResetDefaults,
}: MenuStudioViewProps) {
  const [activeTab, setActiveTab] = useState<'items' | 'cafe'>('items');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Add item form state
  const [newName, setNewName] = useState('');
  const [newSection, setNewSection] = useState<MenuSection>('Food Menu');
  const [newCategory, setNewCategory] = useState('Toasties');
  const [newPrice, setNewPrice] = useState('');
  const [newNote, setNewNote] = useState('');
  const [formError, setFormError] = useState('');

  // Add zone form state
  const [newZoneLabel, setNewZoneLabel] = useState('');
  const [newZoneSubtitle, setNewZoneSubtitle] = useState('');

  const allCategories = useMemo(() => {
    const names = new Set<string>(CATEGORY_ORDER.map((c) => c.name));
    menu.forEach((m) => names.add(m.category));
    return Array.from(names);
  }, [menu]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (q && !`${item.name} ${item.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu, search, categoryFilter]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const parsedPrice = Number(newPrice);
    if (!trimmedName) {
      setFormError('Enter an item name.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Enter a valid price above 0.');
      return;
    }
    const id = `${slugify(trimmedName)}-${Date.now().toString(36).slice(-4)}`;
    const nextItem: MenuItem = {
      id,
      name: trimmedName,
      section: newSection,
      category: newCategory.trim() || 'Specials',
      price: Math.round(parsedPrice),
      note: newNote.trim() || undefined,
      available: true,
    };
    onUpdateMenu([nextItem, ...menu]);
    setNewName('');
    setNewPrice('');
    setNewNote('');
    setFormError('');
  };

  const handleUpdateItemPrice = (id: string, value: string) => {
    const num = Math.max(0, Math.round(Number(value) || 0));
    onUpdateMenu(
      menu.map((item) => (item.id === id ? {...item, price: num} : item))
    );
  };

  const handleUpdateVariantPrice = (id: string, label: string, value: string) => {
    const num = Math.max(0, Math.round(Number(value) || 0));
    onUpdateMenu(
      menu.map((item) => {
        if (item.id !== id || !item.variants) return item;
        const nextVariants = item.variants.map((v) =>
          v.label === label ? {...v, price: num} : v
        );
        return {...item, variants: nextVariants, price: nextVariants[0]?.price ?? item.price};
      })
    );
  };

  const handleToggleAvailable = (id: string) => {
    onUpdateMenu(
      menu.map((item) =>
        item.id === id ? {...item, available: !item.available} : item
      )
    );
  };

  const handleDeleteItem = (id: string) => {
    onUpdateMenu(menu.filter((item) => item.id !== id));
  };

  const handleAddZone = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newZoneLabel.trim();
    if (!label) return;
    const slug = slugify(label);
    const id = `${slug}-${Date.now().toString(36).slice(-3)}`;
    const zone: FloorZone = {
      id,
      slug,
      label,
      subtitle: newZoneSubtitle.trim() || `${label} Seating`,
    };
    onUpdateSettings({...settings, zones: [...settings.zones, zone]});
    setNewZoneLabel('');
    setNewZoneSubtitle('');
  };

  const handleRemoveZone = (zoneId: string) => {
    if (settings.zones.length <= 1) return;
    onUpdateSettings({
      ...settings,
      zones: settings.zones.filter((z) => z.id !== zoneId),
    });
  };

  const handleExportConfig = () => {
    downloadJson('phuzion-menu-config.json', {settings, menu});
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          settings?: CafeSettings;
          menu?: MenuItem[];
        };
        if (parsed.settings && typeof parsed.settings.name === 'string') {
          onUpdateSettings({
            ...settings,
            ...parsed.settings,
            zones:
              Array.isArray(parsed.settings.zones) && parsed.settings.zones.length > 0
                ? parsed.settings.zones
                : settings.zones,
          });
        }
        if (Array.isArray(parsed.menu) && parsed.menu.length > 0) {
          onUpdateMenu(parsed.menu);
        }
        setImportNotice('Config imported successfully.');
        setTimeout(() => setImportNotice(null), 2600);
      } catch {
        setImportNotice('Could not read JSON file.');
        setTimeout(() => setImportNotice(null), 2600);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">
      {/* Header */}
      <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-4xl font-semibold text-[#261E24] leading-tight">
            Menu &amp; Cafe Studio
          </h1>
          <p className="text-sm text-[#655B57] leading-relaxed">
            Manage items, prices, stock status, floor zones, and WhatsApp order routing for{' '}
            {settings.name}. Changes save automatically in this browser and can be exported as JSON.
          </p>
          <p className="text-xs text-[#655B57]">
            {menu.length} items · {menu.filter((i) => i.available).length} available ·{' '}
            {settings.zones.length} floors · WhatsApp{' '}
            <span className="font-mono-num text-[#261E24]">{formatDisplayPhone(settings)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportConfig}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#261E24] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#261E24] whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <button
            type="button"
            onClick={onResetDefaults}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#655B57] hover:text-[#261E24] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Menu</span>
          </button>
        </div>
      </section>

      {importNotice && (
        <div className="px-4 py-2.5 rounded-lg border border-[#E4DDD5] bg-white text-xs font-medium text-[#261E24]">
          {importNotice}
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EDE7]">
        <button
          type="button"
          onClick={() => setActiveTab('items')}
          className={`min-h-[38px] px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'items'
              ? 'bg-white text-[#261E24] shadow-xs'
              : 'text-[#655B57] hover:text-[#261E24]'
          }`}
        >
          Menu Items ({menu.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cafe')}
          className={`min-h-[38px] px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'cafe'
              ? 'bg-white text-[#261E24] shadow-xs'
              : 'text-[#655B57] hover:text-[#261E24]'
          }`}
        >
          Cafe Settings &amp; Floors ({settings.zones.length})
        </button>
      </div>

      {activeTab === 'items' ? (
        <div className="space-y-6">
          {/* Add Menu Item Form */}
          <form
            onSubmit={handleAddItem}
            className="bg-white border border-[#E4DDD5] rounded-xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-semibold text-[#261E24]">
              Add Menu Item
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Item name (e.g. Cheese Fries)"
                className="min-h-[42px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] lg:col-span-2 focus:outline-none focus:border-[#261E24]"
              />
              <select
                value={newCategory}
                onChange={(e) => {
                  const chosen = e.target.value;
                  setNewCategory(chosen);
                  const found = CATEGORY_ORDER.find((c) => c.name === chosen);
                  if (found) setNewSection(found.section);
                }}
                className="min-h-[42px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
              >
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder={`Price (${settings.currency})`}
                className="min-h-[42px] px-3 py-2 text-sm font-mono-num bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
              />
              <button
                type="submit"
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Item</span>
              </button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Optional short description (e.g. Served with mint chutney)"
                className="flex-1 min-h-[38px] px-3 py-1.5 text-xs bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
              />
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EDE7] shrink-0 self-start">
                {(['Food Menu', 'Cafe Menu'] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setNewSection(sec)}
                    className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      newSection === sec ? 'bg-white text-[#261E24] shadow-xs' : 'text-[#655B57]'
                    }`}
                  >
                    {sec.replace(' Menu', '')}
                  </button>
                ))}
              </div>
            </div>
            {formError && <p className="text-xs text-[#B91C1C]">{formError}</p>}
          </form>

          {/* Search & Table */}
          <section className="bg-white border border-[#E4DDD5] rounded-xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#EFEAE4] flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8E837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter menu items..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 text-xs bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
              >
                <option value="All">All Categories</option>
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4DDD5] bg-[#FAF8F6] text-xs font-medium text-[#655B57]">
                    <th className="py-3 px-4 sm:px-5">Item</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3 text-right">Price ({settings.currency})</th>
                    <th className="py-3 px-3 text-center">Availability</th>
                    <th className="py-3 px-4 sm:px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EEE8] text-sm">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAF8F6]/70">
                      <td className="py-3 px-4 sm:px-5 font-medium text-[#261E24]">
                        {item.name}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#655B57] whitespace-nowrap">
                        {item.category} · {item.section.replace(' Menu', '')}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {item.variants && item.variants.length > 0 ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {item.variants.map((v) => (
                              <label
                                key={v.label}
                                className="inline-flex items-center gap-1 text-[11px] text-[#655B57]"
                              >
                                <span>{v.label}</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={v.price}
                                  onChange={(e) =>
                                    handleUpdateVariantPrice(item.id, v.label, e.target.value)
                                  }
                                  className="w-16 min-h-[32px] px-1.5 py-1 text-right text-xs font-mono-num bg-white border border-[#E4DDD5] rounded text-[#261E24] focus:outline-none focus:border-[#261E24]"
                                />
                              </label>
                            ))}
                          </div>
                        ) : (
                          <input
                            type="number"
                            min={0}
                            aria-label={`Price for ${item.name}`}
                            value={item.price}
                            onChange={(e) => handleUpdateItemPrice(item.id, e.target.value)}
                            className="w-20 min-h-[34px] px-2 py-1 text-right text-sm font-mono-num bg-white border border-[#E4DDD5] rounded-md text-[#261E24] focus:outline-none focus:border-[#261E24]"
                          />
                        )}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleAvailable(item.id)}
                          className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                            item.available
                              ? 'bg-white border-[#D8CFC6] text-[#166534] hover:bg-[#FAF8F6]'
                              : 'bg-[#F5F1EC] border-[#E4DDD5] text-[#655B57] hover:text-[#261E24]'
                          }`}
                        >
                          {item.available ? 'In stock' : 'Sold out'}
                        </button>
                      </td>
                      <td className="py-3 px-4 sm:px-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-[#655B57] hover:text-[#B91C1C] hover:bg-[#FAF8F6]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-[#655B57]">
                        No items match "{search}".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-[#EFEAE4] bg-[#FAF8F6] text-xs text-[#655B57] flex items-center justify-between">
              <span>Showing {filteredItems.length} of {menu.length} items</span>
              <span className="font-mono-num">
                Average price:{' '}
                {menu.length > 0
                  ? formatCurrency(
                      menu.reduce((sum, m) => sum + m.price, 0) / menu.length,
                      settings.currency
                    )
                  : formatCurrency(0, settings.currency)}
              </span>
            </div>
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Cafe & WhatsApp Settings */}
          <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#261E24]">
              Brand &amp; WhatsApp Routing
            </h2>
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#261E24] mb-1">Cafe Name</label>
                  <input
                    type="text"
                    value={settings.name}
                    onChange={(e) => onUpdateSettings({...settings, name: e.target.value})}
                    className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#261E24] mb-1">Tagline</label>
                  <input
                    type="text"
                    value={settings.tagline}
                    onChange={(e) => onUpdateSettings({...settings, tagline: e.target.value})}
                    className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-[100px_1fr_80px] gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#261E24] mb-1">Code</label>
                  <input
                    type="text"
                    value={settings.countryCode}
                    onChange={(e) =>
                      onUpdateSettings({...settings, countryCode: e.target.value.replace(/\D/g, '')})
                    }
                    className="w-full min-h-[40px] px-3 py-2 text-sm font-mono-num bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#261E24] mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={settings.whatsappNumber}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        whatsappNumber: e.target.value.replace(/\D/g, ''),
                      })
                    }
                    className="w-full min-h-[40px] px-3 py-2 text-sm font-mono-num bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#261E24] mb-1">Currency</label>
                  <input
                    type="text"
                    value={settings.currency}
                    onChange={(e) => onUpdateSettings({...settings, currency: e.target.value})}
                    className="w-full min-h-[40px] px-3 py-2 text-sm text-center bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#261E24] mb-1">
                  Location / Address Subtitle
                </label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => onUpdateSettings({...settings, address: e.target.value})}
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#261E24] mb-1">
                  Menu Greeting Note
                </label>
                <textarea
                  rows={2}
                  value={settings.greetingNote}
                  onChange={(e) => onUpdateSettings({...settings, greetingNote: e.target.value})}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                />
              </div>
            </div>
          </section>

          {/* Floors / Zones Manager */}
          <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#261E24]">
                Floors &amp; QR Zones
              </h2>
              <p className="text-xs text-[#655B57] mt-1">
                Each floor automatically gets its own scannable QR code in the QR Codes tab.
              </p>
            </div>

            <ul className="divide-y divide-[#F3EEE8]">
              {settings.zones.map((zone) => (
                <li key={zone.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#261E24]">{zone.label}</p>
                    <p className="text-xs text-[#655B57]">
                      {zone.subtitle} · ?zone={zone.slug}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={settings.zones.length <= 1}
                    onClick={() => handleRemoveZone(zone.id)}
                    aria-label={`Remove ${zone.label}`}
                    className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-[#655B57] hover:text-[#B91C1C] disabled:opacity-35"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>

            <form onSubmit={handleAddZone} className="pt-4 border-t border-[#EFEAE4] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newZoneLabel}
                  onChange={(e) => setNewZoneLabel(e.target.value)}
                  placeholder="Floor / zone name (e.g. Balcony)"
                  className="min-h-[40px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                />
                <input
                  type="text"
                  value={newZoneSubtitle}
                  onChange={(e) => setNewZoneSubtitle(e.target.value)}
                  placeholder="Subtitle (e.g. Rooftop Lounge)"
                  className="min-h-[40px] px-3 py-2 text-sm bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg focus:outline-none focus:border-[#261E24]"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Floor / Zone</span>
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
