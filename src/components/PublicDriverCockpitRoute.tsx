import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowUpDown,
  ExternalLink,
  Lock,
  LogIn,
  Navigation,
  Radio,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  db,
  handleFirestoreError,
  isFirestoreTransientError,
  OperationType,
} from '../lib/firebase';
import {
  BookingStatus,
  DriverStatus,
  ServiceKind,
  VtcBooking,
  VtcDriver,
  VtcStore,
  VtcVehicle,
  sanitizeSlug,
} from '../types/vtc';
import {
  DEFAULT_DRIVERS,
  DEFAULT_STORE,
  DEFAULT_VEHICLES,
  PARIS_STOPS,
  computeVehicleFare,
  estimateRouteMetrics,
} from '../data/presets';
import { DriverCockpitView } from './DriverCockpitView';
import { BrandEmblemBadge } from './BrandEmblemBadge';
import { findLocalWorkspaceBySlug } from '../utils/sessionStorage';

interface PublicDriverCockpitRouteProps {
  slug: string;
  driverCode?: string;
  authReady: boolean;
  user: User | null;
  localStore: VtcStore;
  localVehicles: VtcVehicle[];
  localDrivers: VtcDriver[];
  localBookings: VtcBooking[];
  onLocalToggleOnline: (nextOnline: boolean) => void;
  onLocalUpdateDriverStatus: (driverId: string, status: DriverStatus) => Promise<void>;
  onLocalUpdateBookingStatus: (
    bookingId: string,
    status: BookingStatus,
    driverMeta?: { id?: string; name?: string }
  ) => Promise<void>;
  onLocalCreateBooking: (
    booking: Omit<VtcBooking, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<string | void>;
  onOpenAuthModal: () => void;
  onOpenClientSlug: (slug: string) => void;
  onSelectDriverSlug?: (slug: string, driverCode?: string) => void;
  onBackToSaas: () => void;
  showToast: (msg: string) => void;
}

export const PublicDriverCockpitRoute: React.FC<PublicDriverCockpitRouteProps> = ({
  slug,
  driverCode,
  authReady,
  user,
  localStore,
  localVehicles,
  localDrivers,
  localBookings,
  onLocalToggleOnline,
  onLocalUpdateDriverStatus,
  onLocalUpdateBookingStatus,
  onLocalCreateBooking,
  onOpenAuthModal,
  onOpenClientSlug,
  onSelectDriverSlug,
  onBackToSaas,
  showToast,
}) => {
  const [resolvedStoreId, setResolvedStoreId] = useState<string | null>(null);
  const [resolvedOwnerId, setResolvedOwnerId] = useState<string | null>(null);
  const [useLocalCockpit, setUseLocalCockpit] = useState(false);
  const [resolving, setResolving] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [remoteStore, setRemoteStore] = useState<VtcStore | null>(null);
  const [remoteVehicles, setRemoteVehicles] = useState<VtcVehicle[]>([]);
  const [remoteDrivers, setRemoteDrivers] = useState<VtcDriver[]>([]);
  const [remoteBookings, setRemoteBookings] = useState<VtcBooking[]>([]);

  const [selectedFleetDriverId, setSelectedFleetDriverId] = useState<string>('');
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [quickService, setQuickService] = useState<ServiceKind>('vtc_passenger');
  const [quickPassenger, setQuickPassenger] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickPickup, setQuickPickup] = useState('Place Vendôme, Paris 1er');
  const [quickDropoff, setQuickDropoff] = useState('Aéroport Paris-CDG (T2E)');
  const [quickNotes, setQuickNotes] = useState('');
  const [savingQuick, setSavingQuick] = useState(false);

  const localMatchedWorkspace = useMemo(() => {
    if (sanitizeSlug(localStore.slug) === slug) {
      return {
        store: localStore,
        vehicles: localVehicles,
        drivers: localDrivers,
        bookings: localBookings,
      };
    }
    const found = findLocalWorkspaceBySlug(slug);
    if (found) {
      return {
        store: found.workspace.store,
        vehicles: found.workspace.vehicles,
        drivers: found.workspace.drivers,
        bookings: found.workspace.bookings,
      };
    }
    if (slug === DEFAULT_STORE.slug) {
      return {
        store: DEFAULT_STORE,
        vehicles: DEFAULT_VEHICLES,
        drivers: DEFAULT_DRIVERS,
        bookings: localBookings,
      };
    }
    return null;
  }, [slug, localStore, localVehicles, localDrivers, localBookings]);

