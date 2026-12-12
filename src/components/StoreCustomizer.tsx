import React, { useState } from 'react';
import {
  Copy,
  Check,
  Save,
  Sliders,
  Globe,
  Plus,
  Trash2,
  Pencil,
  Sparkles,
  QrCode,
  Maximize2,
  ExternalLink,
  X,
  Share2,
  ChevronDown,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import {
  DriverPrivateInfo,
  OfferType,
  VtcAddon,
  VtcOffer,
  VtcStore,
  VtcVehicle,
} from '../types/vtc';
import { DesignBrandingTab } from './customizer/DesignBrandingTab';
import { LandingEditorTab } from './customizer/LandingEditorTab';
import { ServicesRulesTab } from './customizer/ServicesRulesTab';
import { LegalContactTab } from './customizer/LegalContactTab';

export type AtelierSection =
  | 'design'
  | 'landing'
  | 'services'
  | 'forfaits'
  | 'options'
  | 'legal';

interface StoreCustomizerProps {
  mode: 'atelier' | 'tarifs';
  store: VtcStore;
  vehicles: VtcVehicle[];
  offers: VtcOffer[];
  addons: VtcAddon[];
  privateInfo: DriverPrivateInfo;
  activeSection?: AtelierSection;
  onSectionChange?: (section: AtelierSection) => void;
  onOpenFleetTab?: () => void;
  onChangeDraft: (patch: Partial<VtcStore>) => void;
  onSaveStore: () => Promise<void>;
  onSavePrivateInfo: (
    info: Omit<DriverPrivateInfo, 'ownerId' | 'email' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onAddOffer: (
    o: Omit<VtcOffer, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateOffer: (id: string, patch: Partial<VtcOffer>) => Promise<void>;
  onDeleteOffer: (id: string) => Promise<void>;
  onAddAddon: (
    a: Omit<VtcAddon, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateAddon: (id: string, patch: Partial<VtcAddon>) => Promise<void>;
  onDeleteAddon: (id: string) => Promise<void>;
  onOpenShareModal?: () => void;
  onOpenFullScreenPreview?: () => void;
  onOpenPublicSlug?: (slug: string) => void;
  onOpenDriverCockpitSlug?: (slug: string, driverCode?: string) => void;
  isSaving: boolean;
  isDirty: boolean;
  isAuthenticated: boolean;
}

const CHECKLIST_DISMISSED_KEY = 'korsa:launch_checklist_dismissed_v1';

export const StoreCustomizer: React.FC<StoreCustomizerProps> = React.memo(({
  mode,
  store,
  vehicles,
  offers,
  addons,
  privateInfo,
  activeSection,
  onSectionChange,
  onOpenFleetTab,
  onChangeDraft,
  onSaveStore,
  onSavePrivateInfo,
  onAddOffer,
  onUpdateOffer,
  onDeleteOffer,
  onAddAddon,
  onUpdateAddon,
  onDeleteAddon,
  onOpenShareModal,
  onOpenFullScreenPreview,
  onOpenPublicSlug,
  onOpenDriverCockpitSlug,
  isSaving,
  isDirty,
  isAuthenticated,
}) => {
  const [internalSection, setInternalSection] = useState<AtelierSection>('design');
  const section = activeSection ?? internalSection;
  const setSection = (next: AtelierSection) => {
    setInternalSection(next);
    onSectionChange?.(next);
  };
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [checklistDismissed, setChecklistDismissed] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(CHECKLIST_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [copied, setCopied] = useState(false);
  const [monthlyRides, setMonthlyRides] = useState(65);
  const [avgRideEur, setAvgRideEur] = useState(46);

  // Offer inline editor state
  const [offerFormOpen, setOfferFormOpen] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerRouteLabel, setOfferRouteLabel] = useState('');
  const [offerSubtitle, setOfferSubtitle] = useState('');
  const [offerPrice, setOfferPrice] = useState(65);
  const [offerBadge, setOfferBadge] = useState('Tarif fixe');
  const [offerVehicleId, setOfferVehicleId] = useState(vehicles[0]?.id || '');
  const [offerType, setOfferType] = useState<OfferType>('fixed_route');
  const [offerHours, setOfferHours] = useState(0);
  const [offerImageKey, setOfferImageKey] = useState('vehicle_berline_pro');
  const [savingOffer, setSavingOffer] = useState(false);

  // Addon inline editor state
  const [addonFormOpen, setAddonFormOpen] = useState(false);
  const [editingAddonId, setEditingAddonId] = useState<string | null>(null);
  const [addonName, setAddonName] = useState('');
  const [addonDesc, setAddonDesc] = useState('');
  const [addonPrice, setAddonPrice] = useState(12);
  const [savingAddon, setSavingAddon] = useState(false);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://korsa.app';
  const shareUrl = store.customDomain.trim()
    ? `https://${store.customDomain.trim()}`
    : `${origin}/c/${store.slug}`;
  const isObsidianAccent = store.accentColor.toLowerCase() === '#111315';

  const handleCopy = () => {
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const grossMonthly = monthlyRides * avgRideEur;
  const thirdPartyCommission = Math.round(grossMonthly * 0.25);

  const openNewOffer = () => {
    setEditingOfferId(null);
    setOfferTitle('');
    setOfferRouteLabel('PARIS ↔ DISNEYLAND');
    setOfferSubtitle('Prise en charge directe hôtel · Bagages & péages inclus');
    setOfferPrice(95);
    setOfferBadge('Populaire');
    setOfferVehicleId(vehicles[0]?.id || 'veh-berline');
    setOfferType('fixed_route');
    setOfferHours(0);
    setOfferImageKey(vehicles[0]?.imageKey || 'vehicle_berline_pro');
    setOfferFormOpen(true);
  };

  const openEditOffer = (o: VtcOffer) => {
    setEditingOfferId(o.id);
    setOfferTitle(o.title);
    setOfferRouteLabel(o.routeLabel);
    setOfferSubtitle(o.subtitle);
    setOfferPrice(o.priceEur);
    setOfferBadge(o.badgeText);
    setOfferVehicleId(o.vehicleId || vehicles[0]?.id || 'veh-berline');
    setOfferType(o.bookingType);
    setOfferHours(o.durationHours);
    setOfferImageKey(o.imageKey);
    setOfferFormOpen(true);
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (offerTitle.trim().length < 2 || offerRouteLabel.trim().length < 2) return;
    setSavingOffer(true);
    try {
      const payload = {
        title: offerTitle.trim().slice(0, 60),
        routeLabel: offerRouteLabel.trim().slice(0, 60),
        subtitle: offerSubtitle.trim().slice(0, 120),
        priceEur: Math.max(1, Number(offerPrice)),
        badgeText: offerBadge.trim().slice(0, 24),
        vehicleId: offerVehicleId || vehicles[0]?.id || 'veh-berline',
        bookingType: offerType,
        durationHours: offerType === 'hourly' ? Math.max(1, Number(offerHours) || 2) : 0,
        imageKey: offerImageKey || 'vehicle_berline_pro',
      };
      if (editingOfferId) {
        await onUpdateOffer(editingOfferId, payload);
      } else {
        await onAddOffer({ ...payload, isActive: true });
      }
      setOfferFormOpen(false);
    } finally {
      setSavingOffer(false);
    }
  };

  const openNewAddon = () => {
    setEditingAddonId(null);
    setAddonName('');
    setAddonDesc('');
    setAddonPrice(15);
    setAddonFormOpen(true);
  };

  const openEditAddon = (a: VtcAddon) => {
    setEditingAddonId(a.id);
    setAddonName(a.name);
    setAddonDesc(a.description);
    setAddonPrice(a.priceEur);
    setAddonFormOpen(true);
  };

  const handleSubmitAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addonName.trim().length < 2) return;
    setSavingAddon(true);
    try {
      const payload = {
        name: addonName.trim().slice(0, 50),
        description: addonDesc.trim().slice(0, 100),
        priceEur: Math.max(0, Number(addonPrice)),
      };
      if (editingAddonId) {
        await onUpdateAddon(editingAddonId, payload);
      } else {
        await onAddAddon({ ...payload, isActive: true });
      }
      setAddonFormOpen(false);
    } finally {
      setSavingAddon(false);
    }
  };

  const primaryActionStyle = isObsidianAccent
    ? { backgroundColor: '#FFFFFF', color: '#0B0C0E' }
    : { backgroundColor: store.accentColor, color: '#FFFFFF' };

  if (mode === 'tarifs') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              Tarifs, Majorations & Zéro Commission
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Contrôlez vos grilles kilométriques, tarifs horaires, majorations nuit/week-end et taux de TVA.
            </p>
          </div>
          <button
            type="button"
            onClick={onSaveStore}
            disabled={isSaving}
            className="min-h-[44px] px-5 rounded-full font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-[0.98]"
            style={primaryActionStyle}
          >
            <Save className="w-4 h-4" />
            {isSaving
              ? 'Sauvegarde...'
              : isDirty
              ? 'Enregistrer les tarifs'
              : 'Tarifs à jour'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Pricing Matrix */}
          <div className="lg:col-span-7 ios-group p-5 sm:p-6 space-y-6">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
              <Sliders className="w-4 h-4 text-slate-400" />
              <span>Grille tarifaire de base (Berline ×1.00)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Prise en charge</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    {store.baseFare.toFixed(2)} €
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={0.5}
                  value={store.baseFare}
                  onChange={(e) =>
                    onChangeDraft({ baseFare: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Tarif au kilomètre</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    {store.pricePerKm.toFixed(2)} €/km
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={0.1}
                  value={store.pricePerKm}
                  onChange={(e) =>
                    onChangeDraft({ pricePerKm: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Tarif à la minute</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    {store.pricePerMin.toFixed(2)} €/min
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={store.pricePerMin}
                  onChange={(e) =>
                    onChangeDraft({ pricePerMin: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Course minimum</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    {store.minFare.toFixed(0)} €
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={1}
                  value={store.minFare}
                  onChange={(e) =>
                    onChangeDraft({ minFare: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                />
              </div>
            </div>

            {/* Hourly & Surcharges */}
            <div className="pt-4 border-t border-white/10 space-y-4">
              <div className="text-xs font-semibold text-slate-300">
                Mise à disposition, Majorations & Fiscalité
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400">Tarif horaire (€/h)</label>
                  <input
                    type="number"
                    min={15}
                    max={400}
                    value={store.hourlyRateEur}
                    onChange={(e) =>
                      onChangeDraft({ hourlyRateEur: Number(e.target.value) })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.05] border border-white/12 px-3 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400">Durée min (h)</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={store.minHourlyHours}
                    onChange={(e) =>
                      onChangeDraft({ minHourlyHours: Number(e.target.value) })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.05] border border-white/12 px-3 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400">TVA factures (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={store.vatRatePct}
                    onChange={(e) =>
                      onChangeDraft({ vatRatePct: Number(e.target.value) })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.05] border border-white/12 px-3 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400">Majoration nuit (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={store.nightSurchargePct}
                    onChange={(e) =>
                      onChangeDraft({ nightSurchargePct: Number(e.target.value) })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.05] border border-white/12 px-3 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400">Majoration week-end (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={store.weekendSurchargePct}
                    onChange={(e) =>
                      onChangeDraft({ weekendSurchargePct: Number(e.target.value) })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.05] border border-white/12 px-3 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400">Paris ↔ CDG (€)</label>
                  <input
                    type="number"
                    min={20}
                    max={350}
                    value={store.airportFixedCdg}
                    onChange={(e) =>
                      onChangeDraft({ airportFixedCdg: Number(e.target.value) })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.05] border border-white/12 px-3 text-sm font-mono tabular-nums text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Commission Savings Simulator */}
          <div className="lg:col-span-5 ios-group p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-white">
                Simulateur d’économie directe
              </h2>
              <p className="text-xs text-slate-400">
                Comparatif mensuel face aux plateformes prenant 25 % de commission.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Courses directes / mois</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    {monthlyRides} courses
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={250}
                  step={5}
                  value={monthlyRides}
                  onChange={(e) => setMonthlyRides(Number(e.target.value))}
                  className="w-full accent-white cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Panier moyen</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    {avgRideEur} €
                  </span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={140}
                  step={2}
                  value={avgRideEur}
                  onChange={(e) => setAvgRideEur(Number(e.target.value))}
                  className="w-full accent-white cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">Chiffre d’affaires brut</span>
                <span className="font-mono tabular-nums font-semibold text-white">
                  {grossMonthly.toLocaleString('fr-FR')} €
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">Commission économisée (25 %)</span>
                <span className="font-mono tabular-nums text-lg font-bold text-white">
                  +{thirdPartyCommission.toLocaleString('fr-FR')} € / mois
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Soit{' '}
                <span className="font-mono tabular-nums text-slate-200 font-semibold">
                  {(thirdPartyCommission * 12).toLocaleString('fr-FR')} €
                </span>{' '}
                conservés chaque année dans votre société.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Atelier Boutique Mode
  const stepIdentityDone = Boolean(store.brandName.trim() && store.city.trim());
  const stepFleetDone = vehicles.some((v) => v.isActive) && offers.length > 0;
  const stepPublishedDone = Boolean(store.isPublished);
  const completedSteps =
    Number(stepIdentityDone) + Number(stepFleetDone) + Number(stepPublishedDone);

  const dismissChecklist = () => {
    setChecklistDismissed(true);
    try {
      window.localStorage.setItem(CHECKLIST_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="space-y-4">
      {/* Shopify 3-Step Launch Checklist (Collapsible & Dismissible) */}
      {!checklistDismissed && (
        <div className="ios-group p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-white">
                Mise en ligne · {completedSteps}/3 étapes prêtes
              </div>
              <p className="text-[11px] text-slate-400">
                Vérifiez ces 3 points puis partagez votre lien client /c/{store.slug}.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissChecklist}
              aria-label="Masquer la checklist"
              className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSection('design')}
              className="rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-3 py-2 text-left flex items-center gap-2 cursor-pointer"
            >
              {stepIdentityDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="text-xs font-medium text-white truncate">
                1. Marque & Logo
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                vehicles.some((v) => v.isActive)
                  ? setSection('forfaits')
                  : onOpenFleetTab
                  ? onOpenFleetTab()
                  : setSection('forfaits')
              }
              className="rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-3 py-2 text-left flex items-center gap-2 cursor-pointer"
            >
              {stepFleetDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="text-xs font-medium text-white truncate">
                2. Flotte & Forfaits
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!store.isPublished) {
                  onChangeDraft({ isPublished: true });
                } else if (onOpenShareModal) {
                  onOpenShareModal();
                } else {
                  onOpenPublicSlug?.(store.slug);
                }
              }}
              className="rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-3 py-2 text-left flex items-center gap-2 cursor-pointer"
            >
              {stepPublishedDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="text-xs font-medium text-white truncate">
                3. Publier & Partager
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Storefront Status & Decluttered Share Bar */}
      <div className="ios-group divide-y divide-white/[0.08] relative">
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
              <Globe className="w-3.5 h-3.5" />
              <span>App Client ·</span>
              <span className="text-emerald-300 font-medium">
                {store.saasPlan === 'fleet'
                  ? '3 Apps : Flotte + App Client'
                  : '2 Apps : Cockpit intégré + App Client'}
              </span>
            </div>
            <p className="font-mono text-sm text-white truncate mt-0.5">
              {shareUrl}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShareMenuOpen((o) => !o)}
                className="min-h-[38px] px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Partager & Liens</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    shareMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {shareMenuOpen && (
                <div className="absolute right-0 sm:right-0 left-0 sm:left-auto top-11 z-30 w-64 rounded-2xl studio-surface-elevated border border-white/15 p-1.5 shadow-2xl space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleCopy();
                      setShareMenuOpen(false);
                    }}
                    className="w-full min-h-[36px] px-3 rounded-xl hover:bg-white/[0.08] text-xs text-white flex items-center gap-2 cursor-pointer text-left"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>{copied ? 'Lien copié !' : 'Copier le lien client'}</span>
                  </button>
                  {onOpenPublicSlug && (
                    <button
                      type="button"
                      onClick={() => {
                        setShareMenuOpen(false);
                        onOpenPublicSlug(store.slug);
                      }}
                      className="w-full min-h-[36px] px-3 rounded-xl hover:bg-white/[0.08] text-xs text-emerald-200 flex items-center gap-2 cursor-pointer text-left font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="truncate">Ouvrir App Client (/c/{store.slug})</span>
                    </button>
                  )}
                  {onOpenDriverCockpitSlug && (
                    <button
                      type="button"
                      onClick={() => {
                        setShareMenuOpen(false);
                        onOpenDriverCockpitSlug(store.slug);
                      }}
                      className="w-full min-h-[36px] px-3 rounded-xl hover:bg-white/[0.08] text-xs text-sky-200 flex items-center gap-2 cursor-pointer text-left font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="truncate">Ouvrir Cockpit (/d/{store.slug})</span>
                    </button>
                  )}
                  {onOpenFullScreenPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setShareMenuOpen(false);
                        onOpenFullScreenPreview();
                      }}
                      className="w-full min-h-[36px] px-3 rounded-xl hover:bg-white/[0.08] text-xs text-white flex items-center gap-2 cursor-pointer text-left"
                    >
                      <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>Aperçu plein écran</span>
                    </button>
                  )}
                  {onOpenShareModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setShareMenuOpen(false);
                        onOpenShareModal();
                      }}
                      className="w-full min-h-[36px] px-3 rounded-xl hover:bg-white/[0.08] text-xs text-white flex items-center gap-2 cursor-pointer text-left"
                    >
                      <QrCode className="w-3.5 h-3.5 text-slate-400" />
                      <span>QR Code & Kit Affiche</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onSaveStore}
              disabled={isSaving}
              className="min-h-[38px] px-4 rounded-full font-semibold text-xs inline-flex items-center gap-1.5 transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
              style={primaryActionStyle}
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Enregistrement...' : isDirty ? 'Enregistrer' : 'À jour'}
            </button>
          </div>
        </div>

        {/* Hairline iOS-native Switches */}
        <button
          type="button"
          role="switch"
          aria-checked={store.isOnline}
          onClick={() => onChangeDraft({ isOnline: !store.isOnline })}
          className="w-full min-h-[54px] px-4 sm:px-5 py-2.5 hover:bg-white/[0.03] flex items-center justify-between gap-4 transition-colors cursor-pointer"
        >
          <div className="text-left">
            <div className="text-sm font-medium text-white">Statut chauffeur</div>
            <div className="text-xs text-slate-400">
              {store.isOnline ? 'En ligne · Réservations actives' : 'Hors ligne · Pause'}
            </div>
          </div>
          <span
            aria-hidden="true"
            className={`w-[46px] h-[28px] rounded-full p-[3px] transition-colors flex items-center shrink-0 ${
              store.isOnline ? 'bg-emerald-500 justify-end' : 'bg-white/15 justify-start'
            }`}
          >
            <span className="w-[22px] h-[22px] rounded-full bg-white shadow-sm" />
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={store.isPublished}
          onClick={() => onChangeDraft({ isPublished: !store.isPublished })}
          className="w-full min-h-[54px] px-4 sm:px-5 py-2.5 hover:bg-white/[0.03] flex items-center justify-between gap-4 transition-colors cursor-pointer"
        >
          <div className="text-left">
            <div className="text-sm font-medium text-white">Visibilité vitrine</div>
            <div className="text-xs text-slate-400">
              {store.isPublished ? 'Publiée · Clients directs' : 'Brouillon privé'}
            </div>
          </div>
          <span
            aria-hidden="true"
            className={`w-[46px] h-[28px] rounded-full p-[3px] transition-colors flex items-center shrink-0 ${
              store.isPublished ? 'bg-emerald-500 justify-end' : 'bg-white/15 justify-start'
            }`}
          >
            <span className="w-[22px] h-[22px] rounded-full bg-white shadow-sm" />
          </span>
        </button>
      </div>

      {/* 6-Section Atelier Sub-Navigation */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/[0.05] border border-white/[0.08] overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'design', label: 'Design' },
            { id: 'landing', label: 'Landing' },
            { id: 'services', label: 'Services' },
            { id: 'forfaits', label: `Forfaits (${offers.length})` },
            { id: 'options', label: `Options (${addons.length})` },
            { id: 'legal', label: 'Légal & Contact' },
          ] as { id: AtelierSection; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              section === tab.id
                ? 'bg-white text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SECTION 1: DESIGN & IDENTITÉ */}
      {section === 'design' && (
        <DesignBrandingTab
          store={store}
          onChangeDraft={onChangeDraft}
          onOpenSlugRoute={onOpenPublicSlug}
          onOpenDriverSlugRoute={onOpenDriverCockpitSlug}
        />
      )}

      {/* SECTION 2: LANDING CLIENT */}
      {section === 'landing' && (
        <LandingEditorTab
          store={store}
          shareUrl={shareUrl}
          onChangeDraft={onChangeDraft}
          onOpenShareModal={onOpenShareModal}
          onOpenFullScreenPreview={onOpenFullScreenPreview}
          onOpenPublicSlug={onOpenPublicSlug}
        />
      )}

      {/* SECTION 3: SERVICES (VTC & COURSIER) + UX CLIENT */}
      {section === 'services' && (
        <ServicesRulesTab store={store} onChangeDraft={onChangeDraft} />
      )}

      {/* SECTION 4: FORFAITS & EXPÉRIENCES SUR-MESURE */}
      {section === 'forfaits' && (
        <div className="ios-group p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="w-4 h-4 text-slate-400" />
                <span>Forfaits fixes & Mises à disposition</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Créez vos propres transferts aéroports, gares, parcs ou forfaits horaires visibles en haut de la vitrine.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewOffer}
              className="min-h-[38px] px-3.5 rounded-full bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter
            </button>
          </div>

          {offerFormOpen && (
            <form
              onSubmit={handleSubmitOffer}
              className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  {editingOfferId ? 'Modifier le forfait' : 'Nouveau forfait vitrine'}
                </span>
                <button
                  type="button"
                  onClick={() => setOfferFormOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="Titre (ex: Paris ↔ Disneyland)"
                  className="min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs text-white"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={offerRouteLabel}
                  onChange={(e) => setOfferRouteLabel(e.target.value)}
                  placeholder="Sous-titre trajet (ex: PARIS ↔ CHESSY)"
                  className="min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs text-white"
                />
              </div>

              <input
                type="text"
                maxLength={120}
                value={offerSubtitle}
                onChange={(e) => setOfferSubtitle(e.target.value)}
                placeholder="Détails inclus (attente, bagages, accueil terminal...)"
                className="w-full min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs text-white"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Prix (€)</label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(Number(e.target.value))}
                    className="w-full min-h-[38px] rounded-xl bg-white/[0.06] border border-white/15 px-2.5 text-base sm:text-xs font-mono text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Badge court</label>
                  <input
                    type="text"
                    maxLength={24}
                    value={offerBadge}
                    onChange={(e) => setOfferBadge(e.target.value)}
                    placeholder="Tarif fixe"
                    className="w-full min-h-[38px] rounded-xl bg-white/[0.06] border border-white/15 px-2.5 text-base sm:text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Type</label>
                  <select
                    value={offerType}
                    onChange={(e) => setOfferType(e.target.value as OfferType)}
                    className="w-full min-h-[38px] rounded-xl bg-slate-900 border border-white/15 px-2 text-base sm:text-xs text-white"
                  >
                    <option value="fixed_route">Trajet fixe</option>
                    <option value="airport">Aéroport</option>
                    <option value="hourly">Mise à disposition</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Véhicule</label>
                  <select
                    value={offerVehicleId}
                    onChange={(e) => setOfferVehicleId(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl bg-slate-900 border border-white/15 px-2 text-base sm:text-xs text-white"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {offerType === 'hourly' && (
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Durée incluse (heures)</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={offerHours || 2}
                    onChange={(e) => setOfferHours(Number(e.target.value))}
                    className="w-32 min-h-[38px] rounded-xl bg-white/[0.06] border border-white/15 px-2.5 text-base sm:text-xs font-mono text-white"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={savingOffer}
                className="min-h-[40px] px-4 rounded-full bg-white text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {savingOffer ? 'Sauvegarde...' : 'Enregistrer ce forfait'}
              </button>
            </form>
          )}

          <div className="divide-y divide-white/10">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium text-white">
                    <span className="truncate">{offer.title}</span>
                    <span className="font-mono tabular-nums text-xs text-emerald-300">
                      {offer.priceEur} €
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    {offer.routeLabel} · {offer.isActive ? 'Visible sur vitrine' : 'Masqué'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateOffer(offer.id, { isActive: !offer.isActive })}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                      offer.isActive
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {offer.isActive ? 'Actif' : 'Masqué'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditOffer(offer)}
                    aria-label={`Modifier ${offer.title}`}
                    className="min-h-[32px] min-w-[32px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-200 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteOffer(offer.id)}
                    aria-label={`Supprimer ${offer.title}`}
                    className="min-h-[32px] min-w-[32px] rounded-lg bg-rose-500/10 hover:bg-rose-500/20 flex items-center justify-center text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 5: OPTIONS À BORD & RÈGLES DE RÉSERVATION */}
      {section === 'options' && (
        <div className="space-y-4">
          {/* Add-ons Manager */}
          <div className="ios-group p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-white">
                  Options & Suppléments passager
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Siège bébé, pancarte VIP, animal, accueil gare... sélectionnables à la commande.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewAddon}
                className="min-h-[36px] px-3.5 rounded-full bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Option
              </button>
            </div>

            {addonFormOpen && (
              <form
                onSubmit={handleSubmitAddon}
                className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    value={addonName}
                    onChange={(e) => setAddonName(e.target.value)}
                    placeholder="Ex: Siège bébé Isofix"
                    className="sm:col-span-2 min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={addonPrice}
                    onChange={(e) => setAddonPrice(Number(e.target.value))}
                    placeholder="Prix (€)"
                    className="min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs font-mono text-white"
                  />
                </div>
                <input
                  type="text"
                  maxLength={100}
                  value={addonDesc}
                  onChange={(e) => setAddonDesc(e.target.value)}
                  placeholder="Courte précision client"
                  className="w-full min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs text-white"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingAddon}
                    className="min-h-[38px] px-4 rounded-full bg-white text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    {savingAddon ? 'Enregistrement...' : 'Valider l’option'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddonFormOpen(false)}
                    className="min-h-[38px] px-3 rounded-full text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-white/10">
              {addons.map((addon) => (
                <div
                  key={addon.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <span className="truncate">{addon.name}</span>
                      <span className="font-mono tabular-nums text-xs text-slate-300">
                        {addon.priceEur === 0 ? 'Inclus' : `+${addon.priceEur} €`}
                      </span>
                    </div>
                    {addon.description && (
                      <p className="text-xs text-slate-400 truncate">
                        {addon.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAddon(addon.id, { isActive: !addon.isActive })
                      }
                      className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                        addon.isActive
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {addon.isActive ? 'Actif' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditAddon(addon)}
                      className="min-h-[30px] min-w-[30px] rounded-lg bg-white/[0.06] flex items-center justify-center text-slate-200 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAddon(addon.id)}
                      className="min-h-[30px] min-w-[30px] rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: LÉGAL, IBAN & CONTACT */}
      {section === 'legal' && (
        <LegalContactTab
          store={store}
          privateInfo={privateInfo}
          isAuthenticated={isAuthenticated}
          onChangeDraft={onChangeDraft}
          onSavePrivateInfo={onSavePrivateInfo}
        />
      )}
    </div>
  );
});
