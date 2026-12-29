import {useEffect, useState} from 'react';
import QRCode from 'qrcode';
import {Check, Copy, Download, ExternalLink, Printer} from 'lucide-react';
import {CafeSettings, FloorZone} from '../types';
import {
  buildWhatsAppZoneGreetingUrl,
  buildZoneMenuUrl,
  formatDisplayPhone,
  getEffectiveBaseUrl,
} from '../utils/whatsapp';
import {BotanicalSprig} from './BotanicalMark';

type QrMode = 'menu' | 'whatsapp';

interface QrStudioViewProps {
  settings: CafeSettings;
  onUpdateBaseUrl: (url: string) => void;
  onTestZoneMenu: (zoneId: string, tableLabel: string) => void;
}

interface ZoneQrCardProps {
  settings: CafeSettings;
  zone: FloorZone;
  mode: QrMode;
  baseUrl: string;
  onTestZoneMenu: (zoneId: string, tableLabel: string) => void;
}

function ZoneQrCard({
  settings,
  zone,
  mode,
  baseUrl,
  onTestZoneMenu,
}: ZoneQrCardProps) {
  const [tableInput, setTableInput] = useState('');
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const menuUrl = buildZoneMenuUrl(baseUrl, zone.slug, tableInput);
  const targetUrl =
    mode === 'menu'
      ? menuUrl
      : buildWhatsAppZoneGreetingUrl(settings, zone, menuUrl, tableInput);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(targetUrl, {
      width: 600,
      margin: 2,
      color: {
        dark: '#261E24',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [targetUrl]);

  const handleDownload = async () => {
    // Render a crisp print-ready poster PNG on a canvas with branding & floor name
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle hairline border
    ctx.strokeStyle = '#D8CFC6';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    // Cafe Brand
    ctx.fillStyle = '#261E24';
    ctx.textAlign = 'center';
    ctx.font = '600 68px Georgia, serif';
    ctx.fillText(settings.name.toUpperCase(), canvas.width / 2, 138);

    ctx.fillStyle = '#655B57';
    ctx.font = '500 22px system-ui, sans-serif';
    ctx.fillText(settings.tagline.toUpperCase(), canvas.width / 2, 178);

    // Floor label
    ctx.fillStyle = '#261E24';
    ctx.font = '600 40px Georgia, serif';
    const floorTitle = tableInput.trim()
      ? `${zone.label} Floor · ${tableInput.trim()}`
      : `${zone.label} Floor`;
    ctx.fillText(floorTitle, canvas.width / 2, 248);

    // QR Code image
    if (dataUrl) {
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
      ctx.drawImage(img, 165, 290, 570, 570);
    }

    // Call to action text
    ctx.fillStyle = '#166534';
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.fillText(
      mode === 'menu'
        ? 'Scan to View Menu & Order on WhatsApp'
        : 'Scan to Open WhatsApp Chat & Menu',
      canvas.width / 2,
      925
    );

    ctx.fillStyle = '#655B57';
    ctx.font = '400 22px system-ui, sans-serif';
    ctx.fillText(
      `WhatsApp Orders: ${formatDisplayPhone(settings)}`,
      canvas.width / 2,
      972
    );

    ctx.fillStyle = '#8E837B';
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText(
      'Your floor is automatically tagged in every order',
      canvas.width / 2,
      1020
    );

    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    const tableSlug = tableInput.trim()
      ? `-${tableInput.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      : '';
    link.href = pngUrl;
    link.download = `${settings.name.toLowerCase().replace(/\s+/g, '-')}-${zone.slug}${tableSlug}-${mode}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <article className="print-card bg-white border border-[#E4DDD5] rounded-xl p-6 flex flex-col items-center text-center">
      <div className="flex items-center gap-2 text-[#8E7F74] mb-2">
        <BotanicalSprig className="w-9 h-3.5" />
      </div>

      <h2 className="font-display text-3xl font-semibold text-[#261E24] leading-tight">
        {zone.label} Floor
      </h2>
      <p className="text-xs text-[#655B57] mt-1">
        {tableInput.trim() ? `${zone.subtitle} · ${tableInput.trim()}` : zone.subtitle}
      </p>

      <div className="mt-5 p-3 bg-white border border-[#E4DDD5] rounded-lg">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`QR code for ${settings.name} ${zone.label} floor`}
            className="w-52 h-52 sm:w-56 sm:h-56 object-contain"
          />
        ) : (
          <div className="w-52 h-52 sm:w-56 sm:h-56 bg-[#FAF8F6] flex items-center justify-center text-xs text-[#655B57]">
            Generating QR...
          </div>
        )}
      </div>

      <p className="text-xs font-medium text-[#166534] mt-4">
        {mode === 'menu'
          ? 'Opens menu pre-tagged to this floor'
          : 'Opens WhatsApp chat with floor greeting'}
      </p>
      <p className="text-[11px] text-[#655B57] font-mono-num mt-0.5">
        {formatDisplayPhone(settings)}
      </p>

      <div className="print-hide w-full mt-5 space-y-2.5 text-left">
        <div>
          <label className="block text-[11px] font-medium text-[#655B57] mb-1">
            Optional table / seat tag for this QR
          </label>
          <input
            type="text"
            value={tableInput}
            onChange={(e) => setTableInput(e.target.value)}
            placeholder={`e.g. Table 1, Corner, Swing`}
            className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] placeholder:text-[#8E837B] focus:outline-none focus:border-[#261E24]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-xs font-medium text-[#261E24] transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#166534]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => onTestZoneMenu(zone.id, tableInput)}
            className="text-xs font-medium text-[#655B57] hover:text-[#261E24] underline underline-offset-4"
          >
            Preview {zone.label} Menu
          </button>
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#166534] hover:underline underline-offset-4"
          >
            <span>Open link</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function QrStudioView({
  settings,
  onUpdateBaseUrl,
  onTestZoneMenu,
}: QrStudioViewProps) {
  const [mode, setMode] = useState<QrMode>('menu');
  const [baseUrlInput, setBaseUrlInput] = useState(
    settings.publicBaseUrl || getEffectiveBaseUrl(settings)
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const effectiveBaseUrl = baseUrlInput.trim() || getEffectiveBaseUrl(settings);

  const handleSaveBaseUrl = () => {
    onUpdateBaseUrl(baseUrlInput.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">
      {/* Header & Controls */}
      <section className="print-hide bg-white border border-[#E4DDD5] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-4xl font-semibold text-[#261E24] leading-tight">
              Floor &amp; Table QR Studio
            </h1>
            <p className="text-sm text-[#655B57] leading-relaxed">
              Ready-to-print QR codes for Ground, Second, and Terrace floors. Every order sent to{' '}
              <span className="font-mono-num text-[#261E24]">{formatDisplayPhone(settings)}</span>{' '}
              automatically tags which floor and table placed it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Print All QR Tents</span>
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-[#EFEAE4] grid grid-cols-1 lg:grid-cols-2 gap-5 items-end">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#261E24]">QR Scan Action</label>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EDE7]">
              <button
                type="button"
                onClick={() => setMode('menu')}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'menu'
                    ? 'bg-white text-[#261E24] shadow-xs'
                    : 'text-[#655B57] hover:text-[#261E24]'
                }`}
              >
                Smart Menu to WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setMode('whatsapp')}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'whatsapp'
                    ? 'bg-white text-[#261E24] shadow-xs'
                    : 'text-[#655B57] hover:text-[#261E24]'
                }`}
              >
                Direct WhatsApp Chat
              </button>
            </div>
            <p className="text-xs text-[#655B57]">
              {mode === 'menu'
                ? 'Guests scan, pick items with quantities & notes, then tap Send on WhatsApp.'
                : 'Guests scan straight into WhatsApp with a floor greeting and clickable menu link.'}
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="public-base-url" className="block text-xs font-medium text-[#261E24]">
              Public Menu URL (update after free hosting)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="public-base-url"
                type="url"
                value={baseUrlInput}
                onChange={(e) => setBaseUrlInput(e.target.value)}
                placeholder="https://phuzion-cafe.pages.dev"
                className="flex-1 min-w-0 min-h-[40px] px-3 py-2 text-xs font-mono bg-[#FAF8F6] border border-[#E4DDD5] rounded-lg text-[#261E24] focus:outline-none focus:border-[#261E24]"
              />
              <button
                type="button"
                onClick={handleSaveBaseUrl}
                className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-[#E4DDD5] bg-white hover:bg-[#FAF8F6] text-[#261E24] whitespace-nowrap shrink-0"
              >
                {savedNotice ? 'Saved' : 'Save URL'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Printable Cards Grid */}
      <div className="print-area grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {settings.zones.map((zone) => (
          <ZoneQrCard
            key={zone.id}
            settings={settings}
            zone={zone}
            mode={mode}
            baseUrl={effectiveBaseUrl}
            onTestZoneMenu={onTestZoneMenu}
          />
        ))}
      </div>
    </div>
  );
}
