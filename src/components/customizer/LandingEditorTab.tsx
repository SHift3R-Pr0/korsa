import React, { useState } from 'react';
import {
  Upload,
  Trash2,
  Plus,
  Maximize2,
  QrCode,
  Copy,
  Check,
  Image as ImageIcon,
  ExternalLink,
} from 'lucide-react';
import { CoverMode, LandingLayout, VtcStore } from '../../types/vtc';
import {
  CAROUSEL_TEMPLATE_MAP,
  IMAGE_ASSETS,
  IMAGE_CHOICES,
} from '../../data/presets';
import { compressImageFile } from '../../utils/validation';

interface LandingEditorTabProps {
  store: VtcStore;
  shareUrl: string;
  onChangeDraft: (patch: Partial<VtcStore>) => void;
  onOpenShareModal?: () => void;
  onOpenFullScreenPreview?: () => void;
  onOpenPublicSlug?: (slug: string) => void;
}

const IosSwitch: React.FC<{ on: boolean }> = ({ on }) => (
  <span
    aria-hidden="true"
    className={`w-[46px] h-[28px] rounded-full p-[3px] transition-colors duration-200 flex items-center shrink-0 ${
      on ? 'bg-emerald-500 justify-end' : 'bg-white/15 justify-start'
    }`}
  >
    <span className="w-[22px] h-[22px] rounded-full bg-white shadow-sm" />
  </span>
);

