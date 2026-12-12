import React, { useMemo, useState } from 'react';
import {
  Tag,
  Users,
  Crown,
  Plus,
  Trash2,
  Check,
  Search,
  Download,
  Globe,
  Save,
  UserPlus,
  Send,
  CarFront,
  Phone,
  MessageCircle,
  ShieldCheck,
  X,
  Smartphone,
  Eye,
  ArrowRight,
  Radio,
  ExternalLink,
} from 'lucide-react';
import {
  ClientSegment,
  DiscountType,
  DriverPrivateInfo,
  DriverStatus,
  SaasPlan,
  VtcBooking,
  VtcClient,
  VtcDriver,
  VtcPromo,
  VtcStore,
  VtcVehicle,
  sanitizePromoCode,
} from '../types/vtc';
import { IMAGE_ASSETS, SAAS_PLANS } from '../data/presets';
import { BrandEmblemBadge } from './BrandEmblemBadge';

interface BusinessHubProps {
  store: VtcStore;
  privateInfo: DriverPrivateInfo;
  vehicles: VtcVehicle[];
  bookings: VtcBooking[];
  clients: VtcClient[];
  drivers: VtcDriver[];
  promos: VtcPromo[];
  onChangeDraft: (patch: Partial<VtcStore>) => void;
  onSaveStore: () => Promise<void>;
  onAddClient: (
    c: Omit<VtcClient, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
  onBookForClient: (client: {
    name: string;
    phone: string;
    email: string;
    notes?: string;
  }) => void;
  onAddDriver: (
    d: Omit<VtcDriver, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateDriver: (id: string, patch: Partial<VtcDriver>) => Promise<void>;
  onDeleteDriver: (id: string) => Promise<void>;
  onOpenDriverPreview: (driverId: string) => void;
  onOpenDriverCockpitSlug?: (slug: string, driverCode?: string) => void;
  onGoToCockpit: () => void;
  onOpenClientPreview: () => void;
  onAddPromo: (
    p: Omit<VtcPromo, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdatePromo: (id: string, patch: Partial<VtcPromo>) => Promise<void>;
  onDeletePromo: (id: string) => Promise<void>;
  isSaving: boolean;
}

type BusinessTab = 'crm' | 'apps' | 'promos' | 'abonnement';
type CrmSubView = 'clients' | 'profil';

const SEGMENT_LABELS: Record<ClientSegment, string> = {
  vip: 'VIP',
  entreprise: 'Entreprise',
  regulier: 'Régulier',
};

const DRIVER_STATUS_LABELS: Record<DriverStatus, string> = {
  available: 'Disponible',
  on_ride: 'En course',
  offline: 'Hors ligne',
};

function generateAppCode(name: string): string {
  const letters = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 2)
    .padEnd(2, 'X');
  const num = String(Math.floor(10 + Math.random() * 89));
  return `KORSA-${letters}${num}`;
}

export const BusinessHub: React.FC<BusinessHubProps> = React.memo(({
  store,
  privateInfo,
  vehicles,
  bookings,
  clients,
  drivers,
  promos,
  onChangeDraft,
  onSaveStore,
  onAddClient,
  onDeleteClient,
  onBookForClient,
  onAddDriver,
  onUpdateDriver,
  onDeleteDriver,
  onOpenDriverPreview,
  onOpenDriverCockpitSlug,
  onGoToCockpit,
  onOpenClientPreview,
  onAddPromo,
  onUpdatePromo,
  onDeletePromo,
  isSaving,
}) => {
  const [subTab, setSubTab] = useState<BusinessTab>('crm');
  const [crmView, setCrmView] = useState<CrmSubView>('clients');
  const [clientSearch, setClientSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'all' | ClientSegment>('all');

  // New CRM client form
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientSegment, setNewClientSegment] = useState<ClientSegment>('regulier');
  const [newClientNotes, setNewClientNotes] = useState('');
  const [savingClient, setSavingClient] = useState(false);

  // Fleet Driver App Generator form
  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const [drvName, setDrvName] = useState('');
  const [drvPhone, setDrvPhone] = useState('');
  const [drvEmail, setDrvEmail] = useState('');
  const [drvLicense, setDrvLicense] = useState('');
  const [drvVehicleId, setDrvVehicleId] = useState(vehicles[0]?.id || '');
  const [savingDriver, setSavingDriver] = useState(false);

  // Promo form
  const [promoFormOpen, setPromoFormOpen] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('percent');
  const [discountValue, setDiscountValue] = useState(10);
  const [minFareEur, setMinFareEur] = useState(25);
  const [savingPromo, setSavingPromo] = useState(false);

  const isFleetPlan = store.saasPlan === 'fleet';

  // Merge saved CRM clients with booking history
  const mergedClients = useMemo(() => {
    type MergedClient = {
      id?: string;
      isSaved: boolean;
      name: string;
      phone: string;
      email: string;
      segment: ClientSegment;
      notes: string;
      ridesCount: number;
      totalSpentEur: number;
      lastRoute: string;
    };

    const map = new Map<string, MergedClient>();

    for (const c of clients) {
      const key = (c.email || c.name).toLowerCase().trim();
      map.set(key, {
        id: c.id,
        isSaved: true,
        name: c.name,
        phone: c.phone || '',
        email: c.email || '',
        segment: c.segment || 'regulier',
        notes: c.notes || '',
        ridesCount: c.ridesCount || 0,
        totalSpentEur: c.totalSpentEur || 0,
        lastRoute: c.lastRoute || '',
      });
    }

    for (const b of bookings) {
      if (b.status === 'cancelled') continue;
      const key = (b.passengerEmail || b.passengerName).toLowerCase().trim();
      const existing = map.get(key);
      if (existing) {
        if (!existing.isSaved) {
          existing.ridesCount += 1;
          existing.totalSpentEur += b.fareEur;
        }
        if (!existing.phone && b.passengerPhone) existing.phone = b.passengerPhone;
        if (!existing.email && b.passengerEmail) existing.email = b.passengerEmail;
        if (!existing.lastRoute) {
          existing.lastRoute = `${b.pickupAddress.split(',')[0]} → ${b.dropoffAddress.split(',')[0]}`;
        }
      } else {
        map.set(key, {
          isSaved: false,
          name: b.passengerName,
          phone: b.passengerPhone || '',
          email: b.passengerEmail || '',
          segment: b.fareEur >= 70 ? 'entreprise' : 'regulier',
          notes: b.notes || '',
          ridesCount: 1,
          totalSpentEur: b.fareEur,
          lastRoute: `${b.pickupAddress.split(',')[0]} → ${b.dropoffAddress.split(',')[0]}`,
        });
      }
    }

    const q = clientSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => {
        if (segmentFilter !== 'all' && c.segment !== segmentFilter) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.totalSpentEur - a.totalSpentEur);
  }, [clients, bookings, clientSearch, segmentFilter]);

  const handleExportClientsCsv = () => {
    const header = ['Nom', 'Segment', 'Telephone', 'Email', 'Courses', 'CA_Net_EUR', 'Notes', 'Dernier_Trajet'];
    const escape = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = mergedClients.map((c) =>
      [c.name, SEGMENT_LABELS[c.segment], c.phone, c.email, c.ridesCount, c.totalSpentEur.toFixed(2), c.notes, c.lastRoute]
        .map(escape)
        .join(',')
    );
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clients-${store.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newClientName.trim().length < 2) return;
    setSavingClient(true);
    try {
      await onAddClient({
        name: newClientName.trim().slice(0, 80),
        phone: newClientPhone.trim().slice(0, 32),
        email: newClientEmail.trim().slice(0, 120),
        segment: newClientSegment,
        notes: newClientNotes.trim().slice(0, 240),
        ridesCount: 0,
        totalSpentEur: 0,
        lastRoute: '',
      });
      setNewClientName('');
      setNewClientPhone('');
      setNewClientEmail('');
      setNewClientNotes('');
      setNewClientSegment('regulier');
      setClientModalOpen(false);
    } finally {
      setSavingClient(false);
    }
  };

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = drvName.trim();
    if (cleanName.length < 2) return;
    setSavingDriver(true);
    const chosenVehicle =
      vehicles.find((v) => v.id === drvVehicleId) || vehicles[0] || null;
    try {
      await onAddDriver({
        name: cleanName.slice(0, 80),
        phone: drvPhone.trim().slice(0, 32),
        email: drvEmail.trim().slice(0, 120),
        vehicleId: chosenVehicle ? chosenVehicle.id : '',
        vehicleName: chosenVehicle ? chosenVehicle.name : 'Véhicule flotte',
        licenseNumber: drvLicense.trim().slice(0, 32),
        appCode: generateAppCode(cleanName),
        status: 'available',
        isActive: true,
      });
      setDrvName('');
      setDrvPhone('');
      setDrvEmail('');
      setDrvLicense('');
      setDriverModalOpen(false);
    } finally {
      setSavingDriver(false);
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = sanitizePromoCode(code);
    if (cleanCode.length < 2) return;
    setSavingPromo(true);
    try {
      await onAddPromo({
        code: cleanCode,
        discountType,
        discountValue: Math.max(1, Number(discountValue)),
        minFareEur: Math.max(0, Number(minFareEur)),
        usageCount: 0,
        isActive: true,
      });
      setCode('');
      setPromoFormOpen(false);
    } finally {
      setSavingPromo(false);
    }
  };

  const selectSaasPlan = async (planId: SaasPlan) => {
    onChangeDraft({
      saasPlan: planId,
      operatingMode: planId === 'fleet' ? 'fleet' : 'solo',
    });
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {isFleetPlan ? 'Flotte, Apps Chauffeurs & CRM' : 'Mon Chauffeur & CRM Clients'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {isFleetPlan
              ? `Architecture 3 Apps · ${drivers.length} app(s) chauffeur générée(s) · ${mergedClients.length} client(s)`
              : `Architecture 2 Apps · Cockpit Chauffeur intégré · ${mergedClients.length} client(s)`}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-white/[0.05] border border-white/[0.08] self-start sm:self-auto overflow-x-auto no-scrollbar max-w-full">
          {(
            [
              { id: 'crm', label: 'Chauffeur & CRM', icon: <Users className="w-3.5 h-3.5" /> },
              {
                id: 'apps',
                label: isFleetPlan ? `Apps Chauffeurs (${drivers.length})` : 'App Chauffeur',
                icon: <Smartphone className="w-3.5 h-3.5" />,
              },
              { id: 'promos', label: 'Codes Promo', icon: <Tag className="w-3.5 h-3.5" /> },
              { id: 'abonnement', label: 'Plans & Domaine', icon: <Crown className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                subTab === tab.id
                  ? 'bg-white text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: MON CHAUFFEUR & CRM CLIENTS (IMG_3677) */}
      {subTab === 'crm' && (
        <div className="space-y-4">
          {/* Top action bar: Mon profil | Clients (N) | + Nouveau client */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white/[0.05] border border-white/10">
              <button
                type="button"
                onClick={() => setCrmView('profil')}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  crmView === 'profil'
                    ? 'text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                style={
                  crmView === 'profil'
                    ? { backgroundColor: store.accentColor || '#BE123C' }
                    : undefined
                }
              >
                <CarFront className="w-3.5 h-3.5" />
                Mon profil (1)
              </button>
              <button
                type="button"
                onClick={() => setCrmView('clients')}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  crmView === 'clients'
                    ? 'text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                style={
                  crmView === 'clients'
                    ? { backgroundColor: store.accentColor || '#BE123C' }
                    : undefined
                }
              >
                <Users className="w-3.5 h-3.5" />
                Clients ({mergedClients.length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportClientsCsv}
                disabled={mergedClients.length === 0}
                className="min-h-[40px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => setClientModalOpen(true)}
                style={{ backgroundColor: store.accentColor || '#BE123C' }}
                className="min-h-[40px] px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-md hover:brightness-110"
              >
                <UserPlus className="w-3.5 h-3.5" />
                + Nouveau client
              </button>
            </div>
          </div>

          {crmView === 'profil' ? (
            <div className="studio-surface rounded-[26px] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={IMAGE_ASSETS.driver_avatar_sample}
                    alt={store.driverDisplayName}
                    className="w-16 h-16 rounded-2xl object-cover ring-2 ring-white/15"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <BrandEmblemBadge
                        emblem={store.brandEmblem}
                        logoDataUrl={store.brandLogoDataUrl}
                        accentColor={store.accentColor}
                        size="sm"
                      />
                      <span className="text-xs font-semibold text-slate-300">
                        {store.brandName}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-white mt-1">
                      {store.driverDisplayName}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {store.city} · {store.languages} ·{' '}
                      {store.operatingMode === 'fleet' ? 'Flotte multi-véhicules' : 'Chauffeur privé indépendant'}
                    </p>
                  </div>
                </div>
                <span
                  className={`self-start px-3 py-1.5 rounded-full text-xs font-semibold ${
                    store.isOnline
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {store.isOnline ? 'En ligne · Disponible' : 'En pause / Sur réservation'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-1">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" /> Téléphone direct
                  </span>
                  <div className="font-mono text-white font-semibold">
                    {store.phone || 'Non renseigné'}
                  </div>
                </div>
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-1">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </span>
                  <div className="font-mono text-white font-semibold">
                    {store.whatsapp || 'Non renseigné'}
                  </div>
                </div>
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-1">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Conformité VTC
                  </span>
                  <div className="font-mono text-emerald-300 font-semibold truncate">
                    {privateInfo.vtcCardNumber || 'Carte à vérifier'} · {privateInfo.evtcNumber || 'EVTC'}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Search & Segment Filter Pills */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Rechercher un client par nom, email ou tél..."
                    className="w-full min-h-[42px] rounded-full bg-white/[0.05] border border-white/10 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10 overflow-x-auto">
                  {(
                    [
                      { id: 'all', label: 'Tous' },
                      { id: 'vip', label: 'VIP' },
                      { id: 'entreprise', label: 'Entreprise' },
                      { id: 'regulier', label: 'Régulier' },
                    ] as const
                  ).map((seg) => (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => setSegmentFilter(seg.id)}
                      className={`min-h-[34px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        segmentFilter === seg.id
                          ? 'text-white shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                      style={
                        segmentFilter === seg.id
                          ? { backgroundColor: store.accentColor || '#BE123C' }
                          : undefined
                      }
                    >
                      {seg.label}
                    </button>
                  ))}
                </div>
              </div>

              {mergedClients.length === 0 ? (
                <div className="studio-surface rounded-[26px] p-10 text-center space-y-2">
                  <Users className="w-8 h-8 text-slate-500 mx-auto" />
                  <p className="font-display text-base font-semibold text-white">
                    Aucun client pour ce filtre
                  </p>
                  <p className="text-sm text-slate-400">
                    Ajoutez vos clients réguliers ou laissez les réservations remplir votre CRM.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {mergedClients.map((c, idx) => (
                    <div
                      key={`${c.id || c.name}-${idx}`}
                      className="studio-surface rounded-[24px] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-display text-lg font-bold text-white">
                              {c.name}
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {SEGMENT_LABELS[c.segment]} · {c.phone || '—'}
                            </p>
                          </div>
                          <span
                            className="font-mono tabular-nums text-base font-bold shrink-0"
                            style={{ color: store.accentColor || '#F43F5E' }}
                          >
                            {c.totalSpentEur.toLocaleString('fr-FR')} €
                          </span>
                        </div>

                        {c.email && (
                          <div className="text-xs text-slate-300 font-mono truncate">
                            {c.email}
                          </div>
                        )}
                        {c.notes && (
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {c.notes}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-slate-400">
                          {c.ridesCount} course{c.ridesCount > 1 ? 's' : ''}
                        </span>
                        <div className="flex items-center gap-2">
                          {c.isSaved && c.id && (
                            <button
                              type="button"
                              onClick={() => onDeleteClient(c.id!)}
                              aria-label={`Supprimer ${c.name}`}
                              className="min-h-[38px] min-w-[38px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onBookForClient({
                                name: c.name,
                                phone: c.phone,
                                email: c.email,
                                notes: c.notes,
                              })
                            }
                            style={{ backgroundColor: store.accentColor || '#BE123C' }}
                            className="min-h-[38px] px-4 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-110 transition-all"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Réserver pour ce client
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* New CRM Client Modal */}
          {clientModalOpen && (
            <div
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="studio-surface-elevated w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
                <div className="w-10 h-1.5 bg-white/20 rounded-full mx-auto sm:hidden" />
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">
                    Nouveau client CRM
                  </h2>
                  <button
                    type="button"
                    onClick={() => setClientModalOpen(false)}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.08] flex items-center justify-center text-slate-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateClient} className="space-y-3">
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    placeholder="Nom complet ou raison sociale *"
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="tel"
                      maxLength={32}
                      value={newClientPhone}
                      onChange={(e) => setNewClientPhone(e.target.value)}
                      placeholder="Téléphone"
                      className="min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white"
                    />
                    <select
                      value={newClientSegment}
                      onChange={(e) => setNewClientSegment(e.target.value as ClientSegment)}
                      className="min-h-[42px] rounded-xl bg-slate-900 border border-white/15 px-3 text-sm text-white"
                    >
                      <option value="vip">VIP</option>
                      <option value="entreprise">Entreprise</option>
                      <option value="regulier">Régulier</option>
                    </select>
                  </div>
                  <input
                    type="email"
                    maxLength={120}
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    placeholder="Email (facturation / reçus)"
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white"
                  />
                  <input
                    type="text"
                    maxLength={240}
                    value={newClientNotes}
                    onChange={(e) => setNewClientNotes(e.target.value)}
                    placeholder="Préférences (véhicule favori, eau, facturation...)"
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white"
                  />
                  <button
                    type="submit"
                    disabled={savingClient}
                    style={{ backgroundColor: store.accentColor || '#BE123C' }}
                    className="w-full min-h-[46px] rounded-full text-white font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {savingClient ? 'Enregistrement...' : 'Ajouter au CRM'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 1B: APPS CHAUFFEURS (2 APPS INTÉGRÉE VS 3 APPS FLOTTE) */}
      {subTab === 'apps' && (
        <div className="space-y-5">
          {!isFleetPlan ? (
            <div className="studio-surface rounded-[26px] p-6 sm:p-7 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <Radio className="w-4 h-4" />
                    <span>Architecture 2 Apps active · {store.saasPlan === 'starter' ? 'Starter Solo (1 Véhicule)' : 'Pro Indépendant'}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Votre App Chauffeur est directement intégrée au SaaS
                  </h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Avec votre formule actuelle, la réception des demandes, le guidage GPS (Waze / Maps / Plans) et le suivi de course s’exécutent directement dans <span className="text-white font-medium">Courses → Cockpit Chauffeur</span>, en lien direct avec l’aperçu App Client.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenClientPreview}
                  className="min-h-[42px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  App Client (visuel)
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2">
                  <div className="text-xs font-semibold text-white">
                    1. SaaS Super-Admin + Cockpit Chauffeur intégré
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Un seul espace de pilotage pour accepter, démarrer et encaisser vos courses ou missions coursier sans jongler entre deux applications.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2">
                  <div className="text-xs font-semibold text-white">
                    2. App Client (visuel d’exemple en direct)
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Chaque action dans le Cockpit Chauffeur met instantanément à jour le billet de suivi dans l’App Client.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onGoToCockpit}
                    style={{ backgroundColor: store.accentColor || '#BE123C' }}
                    className="min-h-[44px] px-5 rounded-full text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer hover:brightness-110"
                  >
                    Ouvrir mon Cockpit Chauffeur intégré
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {onOpenDriverCockpitSlug && (
                    <button
                      type="button"
                      onClick={() => onOpenDriverCockpitSlug(store.slug)}
                      className="min-h-[44px] px-4 rounded-full bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/25 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Page dédiée /d/{store.slug}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => selectSaasPlan('fleet')}
                  className="min-h-[44px] px-5 rounded-full bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Crown className="w-4 h-4" />
                  Passer à l’abonnement Flotte (générer 1 app / chauffeur)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="studio-surface rounded-[26px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <Radio className="w-4 h-4" />
                    <span>Architecture 3 Apps active · Abonnement Flotte Multi-Chauffeurs</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Générez une App Chauffeur dédiée pour chaque conducteur de votre flotte et testez son visuel interactif en direct face à l’App Client.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenClientPreview}
                    className="min-h-[40px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    App Client (visuel)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrvVehicleId(vehicles[0]?.id || '');
                      setDriverModalOpen(true);
                    }}
                    style={{ backgroundColor: store.accentColor || '#BE123C' }}
                    className="min-h-[40px] px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:brightness-110"
                  >
                    <Plus className="w-4 h-4" />
                    Générer une App Chauffeur
                  </button>
                </div>
              </div>

              {drivers.length === 0 ? (
                <div className="studio-surface rounded-[26px] p-10 text-center space-y-3">
                  <Smartphone className="w-9 h-9 text-slate-500 mx-auto" />
                  <h3 className="font-display text-base font-semibold text-white">
                    Aucune App Chauffeur générée
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Créez votre premier profil chauffeur pour générer son application dédiée et lui assigner des courses en temps réel.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {drivers.map((drv) => {
                    const assignedCount = bookings.filter(
                      (b) =>
                        b.assignedDriverId === drv.id &&
                        ['pending', 'accepted', 'en_route'].includes(b.status)
                    ).length;
                    const completedCount = bookings.filter(
                      (b) => b.assignedDriverId === drv.id && b.status === 'completed'
                    ).length;

                    return (
                      <div
                        key={drv.id}
                        className="studio-surface rounded-[24px] p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-emerald-300">
                                  {drv.appCode || 'KORSA-DRV'}
                                </span>
                                <span className="text-xs text-slate-400">·</span>
                                <span className="text-xs text-slate-300">
                                  {DRIVER_STATUS_LABELS[drv.status]}
                                </span>
                              </div>
                              <h3 className="font-display text-lg font-bold text-white mt-0.5">
                                {drv.name}
                              </h3>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {drv.vehicleName || 'Véhicule flotte'}
                                {drv.licenseNumber ? ` · Carte ${drv.licenseNumber}` : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDriver(drv.id, {
                                  status: drv.status === 'offline' ? 'available' : 'offline',
                                })
                              }
                              className={`min-h-[32px] px-3 rounded-full text-xs font-semibold cursor-pointer ${
                                drv.status !== 'offline'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-white/10 text-slate-400'
                              }`}
                            >
                              {drv.status !== 'offline' ? 'Actif' : 'Hors ligne'}
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                              <span className="text-slate-400 block">Courses actives</span>
                              <span className="font-mono font-bold text-white">{assignedCount}</span>
                            </div>
                            <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                              <span className="text-slate-400 block">Terminées</span>
                              <span className="font-mono font-bold text-emerald-300">{completedCount}</span>
                            </div>
                          </div>

                          {(drv.phone || drv.email) && (
                            <div className="text-xs text-slate-400 font-mono truncate">
                              {drv.phone} {drv.email ? `· ${drv.email}` : ''}
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onDeleteDriver(drv.id)}
                            aria-label={`Supprimer ${drv.name}`}
                            className="min-h-[38px] min-w-[38px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          {onOpenDriverCockpitSlug && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenDriverCockpitSlug(store.slug, drv.appCode || drv.id)
                              }
                              className="min-h-[38px] px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/25 text-sky-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              /d/{store.slug}/{drv.appCode || drv.id}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenDriverPreview(drv.id)}
                            style={{ backgroundColor: store.accentColor || '#BE123C' }}
                            className="flex-1 min-h-[38px] px-4 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                            Aperçu App Chauffeur
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* New Fleet Driver App Generator Modal */}
          {driverModalOpen && (
            <div
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="studio-surface-elevated w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
                <div className="w-10 h-1.5 bg-white/20 rounded-full mx-auto sm:hidden" />
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">
                    Générer une App Chauffeur
                  </h2>
                  <button
                    type="button"
                    onClick={() => setDriverModalOpen(false)}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.08] flex items-center justify-center text-slate-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateDriver} className="space-y-3">
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={drvName}
                    onChange={(e) => setDrvName(e.target.value)}
                    placeholder="Nom & prénom du chauffeur *"
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="tel"
                      maxLength={32}
                      value={drvPhone}
                      onChange={(e) => setDrvPhone(e.target.value)}
                      placeholder="Téléphone"
                      className="min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white"
                    />
                    <input
                      type="text"
                      maxLength={32}
                      value={drvLicense}
                      onChange={(e) => setDrvLicense(e.target.value)}
                      placeholder="N° Carte VTC"
                      className="min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm font-mono text-white"
                    />
                  </div>
                  <input
                    type="email"
                    maxLength={120}
                    value={drvEmail}
                    onChange={(e) => setDrvEmail(e.target.value)}
                    placeholder="Email chauffeur"
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white"
                  />
                  <div className="space-y-1">
                    <label className="text-xs text-slate-300">Véhicule attribué</label>
                    <select
                      value={drvVehicleId}
                      onChange={(e) => setDrvVehicleId(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-slate-900 border border-white/15 px-3 text-sm text-white"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} · {v.platePreview}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={savingDriver}
                    style={{ backgroundColor: store.accentColor || '#BE123C' }}
                    className="w-full min-h-[46px] rounded-full text-white font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    {savingDriver ? 'Génération...' : 'Générer l’App Chauffeur'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CODES PROMO & FIDÉLITÉ */}
      {subTab === 'promos' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-slate-400">
              Vos clients peuvent saisir ces codes directement sur votre vitrine lors du paiement.
            </p>
            <button
              type="button"
              onClick={() => setPromoFormOpen((s) => !s)}
              className="min-h-[42px] px-4 rounded-full bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nouveau code promo
            </button>
          </div>

          {promoFormOpen && (
            <form
              onSubmit={handleCreatePromo}
              className="studio-surface rounded-[24px] p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Code (majuscules)</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    value={code}
                    onChange={(e) => setCode(sanitizePromoCode(e.target.value))}
                    placeholder="EX : VIP20"
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-sm font-mono text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Type de remise</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                    className="w-full min-h-[42px] rounded-xl bg-slate-900 border border-white/15 px-3 text-sm text-white"
                  >
                    <option value="percent">Pourcentage (%)</option>
                    <option value="fixed">Montant fixe (€)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">
                    Valeur ({discountType === 'percent' ? '%' : '€'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={discountType === 'percent' ? 90 : 500}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-sm font-mono text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Course min. (€)</label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={minFareEur}
                    onChange={(e) => setMinFareEur(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-sm font-mono text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingPromo}
                className="min-h-[42px] px-5 rounded-full bg-white text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {savingPromo ? 'Création...' : 'Activer le code promo'}
              </button>
            </form>
          )}

          <div className="studio-surface rounded-[26px] divide-y divide-white/[0.08]">
            {promos.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Aucun code promo configuré pour le moment.
              </div>
            ) : (
              promos.map((promo) => (
                <div
                  key={promo.id}
                  className="p-4 sm:p-5 flex items-center justify-between gap-4"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-bold text-white tracking-wide">
                        {promo.code}
                      </span>
                      <span className="text-xs font-semibold text-emerald-300">
                        -{promo.discountValue}
                        {promo.discountType === 'percent' ? ' %' : ' €'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-mono tabular-nums">
                      Minimum {promo.minFareEur} € · {promo.usageCount} utilisation(s) ·{' '}
                      {promo.isActive ? 'Actif sur la vitrine' : 'Suspendu'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePromo(promo.id, { isActive: !promo.isActive })
                      }
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                        promo.isActive
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {promo.isActive ? 'Actif' : 'Inactif'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePromo(promo.id)}
                      aria-label={`Supprimer ${promo.code}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: OFFRES COMMERCIALES SAAS & DOMAINE PERSONNALISÉ */}
      {subTab === 'abonnement' && (
        <div className="space-y-6">
          {/* Custom Domain Bar */}
          <div className="studio-surface rounded-[26px] p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1 space-y-1.5">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                Nom de domaine personnalisé de votre boutique
              </label>
              <input
                type="text"
                maxLength={80}
                value={store.customDomain}
                onChange={(e) =>
                  onChangeDraft({ customDomain: e.target.value.trim().toLowerCase() })
                }
                placeholder="reserver.votre-enseigne.fr"
                className="w-full min-h-[44px] rounded-xl bg-white/[0.05] border border-white/12 px-3.5 text-sm font-mono text-white"
              />
            </div>
            <button
              type="button"
              onClick={onSaveStore}
              disabled={isSaving}
              className="min-h-[44px] px-5 rounded-full bg-white text-slate-950 hover:bg-slate-200 font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Sauvegarde...' : 'Enregistrer plan & domaine'}
            </button>
          </div>

          {/* 3 Commercial SaaS Plan Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SAAS_PLANS.map((plan) => {
              const isCurrent = store.saasPlan === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`studio-surface rounded-[26px] p-6 flex flex-col justify-between gap-6 ${
                    isCurrent ? 'ring-2 ring-white/80' : ''
                  }`}
                >
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs text-slate-400">{plan.audience}</div>
                      <h2 className="font-display text-xl font-bold text-white mt-1">
                        {plan.name}
                      </h2>
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono tabular-nums text-3xl font-bold text-white">
                        {plan.priceMonthlyEur} €
                      </span>
                      <span className="text-xs text-slate-400">/ mois · 0 % comm.</span>
                    </div>

                    <div className="pt-3 border-t border-white/10 space-y-2 text-xs text-slate-300">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Architecture</span>
                        <span className="font-medium text-emerald-300 text-right">{plan.driverLimit}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Capacité flotte</span>
                        <span className="font-medium text-white">{plan.vehicleLimit}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Forfaits vitrine</span>
                        <span className="font-medium text-white">{plan.offerLimit}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Domaine propre</span>
                        <span className="font-medium text-white">
                          {plan.customDomainIncluded ? 'Inclus' : 'Sous-domaine Korsa'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] text-slate-300">
                      {plan.appArchitectureLabel}
                    </div>

                    <ul className="space-y-2 pt-2 text-xs text-slate-300">
                      {plan.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => selectSaasPlan(plan.id)}
                    className={`w-full min-h-[44px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-white text-slate-950 hover:bg-slate-200'
                    }`}
                  >
                    {isCurrent ? 'Plan actif sur votre boutique' : `Choisir ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});
