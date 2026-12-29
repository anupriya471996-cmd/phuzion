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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function isFinderCell(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number
) {
  // Outer rounded frame
  ctx.fillStyle = '#261E24';
  drawRoundedRect(ctx, x, y, cell * 7, cell * 7, cell * 2.1);
  ctx.fill();

  // Inner ivory cutout
  ctx.fillStyle = '#FFFDF9';
  drawRoundedRect(ctx, x + cell, y + cell, cell * 5, cell * 5, cell * 1.45);
  ctx.fill();

  // Center antique-plum dot
  ctx.fillStyle = '#8F6A35';
  drawRoundedRect(ctx, x + cell * 2, y + cell * 2, cell * 3, cell * 3, cell * 1.15);
  ctx.fill();
}

function renderBeautifiedQrDataUrl(targetUrl: string, monogram: string): string {
  const qr = QRCode.create(targetUrl, {errorCorrectionLevel: 'H'});
  const count = qr.modules.size;
  const data = qr.modules.data;

  const size = 720;
  const quiet = 44;
  const cell = (size - quiet * 2) / count;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm ivory card background
  ctx.fillStyle = '#FFFDF9';
  drawRoundedRect(ctx, 0, 0, size, size, 32);
  ctx.fill();

  // Reserve a clean circular monogram cutout in the center (safe with ECL 'H')
  const center = size / 2;
  const badgeRadius = size * 0.105;
  const clearRadius = badgeRadius + cell * 0.85;

  // Draw rounded data modules
  ctx.fillStyle = '#261E24';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (isFinderCell(row, col, count)) continue;
      if (!data[row * count + col]) continue;

      const cx = quiet + col * cell + cell / 2;
      const cy = quiet + row * cell + cell / 2;
      const dist = Math.hypot(cx - center, cy - center);
      if (dist < clearRadius) continue;

      const dotSize = cell * 0.84;
      const x = cx - dotSize / 2;
      const y = cy - dotSize / 2;
      drawRoundedRect(ctx, x, y, dotSize, dotSize, dotSize * 0.34);
      ctx.fill();
    }
  }

  // Draw custom styled finder eyes
  drawFinderEye(ctx, quiet, quiet, cell);
  drawFinderEye(ctx, quiet + (count - 7) * cell, quiet, cell);
  drawFinderEye(ctx, quiet, quiet + (count - 7) * cell, cell);

  // Center monogram emblem
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath();
  ctx.arc(center, center, badgeRadius + 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#C8A878';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(center, center, badgeRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#261E24';
  ctx.beginPath();
  ctx.arc(center, center, badgeRadius - 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F7EFE3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(badgeRadius * 0.92)}px Georgia, serif`;
  ctx.fillText(monogram, center, center + 3);

  return canvas.toDataURL('image/png');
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
  const monogram = (settings.name.trim()[0] || 'P').toUpperCase();

  useEffect(() => {
    try {
      setDataUrl(renderBeautifiedQrDataUrl(targetUrl, monogram));
    } catch {
      setDataUrl('');
    }
  }, [targetUrl, monogram]);

  const handleDownload = async () => {
    // High-resolution boutique cafe table tent poster (no phone number on image)
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 1220;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm linen outer card
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle ivory inner sheet
    ctx.fillStyle = '#FFFDF9';
    drawRoundedRect(ctx, 42, 42, canvas.width - 84, canvas.height - 84, 34);
    ctx.fill();

    // Outer espresso-plum hairline
    ctx.strokeStyle = '#261E24';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 42, 42, canvas.width - 84, canvas.height - 84, 34);
    ctx.stroke();

    // Inner antique-gold accent frame
    ctx.strokeStyle = '#C8A878';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 64, 64, canvas.width - 128, canvas.height - 128, 24);
    ctx.stroke();

    // Corner gold diamonds
    const corners = [
      [84, 84],
      [canvas.width - 84, 84],
      [84, canvas.height - 84],
      [canvas.width - 84, canvas.height - 84],
    ];
    ctx.fillStyle = '#C8A878';
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 8, cy);
      ctx.closePath();
      ctx.fill();
    }

    // Cafe Brand Wordmark
    ctx.fillStyle = '#261E24';
    ctx.textAlign = 'center';
    ctx.font = '600 78px Georgia, serif';
    ctx.fillText(settings.name.toUpperCase(), canvas.width / 2, 168);

    // Tagline with gold rules
    ctx.fillStyle = '#8F6A35';
    ctx.font = '500 22px system-ui, sans-serif';
    ctx.fillText(settings.tagline.toUpperCase(), canvas.width / 2, 212);

    ctx.strokeStyle = '#D8C3A0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(310, 242);
    ctx.lineTo(650, 242);
    ctx.stroke();

    // Floor label
    ctx.fillStyle = '#261E24';
    ctx.font = '600 42px Georgia, serif';
    const floorTitle = tableInput.trim()
      ? `${zone.label} Floor · ${tableInput.trim()}`
      : `${zone.label} Floor`;
    ctx.fillText(floorTitle, canvas.width / 2, 306);

    // Framed QR card
    const qrBoxSize = 600;
    const qrX = (canvas.width - qrBoxSize) / 2;
    const qrY = 356;

    ctx.fillStyle = '#FFFDF9';
    drawRoundedRect(ctx, qrX - 18, qrY - 18, qrBoxSize + 36, qrBoxSize + 36, 36);
    ctx.fill();
    ctx.strokeStyle = '#E0D2BC';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, qrX - 18, qrY - 18, qrBoxSize + 36, qrBoxSize + 36, 36);
    ctx.stroke();

    if (dataUrl) {
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
      ctx.drawImage(img, qrX, qrY, qrBoxSize, qrBoxSize);
    }

    // Call to action pill banner
    const pillW = 420;
    const pillH = 60;
    const pillX = (canvas.width - pillW) / 2;
    const pillY = 1018;
    ctx.fillStyle = '#261E24';
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 30);
    ctx.fill();

    ctx.fillStyle = '#FBF6EE';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(
      mode === 'menu' ? 'SCAN TO ORDER' : 'SCAN TO CHAT & ORDER',
      canvas.width / 2,
      pillY + 38
    );

    ctx.fillStyle = '#7A6F68';
    ctx.font = '400 20px system-ui, sans-serif';
    ctx.fillText(
      'Open your camera · Tap the link · Order in seconds',
      canvas.width / 2,
      1120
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
    <article className="print-card relative bg-[#FFFDF9] border border-[#261E24]/80 rounded-2xl p-2 shadow-xs flex flex-col">
      <div className="flex-1 border border-[#C8A878] rounded-xl px-5 py-6 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 text-[#8F6A35] mb-1.5">
          <BotanicalSprig className="w-10 h-4" />
        </div>

        <p className="font-display text-2xl font-semibold tracking-wider text-[#261E24] uppercase">
          {settings.name}
        </p>
        <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#8F6A35]">
          {settings.tagline}
        </p>

        <div className="w-20 h-px bg-[#DFCEB3] my-3" />

        <h2 className="font-display text-2xl font-semibold text-[#261E24] leading-tight">
          {zone.label} Floor
        </h2>
        <p className="text-xs text-[#655B57] mt-0.5">
          {tableInput.trim() ? `${zone.subtitle} · ${tableInput.trim()}` : zone.subtitle}
        </p>

        <div className="mt-4 p-2.5 bg-[#FFFDF9] border border-[#DFCEB3] rounded-2xl shadow-2xs">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`QR code for ${settings.name} ${zone.label} floor`}
              className="w-52 h-52 sm:w-56 sm:h-56 object-contain rounded-xl"
            />
          ) : (
            <div className="w-52 h-52 sm:w-56 sm:h-56 bg-[#FAF8F6] rounded-xl flex items-center justify-center text-xs text-[#655B57]">
              Generating QR...
            </div>
          )}
        </div>

        <span className="mt-4 inline-flex items-center justify-center px-5 py-1.5 rounded-full bg-[#261E24] text-[#FBF6EE] text-[11px] font-semibold tracking-[0.16em] uppercase">
          {mode === 'menu' ? 'Scan to Order' : 'Scan to Chat & Order'}
        </span>

        <div className="print-hide w-full mt-5 pt-4 border-t border-[#EFE5D5] space-y-2.5 text-left">
          <div>
            <label className="block text-[11px] font-medium text-[#655B57] mb-1">
              Optional table / seat tag for this QR
            </label>
            <input
              type="text"
              value={tableInput}
              onChange={(e) => setTableInput(e.target.value)}
              placeholder="e.g. Table 1, Corner, Swing"
              className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-white border border-[#E4DDD5] rounded-lg text-[#261E24] placeholder:text-[#8E837B] focus:outline-none focus:border-[#261E24]"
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
              Designer print-ready QR codes with rounded eyes, gold monogram emblem, and cafe
              border for Ground, Second, and Terrace floors. Every order sent to{' '}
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
              Public Menu URL (used inside QR codes)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="public-base-url"
                type="url"
                value={baseUrlInput}
                onChange={(e) => setBaseUrlInput(e.target.value)}
                placeholder="https://phuzion.anupriya471996.workers.dev"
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