export const LandingEditorTab: React.FC<LandingEditorTabProps> = React.memo(({
  store,
  shareUrl,
  onChangeDraft,
  onOpenShareModal,
  onOpenFullScreenPreview,
  onOpenPublicSlug,
}) => {
  const [newHighlight, setNewHighlight] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleCustomCoverUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 960, 540, 52000);
      onChangeDraft({ coverMode: 'custom', customCoverDataUrl: compressed });
    } catch {
      // ignore invalid image
    } finally {
      e.target.value = '';
    }
  };

  const handleSlideUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || (store.carouselSlides?.length || 0) >= 6) return;
    try {
      const compressed = await compressImageFile(file, 480, 850, 48000);
      onChangeDraft({
        carouselSlides: [...(store.carouselSlides || []), compressed].slice(0, 6),
      });
    } catch {
      // ignore invalid image
    } finally {
      e.target.value = '';
    }
  };

  const addTemplateSlide = (src: string) => {
    const current = store.carouselSlides || [];
    if (current.length >= 6) return;
    onChangeDraft({ carouselSlides: [...current, src].slice(0, 6) });
  };

  const removeSlide = (idx: number) => {
    const next = (store.carouselSlides || []).filter((_, i) => i !== idx);
    onChangeDraft({ carouselSlides: next });
  };

  const updateHighlight = (idx: number, val: string) => {
    const next = [...(store.highlights || [])];
    next[idx] = val.slice(0, 120);
    onChangeDraft({ highlights: next });
  };

  const addHighlight = () => {
    const clean = newHighlight.trim().slice(0, 120);
    if (!clean || (store.highlights?.length || 0) >= 4) return;
    onChangeDraft({ highlights: [...(store.highlights || []), clean].slice(0, 4) });
    setNewHighlight('');
  };

  const removeHighlight = (idx: number) => {
    onChangeDraft({
      highlights: (store.highlights || []).filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-5">
      {/* Architecture & Actions */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="ios-section-label">Accueil passager & Textes</h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[30px] px-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] font-medium text-white inline-flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copié' : 'Lien'}
            </button>
            {onOpenShareModal && (
              <button
                type="button"
                onClick={onOpenShareModal}
                className="min-h-[30px] px-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] font-medium text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <QrCode className="w-3 h-3" />
                QR
              </button>
            )}
            {onOpenFullScreenPreview && (
              <button
                type="button"
                onClick={onOpenFullScreenPreview}
                className="min-h-[30px] px-2.5 rounded-full bg-white text-slate-950 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
                Plein écran
              </button>
            )}
            {onOpenPublicSlug && (
              <button
                type="button"
                onClick={() => onOpenPublicSlug(store.slug)}
                className="min-h-[30px] px-2.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                /c/{store.slug}
              </button>
            )}
          </div>
        </div>

        <div className="ios-group divide-y divide-white/[0.08]">
          {/* Architecture Choice */}
          <div className="p-3.5 space-y-2">
            <span className="text-xs font-medium text-slate-300 block">
              Architecture d’accueil
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    id: 'chauffeur_showcase',
                    label: 'Vitrine Chauffeur',
                    sub: 'Hero photo + trajet direct',
                  },
                  {
                    id: 'app_store',
                    label: 'Style App Store',
                    sub: 'Note 4.9★ & captures 9:16',
                  },
                ] as { id: LandingLayout; label: string; sub: string }[]
              ).map((l) => {
                const active = store.landingLayout === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onChangeDraft({ landingLayout: l.id })}
                    className={`rounded-xl p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-slate-950'
                        : 'bg-white/[0.05] text-slate-200 hover:bg-white/[0.09]'
                    }`}
                  >
                    <div className="text-xs font-bold">{l.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        active ? 'text-slate-700' : 'text-slate-400'
                      }`}
                    >
                      {l.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-4 py-3 space-y-1">
            <label className="text-[11px] font-medium text-slate-400 block">
              Bandeau d’annonce en haut de l’app
            </label>
            <input
              type="text"
              maxLength={120}
              value={store.announcementBanner}
              onChange={(e) => onChangeDraft({ announcementBanner: e.target.value })}
              placeholder="Ex : Transferts CDG & Orly garantis · 0 % commission"
              className="w-full min-h-[38px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
            />
          </div>

          <div className="px-4 py-3 space-y-1">
            <label className="text-[11px] font-medium text-slate-400 block">
              Titre principal Hero
            </label>
            <input
              type="text"
              maxLength={80}
              value={store.heroTitle}
              onChange={(e) => onChangeDraft({ heroTitle: e.target.value })}
              className="w-full min-h-[38px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
            />
          </div>

          <div className="px-4 py-3 space-y-1">
            <label className="text-[11px] font-medium text-slate-400 block">
              Message affiché hors ligne / pause
            </label>
            <input
              type="text"
              maxLength={140}
              value={store.pauseMessage}
              onChange={(e) => onChangeDraft({ pauseMessage: e.target.value })}
              className="w-full min-h-[38px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
            />
          </div>
        </div>
      </section>

      {/* Cover & 9:16 Carousel */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Couverture & Carrousel 9:16</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Couverture Hero
              </span>
              <label className="min-h-[30px] px-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] font-medium text-white inline-flex items-center gap-1 cursor-pointer">
                <Upload className="w-3 h-3" />
                Photo perso
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCustomCoverUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/30">
              {(
                [
                  { id: 'none', label: 'Aucune' },
                  { id: 'fleet', label: 'Berline VTC' },
                  { id: 'custom', label: 'Photo perso' },
                ] as { id: CoverMode; label: string }[]
              ).map((cm) => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => onChangeDraft({ coverMode: cm.id })}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    store.coverMode === cm.id
                      ? 'bg-white text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {cm.label}
                </button>
              ))}
            </div>

            {store.coverMode === 'fleet' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {IMAGE_CHOICES.map((img) => {
                  const selected = store.heroImageKey === img.key;
                  return (
                    <button
                      key={img.key}
                      type="button"
                      onClick={() => onChangeDraft({ heroImageKey: img.key })}
                      className={`rounded-xl overflow-hidden text-left cursor-pointer ${
                        selected ? 'ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={IMAGE_ASSETS[img.key]}
                        alt={img.label}
                        className="w-full h-12 object-cover"
                      />
                      <div className="px-2 py-1 text-[10px] font-medium text-white truncate bg-black/60">
                        {img.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-white block">
                  Carrousel captures 9:16 ({store.carouselSlides?.length || 0}/6)
                </span>
                <span className="text-[11px] text-slate-400">
                  Ajoutez vos visuels ou un modèle VTC rapide
                </span>
              </div>
              {(store.carouselSlides?.length || 0) < 6 && (
                <label className="min-h-[32px] px-3 rounded-full bg-white text-slate-950 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0">
                  <ImageIcon className="w-3.5 h-3.5" />
                  Importer 9:16
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSlideUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CAROUSEL_TEMPLATE_MAP.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  disabled={(store.carouselSlides?.length || 0) >= 6}
                  onClick={() => addTemplateSlide(tpl.src)}
                  className="min-h-[30px] px-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-40 text-[11px] text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  {tpl.label}
                </button>
              ))}
            </div>

            {store.carouselSlides?.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {store.carouselSlides.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(0, 18)}`}
                    className="relative aspect-[9/16] rounded-xl overflow-hidden bg-black/40"
                  >
                    <img
                      src={src}
                      alt={`Slide ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeSlide(idx)}
                      aria-label="Retirer ce visuel"
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-rose-300 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Visible Block Toggles (6 switches) */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Blocs visibles sur la Landing Client</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          {(
            [
              { key: 'showReviewsBanner', label: 'Bandeau note & avis passagers' },
              { key: 'showAppCarousel', label: 'Carrousel aperçus 9:16' },
              { key: 'showAirportDeals', label: 'Grille forfaits fixes & aéroports' },
              { key: 'showFleetRanges', label: 'Gammes de véhicules' },
              { key: 'showContactButtons', label: 'Boutons Appel & WhatsApp' },
              { key: 'showDriverCard', label: 'Fiche & onglet Chauffeur' },
            ] as const
          ).map((t) => {
            const on = Boolean(store[t.key]);
            return (
              <button
                key={t.key}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => onChangeDraft({ [t.key]: !on })}
                className="w-full min-h-[48px] px-4 py-2.5 hover:bg-white/[0.03] active:bg-white/[0.05] flex items-center justify-between gap-3 text-sm text-white text-left transition-colors cursor-pointer"
              >
                <span>{t.label}</span>
                <IosSwitch on={on} />
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Editable Highlights */}
      <section className="space-y-2">
        <h3 className="ios-section-label">
          Points forts ({store.highlights?.length || 0}/4)
        </h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          {(store.highlights || []).map((hl, idx) => (
            <div key={idx} className="px-3.5 py-2 flex items-center gap-2">
              <input
                type="text"
                maxLength={120}
                value={hl}
                onChange={(e) => updateHighlight(idx, e.target.value)}
                className="flex-1 min-h-[38px] bg-transparent px-1 text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => removeHighlight(idx)}
                aria-label="Supprimer point fort"
                className="min-h-[38px] min-w-[38px] rounded-full text-rose-300 hover:bg-rose-500/15 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {(store.highlights?.length || 0) < 4 && (
            <div className="p-3 flex items-center gap-2">
              <input
                type="text"
                maxLength={120}
                value={newHighlight}
                onChange={(e) => setNewHighlight(e.target.value)}
                placeholder="Ajouter un point fort (ex : Accueil pancarte inclus)"
                className="flex-1 min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-xs text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={addHighlight}
                className="min-h-[40px] px-3.5 rounded-full bg-white text-slate-950 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
});
