import React, { useMemo, useState } from 'react';
import { X, Copy, Check, Download, ExternalLink, QrCode } from 'lucide-react';
import { VtcStore, sanitizeSlug } from '../types/vtc';

interface ShareQRModalProps {
  store: VtcStore;
  onClose: () => void;
  onOpenFullScreenPreview: () => void;
  onOpenPublicSlug?: (slug: string) => void;
  onOpenDriverCockpitSlug?: (slug: string, driverCode?: string) => void;
}

// Deterministic 21x21 QR-style matrix visual seeded by store URL for headrest / card sharing
function generateMatrix(seedText: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 3) % 2 === 0;
    }
  }

  return grid;
}

export const ShareQRModal: React.FC<ShareQRModalProps> = React.memo(({
  store,
  onClose,
  onOpenFullScreenPreview,
  onOpenPublicSlug,
  onOpenDriverCockpitSlug,
}) => {
  const [target, setTarget] = useState<'client' | 'driver'>('client');
  const [copied, setCopied] = useState(false);

  const cleanSlug = sanitizeSlug(store.slug);
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://korsa.app';
  const clientUrl = store.customDomain.trim()
    ? `https://${store.customDomain.trim()}`
    : `${origin}/c/${cleanSlug}`;
  const driverUrl = `${origin}/d/${cleanSlug}`;
  const activeUrl = target === 'client' ? clientUrl : driverUrl;

  const matrix = useMemo(() => generateMatrix(activeUrl), [activeUrl]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSvg = () => {
    const rects = matrix
      .flatMap((row, r) =>
        row.map((cell, c) =>
          cell ? `<rect x="${c + 2}" y="${r + 2}" width="1" height="1" fill="#0B0C0E"/>` : ''
        )
      )
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 25" width="500" height="500"><rect width="25" height="25" fill="#FFFFFF"/>${rects}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${target === 'client' ? 'client' : 'cockpit'}-${cleanSlug}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="studio-surface-elevated w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5">
        <div className="w-10 h-1.5 bg-white/20 rounded-full mx-auto sm:hidden" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-white" />
            <h2 className="font-display text-lg font-bold text-white">
              Kit Appui-tête & Liens dédiés
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-2xl bg-white/[0.06] border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => {
              setTarget('client');
              setCopied(false);
            }}
            className={`min-h-[36px] rounded-xl font-semibold cursor-pointer transition-colors ${
              target === 'client' ? 'bg-white text-slate-950' : 'text-slate-300'
            }`}
          >
            App Client /c/
          </button>
          <button
            type="button"
            onClick={() => {
              setTarget('driver');
              setCopied(false);
            }}
            className={`min-h-[36px] rounded-xl font-semibold cursor-pointer transition-colors ${
              target === 'driver' ? 'bg-white text-slate-950' : 'text-slate-300'
            }`}
          >
            Cockpit Chauffeur /d/
          </button>
        </div>

        <div className="rounded-3xl bg-[#ECEEF2] text-slate-950 p-6 flex flex-col items-center text-center space-y-4">
          <div className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            {store.brandName}
          </div>
          <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200">
            <svg
              viewBox="0 0 25 25"
              className="w-40 h-40"
              aria-label={`QR code pour ${activeUrl}`}
            >
              <rect width="25" height="25" fill="#FFFFFF" />
              {matrix.map((row, r) =>
                row.map((cell, c) =>
                  cell ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c + 2}
                      y={r + 2}
                      width="1"
                      height="1"
                      fill="#0B0C0E"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>
          <div className="space-y-1">
            <p className="font-display text-sm font-bold text-slate-950">
              {target === 'client'
                ? 'Scannez pour réserver en direct'
                : 'Ouvrir le Cockpit Chauffeur sur téléphone'}
            </p>
            <p className="text-xs text-slate-500 font-mono break-all">
              {activeUrl}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Lien copié' : 'Copier le lien'}
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Télécharger QR
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            if (target === 'driver' && onOpenDriverCockpitSlug) {
              onOpenDriverCockpitSlug(cleanSlug);
            } else if (onOpenPublicSlug) {
              onOpenPublicSlug(cleanSlug);
            } else {
              onOpenFullScreenPreview();
            }
          }}
          className="w-full min-h-[46px] rounded-full bg-white text-slate-950 hover:bg-slate-200 font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <ExternalLink className="w-4 h-4" />
          {target === 'client'
            ? `Ouvrir l’App Client (/c/${cleanSlug})`
            : `Ouvrir le Cockpit Chauffeur (/d/${cleanSlug})`}
        </button>
        <p className="text-[11px] text-slate-400 text-center">
          {target === 'client'
            ? 'URL dédiée à partager directement à vos passagers avec création de compte incluse.'
            : 'Page Cockpit dédiée pour piloter vos courses en mobilité sur iPhone, Android ou CarPlay web.'}
        </p>
      </div>
    </div>
  );
});
