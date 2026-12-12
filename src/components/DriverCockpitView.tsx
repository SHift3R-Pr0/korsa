import React, { useMemo, useState } from 'react';
import {
  CarFront,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  Plane,
  Plus,
  Radio,
  Wallet,
  X,
} from 'lucide-react';
import {
  BookingStatus,
  DriverStatus,
  ServiceKind,
  VtcBooking,
  VtcDriver,
  VtcStore,
  VtcVehicle,
} from '../types/vtc';
import { PARIS_STOPS, resolveRouteStop } from '../data/presets';
import { RideMapCanvas } from './RideMapCanvas';
import { BrandEmblemBadge } from './BrandEmblemBadge';

type PreferredGpsApp = 'waze' | 'google' | 'apple';
const PREFERRED_GPS_STORAGE_KEY = 'korsa:preferred_gps_v1';

function loadPreferredGpsApp(): PreferredGpsApp {
  if (typeof window === 'undefined') return 'waze';
  try {
    const raw = window.localStorage.getItem(PREFERRED_GPS_STORAGE_KEY);
    if (raw === 'waze' || raw === 'google' || raw === 'apple') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'waze';
}

interface DriverCockpitViewProps {
  store: VtcStore;
  bookings: VtcBooking[];
  vehicles: VtcVehicle[];
  // When provided, scopes the cockpit to a specific Fleet Driver App preview
  fleetDriver?: VtcDriver | null;
  isPreviewFrame?: boolean;
  onToggleDriverOnline?: (nextOnline: boolean) => void;
  onUpdateFleetDriverStatus?: (driverId: string, status: DriverStatus) => Promise<void> | void;
  onUpdateBookingStatus: (
    bookingId: string,
    status: BookingStatus,
    driverMeta?: { id?: string; name?: string }
  ) => Promise<void>;
  onOpenQuickDispatch?: () => void;
}

const SERVICE_LABELS: Record<ServiceKind, string> = {
  vtc_passenger: 'Course VTC',
  courier_express: 'Coursier express',
  courier_collect: 'Collecte coursier',
};

const GPS_APP_META: Record<PreferredGpsApp, { label: string }> = {
  waze: { label: 'Waze' },
  google: { label: 'Google Maps' },
  apple: { label: 'Apple Plans' },
};

function buildGpsLinks(pickup: string, dropoff: string, isActiveEnRoute: boolean) {
  const target = encodeURIComponent(isActiveEnRoute ? dropoff : pickup);
  return {
    waze: `https://waze.com/ul?q=${target}&navigate=yes`,
    google: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      pickup
    )}&destination=${encodeURIComponent(dropoff)}&travelmode=driving`,
    apple: `https://maps.apple.com/?daddr=${target}&dirflg=d`,
  };
}

