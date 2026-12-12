import React from 'react';
import { Upload, Trash2 } from 'lucide-react';
import {
  AppLocale,
  AppearanceMode,
  BrandEmblem,
  OperatingMode,
  VisualStyle,
  VtcStore,
  normalizeSlugInput,
  sanitizeSlug,
} from '../../types/vtc';
import { ACCENT_SWATCHES, BACKDROP_PRESETS } from '../../data/presets';
import { compressImageFile } from '../../utils/validation';
import { BrandEmblemBadge } from '../BrandEmblemBadge';

interface DesignBrandingTabProps {
  store: VtcStore;
  onChangeDraft: (patch: Partial<VtcStore>) => void;
  onOpenSlugRoute?: (slug: string) => void;
  onOpenDriverSlugRoute?: (slug: string) => void;
}

const EMBLEMS: { id: BrandEmblem; label: string }[] = [
  { id: 'crown', label: 'Couronne' },
  { id: 'berline', label: 'Berline' },
  { id: 'monogram', label: 'Mono' },
  { id: 'shield', label: 'Blason' },
  { id: 'compass', label: 'Boussole' },
  { id: 'diamond', label: 'Diamant' },
];

export const DesignBrandingTab: React.FC<DesignBrandingTabProps> = React.memo(({
  store,
  onChangeDraft,
  onOpenSlugRoute,
  onOpenDriverSlugRoute,
}) => {
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 192, 192, 42000);
      onChangeDraft({ brandLogoDataUrl: compressed });
    } catch {
      // Ignore invalid image file
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Exploitation, Langue, Style & Apparence */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Architecture & Style d’app</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-300 block">
                Mode d’exploitation
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/30">
                {(
                  [
                    { id: 'solo', label: 'Solo' },
                    { id: 'fleet', label: 'Flotte' },
                  ] as { id: OperatingMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeDraft({ operatingMode: m.id })}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      store.operatingMode === m.id
                        ? 'bg-white text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-300 block">
                Langue de la vitrine
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/30">
                {(
                  [
                    { id: 'fr', label: 'FR' },
                    { id: 'en', label: 'EN' },
                    { id: 'ar', label: 'AR (RTL)' },
                  ] as { id: AppLocale; label: string }[]
                ).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => onChangeDraft({ appLocale: loc.id })}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      store.appLocale === loc.id
                        ? 'bg-white text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-300 block">
                Style d’interface
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/30">
                {(
                  [
                    { id: 'ios', label: 'iOS Natif' },
                    { id: 'glass', label: 'Glass' },
                    { id: 'neumorph', label: 'Neumorph' },
                  ] as { id: VisualStyle; label: string }[]
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onChangeDraft({ visualStyle: st.id })}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      store.visualStyle === st.id
                        ? 'bg-white text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-300 block">
                Apparence
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/30">
                {(
                  [
                    { id: 'dark', label: 'Sombre' },
                    { id: 'light', label: 'Clair' },
                  ] as { id: AppearanceMode; label: string }[]
                ).map((ap) => (
                  <button
                    key={ap.id}
                    type="button"
                    onClick={() =>
                      onChangeDraft({
                        appearanceMode: ap.id,
                        glassTheme: ap.id === 'light' ? 'frost' : 'obsidian',
                      })
                    }
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      store.appearanceMode === ap.id
                        ? 'bg-white text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {ap.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Couleur & Ambiance */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Couleur & Ambiance</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">
                Couleur principale & boutons
              </span>
              <span className="font-mono text-slate-400">
                {store.accentColor.toUpperCase()}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_SWATCHES.map((swatch) => {
                const active =
                  store.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.name}
                    aria-label={swatch.name}
                    onClick={() => onChangeDraft({ accentColor: swatch.hex })}
                    className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
                      active
                        ? 'border-white scale-110 ring-2 ring-white/40'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
              <label className="min-h-[28px] px-2.5 rounded-full bg-white/[0.06] text-[11px] font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="color"
                  value={store.accentColor}
                  onChange={(e) => onChangeDraft({ accentColor: e.target.value })}
                  className="w-3.5 h-3.5 rounded-full border-0 bg-transparent cursor-pointer"
                />
                Perso
              </label>
            </div>
          </div>

          <div className="p-3.5 space-y-2">
            <span className="text-xs font-medium text-slate-300 block">
              Fond d’ambiance vitrine
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {BACKDROP_PRESETS.map((bg) => {
                const active = store.backdropPreset === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onChangeDraft({ backdropPreset: bg.id })}
                    className={`min-h-[36px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-slate-950'
                        : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.09]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white/30"
                      style={{ backgroundColor: bg.swatch }}
                    />
                    <span className="truncate">{bg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Logo & Identité */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Logo & Identité de marque</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          <div className="p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandEmblemBadge
                  emblem={store.brandEmblem}
                  logoDataUrl={store.brandLogoDataUrl}
                  brandName={store.brandName}
                  accentColor={store.accentColor}
                  size="lg"
                />
                <div>
                  <div className="text-xs font-semibold text-white">
                    Logo ou Emblème
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Image ≤192px ou icône vectorielle
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="min-h-[34px] px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Importer
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {store.brandLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeDraft({ brandLogoDataUrl: '' })}
                    className="min-h-[34px] px-2.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {EMBLEMS.map((emb) => {
                const active = store.brandEmblem === emb.id && !store.brandLogoDataUrl;
                return (
                  <button
                    key={emb.id}
                    type="button"
                    onClick={() =>
                      onChangeDraft({ brandEmblem: emb.id, brandLogoDataUrl: '' })
                    }
                    className={`rounded-xl p-2 flex flex-col items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/15 text-white ring-1 ring-white/50'
                        : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    <BrandEmblemBadge
                      emblem={emb.id}
                      brandName={store.brandName}
                      accentColor={store.accentColor}
                      size="sm"
                    />
                    <span className="truncate w-full text-center">{emb.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Nom de l’app VTC</label>
              <input
                type="text"
                maxLength={60}
                value={store.brandName}
                onChange={(e) => onChangeDraft({ brandName: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Raison sociale</label>
              <input
                type="text"
                maxLength={80}
                value={store.companyName}
                onChange={(e) => onChangeDraft({ companyName: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-medium text-slate-400">URL (slug)</label>
                <div className="flex items-center gap-2">
                  {onOpenSlugRoute && (
                    <button
                      type="button"
                      onClick={() => onOpenSlugRoute(sanitizeSlug(store.slug))}
                      className="text-[11px] font-mono text-emerald-300 hover:text-emerald-200 underline underline-offset-2 cursor-pointer"
                    >
                      /c/{sanitizeSlug(store.slug)}
                    </button>
                  )}
                  {onOpenDriverSlugRoute && (
                    <button
                      type="button"
                      onClick={() => onOpenDriverSlugRoute(sanitizeSlug(store.slug))}
                      className="text-[11px] font-mono text-sky-300 hover:text-sky-200 underline underline-offset-2 cursor-pointer"
                    >
                      /d/{sanitizeSlug(store.slug)}
                    </button>
                  )}
                </div>
              </div>
              <input
                type="text"
                maxLength={48}
                value={store.slug}
                onChange={(e) => onChangeDraft({ slug: normalizeSlugInput(e.target.value) })}
                onBlur={() => onChangeDraft({ slug: sanitizeSlug(store.slug) })}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm font-mono text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Chauffeur affiché</label>
              <input
                type="text"
                maxLength={60}
                value={store.driverDisplayName}
                onChange={(e) => onChangeDraft({ driverDisplayName: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Ville / Zone</label>
              <input
                type="text"
                maxLength={60}
                value={store.city}
                onChange={(e) => onChangeDraft({ city: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Langues parlées</label>
              <input
                type="text"
                maxLength={80}
                value={store.languages}
                onChange={(e) => onChangeDraft({ languages: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Slogan vitrine</label>
              <input
                type="text"
                maxLength={120}
                value={store.tagline}
                onChange={(e) => onChangeDraft({ tagline: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
});