  useEffect(() => {
    let active = true;
    const resolveSlug = async () => {
      setResolving(true);
      setNotFound(false);
      setUseLocalCockpit(false);
      setResolvedStoreId(null);
      setResolvedOwnerId(null);

      try {
        // 1. O(1) lookup via /slugs/{slug}
        const slugSnap = await getDoc(doc(db, 'slugs', slug)).catch(() => null);
        if (!active) return;
        if (slugSnap && slugSnap.exists()) {
          const data = slugSnap.data() as { storeId?: string; ownerId?: string };
          if (data.storeId) {
            setResolvedStoreId(data.storeId);
            setResolvedOwnerId(data.ownerId || data.storeId);
            setResolving(false);
            return;
          }
        }

        // 2. Check current user's own store (even unpublished)
        if (user) {
          const ownSnap = await getDoc(doc(db, 'stores', user.uid)).catch(() => null);
          if (!active) return;
          if (ownSnap && ownSnap.exists()) {
            const ownData = ownSnap.data() as Partial<VtcStore>;
            if (sanitizeSlug(ownData.slug || '') === slug) {
              setResolvedStoreId(ownSnap.id);
              setResolvedOwnerId(ownData.ownerId || ownSnap.id);
              setResolving(false);
              return;
            }
          }
        }

        // 3. Published stores scan fallback
        const q = query(
          collection(db, 'stores'),
          where('isPublished', '==', true),
          limit(50)
        );
        const listSnap = await getDocs(q).catch(() => null);
        if (!active) return;
        const matched = listSnap?.docs.find(
          (d) => sanitizeSlug((d.data() as Partial<VtcStore>).slug || '') === slug
        );
        if (matched) {
          const mData = matched.data() as Partial<VtcStore>;
          setResolvedStoreId(matched.id);
          setResolvedOwnerId(mData.ownerId || matched.id);
          setResolving(false);
          return;
        }
      } catch {
        // Fallback below
      }

      if (!active) return;

      // 4. Local workspace fallback (same browser local-first mode)
      if (localMatchedWorkspace) {
        setUseLocalCockpit(true);
        setResolving(false);
        return;
      }

      setNotFound(true);
      setResolving(false);
    };

    void resolveSlug();
    return () => {
      active = false;
    };
  }, [slug, user, localMatchedWorkspace]);

  const isRemoteOwnerSignedIn = Boolean(
    resolvedStoreId &&
      user &&
      (user.uid === resolvedOwnerId || user.uid === resolvedStoreId)
  );

