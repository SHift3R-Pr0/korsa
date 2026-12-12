import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  Navigation,
  XCircle,
  Clock,
  Plus,
  X,
  Check,
  MapPin,
  FileText,
  Download,
  Phone,
  Plane,
  Users,
  Package,
  CarFront,
  Moon,
  ArrowUpDown,
  Send,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import {
  BookingStatus,
  BookingType,
  DriverPrivateInfo,
  ServiceKind,
  VtcBooking,
  VtcDriver,
  VtcStore,
  VtcVehicle,
} from '../types/vtc';
import {
  PARIS_STOPS,
  computeVehicleFare,
  estimateRouteMetrics,
} from '../data/presets';
import { DriverCockpitView } from './DriverCockpitView';

export interface DispatchPrefillClient {
  name: string;
  phone: string;
  email: string;
  notes?: string;
}

interface BookingsDispatchProps {
  bookings: VtcBooking[];
  vehicles: VtcVehicle[];
  drivers?: VtcDriver[];
  store: VtcStore;
  privateInfo: DriverPrivateInfo;
  onUpdateStatus: (
    bookingId: string,
    status: BookingStatus,
    driverMeta?: { id?: string; name?: string }
  ) => Promise<void>;
  onUpdateBookingDetails: (
    bookingId: string,
    patch: Partial<
      Pick<
        VtcBooking,
        'notes' | 'vehicleId' | 'vehicleName' | 'assignedDriverId' | 'assignedDriverName' | 'fareEur'
      >
    >
  ) => Promise<void>;
  onCreateManualBooking: (
    booking: Omit<VtcBooking, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<string | void>;
  onToggleDriverOnline?: (nextOnline: boolean) => void;
  storeId: string;
  ownerId: string;
  currentUserUid?: string | null;
  prefillClient?: DispatchPrefillClient | null;
  onClearPrefill?: () => void;
  onOpenDriverCockpitSlug?: (slug: string, driverCode?: string) => void;
}

const SERVICE_LABELS: Record<ServiceKind, string> = {
  vtc_passenger: 'Course VTC',
  courier_express: 'Coursier express',
  courier_collect: 'Collecte coursier',
};

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'En attente',
  accepted: 'Acceptée',
  en_route: 'En course',
  completed: 'Terminée',
  cancelled: 'Annulée',
};

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: 'text-amber-300',
  accepted: 'text-sky-300',
  en_route: 'text-emerald-300',
  completed: 'text-slate-300',
  cancelled: 'text-rose-300',
};

function sanitizeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const BookingsDispatch: React.FC<BookingsDispatchProps> = React.memo(({
  bookings,
  vehicles,
  drivers = [],
  store,
  privateInfo,
  onUpdateStatus,
  onUpdateBookingDetails,
  onCreateManualBooking,
  onToggleDriverOnline,
  storeId,
  ownerId,
  currentUserUid,
  prefillClient,
  onClearPrefill,
  onOpenDriverCockpitSlug,
}) => {
  const isFleetPlan = store.saasPlan === 'fleet';
  const [viewMode, setViewMode] = useState<'dispatch' | 'cockpit'>(
    store.saasPlan === 'starter' ? 'cockpit' : 'dispatch'
  );
  const [filter, setFilter] = useState<'all' | BookingStatus>('all');
  const [search, setSearch] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<VtcBooking | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editFare, setEditFare] = useState(0);
  const [editVehicleId, setEditVehicleId] = useState('');
  const [editDriverId, setEditDriverId] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);

  const activeVehicles = useMemo(
    () => vehicles.filter((v) => v.isActive),
    [vehicles]
  );

  const enabledServices = useMemo(() => {
    const list: { id: ServiceKind; label: string }[] = [];
    if (store.serviceVtcPassengers !== false) {
      list.push({ id: 'vtc_passenger', label: 'Course VTC' });
    }
    if (store.serviceCourierExpress) {
      list.push({ id: 'courier_express', label: 'Coursier express' });
    }
    if (store.serviceCourierCollect) {
      list.push({ id: 'courier_collect', label: 'Collecte coursier' });
    }
    return list.length > 0
      ? list
      : [{ id: 'vtc_passenger' as ServiceKind, label: 'Course VTC' }];
  }, [
    store.serviceVtcPassengers,
    store.serviceCourierExpress,
    store.serviceCourierCollect,
  ]);

  // Quick Dispatch state
  const [serviceType, setServiceType] = useState<ServiceKind>(enabledServices[0].id);
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [passengerEmail, setPassengerEmail] = useState('');
  const [pickupAddress, setPickupAddress] = useState('Place Vendôme, Paris 1er');
  const [dropoffAddress, setDropoffAddress] = useState('Aéroport Paris-CDG (T2E)');
  const [vehicleId, setVehicleId] = useState(activeVehicles[0]?.id || vehicles[0]?.id || '');
  const [dispatchDriverId, setDispatchDriverId] = useState('');
  const [nightPeakActive, setNightPeakActive] = useState(false);
  const [tipEur, setTipEur] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState(
    store.paymentMethods?.[0] || 'Apple Pay'
  );
  const [timingMode, setTimingMode] = useState<'immediate' | 'scheduled'>('immediate');
  const [scheduledAt, setScheduledAt] = useState("Aujourd'hui · 18:00");
  const [notes, setNotes] = useState('');
  const [manualPriceOverride, setManualPriceOverride] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!enabledServices.some((s) => s.id === serviceType)) {
      setServiceType(enabledServices[0].id);
    }
  }, [enabledServices, serviceType]);

  useEffect(() => {
    if (prefillClient) {
      setPassengerName(prefillClient.name);
      setPassengerPhone(prefillClient.phone || '');
      setPassengerEmail(prefillClient.email || '');
      setNotes(prefillClient.notes || '');
      setQuickOpen(true);
    }
  }, [prefillClient]);

  const chosenVehicle = useMemo(
    () =>
      activeVehicles.find((v) => v.id === vehicleId) ||
      activeVehicles[0] ||
      vehicles[0] ||
      null,
    [activeVehicles, vehicles, vehicleId]
  );

  const routeMetrics = useMemo(
    () => estimateRouteMetrics(pickupAddress, dropoffAddress),
    [pickupAddress, dropoffAddress]
  );

  const estimatedBaseFare = useMemo(() => {
    if (!chosenVehicle) return store.minFare || 18;
    return computeVehicleFare(
      store,
      chosenVehicle,
      routeMetrics.distanceKm,
      routeMetrics.durationMin,
      routeMetrics.airportCode,
      {
        surchargeMode: nightPeakActive ? 'night' : 'none',
      }
    );
  }, [store, chosenVehicle, routeMetrics, nightPeakActive]);

  const activeTip = store.allowClientTips !== false ? tipEur : 0;
  const parsedOverride =
    manualPriceOverride.trim() !== '' && Number(manualPriceOverride) > 0
      ? Number(manualPriceOverride)
      : null;
  const totalDispatchFare = Number(
    ((parsedOverride ?? estimatedBaseFare) + activeTip).toFixed(2)
  );

  const tipPresets = useMemo(
    () => (store.tipPresets?.length === 3 ? store.tipPresets : [2, 5, 10]),
    [store.tipPresets]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter !== 'all' && b.status !== filter) return false;
      if (!q) return true;
      return (
        b.passengerName.toLowerCase().includes(q) ||
        b.pickupAddress.toLowerCase().includes(q) ||
        b.dropoffAddress.toLowerCase().includes(q) ||
        b.vehicleName.toLowerCase().includes(q) ||
        (b.flightNumber || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, filter, search]);

  const metrics = useMemo(() => {
    const activeCount = bookings.filter((b) =>
      ['pending', 'accepted', 'en_route'].includes(b.status)
    ).length;
    const totalRevenue = bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((acc, b) => acc + b.fareEur, 0);
    return { activeCount, totalRevenue };
  }, [bookings]);

  const openInspector = (b: VtcBooking) => {
    setSelectedBooking(b);
    setEditNotes(b.notes || '');
    setEditFare(b.fareEur);
    setEditVehicleId(b.vehicleId);
    setEditDriverId(b.assignedDriverId || '');
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;
    setSavingDetails(true);
    const chosenVeh =
      vehicles.find((v) => v.id === editVehicleId) || vehicles[0];
    const chosenDrv = drivers.find((d) => d.id === editDriverId);
    try {
      const nextPatch = {
        notes: editNotes.trim().slice(0, 240),
        fareEur: Math.max(1, Number(editFare)),
        vehicleId: chosenVeh ? chosenVeh.id : selectedBooking.vehicleId,
        vehicleName: chosenVeh ? chosenVeh.name : selectedBooking.vehicleName,
        assignedDriverId: chosenDrv ? chosenDrv.id : '',
        assignedDriverName: chosenDrv ? chosenDrv.name : '',
      };
      await onUpdateBookingDetails(selectedBooking.id, nextPatch);
      setSelectedBooking((prev) =>
        prev
          ? {
              ...prev,
              ...nextPatch,
            }
          : null
      );
    } finally {
      setSavingDetails(false);
    }
  };

  const handleDownloadInvoice = (b: VtcBooking) => {
    const vatRate =
      b.serviceType && b.serviceType !== 'vtc_passenger'
        ? 20
        : b.bookingType === 'hourly'
        ? 20
        : store.vatRatePct ?? 10;
    const tip = b.tipEur || 0;
    const taxableTotal = Math.max(0, b.fareEur - tip);
    const ht = taxableTotal / (1 + vatRate / 100);
    const tva = taxableTotal - ht;

    const legalEntity =
      privateInfo.companyName || store.companyName || store.brandName;
    const billingMail = privateInfo.billingEmail || store.contactEmail || '';
    const serviceLabel = b.serviceType
      ? SERVICE_LABELS[b.serviceType]
      : 'Course VTC';

    const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<title>Facture ${sanitizeHtml(b.id)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; max-width: 740px; margin: 40px auto; padding: 24px; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; gap: 16px; }
  h1 { margin: 0; font-size: 20px; }
  .meta { font-size: 12.5px; color: #475569; line-height: 1.55; }
  table { width: 100%; border-collapse: collapse; margin: 24px 0; }
  th, td { text-align: left; padding: 12px 8px; border-bottom: 1px solid #e2e8f0; font-size: 13.5px; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .totals { margin-left: auto; width: 280px; font-size: 13.5px; }
  .totals div { display: flex; justify-content: space-between; padding: 6px 0; }
  .ttc { font-weight: 700; font-size: 17px; border-top: 2px solid #0f172a; padding-top: 10px; margin-top: 6px; }
  .bank { margin-top: 28px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; font-size: 12px; color: #334155; }
  .footer { margin-top: 28px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${sanitizeHtml(legalEntity)}</h1>
      <div class="meta">
        Enseigne : ${sanitizeHtml(store.brandName)} · Chauffeur : ${sanitizeHtml(store.driverDisplayName)}<br/>
        ${privateInfo.headquartersAddress ? `Siège : ${sanitizeHtml(privateInfo.headquartersAddress)}<br/>` : ''}
        SIRET : ${sanitizeHtml(privateInfo.siren || 'Non renseigné')} · Carte VTC : ${sanitizeHtml(privateInfo.vtcCardNumber || 'Non renseignée')}<br/>
        ${privateInfo.evtcNumber ? `Registre EVTC : ${sanitizeHtml(privateInfo.evtcNumber)}` : ''}${privateInfo.vatNumber ? ` · TVA : ${sanitizeHtml(privateInfo.vatNumber)}` : ''}${privateInfo.evtcNumber || privateInfo.vatNumber ? '<br/>' : ''}
        ${sanitizeHtml(store.phone || '')}${billingMail ? ` · ${sanitizeHtml(billingMail)}` : ''}
      </div>
    </div>
    <div style="text-align:right">
      <strong>FACTURE / REÇU</strong>
      <div class="meta">N° ${sanitizeHtml(b.id.toUpperCase())}<br/>Date : ${new Date().toLocaleDateString('fr-FR')}</div>
    </div>
  </div>
  <div class="meta">
    <strong>Client :</strong> ${sanitizeHtml(b.passengerName)}<br/>
    ${b.passengerEmail ? `Email : ${sanitizeHtml(b.passengerEmail)}<br/>` : ''}
    ${b.passengerPhone ? `Tél : ${sanitizeHtml(b.passengerPhone)}<br/>` : ''}
    Prestation : ${sanitizeHtml(serviceLabel)} · Règlement : ${sanitizeHtml(b.paymentMethod || 'Direct chauffeur')}
  </div>
  <table>
    <thead>
      <tr><th>Prestation (${sanitizeHtml(serviceLabel)})</th><th>Détails</th><th class="num">Montant TTC</th></tr>
    </thead>
    <tbody>
      <tr>
        <td>${sanitizeHtml(b.pickupAddress)} → ${sanitizeHtml(b.dropoffAddress)}</td>
        <td>${sanitizeHtml(b.vehicleName)} · ${b.distanceKm.toFixed(1)} km · ${b.durationMin} min${b.selectedAddons?.length ? '<br/>Options : ' + sanitizeHtml(b.selectedAddons.join(', ')) : ''}</td>
        <td class="num">${taxableTotal.toFixed(2)} €</td>
      </tr>
      ${tip > 0 ? `<tr><td colspan="2">Pourboire chauffeur (net hors TVA)</td><td class="num">${tip.toFixed(2)} €</td></tr>` : ''}
      ${b.discountEur > 0 ? `<tr><td colspan="2">Remise code promo (${sanitizeHtml(b.promoCode)})</td><td class="num">-${b.discountEur.toFixed(2)} €</td></tr>` : ''}
    </tbody>
  </table>
  <div class="totals">
    <div><span>Total HT prestation</span><span>${ht.toFixed(2)} €</span></div>
    <div><span>TVA (${vatRate}%)</span><span>${tva.toFixed(2)} €</span></div>
    ${tip > 0 ? `<div><span>Pourboire</span><span>${tip.toFixed(2)} €</span></div>` : ''}
    <div class="ttc"><span>Net payé TTC</span><span>${b.fareEur.toFixed(2)} €</span></div>
  </div>
  ${
    privateInfo.iban
      ? `<div class="bank"><strong>Coordonnées bancaires (virement entreprise)</strong><br/>Titulaire : ${sanitizeHtml(privateInfo.bankAccountHolder || legalEntity)} · IBAN : ${sanitizeHtml(privateInfo.iban)}${privateInfo.bic ? ` · BIC : ${sanitizeHtml(privateInfo.bic)}` : ''}</div>`
      : ''
  }
  <div class="footer">Document généré par ${sanitizeHtml(store.brandName)} · Service direct sans commission intermédiaire.</div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `facture-${b.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const header = [
      'ID',
      'Service',
      'Client',
      'Telephone',
      'Email',
      'Depart',
      'Arrivee',
      'Vehicule',
      'Distance_km',
      'Pourboire_EUR',
      'Tarif_TTC_EUR',
      'Remise_EUR',
      'Code_Promo',
      'Paiement',
      'Statut',
      'Creneau',
    ];
    const escape = (val: string | number) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((b) =>
      [
        b.id,
        b.serviceType ? SERVICE_LABELS[b.serviceType] : 'Course VTC',
        b.passengerName,
        b.passengerPhone || '',
        b.passengerEmail || '',
        b.pickupAddress,
        b.dropoffAddress,
        b.vehicleName,
        b.distanceKm,
        b.tipEur || 0,
        b.fareEur,
        b.discountEur || 0,
        b.promoCode || '',
        b.paymentMethod || '',
        STATUS_LABELS[b.status],
        b.scheduledAt,
      ]
        .map(escape)
        .join(',')
    );
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `courses-${store.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleQuickDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosenVehicle || passengerName.trim().length < 2) return;
    setSaving(true);
    try {
      const resolvedBookingType: BookingType =
        routeMetrics.airportCode && serviceType === 'vtc_passenger'
          ? 'airport'
          : timingMode === 'immediate'
          ? 'immediate'
          : 'scheduled';

      const assignedDrv = isFleetPlan
        ? drivers.find((d) => d.id === dispatchDriverId)
        : undefined;

      await onCreateManualBooking({
        storeId,
        ownerId,
        passengerUid: currentUserUid || ownerId,
        passengerName: passengerName.trim().slice(0, 80),
        passengerPhone: passengerPhone.trim().slice(0, 32),
        passengerEmail: passengerEmail.trim().slice(0, 120),
        passengersCount: serviceType === 'vtc_passenger' ? 1 : 0,
        luggageCount: 1,
        flightNumber: '',
        pickupAddress: pickupAddress.trim().slice(0, 160),
        dropoffAddress: dropoffAddress.trim().slice(0, 160),
        vehicleId: chosenVehicle.id,
        vehicleName: chosenVehicle.name,
        assignedDriverId: assignedDrv ? assignedDrv.id : '',
        assignedDriverName: assignedDrv
          ? assignedDrv.name
          : isFleetPlan
          ? ''
          : store.driverDisplayName,
        distanceKm: routeMetrics.distanceKm,
        durationMin: routeMetrics.durationMin,
        fareEur: totalDispatchFare,
        tipEur: activeTip,
        discountEur: 0,
        promoCode: '',
        paymentMethod,
        selectedAddons: nightPeakActive
          ? [`Majoration Nuit / Pic (+${store.nightSurchargePct}%)`]
          : [],
        serviceType,
        bookingType: resolvedBookingType,
        scheduledAt:
          timingMode === 'immediate'
            ? 'Départ immédiat'
            : scheduledAt.trim().slice(0, 40) || "Aujourd'hui · 18:00",
        status: 'pending',
        notes: notes.trim().slice(0, 240),
      });

      setPassengerName('');
      setPassengerPhone('');
      setPassengerEmail('');
      setDispatchDriverId('');
      setNotes('');
      setTipEur(0);
      setManualPriceOverride('');
      setQuickOpen(false);
      onClearPrefill?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {isFleetPlan
              ? 'Dispatch Flotte, Courses & Coursier'
              : 'App Chauffeur & Gestion des Courses'}
          </h1>
          <p className="text-sm text-slate-400 mt-1 font-mono tabular-nums">
            {metrics.activeCount} actives · {metrics.totalRevenue.toFixed(2).replace('.', ',')} € volume direct ·{' '}
            {isFleetPlan
              ? 'Mode Flotte (Apps dédiées par chauffeur dans Business)'
              : 'Cockpit Chauffeur intégré au SaaS'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.05] border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('cockpit')}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'cockpit'
                  ? 'bg-white text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Cockpit Chauffeur
            </button>
            <button
              type="button"
              onClick={() => setViewMode('dispatch')}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'dispatch'
                  ? 'bg-white text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Dispatch & Factures
            </button>
          </div>
          {onOpenDriverCockpitSlug && (
            <button
              type="button"
              onClick={() => onOpenDriverCockpitSlug(store.slug)}
              className="min-h-[42px] px-3.5 rounded-full bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/25 text-sky-200 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              /d/{store.slug}
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="min-h-[42px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white font-medium text-xs inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setQuickOpen((o) => !o)}
            disabled={vehicles.length === 0}
            className="min-h-[42px] px-5 rounded-full bg-white text-slate-950 hover:bg-slate-200 font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            {quickOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {quickOpen ? 'Fermer Dispatch' : 'Dispatch rapide'}
          </button>
        </div>
      </div>

      {quickOpen && (
        <form
          onSubmit={handleQuickDispatchSubmit}
          className="studio-surface rounded-[26px] p-5 sm:p-6 space-y-4 border border-white/15"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-emerald-400" />
                Commande directe & Dispatch
              </h2>
              {prefillClient && (
                <p className="text-xs text-emerald-300 mt-0.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Client pré-rempli depuis le CRM : {prefillClient.name}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setQuickOpen(false);
                onClearPrefill?.();
              }}
              className="min-h-[36px] min-w-[36px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {enabledServices.map((srv) => {
              const active = serviceType === srv.id;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setServiceType(srv.id)}
                  className={`min-h-[42px] px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-slate-950 border-white shadow-sm'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {srv.id === 'vtc_passenger' ? (
                    <CarFront className="w-4 h-4" />
                  ) : (
                    <Package className="w-4 h-4" />
                  )}
                  {srv.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={passengerName}
              onChange={(e) => setPassengerName(e.target.value)}
              placeholder={
                serviceType === 'vtc_passenger'
                  ? 'Nom du client ou société *'
                  : 'Expéditeur / Société *'
              }
              className="min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white placeholder:text-slate-400"
            />
            <input
              type="tel"
              maxLength={32}
              value={passengerPhone}
              onChange={(e) => setPassengerPhone(e.target.value)}
              placeholder="Téléphone"
              className="min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white placeholder:text-slate-400"
            />
            <input
              type="email"
              maxLength={120}
              value={passengerEmail}
              onChange={(e) => setPassengerEmail(e.target.value)}
              placeholder="Email facturation"
              className="min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white placeholder:text-slate-400"
            />
          </div>

          <datalist id="dispatch-paris-stops">
            {PARIS_STOPS.map((stop) => (
              <option key={stop.id} value={stop.label} />
            ))}
          </datalist>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              list="dispatch-paris-stops"
              required
              minLength={3}
              maxLength={160}
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder={
                serviceType === 'courier_collect'
                  ? 'Point de collecte (boutique, gare...)'
                  : 'Adresse de prise en charge'
              }
              className="flex-1 min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => {
                setPickupAddress(dropoffAddress);
                setDropoffAddress(pickupAddress);
              }}
              aria-label="Inverser départ et arrivée"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
            <input
              type="text"
              list="dispatch-paris-stops"
              required
              minLength={3}
              maxLength={160}
              value={dropoffAddress}
              onChange={(e) => setDropoffAddress(e.target.value)}
              placeholder="Adresse de destination / livraison"
              className="flex-1 min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white placeholder:text-slate-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Véhicule assigné
              </span>
              <div className="flex flex-wrap gap-1.5">
                {activeVehicles.map((v) => {
                  const selected = chosenVehicle?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVehicleId(v.id)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-white text-slate-950 border-white font-semibold'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Départ & Créneau
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimingMode('immediate')}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border cursor-pointer ${
                    timingMode === 'immediate'
                      ? 'bg-white text-slate-950 border-white font-semibold'
                      : 'bg-white/[0.04] border-white/10 text-slate-300'
                  }`}
                >
                  Départ immédiat
                </button>
                <button
                  type="button"
                  onClick={() => setTimingMode('scheduled')}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border cursor-pointer ${
                    timingMode === 'scheduled'
                      ? 'bg-white text-slate-950 border-white font-semibold'
                      : 'bg-white/[0.04] border-white/10 text-slate-300'
                  }`}
                >
                  Réserver à l’avance
                </button>
                {timingMode === 'scheduled' && (
                  <input
                    type="text"
                    maxLength={40}
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    placeholder="Ex : Demain 08:30"
                    className="flex-1 min-w-[140px] min-h-[36px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-xs text-white"
                  />
                )}
              </div>
            </div>
          </div>

          {isFleetPlan && drivers.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-slate-400 block">
                Assigner directement à un chauffeur de la flotte (optionnel)
              </label>
              <select
                value={dispatchDriverId}
                onChange={(e) => setDispatchDriverId(e.target.value)}
                className="w-full sm:w-80 min-h-[40px] rounded-xl bg-slate-900 border border-white/15 px-3 text-xs text-white"
              >
                <option value="">En attente dans le radar Flotte (libre)</option>
                {drivers
                  .filter((d) => d.isActive)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} · {d.vehicleName || 'Véhicule flotte'}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs text-slate-400">
                  Devis estimé ·{' '}
                  <span className="font-mono text-slate-200">
                    {routeMetrics.distanceKm} km · {routeMetrics.durationMin} min
                  </span>
                  {routeMetrics.airportCode && (
                    <span className="ml-1.5 text-sky-300 font-semibold">
                      · Forfait {routeMetrics.airportCode.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xl font-bold text-white tabular-nums">
                    {totalDispatchFare.toFixed(2).replace('.', ',')} €
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    step="0.5"
                    value={manualPriceOverride}
                    onChange={(e) => setManualPriceOverride(e.target.value)}
                    placeholder={`Auto ${estimatedBaseFare.toFixed(0)}€`}
                    aria-label="Prix personnalisé (€)"
                    className="w-24 min-h-[30px] rounded-lg bg-white/[0.06] border border-white/12 px-2 text-xs font-mono text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setNightPeakActive((n) => !n)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  nightPeakActive
                    ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                    : 'bg-white/[0.05] border-white/10 text-slate-300 hover:bg-white/[0.1]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Nuit / Pic (+{store.nightSurchargePct ?? 25}%)
              </button>
            </div>

            {store.allowClientTips !== false && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <span className="text-xs text-slate-400">Pourboire chauffeur :</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, ...tipPresets].map((amt, i) => {
                    const active = tipEur === amt;
                    return (
                      <button
                        key={`${amt}-${i}`}
                        type="button"
                        onClick={() => setTipEur(amt)}
                        className={`min-h-[32px] px-3 rounded-full text-xs font-mono font-semibold border cursor-pointer ${
                          active
                            ? 'bg-emerald-400 text-slate-950 border-emerald-400'
                            : 'bg-white/[0.05] border-white/10 text-slate-200 hover:bg-white/[0.1]'
                        }`}
                      >
                        {amt === 0 ? '0 €' : `+${amt} €`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
              <span className="text-xs text-slate-400">Règlement :</span>
              <div className="flex flex-wrap gap-1.5">
                {(store.paymentMethods?.length
                  ? store.paymentMethods
                  : ['Apple Pay', 'Carte CB', 'Espèces', 'Facture']
                ).map((pm) => {
                  const active = paymentMethod === pm;
                  return (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`min-h-[32px] px-3 rounded-full text-xs font-medium border cursor-pointer ${
                        active
                          ? 'bg-white text-slate-950 border-white font-semibold'
                          : 'bg-white/[0.05] border-white/10 text-slate-300'
                      }`}
                    >
                      {pm}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              maxLength={240}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                serviceType === 'vtc_passenger'
                  ? 'Instructions chauffeur (n° de vol, pancarte, code d’accès...)'
                  : 'Instructions coursier (destinataire, digicode, remise en main propre...)'
              }
              className="flex-1 min-h-[44px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: store.accentColor || '#BE123C' }}
              className="min-h-[46px] px-6 rounded-full text-white font-display font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-lg hover:brightness-110 transition-all disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {saving
                ? 'Envoi...'
                : `Envoyer en Dispatch · ${totalDispatchFare.toFixed(0)} €`}
            </button>
          </div>
        </form>
      )}

      {viewMode === 'cockpit' ? (
        <DriverCockpitView
          store={store}
          bookings={bookings}
          vehicles={vehicles}
          onToggleDriverOnline={onToggleDriverOnline}
          onUpdateBookingStatus={onUpdateStatus}
          onOpenQuickDispatch={() => setQuickOpen(true)}
        />
      ) : (
        <>
          {/* Filter Tabs & Search Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10 overflow-x-auto no-scrollbar">
          {(
            [
              { key: 'all', label: 'Toutes' },
              { key: 'pending', label: 'En attente' },
              { key: 'accepted', label: 'Acceptées' },
              { key: 'en_route', label: 'En course' },
              { key: 'completed', label: 'Terminées' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`min-h-[38px] px-4 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.key
                  ? 'bg-white text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Client, adresse ou n° de vol..."
            className="w-full min-h-[42px] rounded-full bg-white/[0.05] border border-white/10 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-white/25"
          />
        </div>
      </div>

      {/* Dispatch List */}
      {filtered.length === 0 ? (
        <div className="studio-surface rounded-[26px] p-10 text-center space-y-3">
          <Clock className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="font-display text-base font-semibold text-white">
            Aucune course pour ce filtre
          </p>
          <p className="text-sm text-slate-400">
            Testez une réservation depuis votre aperçu Atelier ou ajoutez une course manuelle.
          </p>
        </div>
      ) : (
        <div className="ios-group cv-auto divide-y divide-white/[0.08]">
          {filtered.map((booking) => {
            const isTerminal =
              booking.status === 'completed' || booking.status === 'cancelled';
            const serviceLabel = booking.serviceType
              ? SERVICE_LABELS[booking.serviceType]
              : 'Course VTC';

            return (
              <div
                key={booking.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-white/[0.025] transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-display text-base font-semibold text-white">
                      {booking.passengerName}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        booking.serviceType && booking.serviceType !== 'vtc_passenger'
                          ? 'text-amber-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {booking.serviceType && booking.serviceType !== 'vtc_passenger' ? (
                        <Package className="w-3 h-3" />
                      ) : (
                        <CarFront className="w-3 h-3" />
                      )}
                      {serviceLabel}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        STATUS_STYLES[booking.status]
                      }`}
                    >
                      {booking.status === 'completed' && (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      {booking.status === 'en_route' && (
                        <Navigation className="w-3.5 h-3.5" />
                      )}
                      {booking.status === 'cancelled' && (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {(booking.status === 'pending' ||
                        booking.status === 'accepted') && (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {STATUS_LABELS[booking.status]}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="text-slate-400">{booking.scheduledAt}</span>
                    {booking.flightNumber && (
                      <>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-sky-300 font-mono">
                          <Plane className="w-3 h-3" />
                          {booking.flightNumber}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-sm text-slate-200">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {booking.pickupAddress}
                    </span>
                    <span className="hidden sm:inline text-slate-500" aria-hidden="true">
                      →
                    </span>
                    <span className="truncate text-slate-300">
                      {booking.dropoffAddress}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    {booking.vehicleName}
                    {booking.assignedDriverName
                      ? ` · Chauffeur : ${booking.assignedDriverName}`
                      : isFleetPlan
                      ? ' · Non assigné'
                      : ''}{' '}
                    ·{' '}
                    <span className="font-mono tabular-nums">
                      {booking.distanceKm.toFixed(1)} km
                    </span>{' '}
                    · {booking.paymentMethod || 'Paiement direct'}
                    {booking.tipEur && booking.tipEur > 0
                      ? ` · +${booking.tipEur} € pourboire`
                      : ''}
                    {booking.selectedAddons?.length
                      ? ` · ${booking.selectedAddons.length} option(s)`
                      : ''}
                    {booking.promoCode ? ` · Promo ${booking.promoCode}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0">
                  <div className="text-left lg:text-right">
                    <div className="font-mono tabular-nums text-lg font-bold text-white">
                      {booking.fareEur.toFixed(2).replace('.', ',')} €
                    </div>
                    <div className="text-[11px] text-slate-400">Net chauffeur</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openInspector(booking)}
                      className="min-h-[38px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Détails / Facture
                    </button>

                    {!isTerminal && (
                      <>
                        {booking.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(booking.id, 'accepted')}
                            className="min-h-[38px] px-3.5 rounded-xl bg-white text-slate-950 font-medium text-xs hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Accepter
                          </button>
                        )}
                        {booking.status === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(booking.id, 'en_route')}
                            className="min-h-[38px] px-3.5 rounded-full bg-white text-slate-950 hover:bg-slate-200 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Démarrer
                          </button>
                        )}
                        {booking.status === 'en_route' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(booking.id, 'completed')}
                            className="min-h-[38px] px-3.5 rounded-xl bg-emerald-400 text-slate-950 font-medium text-xs hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Terminer
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(booking.id, 'cancelled')}
                          className="min-h-[38px] px-3 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Annuler
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* Detailed Ride Inspector & Invoice Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="studio-surface-elevated w-full sm:max-w-lg rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="w-10 h-1.5 bg-white/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  {selectedBooking.passengerName}
                </h2>
                <p className="text-xs text-slate-400">
                  {selectedBooking.serviceType
                    ? SERVICE_LABELS[selectedBooking.serviceType]
                    : 'Course VTC'}{' '}
                  · {STATUS_LABELS[selectedBooking.status]} · {selectedBooking.scheduledAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.07] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Départ</span>
                <span className="text-white text-right">{selectedBooking.pickupAddress}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Arrivée</span>
                <span className="text-white text-right">{selectedBooking.dropoffAddress}</span>
              </div>
              {(!selectedBooking.serviceType ||
                selectedBooking.serviceType === 'vtc_passenger') && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Passagers & Bagages</span>
                  <span className="text-white inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    {selectedBooking.passengersCount || 1} pax · {selectedBooking.luggageCount ?? 0} bagage(s)
                  </span>
                </div>
              )}
              {selectedBooking.tipEur && selectedBooking.tipEur > 0 ? (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Pourboire inclus</span>
                  <span className="text-emerald-300 font-mono">
                    +{selectedBooking.tipEur.toFixed(2)} €
                  </span>
                </div>
              ) : null}
              {selectedBooking.passengerPhone && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Téléphone</span>
                  <a
                    href={`tel:${selectedBooking.passengerPhone}`}
                    className="text-sky-300 hover:underline inline-flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" />
                    {selectedBooking.passengerPhone}
                  </a>
                </div>
              )}
              {selectedBooking.passengerEmail && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Email</span>
                  <span className="text-slate-200">{selectedBooking.passengerEmail}</span>
                </div>
              )}
              {selectedBooking.selectedAddons?.length > 0 && (
                <div className="pt-2 border-t border-white/10">
                  <span className="text-slate-400 block mb-1">Options incluses :</span>
                  <span className="text-emerald-300">
                    {selectedBooking.selectedAddons.join(' · ')}
                  </span>
                </div>
              )}
            </div>

            {['pending', 'accepted', 'en_route'].includes(selectedBooking.status) && (
              <form onSubmit={handleSaveDetails} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-300">Véhicule assigné</label>
                    <select
                      value={editVehicleId}
                      onChange={(e) => setEditVehicleId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl bg-slate-900 border border-white/15 px-3 text-xs text-white"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-slate-300">Prix ajusté (€)</label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      step="0.5"
                      value={editFare}
                      onChange={(e) => setEditFare(Number(e.target.value))}
                      className="w-full min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-xs font-mono text-white"
                    />
                  </div>
                </div>
                {isFleetPlan && drivers.length > 0 && (
                  <div className="space-y-1">
                    <label className="text-xs text-slate-300">
                      Chauffeur assigné (App Flotte)
                    </label>
                    <select
                      value={editDriverId}
                      onChange={(e) => setEditDriverId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl bg-slate-900 border border-white/15 px-3 text-xs text-white"
                    >
                      <option value="">Libre dans le radar Flotte</option>
                      {drivers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} · {d.vehicleName || 'Véhicule flotte'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Notes chauffeur / consignes</label>
                  <input
                    type="text"
                    maxLength={240}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingDetails}
                  className="w-full min-h-[42px] rounded-full bg-white/[0.1] hover:bg-white/[0.18] text-xs font-semibold text-white cursor-pointer"
                >
                  {savingDetails ? 'Mise à jour...' : 'Enregistrer l’affectation & notes'}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => handleDownloadInvoice(selectedBooking)}
              className="w-full min-h-[46px] rounded-full bg-white text-slate-950 hover:bg-slate-200 font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Télécharger la facture VTC (TVA incluse)
            </button>
          </div>
        </div>
      )}

    </div>
  );
});
