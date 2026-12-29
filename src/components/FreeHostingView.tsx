import {useState} from 'react';
import {Check, Copy} from 'lucide-react';
import {CafeSettings} from '../types';
import {formatDisplayPhone} from '../utils/whatsapp';

interface FreeHostingViewProps {
  settings: CafeSettings;
  onGoToQrCodes: () => void;
}

const HOSTING_PROVIDERS = [
  {
    name: 'Cloudflare Pages',
    cost: 'Free forever · Unlimited bandwidth',
    steps: 'Connect your repo or drag & drop the built dist folder. Build command: npm run build · Output directory: dist.',
  },
  {
    name: 'Netlify',
    cost: 'Free tier · Instant drag-and-drop',
    steps: 'Run npm run build locally, then drag the dist folder directly onto Netlify Drop for an instant HTTPS link.',
  },
  {
    name: 'Vercel',
    cost: 'Free hobby plan · Automatic HTTPS',
    steps: 'Import the project from GitHub. Vercel detects Vite automatically and deploys in under a minute.',
  },
  {
    name: 'GitHub Pages',
    cost: 'Free with any GitHub repo',
    steps: 'Host the static dist bundle directly from a public repository with zero server maintenance.',
  },
];

const LAUNCH_STEPS = [
  {
    id: 'wa',
    label: 'Confirm your WhatsApp order number and country code in Menu Studio',
  },
  {
    id: 'menu',
    label: 'Double-check all 61 Phuzion item prices and stock availability',
  },
  {
    id: 'deploy',
    label: 'Build and upload the static app to Cloudflare Pages, Netlify, or Vercel (free)',
  },
  {
    id: 'url',
    label: 'Paste your live HTTPS link into Public Menu URL inside QR Codes',
  },
  {
    id: 'print',
    label: 'Download and print table tents for Ground, Second, and Terrace floors',
  },
];

export function FreeHostingView({settings, onGoToQrCodes}: FreeHostingViewProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copiedCmd, setCopiedCmd] = useState(false);

  const buildCommand = 'npm install && npm run build';

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(buildCommand);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const toggleStep = (id: string) => {
    setChecked((prev) => ({...prev, [id]: !prev[id]}));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">
      <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 sm:p-8 space-y-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-4xl font-semibold text-[#261E24] leading-tight">
            Host for Free Forever
          </h1>
          <p className="text-sm text-[#655B57] leading-relaxed">
            This ordering app requires zero paid servers, zero database bills, and zero paid
            WhatsApp Business API fees. Every order uses native{' '}
            <span className="font-mono text-[#261E24]">wa.me</span> links straight to{' '}
            <span className="font-mono-num text-[#261E24]">{formatDisplayPhone(settings)}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#FAF8F6] border border-[#E4DDD5]">
            <code className="text-xs font-mono text-[#261E24]">{buildCommand}</code>
            <button
              type="button"
              onClick={handleCopyCmd}
              aria-label="Copy build command"
              className="text-[#655B57] hover:text-[#261E24] p-1"
            >
              {copiedCmd ? (
                <Check className="w-3.5 h-3.5 text-[#166534]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onGoToQrCodes}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium"
          >
            Go to QR Codes
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 items-start">
        <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#261E24]">
            Zero-Cost Hosting Options
          </h2>
          <div className="divide-y divide-[#EFEAE4]">
            {HOSTING_PROVIDERS.map((provider, idx) => (
              <div key={provider.name} className="py-4 first:pt-1 last:pb-1 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#261E24]">
                    0{idx + 1}. {provider.name}
                  </h3>
                  <span className="text-xs text-[#166534] font-medium">{provider.cost}</span>
                </div>
                <p className="text-sm text-[#655B57] leading-relaxed">{provider.steps}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#E4DDD5] rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#261E24]">
              Launch Checklist
            </h2>
            <p className="text-xs text-[#655B57]">
              Follow these steps before printing final QR standees for your tables.
            </p>
          </div>
          <ul className="divide-y divide-[#EFEAE4]">
            {LAUNCH_STEPS.map((step) => {
              const isDone = Boolean(checked[step.id]);
              return (
                <li key={step.id} className="py-3 first:pt-1 last:pb-1">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => toggleStep(step.id)}
                      className="mt-0.5 w-4 h-4 accent-[#166534] rounded shrink-0"
                    />
                    <span
                      className={`text-sm leading-snug ${
                        isDone ? 'line-through text-[#8E837B]' : 'text-[#261E24]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-[#655B57] pt-2 border-t border-[#EFEAE4] leading-relaxed">
            Tip: When updating prices permanently across all customer phones, edit items in Menu
            Studio, export <span className="font-mono">phuzion-menu-config.json</span>, and redeploy
            your free static site.
          </p>
        </section>
      </div>
    </div>
  );
}