function buildWhatsAppUrl(phone: string, text: string) {
  const digits = phone.replace(/[^\d+]/g, '').replace(/^\+/, '');
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const DriverCockpitView: React.FC<DriverCockpitViewProps> = React.memo(({
  store,
  bookings,
  vehicles,
  fleetDriver,
  isPreviewFrame = false,
  onToggleDriverOnline,
  onUpdateFleetDriverStatus,
  onUpdateBookingStatus,
  onOpenQuickDispatch,
}) => {
  const [cockpitTab, setCockpitTab] = useState<'radar' | 'planning' | 'revenus'>('radar');
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [preferredGps, setPreferredGps] = useState<PreferredGpsApp>(loadPreferredGpsApp);

  const handleSelectGpsApp = (app: PreferredGpsApp) => {
    setPreferredGps(app);
    try {
      window.localStorage.setItem(PREFERRED_GPS_STORAGE_KEY, app);
    } catch {
      // Ignore storage errors
    }
  };

  const isFleetDriverMode = Boolean(fleetDriver);
  const effectiveDriverName = fleetDriver ? fleetDriver.name : store.driverDisplayName;
  const effectiveOnline = fleetDriver
    ? fleetDriver.status !== 'offline'
    : store.isOnline;

  const driverVehicle = useMemo(() => {
    if (fleetDriver?.vehicleId) {
      return vehicles.find((v) => v.id === fleetDriver.vehicleId) || vehicles[0] || null;
    }
    return vehicles.find((v) => v.isActive) || vehicles[0] || null;
  }, [fleetDriver, vehicles]);

  // Filter bookings relevant to this driver (all store bookings in Solo mode; assigned + unassigned pending pool in Fleet driver mode)
  const scopedBookings = useMemo(() => {
    if (!fleetDriver) return bookings;
    return bookings.filter((b) => {
      if (b.assignedDriverId === fleetDriver.id) return true;
      // Unassigned pending bookings appear in the live fleet radar pool
      if (b.status === 'pending' && !b.assignedDriverId) return true;
      return false;
    });
  }, [bookings, fleetDriver]);

  const pendingRides = useMemo(
    () => scopedBookings.filter((b) => b.status === 'pending'),
    [scopedBookings]
  );

  const activeRide = useMemo(
    () =>
      scopedBookings.find((b) => b.status === 'en_route') ||
      scopedBookings.find((b) => b.status === 'accepted') ||
      null,
    [scopedBookings]
  );

  const upcomingAccepted = useMemo(
    () =>
      scopedBookings.filter(
        (b) => (b.status === 'accepted' || b.status === 'en_route') && b.id !== activeRide?.id
      ),
    [scopedBookings, activeRide]
  );

  const completedRides = useMemo(
    () => scopedBookings.filter((b) => b.status === 'completed'),
    [scopedBookings]
  );

  const netEarnings = useMemo(
    () =>
      scopedBookings
        .filter((b) => b.status !== 'cancelled')
        .reduce((acc, b) => acc + b.fareEur, 0),
    [scopedBookings]
  );

  const completedRevenue = useMemo(
    () => completedRides.reduce((acc, b) => acc + b.fareEur, 0),
    [completedRides]
  );

  const totalTips = useMemo(
    () =>
      scopedBookings
        .filter((b) => b.status !== 'cancelled')
        .reduce((acc, b) => acc + (b.tipEur || 0), 0),
    [scopedBookings]
  );

  const activeStops = useMemo(() => {
    if (!activeRide) return null;
    return {
      pickup: resolveRouteStop(activeRide.pickupAddress, store.city, 'pickup'),
      dropoff: resolveRouteStop(activeRide.dropoffAddress, store.city, 'dropoff'),
    };
  }, [activeRide, store.city]);

  const handleStatusChange = async (
    bookingId: string,
    nextStatus: BookingStatus
  ) => {
    setBusyBookingId(bookingId);
    try {
      const driverMeta = fleetDriver
        ? { id: fleetDriver.id, name: fleetDriver.name }
        : { id: 'owner-driver', name: store.driverDisplayName };
      await onUpdateBookingStatus(bookingId, nextStatus, driverMeta);

      if (fleetDriver && onUpdateFleetDriverStatus) {
        if (nextStatus === 'en_route' || nextStatus === 'accepted') {
          await onUpdateFleetDriverStatus(fleetDriver.id, 'on_ride');
        } else if (nextStatus === 'completed' || nextStatus === 'cancelled') {
          await onUpdateFleetDriverStatus(fleetDriver.id, 'available');
        }
      }
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleToggleOnline = () => {
    if (fleetDriver && onUpdateFleetDriverStatus) {
      const next: DriverStatus = effectiveOnline ? 'offline' : 'available';
      onUpdateFleetDriverStatus(fleetDriver.id, next);
      return;
    }
    onToggleDriverOnline?.(!store.isOnline);
  };

  const accentBg = store.accentColor || '#BE123C';

  return (
    <div
      className={`${
        isPreviewFrame
          ? 'bg-[#0F1219] text-slate-100 rounded-[34px] border-[7px] border-[#23262E] shadow-[0_28px_80px_rgba(0,0,0,0.65)] overflow-hidden'
          : 'space-y-5'
      }`}
    >
      {/* Top Cockpit Status Header */}
      <div
        className={`${
          isPreviewFrame
            ? 'p-4 border-b border-white/10 bg-[#141822]/90 space-y-3'
            : 'studio-surface rounded-[26px] p-4 sm:p-5 space-y-4'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandEmblemBadge
                emblem={store.brandEmblem}
                logoDataUrl={store.brandLogoDataUrl}
                brandName={store.brandName}
                accentColor={store.accentColor}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="truncate">{store.brandName}</span>
                  {fleetDriver && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-300">{fleetDriver.appCode}</span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                  {effectiveDriverName}
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  {driverVehicle
                    ? `${driverVehicle.name} · ${driverVehicle.platePreview}`
                    : store.city}
                </p>
              </div>
            </div>

            {isPreviewFrame && (
              <button
                type="button"
                onClick={handleToggleOnline}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                  effectiveOnline
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {effectiveOnline ? 'En ligne' : 'En pause'}
              </button>
            )}
          </div>

          {!isPreviewFrame && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleOnline}
                className={`min-h-[42px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  effectiveOnline
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                }`}
              >
                <Radio className="w-4 h-4" />
                {effectiveOnline ? 'En ligne · Radar actif' : 'En pause'}
              </button>
              {onOpenQuickDispatch && (
                <button
                  type="button"
                  onClick={onOpenQuickDispatch}
                  style={{ backgroundColor: accentBg }}
                  className="min-h-[42px] px-4 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer hover:brightness-110"
                >
                  <Plus className="w-4 h-4" />
                  Course terrain
                </button>
              )}
            </div>
          )}
        </div>

        {/* Segmented Sub-Navigation across ALL viewports for distraction-free driving */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10 w-full">
          {(
            [
              { id: 'radar', label: `Radar (${pendingRides.length + (activeRide ? 1 : 0)})` },
              { id: 'planning', label: `À venir (${upcomingAccepted.length})` },
              { id: 'revenus', label: `Gains (${completedRevenue.toFixed(0)} €)` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCockpitTab(t.id)}
              className={`flex-1 min-h-[38px] px-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                cockpitTab === t.id
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className={isPreviewFrame ? 'p-4 space-y-4 max-h-[580px] overflow-y-auto' : 'space-y-5'}>
        {/* Active Ride Card + Favorited 1-Tap GPS & Contact (Top Priority in Radar tab) */}
        {cockpitTab === 'radar' && activeRide && (
          <div className="studio-surface rounded-[26px] p-5 space-y-4 border border-emerald-400/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5" />
                  <span>
                    {activeRide.status === 'en_route'
                      ? 'Course démarrée · En chemin vers l’arrivée'
                      : 'Course acceptée · Prise en charge'}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-white">
                  {activeRide.passengerName}
                </h3>
                <p className="text-xs text-slate-400">
                  {activeRide.serviceType
                    ? SERVICE_LABELS[activeRide.serviceType]
                    : 'Course VTC'}{' '}
                  · {activeRide.vehicleName} · {activeRide.scheduledAt}
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono tabular-nums text-xl font-bold text-white">
                  {activeRide.fareEur.toFixed(2).replace('.', ',')} €
                </div>
                <div className="text-[11px] text-slate-400">
                  {activeRide.paymentMethod || 'Direct'}
                </div>
              </div>
            </div>

            {activeStops && (
              <RideMapCanvas
                pickup={activeStops.pickup}
                dropoff={activeStops.dropoff}
                accentColor={accentBg === '#111315' ? '#10B981' : accentBg}
                distanceKm={activeRide.distanceKm}
                durationMin={activeRide.durationMin}
                etaMinutes={4}
                isOnline={effectiveOnline}
                compact
              />
            )}

            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2 text-xs">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block">Prise en charge</span>
                  <span className="text-white font-medium">{activeRide.pickupAddress}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Compass className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block">Destination</span>
                  <span className="text-white font-medium">{activeRide.dropoffAddress}</span>
                </div>
              </div>
              {activeRide.flightNumber && (
                <div className="flex items-center gap-2 text-sky-300 font-mono">
                  <Plane className="w-3.5 h-3.5" />
                  <span>Vol / Réf : {activeRide.flightNumber}</span>
                </div>
              )}
              {activeRide.notes && (
                <div className="pt-1 border-t border-white/10 text-slate-300">
                  Note : {activeRide.notes}
                </div>
              )}
            </div>

            {/* GPS Deep Links (1-Tap Preferred GPS + Selector) & Passenger Contact */}
            {(() => {
              const gps = buildGpsLinks(
                activeRide.pickupAddress,
                activeRide.dropoffAddress,
                activeRide.status === 'en_route'
              );
              const waUrl = activeRide.passengerPhone
                ? buildWhatsAppUrl(
                    activeRide.passengerPhone,
                    `Bonjour ${activeRide.passengerName}, votre chauffeur ${effectiveDriverName} (${store.brandName}) est en route.`
                  )
                : '';

              return (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={gps[preferredGps]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[190px] min-h-[44px] px-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>
                        Démarrer GPS · {GPS_APP_META[preferredGps].label}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-75" />
                    </a>
                    {activeRide.passengerPhone && (
                      <a
                        href={`tel:${activeRide.passengerPhone}`}
                        className="min-h-[44px] px-3.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Phone className="w-4 h-4" />
                        Appeler
                      </a>
                    )}
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>GPS favori :</span>
                    {(['waze', 'google', 'apple'] as PreferredGpsApp[]).map((appKey) => (
                      <button
                        key={appKey}
                        type="button"
                        onClick={() => handleSelectGpsApp(appKey)}
                        className={`px-2.5 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                          preferredGps === appKey
                            ? 'bg-white text-slate-950 font-semibold'
                            : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12]'
                        }`}
                      >
                        {GPS_APP_META[appKey].label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Primary Progression CTA */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              {activeRide.status === 'accepted' ? (
                <button
                  type="button"
                  disabled={busyBookingId === activeRide.id}
                  onClick={() => handleStatusChange(activeRide.id, 'en_route')}
                  style={{ backgroundColor: accentBg }}
                  className="flex-1 min-h-[46px] rounded-full text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 disabled:opacity-50"
                >
                  <Navigation className="w-4 h-4" />
                  Démarrer la course (en route)
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyBookingId === activeRide.id}
                  onClick={() => handleStatusChange(activeRide.id, 'completed')}
                  className="flex-1 min-h-[46px] rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Terminer & Encaisser {activeRide.fareEur.toFixed(0)} €
                </button>
              )}
              <button
                type="button"
                disabled={busyBookingId === activeRide.id}
                onClick={() => handleStatusChange(activeRide.id, 'cancelled')}
                className="min-h-[46px] px-4 rounded-full bg-white/[0.08] hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 text-xs font-semibold cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Incoming Pending Requests Radar */}
        {cockpitTab === 'radar' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-300" />
                <span>
                  {isFleetDriverMode
                    ? `Demandes disponibles (${pendingRides.length})`
                    : `Nouvelles demandes clients (${pendingRides.length})`}
                </span>
              </h3>
              {!effectiveOnline && (
                <span className="text-[11px] text-amber-300">
                  Mode pause actif
                </span>
              )}
            </div>

            {pendingRides.length === 0 ? (
              <div className="studio-surface rounded-[24px] p-6 text-center space-y-1.5">
                <CarFront className="w-7 h-7 text-slate-500 mx-auto" />
                <p className="text-sm font-medium text-white">
                  Aucune demande en attente
                </p>
                <p className="text-xs text-slate-400">
                  {isPreviewFrame
                    ? 'Réservez une course dans l’aperçu App Client pour la voir apparaître ici en direct.'
                    : 'Dès qu’un client réserve depuis votre vitrine ou l’Atelier, la course s’affiche ici.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {pendingRides.map((ride) => (
                  <div
                    key={ride.id}
                    className="studio-surface rounded-[24px] p-4 space-y-3 border border-amber-400/20"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold">
                          {ride.serviceType && ride.serviceType !== 'vtc_passenger' ? (
                            <Package className="w-3.5 h-3.5" />
                          ) : (
                            <CarFront className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {ride.serviceType
                              ? SERVICE_LABELS[ride.serviceType]
                              : 'Course VTC'}{' '}
                            · {ride.scheduledAt}
                          </span>
                        </div>
                        <h4 className="font-display text-base font-bold text-white mt-0.5 truncate">
                          {ride.passengerName}
                        </h4>
                        <p className="text-xs text-slate-300 mt-1 truncate">
                          {ride.pickupAddress} → {ride.dropoffAddress}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {ride.vehicleName} · {ride.distanceKm.toFixed(1)} km · {ride.paymentMethod}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-lg font-bold text-white">
                          {ride.fareEur.toFixed(2).replace('.', ',')} €
                        </div>
                        <div className="text-[11px] text-emerald-400">0 % comm.</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyBookingId === ride.id}
                        onClick={() => handleStatusChange(ride.id, 'accepted')}
                        style={{ backgroundColor: accentBg }}
                        className="flex-1 min-h-[46px] rounded-full text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110 disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        {isFleetDriverMode ? 'Prendre la course' : 'Accepter la course'}
                      </button>
                      <button
                        type="button"
                        disabled={busyBookingId === ride.id}
                        onClick={() => handleStatusChange(ride.id, 'cancelled')}
                        className="min-h-[46px] px-4 rounded-full bg-white/[0.06] hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        Refuser
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Planning (Upcoming Accepted Rides across all viewports) */}
        {cockpitTab === 'planning' && (
          <div className="space-y-2.5">
            {upcomingAccepted.length === 0 ? (
              <div className="studio-surface rounded-[22px] p-6 text-center text-xs text-slate-400">
                Aucune autre course planifiée pour {effectiveDriverName}.
              </div>
            ) : (
              upcomingAccepted.map((ride) => (
                <div
                  key={ride.id}
                  className="studio-surface rounded-[22px] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-sky-300">
                      {ride.scheduledAt}
                    </div>
                    <div className="text-sm font-bold text-white truncate">
                      {ride.passengerName}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {ride.pickupAddress} → {ride.dropoffAddress}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div className="font-mono font-bold text-sm text-white">
                      {ride.fareEur.toFixed(0)} €
                    </div>
                    <button
                      type="button"
                      disabled={busyBookingId === ride.id}
                      onClick={() => handleStatusChange(ride.id, 'en_route')}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Démarrer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Gains Tab (4 KPI metrics + Completed Summary, keeping Radar clutter-free) */}
        {cockpitTab === 'revenus' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="studio-surface rounded-[22px] p-4">
                <div className="text-xs text-slate-400">Demandes actives</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-amber-300 mt-1">
                  {pendingRides.length}
                </div>
              </div>
              <div className="studio-surface rounded-[22px] p-4">
                <div className="text-xs text-slate-400">Course en cours</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-emerald-300 mt-1">
                  {activeRide ? '1 active' : 'Libre'}
                </div>
              </div>
              <div className="studio-surface rounded-[22px] p-4">
                <div className="text-xs text-slate-400">Encaissé terminé</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-white mt-1">
                  {completedRevenue.toFixed(0)} €
                </div>
              </div>
              <div className="studio-surface rounded-[22px] p-4">
                <div className="text-xs text-slate-400">Pourboires directs</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-emerald-400 mt-1">
                  +{totalTips.toFixed(0)} €
                </div>
              </div>
            </div>

            <div className="studio-surface rounded-[24px] p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Wallet className="w-4 h-4 text-emerald-400" />
                <span>Bilan chauffeur · 0 % commission SaaS</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/[0.04] p-3.5">
                  <div className="text-[11px] text-slate-400">Volume assigné</div>
                  <div className="font-mono tabular-nums text-xl font-bold text-white mt-0.5">
                    {netEarnings.toFixed(2).replace('.', ',')} €
                  </div>
                </div>
                <div className="rounded-2xl bg-white/[0.04] p-3.5">
                  <div className="text-[11px] text-slate-400">Courses terminées</div>
                  <div className="font-mono tabular-nums text-xl font-bold text-emerald-300 mt-0.5">
                    {completedRides.length}
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-400">
                Pourboires cumulés :{' '}
                <span className="font-mono text-white font-semibold">
                  +{totalTips.toFixed(2).replace('.', ',')} €
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});