  // Subscribe to public store metadata (and full dispatch streams when owner signed in)
  useEffect(() => {
    if (!resolvedStoreId || useLocalCockpit) return;
    const sId = resolvedStoreId;

    const unsubStore = onSnapshot(
      doc(db, 'stores', sId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<VtcStore>;
          setRemoteStore({ ...DEFAULT_STORE, ...data, id: snap.id });
        } else {
          setNotFound(true);
        }
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.GET, `stores/${sId}`);
        }
      }
    );

    const unsubVehicles = onSnapshot(
      query(collection(db, 'stores', sId, 'vehicles'), limit(25)),
      (snap) => {
        setRemoteVehicles(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<VtcVehicle, 'id'>),
            id: d.id,
          }))
        );
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.LIST, `stores/${sId}/vehicles`);
        }
      }
    );

    return () => {
      unsubStore();
      unsubVehicles();
    };
  }, [resolvedStoreId, useLocalCockpit]);

  // Owner-only protected collections (bookings + fleet drivers)
  useEffect(() => {
    if (!resolvedStoreId || useLocalCockpit || !authReady || !isRemoteOwnerSignedIn) {
      setRemoteDrivers([]);
      setRemoteBookings([]);
      return;
    }

    const sId = resolvedStoreId;
    const unsubDrivers = onSnapshot(
      query(collection(db, 'stores', sId, 'drivers'), limit(25)),
      (snap) => {
        setRemoteDrivers(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<VtcDriver, 'id'>),
            id: d.id,
          }))
        );
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.LIST, `stores/${sId}/drivers`);
        }
      }
    );

    const unsubBookings = onSnapshot(
      query(
        collection(db, 'stores', sId, 'bookings'),
        where('ownerId', '==', sId),
        orderBy('createdAt', 'desc'),
        limit(50)
      ),
      (snap) => {
        setRemoteBookings(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<VtcBooking, 'id'>),
            id: d.id,
          }))
        );
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.LIST, `stores/${sId}/bookings`);
        }
      }
    );

    return () => {
      unsubDrivers();
      unsubBookings();
    };
  }, [resolvedStoreId, useLocalCockpit, authReady, isRemoteOwnerSignedIn]);

  const activeStore = useLocalCockpit
    ? localMatchedWorkspace?.store || localStore
    : remoteStore;
  const activeVehicles = useLocalCockpit
    ? localMatchedWorkspace?.vehicles || localVehicles
    : remoteVehicles;
  const activeDrivers = useLocalCockpit
    ? localMatchedWorkspace?.drivers || localDrivers
    : remoteDrivers;
  const activeBookings = useLocalCockpit
    ? localMatchedWorkspace?.bookings || localBookings
    : remoteBookings;

  // Match optional :driverCode from URL (/d/:slug/:driverCode)
  const fleetDriver = useMemo(() => {
    if (!activeStore || activeStore.saasPlan !== 'fleet') return null;
    if (driverCode) {
      const target = driverCode.trim().toUpperCase();
      return (
        activeDrivers.find(
          (d) =>
            d.appCode?.toUpperCase() === target || d.id.toUpperCase() === target
        ) || null
      );
    }
    if (selectedFleetDriverId) {
      return activeDrivers.find((d) => d.id === selectedFleetDriverId) || null;
    }
    return null;
  }, [activeStore, driverCode, activeDrivers, selectedFleetDriverId]);

  useEffect(() => {
    if (activeStore?.brandName) {
      document.title = fleetDriver
        ? `Cockpit ${fleetDriver.name} · ${activeStore.brandName}`
        : `Cockpit Chauffeur · ${activeStore.brandName}`;
    }
    return () => {
      document.title = 'Korsa — SaaS VTC Direct sans Commission';
    };
  }, [activeStore?.brandName, fleetDriver]);

  const handleToggleOnline = useCallback(
    async (nextOnline: boolean) => {
      if (useLocalCockpit || !resolvedStoreId || !isRemoteOwnerSignedIn) {
        onLocalToggleOnline(nextOnline);
        return;
      }
      try {
        await updateDoc(doc(db, 'stores', resolvedStoreId), {
          isOnline: nextOnline,
          updatedAt: serverTimestamp(),
        });
        showToast(nextOnline ? 'Cockpit En ligne' : 'Cockpit en Pause');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `stores/${resolvedStoreId}`);
      }
    },
    [useLocalCockpit, resolvedStoreId, isRemoteOwnerSignedIn, onLocalToggleOnline, showToast]
  );

  const handleUpdateFleetDriverStatus = useCallback(
    async (driverId: string, status: DriverStatus) => {
      if (useLocalCockpit || !resolvedStoreId || !isRemoteOwnerSignedIn) {
        await onLocalUpdateDriverStatus(driverId, status);
        return;
      }
      try {
        await updateDoc(doc(db, 'stores', resolvedStoreId, 'drivers', driverId), {
          status,
          updatedAt: serverTimestamp(),
        });
        showToast(status === 'offline' ? 'Chauffeur hors ligne' : 'Chauffeur en ligne');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `stores/${resolvedStoreId}/drivers/${driverId}`
        );
      }
    },
    [useLocalCockpit, resolvedStoreId, isRemoteOwnerSignedIn, onLocalUpdateDriverStatus, showToast]
  );

  const handleUpdateBookingStatus = useCallback(
    async (
      bookingId: string,
      status: BookingStatus,
      driverMeta?: { id?: string; name?: string }
    ) => {
      if (useLocalCockpit || !resolvedStoreId || !isRemoteOwnerSignedIn) {
        await onLocalUpdateBookingStatus(bookingId, status, driverMeta);
        return;
      }
      const driverPatch =
        driverMeta?.id !== undefined
          ? {
              assignedDriverId: driverMeta.id,
              assignedDriverName: driverMeta.name || '',
            }
          : {};
      try {
        await updateDoc(doc(db, 'stores', resolvedStoreId, 'bookings', bookingId), {
          status,
          ...driverPatch,
          updatedAt: serverTimestamp(),
        });
        showToast('Course mise à jour');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `stores/${resolvedStoreId}/bookings/${bookingId}`
        );
      }
    },
    [useLocalCockpit, resolvedStoreId, isRemoteOwnerSignedIn, onLocalUpdateBookingStatus, showToast]
  );

  const quickRouteMetrics = useMemo(
    () => estimateRouteMetrics(quickPickup, quickDropoff),
    [quickPickup, quickDropoff]
  );

  const quickVehicle = useMemo(() => {
    if (fleetDriver?.vehicleId) {
      return activeVehicles.find((v) => v.id === fleetDriver.vehicleId) || activeVehicles[0];
    }
    return activeVehicles.find((v) => v.isActive) || activeVehicles[0];
  }, [fleetDriver, activeVehicles]);

  const quickFareEur = useMemo(() => {
    if (!activeStore || !quickVehicle) return 35;
    return computeVehicleFare(
      activeStore,
      quickVehicle,
      quickRouteMetrics.distanceKm,
      quickRouteMetrics.durationMin,
      quickRouteMetrics.airportCode
    );
  }, [activeStore, quickVehicle, quickRouteMetrics]);

  const handleQuickCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore || !quickVehicle || quickPassenger.trim().length < 2) return;
    setSavingQuick(true);
    try {
      const payload: Omit<VtcBooking, 'id' | 'createdAt' | 'updatedAt'> = {
        storeId: activeStore.id,
        ownerId: activeStore.ownerId,
        passengerUid: user?.uid || activeStore.ownerId,
        passengerName: quickPassenger.trim().slice(0, 80),
        passengerPhone: quickPhone.trim().slice(0, 32),
        passengerEmail: '',
        passengersCount: quickService === 'vtc_passenger' ? 1 : 0,
        luggageCount: 1,
        flightNumber: '',
        pickupAddress: quickPickup.trim().slice(0, 160),
        dropoffAddress: quickDropoff.trim().slice(0, 160),
        vehicleId: quickVehicle.id,
        vehicleName: quickVehicle.name,
        assignedDriverId: fleetDriver?.id || '',
        assignedDriverName: fleetDriver?.name || activeStore.driverDisplayName,
        distanceKm: quickRouteMetrics.distanceKm,
        durationMin: quickRouteMetrics.durationMin,
        fareEur: quickFareEur,
        tipEur: 0,
        discountEur: 0,
        promoCode: '',
        paymentMethod: activeStore.paymentMethods?.[0] || 'Apple Pay',
        selectedAddons: [],
        serviceType: quickService,
        bookingType:
          quickRouteMetrics.airportCode && quickService === 'vtc_passenger'
            ? 'airport'
            : 'immediate',
        scheduledAt: 'Départ immédiat (terrain)',
        status: 'accepted',
        notes: quickNotes.trim().slice(0, 240),
        createdAtMs: Date.now(),
      };

      if (useLocalCockpit || !resolvedStoreId || !isRemoteOwnerSignedIn) {
        await onLocalCreateBooking(payload);
      } else {
        const newId = `bk-${Date.now()}`;
        await setDoc(doc(db, 'stores', resolvedStoreId, 'bookings', newId), {
          ...payload,
          storeId: resolvedStoreId,
          ownerId: resolvedOwnerId || resolvedStoreId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Course terrain ajoutée · ${quickFareEur.toFixed(0)} €`);
      }

      setQuickPassenger('');
      setQuickPhone('');
      setQuickNotes('');
      setQuickModalOpen(false);
    } finally {
      setSavingQuick(false);
    }
  };

  if (resolving) {
    return (
      <div className="min-h-[100dvh] studio-ambient-bg p-4 sm:p-6 text-white">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="h-14 rounded-2xl skeleton-shimmer" />
          <div className="h-28 rounded-[26px] skeleton-shimmer" />
          <div className="h-64 rounded-[26px] skeleton-shimmer" />
          <p className="text-center text-xs text-slate-400">
            Ouverture du Cockpit /d/{slug}
            {driverCode ? `/${driverCode}` : ''}...
          </p>
        </div>
      </div>
    );
  }

  if (notFound || !activeStore) {
    return (
      <div className="min-h-[100dvh] studio-ambient-bg flex items-center justify-center p-6 text-white">
        <div className="ios-group p-6 text-center space-y-4 max-w-sm w-full">
          <h1 className="font-display text-lg font-bold">Cockpit chauffeur introuvable</h1>
          <p className="text-xs text-slate-400">
            L’adresse <span className="font-mono text-white">/d/{slug}</span> ne correspond à aucune flotte enregistrée sur cette session ou sur le cloud.
          </p>
          <button
            type="button"
            onClick={onBackToSaas}
            className="w-full min-h-[42px] rounded-full bg-white text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Ouvrir l’Atelier Korsa
          </button>
        </div>
      </div>
    );
  }

  const requiresOwnerAuthGate = !useLocalCockpit && resolvedStoreId && !isRemoteOwnerSignedIn;

  return (
    <div className="min-h-[100dvh] studio-ambient-bg text-slate-100 pb-[calc(2rem+env(safe-area-inset-bottom))]">
      {/* Standalone Cockpit Top Header */}
      <header className="sticky top-0 z-40 pt-safe-top border-b border-white/[0.08] bg-[#101217]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandEmblemBadge
              emblem={activeStore.brandEmblem}
              logoDataUrl={activeStore.brandLogoDataUrl}
              brandName={activeStore.brandName}
              accentColor={activeStore.accentColor}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-bold text-white truncate">
                  {activeStore.brandName}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                  <Radio className="w-2.5 h-2.5" />
                  /d/{slug}
                  {fleetDriver?.appCode ? `/${fleetDriver.appCode}` : ''}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                Cockpit Chauffeur · {useLocalCockpit ? 'Session locale' : 'Cloud temps réel'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {activeStore.saasPlan === 'fleet' &&
              activeDrivers.length > 0 &&
              !driverCode &&
              !requiresOwnerAuthGate && (
                <select
                  value={selectedFleetDriverId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedFleetDriverId(nextId);
                    const drv = activeDrivers.find((d) => d.id === nextId);
                    if (drv?.appCode && onSelectDriverSlug) {
                      onSelectDriverSlug(slug, drv.appCode);
                    }
                  }}
                  aria-label="Sélectionner un chauffeur"
                  className="hidden sm:block min-h-[34px] rounded-full bg-white/[0.08] border border-white/10 px-3 text-xs text-white cursor-pointer"
                >
                  <option value="">Cockpit Central</option>
                  {activeDrivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.appCode})
                    </option>
                  ))}
                </select>
              )}

            <button
              type="button"
              onClick={() => onOpenClientSlug(slug)}
              className="min-h-[34px] px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">App Client</span>
              <span className="sm:hidden">/c</span>
            </button>

            <button
              type="button"
              onClick={onBackToSaas}
              className="min-h-[34px] px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Atelier</span>
            </button>

            <button
              type="button"
              onClick={onOpenAuthModal}
              className={`min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                user
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/25'
                  : 'bg-white text-slate-950 hover:bg-slate-200'
              }`}
            >
              {user ? <UserCheck className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {user ? user.displayName || 'Session' : 'Connexion'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-5 space-y-5">
        {requiresOwnerAuthGate ? (
          <div className="ios-group p-6 sm:p-8 max-w-md mx-auto text-center space-y-4 mt-8">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.08] flex items-center justify-center mx-auto text-white">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-lg font-bold text-white">
                Accès sécurisé au Cockpit Chauffeur
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed">
                {user
                  ? `Vous êtes connecté avec ${user.email}, qui n’est pas le compte propriétaire de /d/${slug}. Connectez-vous avec le compte propriétaire pour afficher les coordonnées passagers.`
                  : `Connectez-vous avec votre compte propriétaire pour accéder au dispatch temps réel, aux coordonnées clients et aux courses de /d/${slug}.`}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="w-full min-h-[44px] rounded-full bg-white text-slate-950 hover:bg-slate-200 font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {user ? 'Changer de session' : 'Se connecter au Cockpit'}
              </button>
              <button
                type="button"
                onClick={() => onOpenClientSlug(slug)}
                className="w-full min-h-[40px] rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white cursor-pointer"
              >
                Ouvrir plutôt l’App Client (/c/{slug})
              </button>
            </div>
          </div>
        ) : (
          <DriverCockpitView
            store={activeStore}
            bookings={activeBookings}
            vehicles={activeVehicles}
            fleetDriver={fleetDriver}
            isPreviewFrame={false}
            onToggleDriverOnline={handleToggleOnline}
            onUpdateFleetDriverStatus={handleUpdateFleetDriverStatus}
            onUpdateBookingStatus={handleUpdateBookingStatus}
            onOpenQuickDispatch={() => setQuickModalOpen(true)}
          />
        )}
      </main>

      {/* Quick Field Ride Modal (Course terrain) */}
      {quickModalOpen && activeStore && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="studio-surface-elevated w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
            <div className="w-10 h-1.5 bg-white/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Navigation className="w-4 h-4 text-emerald-400" />
                Nouvelle course terrain
              </h2>
              <button
                type="button"
                onClick={() => setQuickModalOpen(false)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.08] flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickCreateSubmit} className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'vtc_passenger', label: 'VTC' },
                    { id: 'courier_express', label: 'Coursier' },
                    { id: 'courier_collect', label: 'Collecte' },
                  ] as { id: ServiceKind; label: string }[]
                ).map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => setQuickService(srv.id)}
                    className={`min-h-[36px] rounded-xl text-xs font-semibold cursor-pointer ${
                      quickService === srv.id
                        ? 'bg-white text-slate-950'
                        : 'bg-white/[0.06] text-slate-300'
                    }`}
                  >
                    {srv.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={quickPassenger}
                  onChange={(e) => setQuickPassenger(e.target.value)}
                  placeholder="Nom du client *"
                  className="min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-sm text-white"
                />
                <input
                  type="tel"
                  maxLength={32}
                  value={quickPhone}
                  onChange={(e) => setQuickPhone(e.target.value)}
                  placeholder="Téléphone"
                  className="min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-sm text-white"
                />
              </div>

              <datalist id="cockpit-paris-stops">
                {PARIS_STOPS.map((stop) => (
                  <option key={stop.id} value={stop.label} />
                ))}
              </datalist>

              <div className="flex items-center gap-2">
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    list="cockpit-paris-stops"
                    required
                    minLength={3}
                    maxLength={160}
                    value={quickPickup}
                    onChange={(e) => setQuickPickup(e.target.value)}
                    placeholder="Départ"
                    className="w-full min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs text-white"
                  />
                  <input
                    type="text"
                    list="cockpit-paris-stops"
                    required
                    minLength={3}
                    maxLength={160}
                    value={quickDropoff}
                    onChange={(e) => setQuickDropoff(e.target.value)}
                    placeholder="Destination"
                    className="w-full min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuickPickup(quickDropoff);
                    setQuickDropoff(quickPickup);
                  }}
                  aria-label="Inverser"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.08] flex items-center justify-center text-slate-300 cursor-pointer"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
              </div>

              <input
                type="text"
                maxLength={240}
                value={quickNotes}
                onChange={(e) => setQuickNotes(e.target.value)}
                placeholder="Note chauffeur (vol, code porte, colis...)"
                className="w-full min-h-[40px] rounded-xl bg-white/[0.06] border border-white/15 px-3 text-base sm:text-xs text-white"
              />

              <button
                type="submit"
                disabled={savingQuick}
                className="w-full min-h-[46px] rounded-full bg-white text-slate-950 font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {savingQuick
                  ? 'Enregistrement...'
                  : `Démarrer la course · ${quickFareEur.toFixed(0)} € (${quickRouteMetrics.distanceKm} km)`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
