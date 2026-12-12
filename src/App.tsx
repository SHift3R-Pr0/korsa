import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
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
  Sliders,
  CarFront,
  Route,
  Percent,
  Briefcase,
  LogIn,
  CheckCircle2,
  CloudUpload,
  Maximize2,
  QrCode,
  X,
  Sun,
  Moon,
  Smartphone,
  UserCheck,
  Navigation,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  isFirestoreTransientError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  AppTab,
  BookingStatus,
  ClientProfile,
  DriverPrivateInfo,
  DriverStatus,
  VtcAddon,
  VtcBooking,
  VtcClient,
  VtcDriver,
  VtcOffer,
  VtcPromo,
  VtcStore,
  VtcVehicle,
  VALIDATION_LIMITS,
  sanitizePromoCode,
  sanitizeSlug,
} from './types/vtc';
import {
  BACKDROP_PRESETS,
  DEFAULT_ADDONS,
  DEFAULT_BOOKINGS,
  DEFAULT_CLIENTS,
  DEFAULT_DRIVERS,
  DEFAULT_OFFERS,
  DEFAULT_PROMOS,
  DEFAULT_STORE,
  DEFAULT_VEHICLES,
} from './data/presets';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ClientStorefront, StorefrontEditorSection } from './components/ClientStorefront';
import { FleetManager } from './components/FleetManager';
import { BookingsDispatch, DispatchPrefillClient } from './components/BookingsDispatch';
import { AtelierSection, StoreCustomizer } from './components/StoreCustomizer';
import { BusinessHub } from './components/BusinessHub';
import { ShareQRModal } from './components/ShareQRModal';
import { DriverAppPreviewModal } from './components/DriverAppPreviewModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SaasAuthModal } from './components/SaasAuthModal';
import { PublicDriverCockpitRoute } from './components/PublicDriverCockpitRoute';
import {
  PersistedWorkspaceState,
  clearWorkspaceSession,
  findLocalWorkspaceBySlug,
  getSessionKey,
  hasCustomizedWorkspace,
  loadWorkspaceSession,
  saveWorkspaceSession,
} from './utils/sessionStorage';

const DEFAULT_PRIVATE_INFO: DriverPrivateInfo = {
  ownerId: 'demo-owner',
  email: '',
  companyName: 'Maison Valmont Mobilité SAS',
  vtcCardNumber: 'VTC-75-2026-08491',
  siren: '912 458 730 00018',
  evtcNumber: 'EVTC075260412',
  vatNumber: 'FR48912458730',
  billingEmail: 'facturation@maisonvalmont.fr',
  headquartersAddress: '24 Avenue des Champs-Élysées, 75008 Paris',
  iban: 'FR76 3000 6000 0112 3456 7890 189',
  bic: 'AGRIFRPP882',
  bankAccountHolder: 'MAISON VALMONT MOBILITE SAS',
};

type AppRoute =
  | { kind: 'studio' }
  | { kind: 'client'; slug: string }
  | { kind: 'driver'; slug: string; driverCode?: string };

function buildStorePayload(s: VtcStore, uid: string, fallbackDisplayName?: string | null) {
  return {
    ownerId: uid,
    slug: sanitizeSlug(s.slug || `vtc-${uid.slice(0, 6)}`),
    brandName: (s.brandName.trim() || 'Mon Chauffeur VTC').slice(
      0,
      VALIDATION_LIMITS.BRAND_NAME_MAX
    ),
    companyName: (s.companyName || '').slice(0, VALIDATION_LIMITS.COMPANY_NAME_MAX),
    brandEmblem: s.brandEmblem || 'crown',
    brandLogoDataUrl: (s.brandLogoDataUrl || '').slice(0, VALIDATION_LIMITS.DATA_URL_MAX),
    announcementBanner: (s.announcementBanner || '').slice(0, VALIDATION_LIMITS.BANNER_MAX),
    heroTitle: (s.heroTitle || '').slice(0, VALIDATION_LIMITS.HERO_TITLE_MAX),
    tagline: (s.tagline || '').slice(0, VALIDATION_LIMITS.TAGLINE_MAX),
    pauseMessage: (s.pauseMessage || '').slice(0, VALIDATION_LIMITS.PAUSE_MESSAGE_MAX),
    city: (s.city.trim() || 'Paris').slice(0, VALIDATION_LIMITS.CITY_MAX),
    driverDisplayName: (
      s.driverDisplayName.trim() ||
      fallbackDisplayName ||
      'Chauffeur VTC'
    ).slice(0, VALIDATION_LIMITS.DRIVER_NAME_MAX),
    phone: (s.phone || '').slice(0, VALIDATION_LIMITS.PHONE_MAX),
    whatsapp: (s.whatsapp || '').slice(0, VALIDATION_LIMITS.PHONE_MAX),
    contactEmail: (s.contactEmail || '').slice(0, VALIDATION_LIMITS.EMAIL_MAX),
    languages: (s.languages || '').slice(0, VALIDATION_LIMITS.LANGUAGES_MAX),
    operatingMode: s.operatingMode || 'solo',
    appLocale: s.appLocale || 'fr',
    visualStyle: s.visualStyle || 'glass',
    appearanceMode: s.appearanceMode || 'dark',
    backdropPreset: s.backdropPreset || 'paris_nuit',
    landingLayout: s.landingLayout || 'chauffeur_showcase',
    coverMode: s.coverMode || 'fleet',
    customCoverDataUrl: (s.customCoverDataUrl || '').slice(0, VALIDATION_LIMITS.DATA_URL_MAX),
    carouselSlides: (s.carouselSlides || [])
      .slice(0, VALIDATION_LIMITS.MAX_CAROUSEL_SLIDES)
      .map((slide) => String(slide).slice(0, VALIDATION_LIMITS.DATA_URL_MAX)),
    highlights: (s.highlights || [])
      .slice(0, VALIDATION_LIMITS.MAX_HIGHLIGHTS)
      .map((h) => String(h).slice(0, VALIDATION_LIMITS.HIGHLIGHT_MAX)),
    accentColor: VALIDATION_LIMITS.HEX_COLOR_PATTERN.test(s.accentColor)
      ? s.accentColor
      : '#111315',
    glassTheme: s.glassTheme,
    baseFare: Number(s.baseFare),
    pricePerKm: Number(s.pricePerKm),
    pricePerMin: Number(s.pricePerMin),
    minFare: Number(s.minFare),
    airportFixedOrly: Number(s.airportFixedOrly),
    airportFixedCdg: Number(s.airportFixedCdg),
    hourlyRateEur: Number(s.hourlyRateEur ?? 68),
    minHourlyHours: Number(s.minHourlyHours ?? 2),
    nightSurchargePct: Number(s.nightSurchargePct ?? 15),
    weekendSurchargePct: Number(s.weekendSurchargePct ?? 10),
    vatRatePct: Number(s.vatRatePct ?? 10),
    freeWaitMinutes: Number(s.freeWaitMinutes ?? 15),
    airportWaitMinutes: Number(s.airportWaitMinutes ?? 60),
    cancellationPolicy: (s.cancellationPolicy || '').slice(0, VALIDATION_LIMITS.POLICY_MAX),
    serviceVtcPassengers: Boolean(s.serviceVtcPassengers ?? true),
    serviceCourierExpress: Boolean(s.serviceCourierExpress ?? true),
    serviceCourierCollect: Boolean(s.serviceCourierCollect ?? true),
    allowImmediate: Boolean(s.allowImmediate ?? true),
    allowScheduled: Boolean(s.allowScheduled ?? true),
    allowHourly: Boolean(s.allowHourly ?? true),
    allowClientCancel: Boolean(s.allowClientCancel ?? true),
    showDriverCallOnTracking: Boolean(s.showDriverCallOnTracking ?? true),
    requirePassengerPhone: Boolean(s.requirePassengerPhone ?? true),
    enablePassengerNotes: Boolean(s.enablePassengerNotes ?? true),
    allowClientTips: Boolean(s.allowClientTips ?? true),
    tipPresets: (s.tipPresets?.length === 3 ? s.tipPresets : [2, 5, 10])
      .slice(0, 3)
      .map((n) => Math.max(0, Math.min(200, Number(n) || 0))),
    showReviewsBanner: Boolean(s.showReviewsBanner ?? true),
    showAppCarousel: Boolean(s.showAppCarousel ?? true),
    showAirportDeals: Boolean(s.showAirportDeals ?? true),
    showFleetRanges: Boolean(s.showFleetRanges ?? true),
    showContactButtons: Boolean(s.showContactButtons ?? true),
    showDriverCard: Boolean(s.showDriverCard ?? true),
    paymentMethods: (s.paymentMethods || ['Apple Pay', 'Carte CB'])
      .slice(0, VALIDATION_LIMITS.MAX_PAYMENT_METHODS)
      .map((m) => m.slice(0, VALIDATION_LIMITS.PAYMENT_METHOD_MAX)),
    saasPlan: s.saasPlan || 'pro',
    customDomain: (s.customDomain || '').slice(0, VALIDATION_LIMITS.CUSTOM_DOMAIN_MAX),
    isOnline: Boolean(s.isOnline),
    isPublished: Boolean(s.isPublished),
    heroImageKey: s.heroImageKey || 'hero_vtc_fleet',
  };
}

function parseAppRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return { kind: 'studio' };
  const clientMatch = window.location.pathname.match(/^\/c\/([a-z0-9-]+)\/?$/i);
  if (clientMatch?.[1]) {
    return { kind: 'client', slug: sanitizeSlug(clientMatch[1]) };
  }
  const driverMatch = window.location.pathname.match(
    /^\/d\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/i
  );
  if (driverMatch?.[1]) {
    return {
      kind: 'driver',
      slug: sanitizeSlug(driverMatch[1]),
      driverCode: driverMatch[2] ? driverMatch[2].toUpperCase() : undefined,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const qsStore = params.get('store');
  if (qsStore && qsStore.trim().length >= 3) {
    return { kind: 'client', slug: sanitizeSlug(qsStore) };
  }
  const qsCockpit = params.get('cockpit');
  if (qsCockpit && qsCockpit.trim().length >= 3) {
    const qsDriver = params.get('driver');
    return {
      kind: 'driver',
      slug: sanitizeSlug(qsCockpit),
      driverCode: qsDriver ? qsDriver.trim().toUpperCase() : undefined,
    };
  }
  return { kind: 'studio' };
}

async function syncSlugRegistry(
  uid: string,
  nextSlugRaw: string,
  isPublished: boolean,
  prevSlugRaw?: string | null
): Promise<string> {
  const nextSlug = sanitizeSlug(nextSlugRaw || `vtc-${uid.slice(0, 6)}`);
  const prevSlug = prevSlugRaw ? sanitizeSlug(prevSlugRaw) : null;

  if (prevSlug && prevSlug !== nextSlug) {
    await deleteDoc(doc(db, 'slugs', prevSlug)).catch(() => {});
  }

  const slugRef = doc(db, 'slugs', nextSlug);
  const snap = await getDoc(slugRef);
  if (snap.exists()) {
    const existingData = snap.data() as { ownerId?: string; isPublished?: boolean };
    if (existingData.ownerId === uid && existingData.isPublished !== isPublished) {
      await updateDoc(slugRef, {
        isPublished,
        updatedAt: serverTimestamp(),
      });
    }
  } else {
    await setDoc(slugRef, {
      slug: nextSlug,
      storeId: uid,
      ownerId: uid,
      isPublished,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  return nextSlug;
}

interface PublicClientStoreRouteProps {
  slug: string;
  authReady: boolean;
  user: User | null;
  clientProfile: ClientProfile | null;
  localStore: VtcStore;
  localVehicles: VtcVehicle[];
  localOffers: VtcOffer[];
  localAddons: VtcAddon[];
  localPromos: VtcPromo[];
  localBookings: VtcBooking[];
  onLocalCreateBooking: (
    booking: Omit<VtcBooking, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<string | void>;
  onLocalCancelBooking: (bookingId: string) => Promise<void>;
  onSaveClientProfile: (
    profile: Omit<ClientProfile, 'uid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onRefreshAuthUser: () => Promise<void>;
  onSignOutClient: () => Promise<void>;
  onBackToSaas: () => void;
  showToast: (msg: string) => void;
}

const PublicClientStoreRoute: React.FC<PublicClientStoreRouteProps> = ({
  slug,
  authReady,
  user,
  clientProfile,
  localStore,
  localVehicles,
  localOffers,
  localAddons,
  localPromos,
  localBookings,
  onLocalCreateBooking,
  onLocalCancelBooking,
  onSaveClientProfile,
  onRefreshAuthUser,
  onSignOutClient,
  onBackToSaas,
  showToast,
}) => {
  const [resolvedStoreId, setResolvedStoreId] = useState<string | null>(null);
  const [useLocalDemo, setUseLocalDemo] = useState(false);
  const [resolving, setResolving] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [remoteStore, setRemoteStore] = useState<VtcStore | null>(null);
  const [remoteVehicles, setRemoteVehicles] = useState<VtcVehicle[]>([]);
  const [remoteOffers, setRemoteOffers] = useState<VtcOffer[]>([]);
  const [remoteAddons, setRemoteAddons] = useState<VtcAddon[]>([]);
  const [remotePromos, setRemotePromos] = useState<VtcPromo[]>([]);
  const [remoteBookings, setRemoteBookings] = useState<VtcBooking[]>([]);

  useEffect(() => {
    let active = true;
    const resolveSlug = async () => {
      setResolving(true);
      setNotFound(false);
      setUseLocalDemo(false);
      setResolvedStoreId(null);

      try {
        // 1. O(1) lookup via /slugs/{slug}
        const slugSnap = await getDoc(doc(db, 'slugs', slug)).catch(() => null);
        if (!active) return;
        if (slugSnap && slugSnap.exists()) {
          const data = slugSnap.data() as { storeId?: string };
          if (data.storeId) {
            setResolvedStoreId(data.storeId);
            setResolving(false);
            return;
          }
        }

        // 2. Check current user's own store (for unpublished owner preview)
        if (user) {
          const ownSnap = await getDoc(doc(db, 'stores', user.uid)).catch(() => null);
          if (!active) return;
          if (ownSnap && ownSnap.exists()) {
            const ownData = ownSnap.data() as Partial<VtcStore>;
            if (sanitizeSlug(ownData.slug || '') === slug) {
              setResolvedStoreId(ownSnap.id);
              setResolving(false);
              return;
            }
          }
        }

        // 3. Fallback single-field query across published stores (no composite index needed)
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
          setResolvedStoreId(matched.id);
          setResolving(false);
          return;
        }
      } catch {
        // Fallback below if offline or unindexed
      }

      if (!active) return;

      // 4. Local/demo fallback for current draft slug, saved local sessions, or default demo slug
      const savedBySlug = findLocalWorkspaceBySlug(slug);
      if (
        sanitizeSlug(localStore.slug) === slug ||
        Boolean(savedBySlug) ||
        slug === DEFAULT_STORE.slug
      ) {
        setUseLocalDemo(true);
        setResolving(false);
        return;
      }

      setNotFound(true);
      setResolving(false);
    };

    resolveSlug();
    return () => {
      active = false;
    };
  }, [slug, user, localStore.slug]);

  useEffect(() => {
    if (!resolvedStoreId || useLocalDemo) return;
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

    const unsubOffers = onSnapshot(
      query(collection(db, 'stores', sId, 'offers'), limit(25)),
      (snap) => {
        setRemoteOffers(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<VtcOffer, 'id'>),
            id: d.id,
          }))
        );
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.LIST, `stores/${sId}/offers`);
        }
      }
    );

    const unsubAddons = onSnapshot(
      query(collection(db, 'stores', sId, 'addons'), limit(25)),
      (snap) => {
        setRemoteAddons(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<VtcAddon, 'id'>),
            id: d.id,
          }))
        );
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.LIST, `stores/${sId}/addons`);
        }
      }
    );

    const unsubPromos = onSnapshot(
      query(collection(db, 'stores', sId, 'promos'), limit(25)),
      (snap) => {
        setRemotePromos(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<VtcPromo, 'id'>),
            id: d.id,
          }))
        );
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.LIST, `stores/${sId}/promos`);
        }
      }
    );

    return () => {
      unsubStore();
      unsubVehicles();
      unsubOffers();
      unsubAddons();
      unsubPromos();
    };
  }, [resolvedStoreId, useLocalDemo]);

  useEffect(() => {
    if (!resolvedStoreId || useLocalDemo || !authReady || !user) {
      setRemoteBookings([]);
      return;
    }
    const sId = resolvedStoreId;
    const q = query(
      collection(db, 'stores', sId, 'bookings'),
      where('passengerUid', '==', user.uid),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({
          ...(d.data() as Omit<VtcBooking, 'id'>),
          id: d.id,
        }));
        items.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setRemoteBookings(items);
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.LIST, `stores/${sId}/bookings`);
        }
      }
    );
    return unsub;
  }, [resolvedStoreId, useLocalDemo, authReady, user]);

  const savedLocalBySlug = useMemo(
    () => (useLocalDemo ? findLocalWorkspaceBySlug(slug)?.workspace || null : null),
    [useLocalDemo, slug]
  );

  const activeStore = useLocalDemo
    ? sanitizeSlug(localStore.slug) === slug
      ? localStore
      : savedLocalBySlug?.store || DEFAULT_STORE
    : remoteStore;

  useEffect(() => {
    if (activeStore?.brandName) {
      document.title = `${activeStore.brandName} · Réservation VTC`;
    }
    return () => {
      document.title = 'Korsa — SaaS VTC Direct sans Commission';
    };
  }, [activeStore?.brandName]);

  const handlePublicCreateBooking = useCallback(
    async (booking: Omit<VtcBooking, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (useLocalDemo || !resolvedStoreId || !activeStore) {
        return onLocalCreateBooking(booking);
      }
      if (!user) return;
      const newId = `bk-${Date.now()}`;
      try {
        await setDoc(doc(db, 'stores', resolvedStoreId, 'bookings', newId), {
          ...booking,
          tipEur: Number(booking.tipEur || 0),
          serviceType: booking.serviceType || 'vtc_passenger',
          storeId: resolvedStoreId,
          ownerId: activeStore.ownerId,
          passengerUid: user.uid,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Réservation envoyée · ${booking.fareEur.toFixed(2)} €`);
        return newId;
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `stores/${resolvedStoreId}/bookings/${newId}`
        );
      }
    },
    [useLocalDemo, resolvedStoreId, activeStore, user, onLocalCreateBooking, showToast]
  );

  const handlePublicCancelBooking = useCallback(
    async (bookingId: string) => {
      if (useLocalDemo || !resolvedStoreId) {
        await onLocalCancelBooking(bookingId);
        return;
      }
      try {
        await updateDoc(doc(db, 'stores', resolvedStoreId, 'bookings', bookingId), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
        showToast('Réservation annulée');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `stores/${resolvedStoreId}/bookings/${bookingId}`
        );
      }
    },
    [useLocalDemo, resolvedStoreId, onLocalCancelBooking, showToast]
  );

  if (resolving) {
    return (
      <div className="min-h-[100dvh] studio-ambient-bg p-4 sm:p-6 text-white">
        <div className="max-w-lg mx-auto space-y-4">
          <div className="h-60 rounded-[28px] skeleton-shimmer" />
          <div className="h-12 rounded-2xl skeleton-shimmer" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-44 rounded-[24px] skeleton-shimmer" />
            <div className="h-44 rounded-[24px] skeleton-shimmer" />
          </div>
          <p className="text-center text-xs text-slate-400">
            Ouverture de la vitrine /c/{slug}...
          </p>
        </div>
      </div>
    );
  }

  if (notFound || !activeStore) {
    return (
      <div className="min-h-[100dvh] studio-ambient-bg flex items-center justify-center p-6 text-white">
        <div className="ios-group p-6 text-center space-y-4 max-w-sm w-full">
          <h1 className="font-display text-lg font-bold">Boutique VTC introuvable</h1>
          <p className="text-xs text-slate-400">
            L’adresse <span className="font-mono text-white">/c/{slug}</span> n’est pas encore publiée ou a changé de lien.
          </p>
          <button
            type="button"
            onClick={onBackToSaas}
            className="w-full min-h-[42px] rounded-full bg-white text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Ouvrir Korsa SaaS
          </button>
        </div>
      </div>
    );
  }

  const isLocalCurrentDraft =
    useLocalDemo && sanitizeSlug(localStore.slug) === slug;
  const fallbackLocalWorkspace = !isLocalCurrentDraft ? savedLocalBySlug : null;

  return (
    <ClientStorefront
      store={activeStore}
      vehicles={
        useLocalDemo
          ? isLocalCurrentDraft
            ? localVehicles
            : fallbackLocalWorkspace?.vehicles || DEFAULT_VEHICLES
          : remoteVehicles
      }
      offers={
        useLocalDemo
          ? isLocalCurrentDraft
            ? localOffers
            : fallbackLocalWorkspace?.offers || DEFAULT_OFFERS
          : remoteOffers
      }
      addons={
        useLocalDemo
          ? isLocalCurrentDraft
            ? localAddons
            : fallbackLocalWorkspace?.addons || DEFAULT_ADDONS
          : remoteAddons
      }
      promos={
        useLocalDemo
          ? isLocalCurrentDraft
            ? localPromos
            : fallbackLocalWorkspace?.promos || DEFAULT_PROMOS
          : remotePromos
      }
      liveBookings={
        useLocalDemo
          ? isLocalCurrentDraft
            ? localBookings
            : fallbackLocalWorkspace?.bookings || localBookings
          : remoteBookings
      }
      onCreateBooking={handlePublicCreateBooking}
      onCancelClientBooking={handlePublicCancelBooking}
      isPublicSlugRoute
      currentUserUid={user?.uid}
      clientUser={user}
      clientProfile={clientProfile}
      onSaveClientProfile={onSaveClientProfile}
      onRefreshAuthUser={onRefreshAuthUser}
      onSignOutClient={onSignOutClient}
      onBackToSaas={
        user && (!resolvedStoreId || activeStore.ownerId === user.uid || useLocalDemo)
          ? onBackToSaas
          : undefined
      }
    />
  );
};

function MainApp() {
  const initialLocalWorkspace = useMemo(() => loadWorkspaceSession('guest'), []);

  const [appRoute, setAppRoute] = useState<AppRoute>(() =>
    parseAppRouteFromLocation()
  );
  const [activeTab, setActiveTab] = useState<AppTab>(
    () => initialLocalWorkspace?.activeTab || 'atelier'
  );
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [, setAuthVersion] = useState(0);
  const [clientProfile, setClientProfile] = useState<ClientProfile | null>(null);
  const [hasRemoteStore, setHasRemoteStore] = useState(false);
  const [loadingRemote, setLoadingRemote] = useState(false);

  const [store, setStore] = useState<VtcStore>(
    () => initialLocalWorkspace?.store || DEFAULT_STORE
  );
  const [vehicles, setVehicles] = useState<VtcVehicle[]>(
    () => initialLocalWorkspace?.vehicles || DEFAULT_VEHICLES
  );
  const [offers, setOffers] = useState<VtcOffer[]>(
    () => initialLocalWorkspace?.offers || DEFAULT_OFFERS
  );
  const [addons, setAddons] = useState<VtcAddon[]>(
    () => initialLocalWorkspace?.addons || DEFAULT_ADDONS
  );
  const [promos, setPromos] = useState<VtcPromo[]>(
    () => initialLocalWorkspace?.promos || DEFAULT_PROMOS
  );
  const [clients, setClients] = useState<VtcClient[]>(
    () => initialLocalWorkspace?.clients || DEFAULT_CLIENTS
  );
  const [drivers, setDrivers] = useState<VtcDriver[]>(
    () => initialLocalWorkspace?.drivers || DEFAULT_DRIVERS
  );
  const [bookings, setBookings] = useState<VtcBooking[]>(
    () => initialLocalWorkspace?.bookings || DEFAULT_BOOKINGS
  );
  const [dispatchPrefillClient, setDispatchPrefillClient] =
    useState<DispatchPrefillClient | null>(null);
  const [privateInfo, setPrivateInfo] = useState<DriverPrivateInfo>(
    () => initialLocalWorkspace?.privateInfo || DEFAULT_PRIVATE_INFO
  );

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [fullScreenPreviewOpen, setFullScreenPreviewOpen] = useState(false);
  const [driverPreviewId, setDriverPreviewId] = useState<string | null>(null);
  const [mobileAtelierPane, setMobileAtelierPane] = useState<'editor' | 'preview'>('editor');
  const [atelierSection, setAtelierSection] = useState<AtelierSection>('design');
  const [lastLocalSavedAtMs, setLastLocalSavedAtMs] = useState<number>(
    () => initialLocalWorkspace?.updatedAtMs || Date.now()
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastSavedSlugRef = useRef<string | null>(null);
  const autoSyncingRef = useRef(false);
  const autoProvisionedUidRef = useRef<string | null>(null);
  const hydratingSessionRef = useRef(false);
  const prevAuthUidRef = useRef<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  const applyWorkspaceSnapshot = useCallback((ws: PersistedWorkspaceState) => {
    hydratingSessionRef.current = true;
    setStore({ ...DEFAULT_STORE, ...ws.store });
    setVehicles(ws.vehicles.length ? ws.vehicles : DEFAULT_VEHICLES);
    setOffers(ws.offers);
    setAddons(ws.addons);
    setPromos(ws.promos);
    setClients(ws.clients);
    setDrivers(ws.drivers);
    setBookings(ws.bookings);
    setPrivateInfo({ ...DEFAULT_PRIVATE_INFO, ...ws.privateInfo });
    setActiveTab(ws.activeTab || 'atelier');
    setLastLocalSavedAtMs(ws.updatedAtMs || Date.now());
    window.setTimeout(() => {
      hydratingSessionRef.current = false;
    }, 50);
  }, []);

  const navigateToPublicSlug = useCallback((slug: string) => {
    const clean = sanitizeSlug(slug);
    window.history.pushState({}, '', `/c/${clean}`);
    setAppRoute({ kind: 'client', slug: clean });
  }, []);

  const navigateToDriverCockpitSlug = useCallback(
    (slug: string, driverCode?: string) => {
      const clean = sanitizeSlug(slug);
      const cleanCode = driverCode?.trim()
        ? `/${encodeURIComponent(driverCode.trim().toUpperCase())}`
        : '';
      window.history.pushState({}, '', `/d/${clean}${cleanCode}`);
      setAppRoute({
        kind: 'driver',
        slug: clean,
        driverCode: driverCode?.trim() ? driverCode.trim().toUpperCase() : undefined,
      });
    },
    []
  );

  const navigateToStudio = useCallback(() => {
    window.history.pushState({}, '', '/');
    setAppRoute({ kind: 'studio' });
  }, []);

  useEffect(() => {
    const handlePop = () => setAppRoute(parseAppRouteFromLocation());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Startup connection check
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener with automatic session hydration (local-first)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      const nextUid = firebaseUser?.uid || null;
      const prevUid = prevAuthUidRef.current;

      if (nextUid && nextUid !== prevUid) {
        const savedUserWs = loadWorkspaceSession(nextUid);
        if (savedUserWs) {
          applyWorkspaceSnapshot(savedUserWs);
        }
      } else if (!nextUid && prevUid) {
        const guestWs = loadWorkspaceSession('guest');
        if (guestWs) {
          applyWorkspaceSnapshot(guestWs);
        }
      }

      prevAuthUidRef.current = nextUid;
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, [applyWorkspaceSnapshot]);

  // Continuous per-session local persistence so page reload ALWAYS preserves customizations
  useEffect(() => {
    if (!authReady || hydratingSessionRef.current) return;
    const sessionKey = getSessionKey(user?.uid);
    saveWorkspaceSession(sessionKey, {
      store,
      vehicles,
      offers,
      addons,
      promos,
      clients,
      drivers,
      bookings,
      privateInfo,
      activeTab,
    });
    setLastLocalSavedAtMs(Date.now());
  }, [
    authReady,
    user?.uid,
    store,
    vehicles,
    offers,
    addons,
    promos,
    clients,
    drivers,
    bookings,
    privateInfo,
    activeTab,
  ]);

  // Passenger Client Profile real-time sync
  useEffect(() => {
    if (!authReady || !user) {
      setClientProfile(null);
      return;
    }
    const profRef = doc(db, 'users', user.uid, 'clientProfile', 'profile');
    const unsub = onSnapshot(
      profRef,
      (snap) => {
        if (snap.exists()) {
          setClientProfile(snap.data() as ClientProfile);
        } else {
          setClientProfile(null);
        }
      },
      (err) => {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}/clientProfile/profile`);
        }
      }
    );
    return unsub;
  }, [authReady, user]);

  // Sync Firestore when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setHasRemoteStore(false);
      return;
    }

    const uid = user.uid;
    let active = true;
    let unsubStore: (() => void) | undefined;
    let unsubVehicles: (() => void) | undefined;
    let unsubOffers: (() => void) | undefined;
    let unsubAddons: (() => void) | undefined;
    let unsubPromos: (() => void) | undefined;
    let unsubClients: (() => void) | undefined;
    let unsubDrivers: (() => void) | undefined;
    let unsubBookings: (() => void) | undefined;

    const initCheck = async () => {
      setLoadingRemote(true);
      try {
        const storeRef = doc(db, 'stores', uid);
        const storeSnap = await getDoc(storeRef);

        if (!active) return;

        if (!storeSnap.exists()) {
          setHasRemoteStore(false);
          // Carry forward any guest customizations onto this first-time account
          const guestWs = loadWorkspaceSession('guest');
          const userWs = loadWorkspaceSession(uid);
          if (!userWs && guestWs && hasCustomizedWorkspace(guestWs.store, DEFAULT_STORE)) {
            applyWorkspaceSnapshot({
              ...guestWs,
              store: {
                ...guestWs.store,
                id: uid,
                ownerId: uid,
              },
            });
          } else {
            setStore((prev) => ({
              ...prev,
              id: uid,
              ownerId: uid,
              driverDisplayName:
                prev.driverDisplayName === DEFAULT_STORE.driverDisplayName && user.displayName
                  ? user.displayName.slice(0, VALIDATION_LIMITS.DRIVER_NAME_MAX)
                  : prev.driverDisplayName,
            }));
          }
          setLoadingRemote(false);
          return;
        }

        setHasRemoteStore(true);

        // Listen to store document
        unsubStore = onSnapshot(
          storeRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as Partial<VtcStore>;
              const merged = { ...DEFAULT_STORE, ...data, id: snap.id };
              lastSavedSlugRef.current = sanitizeSlug(merged.slug);
              setStore(merged);
              setIsDirty(false);
            }
          },
          (err) => {
            if (isFirestoreTransientError(err)) {
              showToast('Connexion cloud instable — mode cache actif');
              return;
            }
            handleFirestoreError(err, OperationType.GET, `stores/${uid}`);
          }
        );

        // Listen to vehicles subcollection
        unsubVehicles = onSnapshot(
          query(collection(db, 'stores', uid, 'vehicles'), limit(25)),
          (snap) => {
            setVehicles(
              snap.docs.map((d) => ({
                ...(d.data() as Omit<VtcVehicle, 'id'>),
                id: d.id,
              }))
            );
          },
          (err) => {
            if (isFirestoreTransientError(err)) return;
            handleFirestoreError(err, OperationType.LIST, `stores/${uid}/vehicles`);
          }
        );

        // Listen to offers subcollection
        unsubOffers = onSnapshot(
          query(collection(db, 'stores', uid, 'offers'), limit(25)),
          (snap) => {
            setOffers(
              snap.docs.map((d) => ({
                ...(d.data() as Omit<VtcOffer, 'id'>),
                id: d.id,
              }))
            );
          },
          (err) => {
            if (isFirestoreTransientError(err)) return;
            handleFirestoreError(err, OperationType.LIST, `stores/${uid}/offers`);
          }
        );

        // Listen to addons subcollection
        unsubAddons = onSnapshot(
          query(collection(db, 'stores', uid, 'addons'), limit(25)),
          (snap) => {
            setAddons(
              snap.docs.map((d) => ({
                ...(d.data() as Omit<VtcAddon, 'id'>),
                id: d.id,
              }))
            );
          },
          (err) => {
            if (isFirestoreTransientError(err)) return;
            handleFirestoreError(err, OperationType.LIST, `stores/${uid}/addons`);
          }
        );

        // Listen to promos subcollection
        unsubPromos = onSnapshot(
          query(collection(db, 'stores', uid, 'promos'), limit(25)),
          (snap) => {
            setPromos(
              snap.docs.map((d) => ({
                ...(d.data() as Omit<VtcPromo, 'id'>),
                id: d.id,
              }))
            );
          },
          (err) => {
            if (isFirestoreTransientError(err)) return;
            handleFirestoreError(err, OperationType.LIST, `stores/${uid}/promos`);
          }
        );

        // Listen to CRM clients subcollection
        unsubClients = onSnapshot(
          query(collection(db, 'stores', uid, 'clients'), limit(50)),
          (snap) => {
            setClients(
              snap.docs.map((d) => ({
                ...(d.data() as Omit<VtcClient, 'id'>),
                id: d.id,
              }))
            );
          },
          (err) => {
            if (isFirestoreTransientError(err)) return;
            handleFirestoreError(err, OperationType.LIST, `stores/${uid}/clients`);
          }
        );

        // Listen to Fleet Drivers subcollection
        unsubDrivers = onSnapshot(
          query(collection(db, 'stores', uid, 'drivers'), limit(25)),
          (snap) => {
            setDrivers(
              snap.docs.map((d) => ({
                ...(d.data() as Omit<VtcDriver, 'id'>),
                id: d.id,
              }))
            );
          },
          (err) => {
            if (isFirestoreTransientError(err)) return;
            handleFirestoreError(err, OperationType.LIST, `stores/${uid}/drivers`);
          }
        );

        // Listen to bookings subcollection
        const bookingsQuery = query(
          collection(db, 'stores', uid, 'bookings'),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
        unsubBookings = onSnapshot(
          bookingsQuery,
          (snap) => {
            setBookings(
              snap.docs.map((d) => ({
                ...(d.data() as Omit<VtcBooking, 'id'>),
                id: d.id,
              }))
            );
          },
          (err) => {
            if (isFirestoreTransientError(err)) return;
            handleFirestoreError(err, OperationType.LIST, `stores/${uid}/bookings`);
          }
        );

        // Load isolated private PII info
        try {
          const privRef = doc(db, 'users', uid, 'private', 'info');
          const privSnap = await getDoc(privRef);
          if (privSnap.exists() && active) {
            setPrivateInfo(privSnap.data() as DriverPrivateInfo);
          }
        } catch (err) {
          if (!isFirestoreTransientError(err)) {
            handleFirestoreError(err, OperationType.GET, `users/${uid}/private/info`);
          }
        }
      } catch (err) {
        if (isFirestoreTransientError(err)) {
          showToast('Serveur cloud momentanément hors ligne — mode aperçu actif');
        } else {
          handleFirestoreError(err, OperationType.GET, `stores/${uid}`);
        }
      } finally {
        if (active) setLoadingRemote(false);
      }
    };

    initCheck();

    return () => {
      active = false;
      unsubStore?.();
      unsubVehicles?.();
      unsubOffers?.();
      unsubAddons?.();
      unsubPromos?.();
      unsubClients?.();
      unsubDrivers?.();
      unsubBookings?.();
    };
  }, [authReady, user, showToast]);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setHasRemoteStore(false);
    setClientProfile(null);
    lastSavedSlugRef.current = null;
    autoProvisionedUidRef.current = null;
    const guestWs = loadWorkspaceSession('guest');
    if (guestWs) {
      applyWorkspaceSnapshot(guestWs);
    } else {
      setStore(DEFAULT_STORE);
      setVehicles(DEFAULT_VEHICLES);
      setOffers(DEFAULT_OFFERS);
      setAddons(DEFAULT_ADDONS);
      setPromos(DEFAULT_PROMOS);
      setClients(DEFAULT_CLIENTS);
      setDrivers(DEFAULT_DRIVERS);
      setBookings(DEFAULT_BOOKINGS);
      setPrivateInfo(DEFAULT_PRIVATE_INFO);
    }
    showToast('Session déconnectée · Données locales conservées');
  }, [applyWorkspaceSnapshot, showToast]);

  const handleExportWorkspace = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      store,
      vehicles,
      offers,
      addons,
      promos,
      clients,
      drivers,
      bookings,
      privateInfo,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `korsa-${sanitizeSlug(store.slug)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Sauvegarde JSON téléchargée');
  }, [
    store,
    vehicles,
    offers,
    addons,
    promos,
    clients,
    drivers,
    bookings,
    privateInfo,
    showToast,
  ]);

  const handleResetLocalWorkspace = useCallback(() => {
    const sessionKey = getSessionKey(user?.uid);
    clearWorkspaceSession(sessionKey);
    hydratingSessionRef.current = true;
    setStore({
      ...DEFAULT_STORE,
      id: user?.uid || DEFAULT_STORE.id,
      ownerId: user?.uid || DEFAULT_STORE.ownerId,
    });
    setVehicles(DEFAULT_VEHICLES);
    setOffers(DEFAULT_OFFERS);
    setAddons(DEFAULT_ADDONS);
    setPromos(DEFAULT_PROMOS);
    setClients(DEFAULT_CLIENTS);
    setDrivers(DEFAULT_DRIVERS);
    setBookings(DEFAULT_BOOKINGS);
    setPrivateInfo(DEFAULT_PRIVATE_INFO);
    setIsDirty(true);
    window.setTimeout(() => {
      hydratingSessionRef.current = false;
    }, 50);
    showToast('Atelier réinitialisé aux valeurs par défaut');
  }, [user?.uid, showToast]);

  const handleRefreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    setAuthVersion((v) => v + 1);
  }, []);

  const handleSaveClientProfile = useCallback(
    async (
      profile: Omit<ClientProfile, 'uid' | 'createdAt' | 'updatedAt'>
    ) => {
      if (!user) return;
      const uid = user.uid;
      const ref = doc(db, 'users', uid, 'clientProfile', 'profile');
      const payload = {
        fullName: (profile.fullName || 'Client VTC').trim().slice(0, 80),
        email: (profile.email || user.email || '').trim().slice(0, 120),
        phone: (profile.phone || '').trim().slice(0, 32),
        favoriteAddress: (profile.favoriteAddress || '').trim().slice(0, 160),
        preferredPayment: (profile.preferredPayment || '').trim().slice(0, 40),
      };
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            uid,
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setClientProfile({ uid, ...payload });
        showToast('Profil client synchronisé');
      } catch (err) {
        if (!isFirestoreTransientError(err)) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/clientProfile/profile`);
        }
      }
    },
    [user, showToast]
  );

  // Provision the authenticated user's cloud store & starter catalog
  const provisionCloudStore = useCallback(
    async (currentStore: VtcStore) => {
      if (!user) return;
      const uid = user.uid;
      const payload = {
        ...buildStorePayload(currentStore, uid, user.displayName),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'stores', uid), payload);
        lastSavedSlugRef.current = await syncSlugRegistry(
          uid,
          payload.slug,
          payload.isPublished,
          lastSavedSlugRef.current
        ).catch(() => payload.slug);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stores/${uid}`);
      }

      for (const v of vehicles) {
        const vId = VALIDATION_LIMITS.ID_PATTERN.test(v.id)
          ? v.id
          : `veh-${Date.now()}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'vehicles', vId), {
            storeId: uid,
            ownerId: uid,
            name: v.name.slice(0, VALIDATION_LIMITS.VEHICLE_NAME_MAX),
            category: v.category,
            description: (v.description || '').slice(0, VALIDATION_LIMITS.VEHICLE_DESC_MAX),
            seats: Number(v.seats),
            luggage: Number(v.luggage),
            multiplier: Number(v.multiplier),
            hourlyRateEur: Number(v.hourlyRateEur ?? 68),
            etaMinutes: Number(v.etaMinutes),
            platePreview: v.platePreview.slice(0, VALIDATION_LIMITS.PLATE_MAX),
            imageKey: v.imageKey,
            features: v.features.slice(0, VALIDATION_LIMITS.MAX_FEATURES),
            isFeatured: Boolean(v.isFeatured),
            isActive: Boolean(v.isActive),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/vehicles/${vId}`);
        }
      }

      for (const o of offers) {
        const oId = VALIDATION_LIMITS.ID_PATTERN.test(o.id) ? o.id : `off-${Date.now()}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'offers', oId), {
            storeId: uid,
            ownerId: uid,
            title: o.title.slice(0, VALIDATION_LIMITS.OFFER_TITLE_MAX),
            routeLabel: o.routeLabel.slice(0, VALIDATION_LIMITS.OFFER_ROUTE_MAX),
            subtitle: (o.subtitle || '').slice(0, VALIDATION_LIMITS.OFFER_SUBTITLE_MAX),
            priceEur: Number(o.priceEur),
            badgeText: (o.badgeText || '').slice(0, VALIDATION_LIMITS.OFFER_BADGE_MAX),
            vehicleId: o.vehicleId,
            bookingType: o.bookingType,
            durationHours: Number(o.durationHours || 0),
            imageKey: o.imageKey,
            isActive: Boolean(o.isActive),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/offers/${oId}`);
        }
      }

      for (const a of addons) {
        const aId = VALIDATION_LIMITS.ID_PATTERN.test(a.id) ? a.id : `add-${Date.now()}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'addons', aId), {
            storeId: uid,
            ownerId: uid,
            name: a.name.slice(0, VALIDATION_LIMITS.ADDON_NAME_MAX),
            description: (a.description || '').slice(0, VALIDATION_LIMITS.ADDON_DESC_MAX),
            priceEur: Number(a.priceEur),
            isActive: Boolean(a.isActive),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/addons/${aId}`);
        }
      }

      for (const p of promos) {
        const pId = VALIDATION_LIMITS.ID_PATTERN.test(p.id) ? p.id : `prm-${Date.now()}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'promos', pId), {
            storeId: uid,
            ownerId: uid,
            code: sanitizePromoCode(p.code),
            discountType: p.discountType,
            discountValue: Number(p.discountValue),
            minFareEur: Number(p.minFareEur),
            usageCount: Number(p.usageCount || 0),
            isActive: Boolean(p.isActive),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/promos/${pId}`);
        }
      }

      for (const c of clients) {
        const cId = VALIDATION_LIMITS.ID_PATTERN.test(c.id) ? c.id : `cli-${Date.now()}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'clients', cId), {
            storeId: uid,
            ownerId: uid,
            name: c.name.slice(0, 80),
            phone: (c.phone || '').slice(0, 32),
            email: (c.email || '').slice(0, 120),
            segment: c.segment || 'regulier',
            notes: (c.notes || '').slice(0, 240),
            ridesCount: Number(c.ridesCount || 0),
            totalSpentEur: Number(c.totalSpentEur || 0),
            lastRoute: (c.lastRoute || '').slice(0, 160),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/clients/${cId}`);
        }
      }

      for (const d of drivers) {
        const dId = VALIDATION_LIMITS.ID_PATTERN.test(d.id) ? d.id : `drv-${Date.now()}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'drivers', dId), {
            storeId: uid,
            ownerId: uid,
            name: d.name.slice(0, VALIDATION_LIMITS.DRIVER_NAME_MAX),
            phone: (d.phone || '').slice(0, VALIDATION_LIMITS.PHONE_MAX),
            email: (d.email || '').slice(0, VALIDATION_LIMITS.EMAIL_MAX),
            vehicleId: d.vehicleId || '',
            vehicleName: (d.vehicleName || '').slice(0, VALIDATION_LIMITS.VEHICLE_NAME_MAX),
            licenseNumber: (d.licenseNumber || '').slice(0, VALIDATION_LIMITS.LICENSE_MAX),
            appCode: (d.appCode || '').slice(0, VALIDATION_LIMITS.APP_CODE_MAX),
            status: d.status || 'available',
            isActive: Boolean(d.isActive),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/drivers/${dId}`);
        }
      }

      setHasRemoteStore(true);
      setIsDirty(false);
      showToast('Boutique SaaS VTC activée et synchronisée');
    },
    [user, vehicles, offers, addons, promos, clients, drivers, showToast]
  );

  // Auto-provision cloud store once when a verified owner signs in for the first time
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      !user.emailVerified ||
      hasRemoteStore ||
      loadingRemote ||
      appRoute.kind === 'client' ||
      autoProvisionedUidRef.current === user.uid
    ) {
      return;
    }
    autoProvisionedUidRef.current = user.uid;
    void provisionCloudStore(store).catch(() => {
      autoProvisionedUidRef.current = null;
    });
  }, [
    authReady,
    user,
    hasRemoteStore,
    loadingRemote,
    appRoute.kind,
    store,
    provisionCloudStore,
  ]);

  const handleChangeDraft = useCallback((patch: Partial<VtcStore>) => {
    setStore((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  }, []);

  const handleSaveStore = useCallback(async () => {
    if (!user) {
      setIsDirty(false);
      showToast('Modifications enregistrées localement · Connectez-vous pour synchroniser le cloud');
      return;
    }
    setIsSaving(true);
    try {
      if (!hasRemoteStore) {
        await provisionCloudStore(store);
      } else {
        const uid = user.uid;
        const { ownerId: _ignored, ...mutableFields } = buildStorePayload(
          store,
          uid,
          user.displayName
        );
        try {
          await updateDoc(doc(db, 'stores', uid), {
            ...mutableFields,
            updatedAt: serverTimestamp(),
          });
          lastSavedSlugRef.current = await syncSlugRegistry(
            uid,
            mutableFields.slug,
            mutableFields.isPublished,
            lastSavedSlugRef.current
          ).catch(() => mutableFields.slug);
          setIsDirty(false);
          showToast('Boutique & liens /c/' + mutableFields.slug + ' + /d/' + mutableFields.slug + ' synchronisés');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `stores/${uid}`);
        }
      }
    } finally {
      setIsSaving(false);
    }
  }, [user, hasRemoteStore, store, provisionCloudStore, showToast]);

  // Debounced auto-sync (1.2s) so SaaS Studio edits flow cleanly to /c/:slug and /d/:slug
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      !user.emailVerified ||
      !hasRemoteStore ||
      !isDirty ||
      appRoute.kind !== 'studio'
    ) {
      return;
    }
    const timer = window.setTimeout(async () => {
      if (autoSyncingRef.current) return;
      autoSyncingRef.current = true;
      try {
        const uid = user.uid;
        const { ownerId: _ignored, ...mutableFields } = buildStorePayload(
          store,
          uid,
          user.displayName
        );
        await updateDoc(doc(db, 'stores', uid), {
          ...mutableFields,
          updatedAt: serverTimestamp(),
        });
        lastSavedSlugRef.current = await syncSlugRegistry(
          uid,
          mutableFields.slug,
          mutableFields.isPublished,
          lastSavedSlugRef.current
        ).catch(() => mutableFields.slug);
        setIsDirty(false);
      } catch {
        // Silent retry available via manual Save button
      } finally {
        autoSyncingRef.current = false;
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [authReady, user, hasRemoteStore, isDirty, appRoute.kind, store]);

  const handleSavePrivateInfo = useCallback(
    async (
      info: Omit<DriverPrivateInfo, 'ownerId' | 'email' | 'createdAt' | 'updatedAt'>
    ) => {
      const sanitized = {
        companyName: (info.companyName || '').slice(0, 80),
        vtcCardNumber: (info.vtcCardNumber || '').slice(0, 32),
        siren: (info.siren || '').slice(0, 24),
        evtcNumber: (info.evtcNumber || '').slice(0, 32),
        vatNumber: (info.vatNumber || '').slice(0, 32),
        billingEmail: (info.billingEmail || '').slice(0, 120),
        headquartersAddress: (info.headquartersAddress || '').slice(0, 160),
        iban: (info.iban || '').slice(0, 44),
        bic: (info.bic || '').slice(0, 16),
        bankAccountHolder: (info.bankAccountHolder || '').slice(0, 80),
      };

      if (sanitized.companyName) {
        setStore((prev) => ({ ...prev, companyName: sanitized.companyName }));
      }

      if (!user) {
        setPrivateInfo((prev) => ({ ...prev, ...sanitized }));
        showToast('Mentions légales & IBAN enregistrés en aperçu');
        return;
      }
      const uid = user.uid;
      const path = `users/${uid}/private/info`;
      try {
        const ref = doc(db, 'users', uid, 'private', 'info');
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            email: (user.email || '').slice(0, 120),
            ...sanitized,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: uid,
            email: (user.email || '').slice(0, 120),
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setPrivateInfo((prev) => ({
          ...prev,
          ownerId: uid,
          email: user.email || '',
          ...sanitized,
        }));
        showToast('Coffre légal & IBAN sauvegardés');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user, showToast]
  );

  // Fleet mutations
  const handleAddVehicle = useCallback(
    async (
      v: Omit<VtcVehicle, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>
    ) => {
      const newId = `veh-${Date.now()}`;
      if (!user || !hasRemoteStore) {
        setVehicles((prev) => [
          ...prev,
          { ...v, id: newId, storeId: store.id, ownerId: store.ownerId },
        ]);
        showToast(`${v.name} ajouté à la flotte`);
        return;
      }
      const uid = user.uid;
      try {
        await setDoc(doc(db, 'stores', uid, 'vehicles', newId), {
          storeId: uid,
          ownerId: uid,
          name: v.name,
          category: v.category,
          description: v.description || '',
          seats: v.seats,
          luggage: v.luggage,
          multiplier: v.multiplier,
          hourlyRateEur: v.hourlyRateEur ?? 68,
          etaMinutes: v.etaMinutes,
          platePreview: v.platePreview,
          imageKey: v.imageKey,
          features: v.features,
          isFeatured: Boolean(v.isFeatured),
          isActive: v.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`${v.name} ajouté à votre boutique`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/vehicles/${newId}`);
      }
    },
    [user, hasRemoteStore, store.id, store.ownerId, showToast]
  );

  const handleUpdateVehicle = useCallback(
    async (id: string, patch: Partial<VtcVehicle>) => {
      if (!user || !hasRemoteStore) {
        setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
        showToast('Véhicule mis à jour');
        return;
      }
      const uid = user.uid;
      try {
        await updateDoc(doc(db, 'stores', uid, 'vehicles', id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        showToast('Véhicule synchronisé');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `stores/${uid}/vehicles/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  const handleDeleteVehicle = useCallback(
    async (id: string) => {
      if (!user || !hasRemoteStore) {
        setVehicles((prev) => prev.filter((v) => v.id !== id));
        showToast('Véhicule retiré');
        return;
      }
      const uid = user.uid;
      try {
        await deleteDoc(doc(db, 'stores', uid, 'vehicles', id));
        showToast('Véhicule supprimé');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `stores/${uid}/vehicles/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  // Offers CRUD
  const handleAddOffer = useCallback(
    async (o: Omit<VtcOffer, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const newId = `off-${Date.now()}`;
      if (!user || !hasRemoteStore) {
        setOffers((prev) => [
          ...prev,
          { ...o, id: newId, storeId: store.id, ownerId: store.ownerId },
        ]);
        showToast(`${o.title} ajouté aux forfaits`);
        return;
      }
      const uid = user.uid;
      try {
        await setDoc(doc(db, 'stores', uid, 'offers', newId), {
          ...o,
          storeId: uid,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`${o.title} publié`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/offers/${newId}`);
      }
    },
    [user, hasRemoteStore, store.id, store.ownerId, showToast]
  );

  const handleUpdateOffer = useCallback(
    async (id: string, patch: Partial<VtcOffer>) => {
      if (!user || !hasRemoteStore) {
        setOffers((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
        showToast('Forfait mis à jour');
        return;
      }
      const uid = user.uid;
      try {
        await updateDoc(doc(db, 'stores', uid, 'offers', id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        showToast('Forfait synchronisé');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `stores/${uid}/offers/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  const handleDeleteOffer = useCallback(
    async (id: string) => {
      if (!user || !hasRemoteStore) {
        setOffers((prev) => prev.filter((o) => o.id !== id));
        showToast('Forfait supprimé');
        return;
      }
      const uid = user.uid;
      try {
        await deleteDoc(doc(db, 'stores', uid, 'offers', id));
        showToast('Forfait supprimé');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `stores/${uid}/offers/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  // Add-ons CRUD
  const handleAddAddon = useCallback(
    async (a: Omit<VtcAddon, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const newId = `add-${Date.now()}`;
      if (!user || !hasRemoteStore) {
        setAddons((prev) => [
          ...prev,
          { ...a, id: newId, storeId: store.id, ownerId: store.ownerId },
        ]);
        showToast(`${a.name} ajouté aux options`);
        return;
      }
      const uid = user.uid;
      try {
        await setDoc(doc(db, 'stores', uid, 'addons', newId), {
          ...a,
          storeId: uid,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`${a.name} ajouté`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/addons/${newId}`);
      }
    },
    [user, hasRemoteStore, store.id, store.ownerId, showToast]
  );

  const handleUpdateAddon = useCallback(
    async (id: string, patch: Partial<VtcAddon>) => {
      if (!user || !hasRemoteStore) {
        setAddons((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
        showToast('Option mise à jour');
        return;
      }
      const uid = user.uid;
      try {
        await updateDoc(doc(db, 'stores', uid, 'addons', id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        showToast('Option synchronisée');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `stores/${uid}/addons/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  const handleDeleteAddon = useCallback(
    async (id: string) => {
      if (!user || !hasRemoteStore) {
        setAddons((prev) => prev.filter((a) => a.id !== id));
        showToast('Option supprimée');
        return;
      }
      const uid = user.uid;
      try {
        await deleteDoc(doc(db, 'stores', uid, 'addons', id));
        showToast('Option supprimée');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `stores/${uid}/addons/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  // Promos CRUD
  const handleAddPromo = useCallback(
    async (p: Omit<VtcPromo, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const newId = `prm-${Date.now()}`;
      if (!user || !hasRemoteStore) {
        setPromos((prev) => [
          ...prev,
          { ...p, id: newId, storeId: store.id, ownerId: store.ownerId },
        ]);
        showToast(`Code promo ${p.code} activé`);
        return;
      }
      const uid = user.uid;
      try {
        await setDoc(doc(db, 'stores', uid, 'promos', newId), {
          ...p,
          storeId: uid,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Code ${p.code} activé`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/promos/${newId}`);
      }
    },
    [user, hasRemoteStore, store.id, store.ownerId, showToast]
  );

  const handleUpdatePromo = useCallback(
    async (id: string, patch: Partial<VtcPromo>) => {
      if (!user || !hasRemoteStore) {
        setPromos((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
        showToast('Code promo mis à jour');
        return;
      }
      const uid = user.uid;
      try {
        await updateDoc(doc(db, 'stores', uid, 'promos', id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        showToast('Code promo synchronisé');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `stores/${uid}/promos/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  const handleDeletePromo = useCallback(
    async (id: string) => {
      if (!user || !hasRemoteStore) {
        setPromos((prev) => prev.filter((p) => p.id !== id));
        showToast('Code promo supprimé');
        return;
      }
      const uid = user.uid;
      try {
        await deleteDoc(doc(db, 'stores', uid, 'promos', id));
        showToast('Code promo supprimé');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `stores/${uid}/promos/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  // Clients CRM CRUD
  const handleAddClient = useCallback(
    async (c: Omit<VtcClient, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const newId = `cli-${Date.now()}`;
      if (!user || !hasRemoteStore) {
        setClients((prev) => [
          { ...c, id: newId, storeId: store.id, ownerId: store.ownerId },
          ...prev,
        ]);
        showToast(`${c.name} ajouté au CRM`);
        return;
      }
      const uid = user.uid;
      try {
        await setDoc(doc(db, 'stores', uid, 'clients', newId), {
          ...c,
          storeId: uid,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`${c.name} enregistré dans votre CRM`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/clients/${newId}`);
      }
    },
    [user, hasRemoteStore, store.id, store.ownerId, showToast]
  );

  const handleDeleteClient = useCallback(
    async (id: string) => {
      if (!user || !hasRemoteStore) {
        setClients((prev) => prev.filter((c) => c.id !== id));
        showToast('Fiche client supprimée');
        return;
      }
      const uid = user.uid;
      try {
        await deleteDoc(doc(db, 'stores', uid, 'clients', id));
        showToast('Client supprimé');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `stores/${uid}/clients/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  // Fleet Drivers CRUD (3-App Fleet Architecture)
  const handleAddDriver = useCallback(
    async (d: Omit<VtcDriver, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const newId = `drv-${Date.now()}`;
      if (!user || !hasRemoteStore) {
        setDrivers((prev) => [
          { ...d, id: newId, storeId: store.id, ownerId: store.ownerId },
          ...prev,
        ]);
        showToast(`App Chauffeur générée pour ${d.name}`);
        return;
      }
      const uid = user.uid;
      try {
        await setDoc(doc(db, 'stores', uid, 'drivers', newId), {
          storeId: uid,
          ownerId: uid,
          name: d.name.slice(0, VALIDATION_LIMITS.DRIVER_NAME_MAX),
          phone: (d.phone || '').slice(0, VALIDATION_LIMITS.PHONE_MAX),
          email: (d.email || '').slice(0, VALIDATION_LIMITS.EMAIL_MAX),
          vehicleId: d.vehicleId || '',
          vehicleName: (d.vehicleName || '').slice(0, VALIDATION_LIMITS.VEHICLE_NAME_MAX),
          licenseNumber: (d.licenseNumber || '').slice(0, VALIDATION_LIMITS.LICENSE_MAX),
          appCode: (d.appCode || '').slice(0, VALIDATION_LIMITS.APP_CODE_MAX),
          status: d.status || 'available',
          isActive: Boolean(d.isActive),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`App Chauffeur synchronisée pour ${d.name}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stores/${uid}/drivers/${newId}`);
      }
    },
    [user, hasRemoteStore, store.id, store.ownerId, showToast]
  );

  const handleUpdateDriver = useCallback(
    async (id: string, patch: Partial<VtcDriver>) => {
      if (!user || !hasRemoteStore) {
        setDrivers((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
        showToast('Chauffeur mis à jour');
        return;
      }
      const uid = user.uid;
      try {
        await updateDoc(doc(db, 'stores', uid, 'drivers', id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        showToast('Statut chauffeur synchronisé');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `stores/${uid}/drivers/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  const handleDeleteDriver = useCallback(
    async (id: string) => {
      if (!user || !hasRemoteStore) {
        setDrivers((prev) => prev.filter((d) => d.id !== id));
        showToast('Accès chauffeur révoqué');
        return;
      }
      const uid = user.uid;
      try {
        await deleteDoc(doc(db, 'stores', uid, 'drivers', id));
        showToast('Chauffeur retiré');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `stores/${uid}/drivers/${id}`);
      }
    },
    [user, hasRemoteStore, showToast]
  );

  const handleBookForClient = useCallback((client: DispatchPrefillClient) => {
    setDispatchPrefillClient(client);
    setActiveTab('courses');
  }, []);

  // Booking mutations
  const handleCreateBooking = useCallback(
    async (
      booking: Omit<VtcBooking, 'id' | 'createdAt' | 'updatedAt'>
    ): Promise<string | void> => {
      const newId = `bk-${Date.now()}`;
      if (!user || !hasRemoteStore) {
        setBookings((prev) => [
          { ...booking, id: newId, createdAtMs: Date.now() },
          ...prev,
        ]);
        if (booking.promoCode) {
          setPromos((prev) =>
            prev.map((p) =>
              p.code === booking.promoCode ? { ...p, usageCount: p.usageCount + 1 } : p
            )
          );
        }
        showToast(`Course de ${booking.fareEur.toFixed(2)} € ajoutée au dispatch`);
        return newId;
      }

      const uid = user.uid;
      const targetStoreId = booking.storeId || uid;
      const targetOwnerId = booking.ownerId || uid;
      try {
        await setDoc(doc(db, 'stores', targetStoreId, 'bookings', newId), {
          ...booking,
          tipEur: Number(booking.tipEur || 0),
          serviceType: booking.serviceType || 'vtc_passenger',
          storeId: targetStoreId,
          ownerId: targetOwnerId,
          passengerUid: uid,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (booking.promoCode && targetOwnerId === uid) {
          const usedPromo = promos.find((p) => p.code === booking.promoCode);
          if (usedPromo) {
            await updateDoc(doc(db, 'stores', targetStoreId, 'promos', usedPromo.id), {
              usageCount: increment(1),
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
        showToast(`Course confirmée · ${booking.fareEur.toFixed(2)} €`);
        return newId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stores/${targetStoreId}/bookings/${newId}`);
      }
    },
    [user, hasRemoteStore, promos, showToast]
  );

  const handleUpdateBookingStatus = useCallback(
    async (
      bookingId: string,
      status: BookingStatus,
      driverMeta?: { id?: string; name?: string }
    ) => {
      const driverPatch: Partial<VtcBooking> = {};
      if (driverMeta?.id !== undefined) {
        driverPatch.assignedDriverId = driverMeta.id;
      }
      if (driverMeta?.name !== undefined) {
        driverPatch.assignedDriverName = driverMeta.name;
      }

      if (!user || !hasRemoteStore) {
        setBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? { ...b, status, ...driverPatch } : b))
        );
        showToast('Statut de course mis à jour');
        return;
      }
      const uid = user.uid;
      try {
        await updateDoc(doc(db, 'stores', uid, 'bookings', bookingId), {
          status,
          ...driverPatch,
          updatedAt: serverTimestamp(),
        });
        showToast('Statut synchronisé');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `stores/${uid}/bookings/${bookingId}`
        );
      }
    },
    [user, hasRemoteStore, showToast]
  );

  const handleUpdateBookingDetails = useCallback(
    async (
      bookingId: string,
      patch: Partial<
        Pick<
          VtcBooking,
          | 'notes'
          | 'vehicleId'
          | 'vehicleName'
          | 'assignedDriverId'
          | 'assignedDriverName'
          | 'fareEur'
        >
      >
    ) => {
      const cleanPatch = Object.fromEntries(
        Object.entries(patch).filter(([, val]) => val !== undefined)
      ) as typeof patch;

      if (!user || !hasRemoteStore) {
        setBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? { ...b, ...cleanPatch } : b))
        );
        showToast('Détails de la course mis à jour');
        return;
      }
      const uid = user.uid;
      try {
        await updateDoc(doc(db, 'stores', uid, 'bookings', bookingId), {
          ...cleanPatch,
          updatedAt: serverTimestamp(),
        });
        showToast('Course mise à jour');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `stores/${uid}/bookings/${bookingId}`
        );
      }
    },
    [user, hasRemoteStore, showToast]
  );

  const handleCancelClientBooking = useCallback(
    async (bookingId: string) => {
      await handleUpdateBookingStatus(bookingId, 'cancelled');
    },
    [handleUpdateBookingStatus]
  );

  const deferredStore = useDeferredValue(store);

  const activeBackdropGradient = useMemo(() => {
    const found = BACKDROP_PRESETS.find((b) => b.id === store.backdropPreset);
    return found && found.gradient !== 'none' ? found.gradient : undefined;
  }, [store.backdropPreset]);

  // Dashboard summary KPIs
  const kpis = useMemo(() => {
    const activeRides = bookings.filter((b) =>
      ['pending', 'accepted', 'en_route'].includes(b.status)
    ).length;
    const revenue = bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((acc, b) => acc + b.fareEur, 0);
    const savedFees = revenue * 0.25;
    const activeCars = vehicles.filter((v) => v.isActive).length;
    return { activeRides, revenue, savedFees, activeCars };
  }, [bookings, vehicles]);

  const navItems = useMemo<{ key: AppTab; label: string; icon: React.ReactNode }[]>(
    () => [
      { key: 'atelier', label: 'Atelier', icon: <Sliders className="w-5 h-5" /> },
      { key: 'flotte', label: 'Flotte', icon: <CarFront className="w-5 h-5" /> },
      { key: 'courses', label: 'Courses', icon: <Route className="w-5 h-5" /> },
      { key: 'tarifs', label: 'Tarifs', icon: <Percent className="w-5 h-5" /> },
      { key: 'business', label: 'Business', icon: <Briefcase className="w-5 h-5" /> },
    ],
    []
  );

  const authModalElement = (
    <SaasAuthModal
      open={authModalOpen}
      user={user}
      hasRemoteStore={hasRemoteStore}
      lastSavedAtMs={lastLocalSavedAtMs}
      storeSlug={sanitizeSlug(store.slug)}
      accentColor={store.accentColor}
      contextHint={
        appRoute.kind === 'driver'
          ? `Connectez votre session pour gérer le cockpit /d/${appRoute.slug}.`
          : undefined
      }
      onClose={() => setAuthModalOpen(false)}
      onRefreshAuthUser={handleRefreshAuthUser}
      onSignOut={handleSignOut}
      onForceCloudSync={user ? handleSaveStore : undefined}
      onExportWorkspace={handleExportWorkspace}
      onResetLocalWorkspace={handleResetLocalWorkspace}
      showToast={showToast}
    />
  );

  // Dedicated Public Client App Route (/c/:slug)
  if (appRoute.kind === 'client') {
    return (
      <>
        <PublicClientStoreRoute
          slug={appRoute.slug}
          authReady={authReady}
          user={user}
          clientProfile={clientProfile}
          localStore={store}
          localVehicles={vehicles}
          localOffers={offers}
          localAddons={addons}
          localPromos={promos}
          localBookings={bookings}
          onLocalCreateBooking={handleCreateBooking}
          onLocalCancelBooking={handleCancelClientBooking}
          onSaveClientProfile={handleSaveClientProfile}
          onRefreshAuthUser={handleRefreshAuthUser}
          onSignOutClient={handleSignOut}
          onBackToSaas={navigateToStudio}
          showToast={showToast}
        />
        {authModalElement}
        <OfflineIndicator />
        {toast && (
          <div
            role="status"
            className="fixed bottom-6 right-4 sm:right-6 z-50 studio-surface-elevated rounded-full px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-white shadow-2xl"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  // Dedicated Standalone Driver Cockpit Route (/d/:slug or /d/:slug/:driverCode)
  if (appRoute.kind === 'driver') {
    return (
      <>
        <PublicDriverCockpitRoute
          slug={appRoute.slug}
          driverCode={appRoute.driverCode}
          authReady={authReady}
          user={user}
          localStore={store}
          localVehicles={vehicles}
          localDrivers={drivers}
          localBookings={bookings}
          onLocalToggleOnline={(nextOnline) => {
            handleChangeDraft({ isOnline: nextOnline });
            showToast(nextOnline ? 'Cockpit En ligne' : 'Cockpit en Pause');
          }}
          onLocalUpdateDriverStatus={async (driverId, status) => {
            await handleUpdateDriver(driverId, { status });
          }}
          onLocalUpdateBookingStatus={handleUpdateBookingStatus}
          onLocalCreateBooking={handleCreateBooking}
          onOpenAuthModal={() => setAuthModalOpen(true)}
          onOpenClientSlug={navigateToPublicSlug}
          onSelectDriverSlug={navigateToDriverCockpitSlug}
          onBackToSaas={navigateToStudio}
          showToast={showToast}
        />
        {authModalElement}
        <OfflineIndicator />
        {toast && (
          <div
            role="status"
            className="fixed bottom-6 right-4 sm:right-6 z-50 studio-surface-elevated rounded-full px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-white shadow-2xl"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className="min-h-screen studio-ambient-bg text-slate-100 relative overflow-x-hidden pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-12"
      style={activeBackdropGradient ? { backgroundImage: activeBackdropGradient } : undefined}
    >
      {/* Strict 3-Zone Top Bar Contract with iOS Safe-Area Support */}
      <header className="sticky top-0 z-40 pt-safe-top border-b border-white/[0.08] bg-[#101217]/85 backdrop-blur-md transform-gpu">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('atelier')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            <span>Korsa</span>
            <span className="hidden sm:inline-block text-[11px] font-medium text-slate-400 font-sans">
              {store.saasPlan === 'fleet' ? 'Flotte' : store.saasPlan === 'pro' ? 'Pro' : 'Starter'}
            </span>
          </button>

          <nav
            className="hidden md:flex items-center gap-7"
            aria-label="Navigation principale"
          >
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-white" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateToDriverCockpitSlug(store.slug)}
              title={`Ouvrir le Cockpit Chauffeur (/d/${sanitizeSlug(store.slug)})`}
              className="inline-flex min-h-[38px] px-2.5 sm:px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-emerald-200 items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cockpit /d</span>
              <span className="sm:hidden">/d</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleChangeDraft({
                  appearanceMode: store.appearanceMode === 'light' ? 'dark' : 'light',
                  glassTheme: store.appearanceMode === 'light' ? 'obsidian' : 'frost',
                })
              }
              aria-label="Basculer apparence vitrine sombre ou claire"
              className="min-h-[38px] min-w-[38px] rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
            >
              {store.appearanceMode === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </button>
            {user ? (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="min-h-[38px] px-3 sm:px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors max-w-[180px]"
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">
                  {user.displayName || user.email || 'Session'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="min-h-[38px] px-3.5 sm:px-4 rounded-full bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Connexion</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-7 space-y-5">
        {user && !hasRemoteStore && !loadingRemote && (
          <div className="ios-group p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-slate-200">
              <span className="font-semibold text-white">
                Bienvenue {user.displayName || user.email || 'Chauffeur'} :
              </span>{' '}
              {user.emailVerified
                ? 'synchronisation cloud en cours ou prête à activer.'
                : 'vérifiez votre e-mail pour synchroniser vos données dans le cloud (sauvegarde locale déjà active).'}
            </div>
            {user.emailVerified ? (
              <button
                type="button"
                onClick={() => provisionCloudStore(store)}
                className="min-h-[40px] px-4 rounded-full bg-white text-slate-950 hover:bg-slate-200 font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CloudUpload className="w-4 h-4" />
                Activer ma boutique cloud
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="min-h-[40px] px-4 rounded-full bg-amber-400 text-slate-950 hover:bg-amber-300 font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Vérifier mon e-mail
              </button>
            )}
          </div>
        )}

        {/* Tab 1: Atelier Boutique + Live Preview */}
        {activeTab === 'atelier' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="max-w-2xl">
                <h1 className="font-display text-xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                  Votre boutique VTC directe, sans commission
                </h1>
                <p className="hidden sm:block text-sm sm:text-base text-slate-400 mt-1">
                  Contrôlez chaque détail de votre offre et testez votre App Client en direct.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <PWAInstallButton />
                <span className="text-[11px] sm:text-xs text-slate-400">
                  {user
                    ? hasRemoteStore
                      ? 'Local + Cloud synchronisés'
                      : 'Sauvé en local · Prêt Cloud'
                    : 'Sauvé en local (session navigateur)'}
                </span>
              </div>
            </div>

            {/* Clean Apple 4-Metric Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
              <div className="ios-group p-3.5 sm:p-4">
                <div className="text-[11px] sm:text-xs text-slate-400">Courses actives</div>
                <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-white mt-0.5">
                  {kpis.activeRides}
                </div>
              </div>
              <div className="ios-group p-3.5 sm:p-4">
                <div className="text-[11px] sm:text-xs text-slate-400">Volume direct</div>
                <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-white mt-0.5">
                  {kpis.revenue.toFixed(0)} €
                </div>
              </div>
              <div className="ios-group p-3.5 sm:p-4">
                <div className="text-[11px] sm:text-xs text-slate-400">Économie 25 %</div>
                <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-emerald-400 mt-0.5">
                  +{kpis.savedFees.toFixed(0)} €
                </div>
              </div>
              <div className="ios-group p-3.5 sm:p-4">
                <div className="text-[11px] sm:text-xs text-slate-400">Véhicules actifs</div>
                <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-white mt-0.5">
                  {kpis.activeCars} / {vehicles.length}
                </div>
              </div>
            </div>

            {/* Mobile Apple Segmented Control: Instant 1-tap switch between Editor & Client App */}
            <div className="lg:hidden grid grid-cols-2 p-1 rounded-2xl bg-white/[0.06] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setMobileAtelierPane('editor')}
                className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mobileAtelierPane === 'editor'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-300'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                Réglages SaaS
              </button>
              <button
                type="button"
                onClick={() => setMobileAtelierPane('preview')}
                className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mobileAtelierPane === 'preview'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-300'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                App Client (visuel)
              </button>
            </div>

            {/* 2-Column Split Workspace (Mobile switches cleanly to stay blazingly fast) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div
                className={`lg:col-span-6 ${
                  mobileAtelierPane === 'preview' ? 'hidden lg:block' : 'block'
                }`}
              >
                <StoreCustomizer
                  mode="atelier"
                  store={store}
                  vehicles={vehicles}
                  offers={offers}
                  addons={addons}
                  privateInfo={privateInfo}
                  activeSection={atelierSection}
                  onSectionChange={setAtelierSection}
                  onOpenFleetTab={() => setActiveTab('flotte')}
                  onChangeDraft={handleChangeDraft}
                  onSaveStore={handleSaveStore}
                  onSavePrivateInfo={handleSavePrivateInfo}
                  onAddOffer={handleAddOffer}
                  onUpdateOffer={handleUpdateOffer}
                  onDeleteOffer={handleDeleteOffer}
                  onAddAddon={handleAddAddon}
                  onUpdateAddon={handleUpdateAddon}
                  onDeleteAddon={handleDeleteAddon}
                  onOpenShareModal={() => setShareModalOpen(true)}
                  onOpenFullScreenPreview={() => setFullScreenPreviewOpen(true)}
                  onOpenPublicSlug={navigateToPublicSlug}
                  onOpenDriverCockpitSlug={navigateToDriverCockpitSlug}
                  isSaving={isSaving}
                  isDirty={isDirty}
                  isAuthenticated={Boolean(user)}
                />
              </div>

              <div
                className={`lg:col-span-6 lg:sticky lg:top-24 space-y-3 ${
                  mobileAtelierPane === 'editor' ? 'hidden lg:block' : 'block'
                }`}
              >
                <div className="flex items-center justify-between px-1 gap-2">
                  <span className="text-xs font-medium text-slate-300">
                    App Client · Visuel interactif en direct
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShareModalOpen(true)}
                      className="min-h-[34px] px-2.5 rounded-full bg-white/[0.06] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      QR
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullScreenPreviewOpen(true)}
                      className="min-h-[34px] px-2.5 rounded-full bg-white/[0.06] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      Plein écran
                    </button>
                  </div>
                </div>
                <ClientStorefront
                  store={deferredStore}
                  vehicles={vehicles}
                  offers={offers}
                  addons={addons}
                  promos={promos}
                  liveBookings={bookings}
                  onCreateBooking={handleCreateBooking}
                  onCancelClientBooking={handleCancelClientBooking}
                  currentUserUid={user?.uid}
                  clientUser={user}
                  clientProfile={clientProfile}
                  onSaveClientProfile={handleSaveClientProfile}
                  onRefreshAuthUser={handleRefreshAuthUser}
                  onSignOutClient={handleSignOut}
                  onSelectEditorSection={(sec: StorefrontEditorSection) => {
                    setAtelierSection(sec);
                    setMobileAtelierPane('editor');
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Flotte */}
        {activeTab === 'flotte' && (
          <FleetManager
            vehicles={vehicles}
            accentColor={store.accentColor}
            baseFare={store.baseFare}
            pricePerKm={store.pricePerKm}
            storeHourlyRate={store.hourlyRateEur}
            saasPlan={store.saasPlan}
            onOpenPlansTab={() => setActiveTab('business')}
            onAddVehicle={handleAddVehicle}
            onUpdateVehicle={handleUpdateVehicle}
            onDeleteVehicle={handleDeleteVehicle}
          />
        )}

        {/* Tab 3: Courses (Integrated Driver Cockpit + Dispatch) */}
        {activeTab === 'courses' && (
          <BookingsDispatch
            bookings={bookings}
            vehicles={vehicles}
            drivers={drivers}
            store={store}
            privateInfo={privateInfo}
            onUpdateStatus={handleUpdateBookingStatus}
            onUpdateBookingDetails={handleUpdateBookingDetails}
            onCreateManualBooking={handleCreateBooking}
            onToggleDriverOnline={(nextOnline) => {
              handleChangeDraft({ isOnline: nextOnline });
              if (user && hasRemoteStore) {
                updateDoc(doc(db, 'stores', user.uid), {
                  isOnline: nextOnline,
                  updatedAt: serverTimestamp(),
                }).catch(() => {});
              }
            }}
            storeId={store.id}
            ownerId={store.ownerId}
            currentUserUid={user?.uid}
            prefillClient={dispatchPrefillClient}
            onClearPrefill={() => setDispatchPrefillClient(null)}
            onOpenDriverCockpitSlug={navigateToDriverCockpitSlug}
          />
        )}

        {/* Tab 4: Tarifs */}
        {activeTab === 'tarifs' && (
          <StoreCustomizer
            mode="tarifs"
            store={store}
            vehicles={vehicles}
            offers={offers}
            addons={addons}
            privateInfo={privateInfo}
            onChangeDraft={handleChangeDraft}
            onSaveStore={handleSaveStore}
            onSavePrivateInfo={handleSavePrivateInfo}
            onAddOffer={handleAddOffer}
            onUpdateOffer={handleUpdateOffer}
            onDeleteOffer={handleDeleteOffer}
            onAddAddon={handleAddAddon}
            onUpdateAddon={handleUpdateAddon}
            onDeleteAddon={handleDeleteAddon}
            isSaving={isSaving}
            isDirty={isDirty}
            isAuthenticated={Boolean(user)}
          />
        )}

        {/* Tab 5: Business CRM, Apps Chauffeurs (Flotte), Promos & Offres SaaS */}
        {activeTab === 'business' && (
          <BusinessHub
            store={store}
            privateInfo={privateInfo}
            vehicles={vehicles}
            bookings={bookings}
            clients={clients}
            drivers={drivers}
            promos={promos}
            onChangeDraft={handleChangeDraft}
            onSaveStore={handleSaveStore}
            onAddClient={handleAddClient}
            onDeleteClient={handleDeleteClient}
            onBookForClient={handleBookForClient}
            onAddDriver={handleAddDriver}
            onUpdateDriver={handleUpdateDriver}
            onDeleteDriver={handleDeleteDriver}
            onOpenDriverPreview={(driverId) => setDriverPreviewId(driverId)}
            onOpenDriverCockpitSlug={navigateToDriverCockpitSlug}
            onGoToCockpit={() => setActiveTab('courses')}
            onOpenClientPreview={() => setFullScreenPreviewOpen(true)}
            onAddPromo={handleAddPromo}
            onUpdatePromo={handleUpdatePromo}
            onDeletePromo={handleDeletePromo}
            isSaving={isSaving}
          />
        )}
      </main>

      {/* Mobile Bottom Frosted-Glass Pill Dock (Safe-Area Aware) */}
      <nav
        className="md:hidden fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 ios-glass-dock rounded-full p-1 flex items-center gap-0.5 max-w-[calc(100vw-1.25rem)]"
        aria-label="Navigation mobile"
      >
        {navItems.map((item) => {
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-label={item.label}
              onClick={() => setActiveTab(item.key)}
              className={`min-h-[42px] min-w-[44px] px-2.5 rounded-full flex items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#0B0C0E] text-white shadow-sm'
                  : 'text-slate-700 hover:bg-black/5'
              }`}
            >
              {item.icon}
              {active && <span className="whitespace-nowrap">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* QR Code & Share Kit Modal */}
      {shareModalOpen && (
        <ShareQRModal
          store={store}
          onClose={() => setShareModalOpen(false)}
          onOpenFullScreenPreview={() => setFullScreenPreviewOpen(true)}
          onOpenPublicSlug={navigateToPublicSlug}
          onOpenDriverCockpitSlug={navigateToDriverCockpitSlug}
        />
      )}

      {/* Fleet Driver App Interactive Example Simulator Modal */}
      {driverPreviewId && (
        <DriverAppPreviewModal
          store={store}
          drivers={drivers}
          initialDriverId={driverPreviewId}
          bookings={bookings}
          vehicles={vehicles}
          onUpdateFleetDriverStatus={(id, status: DriverStatus) =>
            handleUpdateDriver(id, { status })
          }
          onUpdateBookingStatus={handleUpdateBookingStatus}
          onSwitchToClientPreview={() => setFullScreenPreviewOpen(true)}
          onOpenDriverCockpitSlug={navigateToDriverCockpitSlug}
          onClose={() => setDriverPreviewId(null)}
        />
      )}

      {/* Full-Screen Live Client Experience Modal */}
      {fullScreenPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs overflow-y-auto pt-safe-top pb-safe-bottom p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-6xl mx-auto space-y-3">
            <div className="flex items-center justify-between gap-3 text-white pt-1">
              <span className="text-xs font-medium text-slate-300 truncate">
                App Client (visuel d’exemple) · {store.brandName}
              </span>
              <button
                type="button"
                onClick={() => setFullScreenPreviewOpen(false)}
                className="min-h-[40px] px-4 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
                Fermer
              </button>
            </div>
            <ClientStorefront
              store={store}
              vehicles={vehicles}
              offers={offers}
              addons={addons}
              promos={promos}
              liveBookings={bookings}
              onCreateBooking={handleCreateBooking}
              onCancelClientBooking={handleCancelClientBooking}
              isFullScreen
              currentUserUid={user?.uid}
              clientUser={user}
              clientProfile={clientProfile}
              onSaveClientProfile={handleSaveClientProfile}
              onRefreshAuthUser={handleRefreshAuthUser}
              onSignOutClient={handleSignOut}
            />
          </div>
        </div>
      )}

      {/* Auth & Session Manager Modal */}
      {authModalElement}

      {/* Offline Status & Toast Feedback */}
      <OfflineIndicator />
      {toast && (
        <div
          role="status"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 right-4 sm:right-6 z-50 studio-surface-elevated rounded-full px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-white shadow-2xl"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
