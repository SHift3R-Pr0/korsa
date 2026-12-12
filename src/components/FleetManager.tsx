import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Users,
  Briefcase,
  X,
  CarFront,
  Check,
  Pencil,
  Star,
  ArrowUpRight,
} from 'lucide-react';
import { SaasPlan, VehicleCategory, VtcVehicle } from '../types/vtc';
import { IMAGE_ASSETS, IMAGE_CHOICES, SAAS_PLANS } from '../data/presets';

interface FleetManagerProps {
  vehicles: VtcVehicle[];
  accentColor: string;
  baseFare: number;
  pricePerKm: number;
  storeHourlyRate: number;
  saasPlan: SaasPlan;
  onOpenPlansTab?: () => void;
  onAddVehicle: (
    v: Omit<VtcVehicle, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateVehicle: (
    id: string,
    patch: Partial<VtcVehicle>
  ) => Promise<void>;
  onDeleteVehicle: (id: string) => Promise<void>;
}

const CATEGORY_IMAGE_MAP: Record<VehicleCategory, string> = {
  Berline: 'vehicle_berline_pro',
  'Green EV': 'vehicle_green_ev',
  'Van VIP': 'vehicle_van_vip',
  Première: 'vehicle_berline_pro',
};

export const FleetManager: React.FC<FleetManagerProps> = React.memo(({
  vehicles,
  baseFare,
  pricePerKm,
  storeHourlyRate,
  saasPlan,
  onOpenPlansTab,
  onAddVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('Berline');
  const [description, setDescription] = useState('');
  const [seats, setSeats] = useState(3);
  const [luggage, setLuggage] = useState(3);
  const [multiplier, setMultiplier] = useState(1.0);
  const [hourlyRateEur, setHourlyRateEur] = useState(68);
  const [etaMinutes, setEtaMinutes] = useState(5);
  const [platePreview, setPlatePreview] = useState('GK-512-PR');
  const [imageKey, setImageKey] = useState('vehicle_berline_pro');
  const [featuresRaw, setFeaturesRaw] = useState('Wi-Fi 5G, Eau Evian, USB-C');
  const [isFeatured, setIsFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quotaNotice, setQuotaNotice] = useState<string | null>(null);

  const planSpec = useMemo(
    () => SAAS_PLANS.find((p) => p.id === saasPlan) || SAAS_PLANS[1],
    [saasPlan]
  );

  const activeCount = useMemo(
    () => vehicles.filter((v) => v.isActive).length,
    [vehicles]
  );

  const maxVehicles = planSpec.maxVehicles;
  const isAtActiveQuota = maxVehicles !== null && activeCount >= maxVehicles;

  const openCreate = () => {
    if (isAtActiveQuota) {
      setQuotaNotice(
        `Limite du plan ${planSpec.name} atteinte (${activeCount}/${maxVehicles} véhicule${
          maxVehicles > 1 ? 's' : ''
        } actif${maxVehicles > 1 ? 's' : ''}). Passez au palier supérieur pour débloquer plus de véhicules.`
      );
      return;
    }
    setQuotaNotice(null);
    setEditingId(null);
    setName('');
    setCategory('Berline');
    setDescription('Berline silencieuse tout confort avec Wi-Fi et charge rapide.');
    setSeats(3);
    setLuggage(3);
    setMultiplier(1.1);
    setHourlyRateEur(storeHourlyRate);
    setEtaMinutes(5);
    setPlatePreview('GK-512-PR');
    setImageKey('vehicle_berline_pro');
    setFeaturesRaw('Wi-Fi 5G, Eau Evian, USB-C');
    setIsFeatured(false);
    setSheetOpen(true);
  };

  const openEdit = (v: VtcVehicle) => {
    setQuotaNotice(null);
    setEditingId(v.id);
    setName(v.name);
    setCategory(v.category);
    setDescription(v.description || '');
    setSeats(v.seats);
    setLuggage(v.luggage);
    setMultiplier(v.multiplier);
    setHourlyRateEur(v.hourlyRateEur || Math.round(storeHourlyRate * v.multiplier));
    setEtaMinutes(v.etaMinutes);
    setPlatePreview(v.platePreview);
    setImageKey(v.imageKey || CATEGORY_IMAGE_MAP[v.category]);
    setFeaturesRaw(v.features.join(', '));
    setIsFeatured(Boolean(v.isFeatured));
    setSheetOpen(true);
  };

  const handleToggleActive = (vehicle: VtcVehicle) => {
    if (!vehicle.isActive && isAtActiveQuota) {
      setQuotaNotice(
        `Votre abonnement ${planSpec.name} limite à ${maxVehicles} véhicule${
          maxVehicles && maxVehicles > 1 ? 's' : ''
        } actif${maxVehicles && maxVehicles > 1 ? 's' : ''}. Mettez un véhicule en pause ou passez au plan supérieur.`
      );
      return;
    }
    setQuotaNotice(null);
    onUpdateVehicle(vehicle.id, { isActive: !vehicle.isActive });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) return;
    setSaving(true);
    const parsedFeatures = featuresRaw
      .split(',')
      .map((f) => f.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 6);

    const payload = {
      name: cleanName.slice(0, 60),
      category,
      description: description.trim().slice(0, 140),
      seats,
      luggage,
      multiplier,
      hourlyRateEur: Math.max(0, Number(hourlyRateEur)),
      etaMinutes,
      platePreview: platePreview.trim().slice(0, 20) || 'VTC-001',
      imageKey: imageKey || CATEGORY_IMAGE_MAP[category],
      features: parsedFeatures,
      isFeatured,
    };

    try {
      if (editingId) {
        await onUpdateVehicle(editingId, payload);
      } else {
        await onAddVehicle({
          ...payload,
          isActive: !isAtActiveQuota,
        });
      }
      setSheetOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            Flotte & Gammes tarifaires
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1">
            <span>
              Plan <strong className="text-white">{planSpec.name}</strong> ·{' '}
              <span className="font-mono tabular-nums text-slate-200">
                {maxVehicles === null
                  ? `${activeCount} actif(s) · Illimité`
                  : `${activeCount} / ${maxVehicles} véhicule${maxVehicles > 1 ? 's' : ''} actif${
                      maxVehicles > 1 ? 's' : ''
                    }`}
              </span>
            </span>
            {onOpenPlansTab && maxVehicles !== null && (
              <button
                type="button"
                onClick={onOpenPlansTab}
                className="text-emerald-300 hover:text-emerald-200 font-medium inline-flex items-center gap-0.5 cursor-pointer"
              >
                Évoluer
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className={`min-h-[44px] px-5 rounded-full font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-[0.98] ${
            isAtActiveQuota
              ? 'bg-white/10 text-slate-200 border border-white/15 hover:bg-white/15'
              : 'bg-white text-slate-950 hover:bg-slate-200'
          }`}
        >
          <Plus className="w-4 h-4" />
          {isAtActiveQuota ? 'Quota atteint' : 'Ajouter un véhicule'}
        </button>
      </div>

      {quotaNotice && (
        <div className="ios-group p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-amber-400/25">
          <p className="text-xs text-amber-200 leading-relaxed">{quotaNotice}</p>
          {onOpenPlansTab && (
            <button
              type="button"
              onClick={onOpenPlansTab}
              className="min-h-[38px] px-4 rounded-full bg-white text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              Voir les plans SaaS
            </button>
          )}
        </div>
      )}

      {vehicles.length === 0 ? (
        <div className="ios-group p-10 text-center space-y-4">
          <CarFront className="w-10 h-10 text-slate-500 mx-auto" />
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-white">
              Aucun véhicule configuré
            </h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Ajoutez votre premier véhicule VTC pour activer l’estimation instantanée sur votre vitrine.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] px-5 rounded-full bg-white text-slate-950 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ajouter un véhicule
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {vehicles.map((vehicle) => {
            const sample10Km = ((baseFare + 10 * pricePerKm + 18 * 0.45) * vehicle.multiplier).toFixed(2);
            const imgSrc =
              IMAGE_ASSETS[vehicle.imageKey] || IMAGE_ASSETS.vehicle_berline_pro;

            return (
              <div
                key={vehicle.id}
                className={`studio-surface cv-auto rounded-[24px] overflow-hidden flex flex-col transition-opacity ${
                  vehicle.isActive ? 'opacity-100' : 'opacity-60'
                }`}
              >
                <div className="relative h-40 sm:h-44 bg-slate-900">
                  <img
                    src={imgSrc}
                    alt={vehicle.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0C1018] via-transparent to-black/25" />
                  <div className="absolute top-3 right-3">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateVehicle(vehicle.id, { isFeatured: !vehicle.isFeatured })
                      }
                      aria-label={vehicle.isFeatured ? 'Retirer de la une' : 'Mettre en avant'}
                      className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                        vehicle.isFeatured
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'bg-black/55 text-slate-200 border border-white/15'
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      {vehicle.isFeatured ? 'En avant' : 'Standard'}
                    </button>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                    <span className="font-mono text-xs text-slate-200">
                      {vehicle.platePreview}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(vehicle)}
                      className={`min-h-[32px] px-3 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        vehicle.isActive
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/30'
                          : 'bg-white/15 text-slate-200 border border-white/15'
                      }`}
                    >
                      {vehicle.isActive ? 'Actif' : 'En pause'}
                    </button>
                  </div>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base sm:text-lg font-semibold text-white">
                          {vehicle.name}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                          {vehicle.category} · ETA {vehicle.etaMinutes} min · ×{vehicle.multiplier.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-sm font-semibold text-white">
                          ~{sample10Km.replace('.', ',')} € / 10 km
                        </div>
                        <div className="font-mono tabular-nums text-[11px] text-slate-400">
                          {(vehicle.hourlyRateEur || Math.round(storeHourlyRate * vehicle.multiplier))} € / h
                        </div>
                      </div>
                    </div>

                    {vehicle.description && (
                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                        {vehicle.description}
                      </p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-slate-300 pt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {vehicle.seats} pax
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                        {vehicle.luggage} bagages
                      </span>
                    </div>

                    {vehicle.features.length > 0 && (
                      <p className="text-xs text-slate-400 pt-0.5 truncate">
                        {vehicle.features.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => openEdit(vehicle)}
                      className="min-h-[42px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteVehicle(vehicle.id)}
                      aria-label={`Supprimer ${vehicle.name}`}
                      className="min-h-[42px] min-w-[42px] rounded-full bg-rose-500/12 hover:bg-rose-500/25 text-rose-300 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* iOS Slide-up Bottom Sheet / Modal Drawer */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="studio-surface-elevated w-full sm:max-w-lg rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="w-10 h-1.5 bg-white/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                {editingId ? 'Modifier le véhicule' : 'Nouveau véhicule VTC'}
              </h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-full bg-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Nom affiché au client
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Mercedes Classe E Business"
                  className="w-full min-h-[44px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Description commerciale vitrine
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Berline hybride silencieuse, cuir et vitres teintées..."
                  className="w-full min-h-[44px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Catégorie
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const cat = e.target.value as VehicleCategory;
                      setCategory(cat);
                      if (!editingId) setImageKey(CATEGORY_IMAGE_MAP[cat]);
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-slate-900 border border-white/15 px-3 text-sm text-white focus:outline-none"
                  >
                    <option value="Berline">Berline</option>
                    <option value="Green EV">Green EV</option>
                    <option value="Van VIP">Van VIP</option>
                    <option value="Première">Première</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Immatriculation vitrine
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={platePreview}
                    onChange={(e) => setPlatePreview(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm font-mono text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Visuel du véhicule
                </label>
                <select
                  value={imageKey}
                  onChange={(e) => setImageKey(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-900 border border-white/15 px-3 text-sm text-white focus:outline-none"
                >
                  {IMAGE_CHOICES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Places</label>
                  <input
                    type="number"
                    min={1}
                    max={9}
                    value={seats}
                    onChange={(e) => setSeats(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-2.5 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Bagages</label>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={luggage}
                    onChange={(e) => setLuggage(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-2.5 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Coeff.</label>
                  <input
                    type="number"
                    step="0.05"
                    min={0.8}
                    max={5}
                    value={multiplier}
                    onChange={(e) => setMultiplier(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-2.5 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">€/heure</label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={hourlyRateEur}
                    onChange={(e) => setHourlyRateEur(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-2.5 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">ETA (min)</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={etaMinutes}
                    onChange={(e) => setEtaMinutes(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-2.5 text-sm font-mono tabular-nums text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Services à bord (séparés par des virgules, max 6)
                </label>
                <input
                  type="text"
                  value={featuresRaw}
                  onChange={(e) => setFeaturesRaw(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded accent-white"
                />
                <span>Mettre ce véhicule en avant en haut de la vitrine</span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] rounded-full bg-white text-slate-950 hover:bg-slate-200 font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {saving
                  ? 'Enregistrement...'
                  : editingId
                  ? 'Enregistrer les modifications'
                  : 'Ajouter à ma boutique'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
});
