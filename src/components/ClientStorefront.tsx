import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  ArrowUpDown,
  User as UserIcon,
  CalendarClock,
  ReceiptText,
  Home,
  Check,
  X,
  Users,
  Briefcase,
  CarFront,
  Plane,
  ShieldCheck,
  Phone,
  MessageCircle,
  Tag,
  Clock,
  Package,
  Star,
  Sparkles,
  Heart,
  ArrowLeft,
  ChevronRight,
  Zap,
  ChevronUp,
  ChevronDown,
  Mail,
  LogIn,
  LogOut,
  UserPlus,
  RefreshCw,
  ShieldAlert,
  LocateFixed,
  Loader2,
  Pencil,
} from 'lucide-react';
import {
  User,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  AppLocale,
  BookingType,
  ClientProfile,
  RouteStop,
  ServiceKind,
  VtcAddon,
  VtcBooking,
  VtcOffer,
  VtcPromo,
  VtcStore,
  VtcVehicle,
  sanitizePromoCode,
} from '../types/vtc';
import {
  BACKDROP_PRESETS,
  IMAGE_ASSETS,
  PARIS_STOPS,
  computeVehicleFare,
  estimateRouteMetrics,
  resolveRouteStop,
} from '../data/presets';
import {
  GeocodedPlace,
  placeToRouteStop,
  reverseGeocodeCoords,
  searchOsmAddresses,
} from '../utils/geocoding';
import { RideMapCanvas } from './RideMapCanvas';
import { BrandEmblemBadge } from './BrandEmblemBadge';

export type StorefrontEditorSection =
  | 'design'
  | 'landing'
  | 'services'
  | 'forfaits'
  | 'options'
  | 'legal';

interface ClientStorefrontProps {
  store: VtcStore;
  vehicles: VtcVehicle[];
  offers: VtcOffer[];
  addons: VtcAddon[];
  promos: VtcPromo[];
  liveBookings?: VtcBooking[];
  onCreateBooking: (
    booking: Omit<VtcBooking, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<string | void>;
  onCancelClientBooking?: (bookingId: string) => Promise<void>;
  isFullScreen?: boolean;
  isPublicSlugRoute?: boolean;
  currentUserUid?: string | null;
  clientUser?: User | null;
  clientProfile?: ClientProfile | null;
  onSaveClientProfile?: (
    profile: Omit<ClientProfile, 'uid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onRefreshAuthUser?: () => Promise<void>;
  onSignOutClient?: () => Promise<void>;
  onBackToSaas?: () => void;
  onSelectEditorSection?: (section: StorefrontEditorSection) => void;
}

type StorefrontDockTab = 'home' | 'route' | 'driver' | 'ticket';

const LOCALE_COPY: Record<
  AppLocale,
  {
    availableNow: string;
    onReservation: string;
    zeroCommission: string;
    dealsTitle: string;
    dealsSub: string;
    estimateCta: string;
    fleetTitle: string;
    confirmPrefix: string;
    ticketSent: string;
    ticketCancelled: string;
    backToShop: string;
    cancelBooking: string;
    callDriver: string;
    bookNow: string;
    immediateLabel: string;
    scheduledLabel: string;
    hourlyLabel: string;
    fastestLabel: string;
    choosePrefix: string;
    accountLabel: string;
    driverPaused: string;
  }
> = {
  fr: {
    availableNow: 'Disponible maintenant',
    onReservation: 'Sur réservation',
    zeroCommission: '0 % commission',
    dealsTitle: 'Forfaits & Expériences',
    dealsSub: 'Tarifs fixes garantis à l’avance',
    estimateCta: 'Calculer un trajet',
    fleetTitle: 'Flotte disponible',
    confirmPrefix: 'Confirmer',
    ticketSent: 'Réservation transmise',
    ticketCancelled: 'Réservation annulée',
    backToShop: 'Retour à la boutique',
    cancelBooking: 'Annuler ma réservation',
    callDriver: 'Appeler le chauffeur',
    bookNow: 'Réserver maintenant',
    immediateLabel: 'Immédiat',
    scheduledLabel: 'Planifié',
    hourlyLabel: 'À l’heure',
    fastestLabel: 'Plus rapide',
    choosePrefix: 'Choisir',
    accountLabel: 'Compte',
    driverPaused: 'Chauffeur en pause',
  },
  en: {
    availableNow: 'Available now',
    onReservation: 'Pre-booking open',
    zeroCommission: '0% commission',
    dealsTitle: 'Fixed Packages',
    dealsSub: 'Guaranteed upfront flat rates',
    estimateCta: 'Estimate a ride',
    fleetTitle: 'Available Fleet',
    confirmPrefix: 'Confirm',
    ticketSent: 'Booking confirmed',
    ticketCancelled: 'Booking cancelled',
    backToShop: 'Back to storefront',
    cancelBooking: 'Cancel my booking',
    callDriver: 'Call driver',
    bookNow: 'Book now',
    immediateLabel: 'Now',
    scheduledLabel: 'Scheduled',
    hourlyLabel: 'Hourly',
    fastestLabel: 'Fastest',
    choosePrefix: 'Choose',
    accountLabel: 'Account',
    driverPaused: 'Driver offline',
  },
  ar: {
    availableNow: 'متاح الآن',
    onReservation: 'حجز مسبق',
    zeroCommission: 'بدون عمولة',
    dealsTitle: 'الباقات الثابتة',
    dealsSub: 'أسعار ثابتة مضمونة مسبقاً',
    estimateCta: 'حساب المسار',
    fleetTitle: 'الأسطول المتاح',
    confirmPrefix: 'تأكيد',
    ticketSent: 'تم إرسال الحجز',
    ticketCancelled: 'تم إلغاء الحجز',
    backToShop: 'العودة إلى الواجهة',
    cancelBooking: 'إلغاء الحجز',
    callDriver: 'الاتصال بالسائق',
    bookNow: 'احجز الآن',
    immediateLabel: 'فوري',
    scheduledLabel: 'مجدول',
    hourlyLabel: 'بالساعة',
    fastestLabel: 'الأسرع',
    choosePrefix: 'اختر',
    accountLabel: 'الحساب',
    driverPaused: 'السائق غير متاح',
  },
};

export const ClientStorefront: React.FC<ClientStorefrontProps> = React.memo(({
  store,
  vehicles,
  offers,
  addons,
  promos,
  liveBookings,
  onCreateBooking,
  onCancelClientBooking,
  isFullScreen = false,
  isPublicSlugRoute = false,
  currentUserUid,
  clientUser,
  clientProfile,
  onSaveClientProfile,
  onRefreshAuthUser,
  onSignOutClient,
  onBackToSaas,
  onSelectEditorSection,
}) => {
  const activeVehicles = useMemo(() => {
    return vehicles
      .filter((v) => v.isActive)
      .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  }, [vehicles]);

  const activeOffers = useMemo(() => offers.filter((o) => o.isActive), [offers]);
  const activeAddons = useMemo(() => addons.filter((a) => a.isActive), [addons]);
  const activePromos = useMemo(() => promos.filter((p) => p.isActive), [promos]);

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

  const [dockTab, setDockTab] = useState<StorefrontDockTab>('home');
  const [serviceType, setServiceType] = useState<ServiceKind>(enabledServices[0].id);
  const [pickupAddress, setPickupAddress] = useState<string>(PARIS_STOPS[0].label);
  const [dropoffAddress, setDropoffAddress] = useState<string>(PARIS_STOPS[6].label);
  const [bookingType, setBookingType] = useState<BookingType>(
    store.allowImmediate ? 'immediate' : store.allowScheduled ? 'scheduled' : 'hourly'
  );
  const [scheduledDate, setScheduledDate] = useState<string>('Demain · 08:30');
  const [hourlyHours, setHourlyHours] = useState<number>(store.minHourlyHours || 2);
  const [surchargeMode, setSurchargeMode] = useState<'none' | 'night' | 'weekend'>('none');

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    activeVehicles[0]?.id || ''
  );
  const [selectedOffer, setSelectedOffer] = useState<VtcOffer | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Checkout passenger fields
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [passengerEmail, setPassengerEmail] = useState('');
  const [passengersCount, setPassengersCount] = useState(1);
  const [luggageCount, setLuggageCount] = useState(1);
  const [flightNumber, setFlightNumber] = useState('');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<VtcPromo | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [tipEur, setTipEur] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<string>(
    store.paymentMethods?.[0] || 'CB à bord (TPE)'
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [lastBooking, setLastBooking] = useState<{
    id: string;
    serviceType: ServiceKind;
    vehicleName: string;
    fareEur: number;
    tipEur: number;
    pickup: string;
    dropoff: string;
    scheduledAt: string;
    paymentMethod: string;
    cancelled?: boolean;
  } | null>(null);
  const [cancellingTicket, setCancellingTicket] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [showAllFleet, setShowAllFleet] = useState(false);
  const [sheetCompact, setSheetCompact] = useState(false);
  const [routeEditorOpen, setRouteEditorOpen] = useState(false);
  const [checkoutDetailsOpen, setCheckoutDetailsOpen] = useState(false);

  // Open-source OSM Photon/Nominatim autocomplete & GPS state
  const [pickupCustomStop, setPickupCustomStop] = useState<RouteStop | null>(null);
  const [dropoffCustomStop, setDropoffCustomStop] = useState<RouteStop | null>(null);
  const [activeSuggestField, setActiveSuggestField] = useState<'pickup' | 'dropoff' | null>(null);
  const [suggestions, setSuggestions] = useState<GeocodedPlace[]>([]);
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);

  // Client Account & Auth modal state
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'signup' | 'signin'>('signup');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfoMsg, setAuthInfoMsg] = useState<string | null>(null);
  const [profileFullName, setProfileFullName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileFavoriteAddress, setProfileFavoriteAddress] = useState('');
  const [profilePayment, setProfilePayment] = useState(
    store.paymentMethods?.[0] || 'CB à bord (TPE)'
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Reactive sync with SaaS settings (services, booking modes, min hourly, payment methods, vehicles)
  useEffect(() => {
    if (!enabledServices.some((s) => s.id === serviceType)) {
      setServiceType(enabledServices[0].id);
    }
  }, [enabledServices, serviceType]);

  useEffect(() => {
    const allowed: BookingType[] = [];
    if (store.allowImmediate) allowed.push('immediate');
    if (store.allowScheduled) allowed.push('scheduled');
    if (store.allowHourly) allowed.push('hourly');
    if (allowed.length === 0) return;
    if (
      (bookingType === 'immediate' && !store.allowImmediate) ||
      (bookingType === 'scheduled' && !store.allowScheduled) ||
      (bookingType === 'hourly' && !store.allowHourly)
    ) {
      setBookingType(allowed[0]);
    }
  }, [store.allowImmediate, store.allowScheduled, store.allowHourly, bookingType]);

  useEffect(() => {
    const minH = store.minHourlyHours || 1;
    if (hourlyHours < minH) {
      setHourlyHours(minH);
    }
  }, [store.minHourlyHours, hourlyHours]);

  useEffect(() => {
    const methods = store.paymentMethods || [];
    if (methods.length > 0 && !methods.includes(paymentMethod)) {
      setPaymentMethod(methods[0]);
    }
  }, [store.paymentMethods, paymentMethod]);

  useEffect(() => {
    if (activeVehicles.length === 0) {
      if (selectedVehicleId) setSelectedVehicleId('');
      return;
    }
    if (!activeVehicles.some((v) => v.id === selectedVehicleId)) {
      setSelectedVehicleId(activeVehicles[0].id);
    }
  }, [activeVehicles, selectedVehicleId]);

  useEffect(() => {
    if (clientProfile) {
      setProfileFullName(clientProfile.fullName || clientUser?.displayName || '');
      setProfilePhone(clientProfile.phone || '');
      setProfileFavoriteAddress(clientProfile.favoriteAddress || '');
      setProfilePayment(
        clientProfile.preferredPayment || store.paymentMethods?.[0] || 'CB à bord (TPE)'
      );
      if (!passengerName && clientProfile.fullName) setPassengerName(clientProfile.fullName);
      if (!passengerPhone && clientProfile.phone) setPassengerPhone(clientProfile.phone);
      if (!passengerEmail && (clientProfile.email || clientUser?.email)) {
        setPassengerEmail(clientProfile.email || clientUser?.email || '');
      }
      if (
        clientProfile.preferredPayment &&
        (store.paymentMethods || []).includes(clientProfile.preferredPayment)
      ) {
        setPaymentMethod(clientProfile.preferredPayment);
      }
    } else if (clientUser) {
      setProfileFullName(clientUser.displayName || '');
      if (!passengerName && clientUser.displayName) setPassengerName(clientUser.displayName);
      if (!passengerEmail && clientUser.email) setPassengerEmail(clientUser.email);
    }
  }, [clientProfile, clientUser, store.paymentMethods]);

  const t = LOCALE_COPY[store.appLocale || 'fr'] || LOCALE_COPY.fr;
  const isRtl = store.appLocale === 'ar';

  useEffect(() => {
    if (!routeEditorOpen || !activeSuggestField) {
      setSuggestions([]);
      setSearchingAddress(false);
      return;
    }
    const queryText = activeSuggestField === 'pickup' ? pickupAddress : dropoffAddress;
    const controller = new AbortController();
    setSearchingAddress(true);
    const timer = window.setTimeout(async () => {
      const results = await searchOsmAddresses(queryText, controller.signal);
      if (!controller.signal.aborted) {
        setSuggestions(results);
        setSearchingAddress(false);
      }
    }, 240);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [routeEditorOpen, activeSuggestField, pickupAddress, dropoffAddress]);

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await reverseGeocodeCoords(
            pos.coords.latitude,
            pos.coords.longitude
          );
          setPickupAddress(place.label);
          setPickupCustomStop(placeToRouteStop(place, 'pickup'));
          setActiveSuggestField(null);
        } finally {
          setLocatingGps(false);
        }
      },
      () => {
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Match stops with real Paris/IDF GPS coordinates or OSM geocoded coords
  const pickupStop: RouteStop = useMemo(() => {
    if (pickupCustomStop && pickupCustomStop.label === pickupAddress) {
      return pickupCustomStop;
    }
    return resolveRouteStop(pickupAddress, store.city, 'pickup');
  }, [pickupCustomStop, pickupAddress, store.city]);

  const dropoffStop: RouteStop = useMemo(() => {
    if (dropoffCustomStop && dropoffCustomStop.label === dropoffAddress) {
      return dropoffCustomStop;
    }
    return resolveRouteStop(dropoffAddress, store.city, 'dropoff');
  }, [dropoffCustomStop, dropoffAddress, store.city]);

  const metrics = useMemo(
    () => estimateRouteMetrics(pickupStop, dropoffStop),
    [pickupStop, dropoffStop]
  );

  const selectedVehicle = useMemo(() => {
    return (
      activeVehicles.find((v) => v.id === selectedVehicleId) ||
      activeVehicles[0] ||
      null
    );
  }, [activeVehicles, selectedVehicleId]);

  const computeCurrentFare = (vehicle: VtcVehicle) => {
    return computeVehicleFare(
      store,
      vehicle,
      metrics.distanceKm,
      metrics.durationMin,
      metrics.airportCode,
      {
        isHourly: bookingType === 'hourly',
        hours: hourlyHours,
        surchargeMode,
      }
    );
  };

  const baseCourseFare = useMemo(() => {
    if (selectedOffer) return selectedOffer.priceEur;
    if (!selectedVehicle) return 0;
    return computeCurrentFare(selectedVehicle);
  }, [selectedOffer, store, selectedVehicle, metrics, bookingType, hourlyHours, surchargeMode]);

  const addonsTotal = useMemo(() => {
    return activeAddons
      .filter((a) => selectedAddonIds.includes(a.id))
      .reduce((acc, a) => acc + a.priceEur, 0);
  }, [activeAddons, selectedAddonIds]);

  const subtotalBeforePromo = baseCourseFare + addonsTotal;

  const discountEur = useMemo(() => {
    if (!appliedPromo) return 0;
    if (subtotalBeforePromo < appliedPromo.minFareEur) return 0;
    if (appliedPromo.discountType === 'percent') {
      return Number(((subtotalBeforePromo * appliedPromo.discountValue) / 100).toFixed(2));
    }
    return Number(Math.min(subtotalBeforePromo - 1, appliedPromo.discountValue).toFixed(2));
  }, [appliedPromo, subtotalBeforePromo]);

  const activeTip = store.allowClientTips ? tipEur : 0;
  const finalFareEur = Math.max(
    1,
    Number((subtotalBeforePromo - discountEur + activeTip).toFixed(2))
  );

  const ctaBg = store.accentColor || '#111315';
  const heroSrc =
    store.coverMode === 'custom' && store.customCoverDataUrl
      ? store.customCoverDataUrl
      : IMAGE_ASSETS[store.heroImageKey] || IMAGE_ASSETS.hero_vtc_fleet;
  const avatarSrc = IMAGE_ASSETS.driver_avatar_sample;

  const isDarkCanvas =
    store.appearanceMode === 'light'
      ? false
      : store.appearanceMode === 'dark'
      ? true
      : store.glassTheme === 'obsidian' || store.glassTheme === 'emerald';

  const backdropPreset = BACKDROP_PRESETS.find(
    (b) => b.id === store.backdropPreset
  );
  const canvasBackdropStyle =
    isDarkCanvas && backdropPreset && backdropPreset.gradient !== 'none'
      ? { backgroundImage: backdropPreset.gradient }
      : undefined;

  const canvasClass = isDarkCanvas
    ? store.glassTheme === 'emerald'
      ? 'bg-[#0C1B18] text-slate-100'
      : 'bg-[#12141A] text-slate-100'
    : 'light-ambient-bg text-slate-900';

  const cardClass = isDarkCanvas
    ? store.visualStyle === 'neumorph'
      ? 'bg-[#171A22] border border-white/10 shadow-[8px_8px_18px_rgba(0,0,0,0.45),-4px_-4px_12px_rgba(255,255,255,0.03)] text-white'
      : store.visualStyle === 'ios'
      ? 'bg-[#1C1F27] border border-white/10 text-white shadow-lg'
      : 'studio-surface text-white'
    : store.visualStyle === 'neumorph'
    ? 'bg-[#EAECEF] border border-white/70 shadow-[6px_6px_16px_rgba(148,163,184,0.3),-6px_-6px_16px_rgba(255,255,255,0.85)] text-slate-900'
    : store.visualStyle === 'ios'
    ? 'bg-white border border-slate-200/80 text-slate-900 shadow-sm'
    : 'light-glass-card text-slate-900';

  const mutedTextClass = isDarkCanvas ? 'text-slate-400' : 'text-slate-500';
  const titleTextClass = isDarkCanvas ? 'text-white' : 'text-slate-950';

  const openOfferCheckout = (offer: VtcOffer) => {
    setSelectedOffer(offer);
    if (offer.vehicleId) setSelectedVehicleId(offer.vehicleId);
    setBookingType(offer.bookingType === 'hourly' ? 'hourly' : offer.bookingType);
    if (offer.bookingType === 'hourly' && offer.durationHours > 0) {
      setHourlyHours(offer.durationHours);
    }
    setPaymentMethod(store.paymentMethods?.[0] || 'CB à bord (TPE)');
    setCheckoutOpen(true);
  };

  const openVehicleBooking = (vehicle: VtcVehicle) => {
    setSelectedOffer(null);
    setSelectedVehicleId(vehicle.id);
    setPaymentMethod(store.paymentMethods?.[0] || 'CB à bord (TPE)');
    setCheckoutOpen(true);
  };

  const handleSwap = () => {
    const nextPickupAddr = dropoffAddress;
    const nextDropoffAddr = pickupAddress;
    const nextPickupCustom = dropoffCustomStop;
    const nextDropoffCustom = pickupCustomStop;
    setPickupAddress(nextPickupAddr);
    setDropoffAddress(nextDropoffAddr);
    setPickupCustomStop(nextPickupCustom);
    setDropoffCustomStop(nextDropoffCustom);
  };

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 8)
    );
  };

  const handleApplyPromo = () => {
    const clean = sanitizePromoCode(promoInput);
    if (!clean) {
      setAppliedPromo(null);
      setPromoError(null);
      return;
    }
    const found = activePromos.find((p) => p.code === clean);
    if (!found) {
      setAppliedPromo(null);
      setPromoError('Code invalide ou expiré.');
      return;
    }
    if (subtotalBeforePromo < found.minFareEur) {
      setAppliedPromo(null);
      setPromoError(`Minimum de ${found.minFareEur} € requis.`);
      return;
    }
    setAppliedPromo(found);
    setPromoError(null);
  };

  const handleGoogleClientAuth = async () => {
    setAuthError(null);
    setAuthInfoMsg(null);
    setAuthBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (onSaveClientProfile && cred.user) {
        await onSaveClientProfile({
          fullName: (cred.user.displayName || 'Client VTC').slice(0, 80),
          email: (cred.user.email || '').slice(0, 120),
          phone: (clientProfile?.phone || authPhone || passengerPhone || '').slice(0, 32),
          favoriteAddress: (clientProfile?.favoriteAddress || '').slice(0, 160),
          preferredPayment: clientProfile?.preferredPayment || paymentMethod,
        }).catch(() => {});
      }
      setAuthInfoMsg('Compte client connecté.');
    } catch {
      setAuthError('Connexion Google annulée ou bloquée par le navigateur.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailClientAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfoMsg(null);
    setAuthBusy(true);
    try {
      if (authTab === 'signup') {
        const cleanName = authName.trim();
        if (cleanName.length < 2) {
          setAuthError('Indiquez votre nom complet (2 caractères minimum).');
          return;
        }
        const cred = await createUserWithEmailAndPassword(
          auth,
          authEmail.trim(),
          authPassword
        );
        await updateProfile(cred.user, { displayName: cleanName.slice(0, 80) }).catch(() => {});
        await sendEmailVerification(cred.user).catch(() => {});
        setPassengerName(cleanName);
        if (authPhone.trim()) setPassengerPhone(authPhone.trim());
        setPassengerEmail(authEmail.trim());
        setAuthInfoMsg(
          'Compte créé ! Vérifiez votre boîte mail (lien envoyé) puis cliquez sur « J’ai vérifié ».'
        );
      } else {
        await signInWithEmailAndPassword(auth, authEmail.trim(), authPassword);
        setAuthInfoMsg('Connexion réussie.');
      }
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'La connexion Email/Mot de passe n’est pas encore activée dans Firebase Console (Authentication → Sign-in method). Utilisez « Continuer avec Google » ci-dessus en 1 tap.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setAuthError('Cet email possède déjà un compte. Basculez sur « Se connecter ».');
      } else if (code === 'auth/weak-password') {
        setAuthError('Mot de passe trop court (6 caractères minimum).');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setAuthError('Email ou mot de passe incorrect.');
      } else {
        setAuthError('Impossible de finaliser l’authentification pour le moment.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthInfoMsg('Email de confirmation renvoyé.');
    } catch {
      setAuthError('Patientez quelques secondes avant de renvoyer un email.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfileForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveClientProfile || profileFullName.trim().length < 2) return;
    setSavingProfile(true);
    setAuthError(null);
    try {
      await onSaveClientProfile({
        fullName: profileFullName.trim().slice(0, 80),
        email: (clientUser?.email || passengerEmail || '').slice(0, 120),
        phone: profilePhone.trim().slice(0, 32),
        favoriteAddress: profileFavoriteAddress.trim().slice(0, 160),
        preferredPayment: profilePayment,
      });
      setPassengerName(profileFullName.trim());
      if (profilePhone.trim()) setPassengerPhone(profilePhone.trim());
      if (clientUser?.email) setPassengerEmail(clientUser.email);
      setAuthInfoMsg('Profil client enregistré.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;
    if (!store.isOnline && bookingType === 'immediate') return;

    // On public /c/:slug store, Firestore requires a verified authenticated user to create a booking
    if (isPublicSlugRoute && (!clientUser || !clientUser.emailVerified)) {
      setAuthInfoMsg(
        clientUser && !clientUser.emailVerified
          ? 'Validez votre adresse email pour envoyer votre réservation.'
          : 'Connectez-vous ou créez votre compte client en 10 secondes pour confirmer.'
      );
      setAccountModalOpen(true);
      return;
    }

    setSubmitting(true);
    const nameText = (passengerName.trim() || clientUser?.displayName || 'Client Vitrine').slice(0, 80);
    const whenText = selectedOffer
      ? selectedOffer.title
      : bookingType === 'immediate'
      ? 'Départ immédiat'
      : bookingType === 'hourly'
      ? `Mise à disposition · ${hourlyHours}h`
      : scheduledDate;

    const chosenAddonsLabels = activeAddons
      .filter((a) => selectedAddonIds.includes(a.id))
      .map((a) => `${a.name} (+${a.priceEur} €)`)
      .slice(0, 8);

    const pickupLabel = selectedOffer
      ? selectedOffer.routeLabel
      : pickupAddress.trim().slice(0, 160);
    const dropoffLabel = selectedOffer
      ? selectedOffer.title
      : bookingType === 'hourly'
      ? `Mise à disposition ${hourlyHours}h (${store.city})`
      : dropoffAddress.trim().slice(0, 160);

    try {
      const createdId = await onCreateBooking({
        storeId: store.id,
        ownerId: store.ownerId,
        passengerUid: currentUserUid || clientUser?.uid || 'guest-client',
        passengerName: nameText,
        passengerPhone: passengerPhone.trim().slice(0, 32),
        passengerEmail: (passengerEmail.trim() || clientUser?.email || '').slice(0, 120),
        passengersCount: serviceType === 'vtc_passenger' ? passengersCount : 0,
        luggageCount,
        flightNumber: flightNumber.trim().slice(0, 30),
        pickupAddress: pickupLabel.length >= 3 ? pickupLabel : PARIS_STOPS[0].label,
        dropoffAddress: dropoffLabel.length >= 3 ? dropoffLabel : PARIS_STOPS[6].label,
        vehicleId: selectedVehicle.id,
        vehicleName: selectedVehicle.name,
        distanceKm: selectedOffer ? 24 : bookingType === 'hourly' ? hourlyHours * 20 : metrics.distanceKm,
        durationMin: selectedOffer ? 35 : bookingType === 'hourly' ? hourlyHours * 60 : metrics.durationMin,
        fareEur: finalFareEur,
        tipEur: activeTip,
        discountEur,
        promoCode: appliedPromo ? appliedPromo.code : '',
        paymentMethod,
        selectedAddons: chosenAddonsLabels,
        serviceType,
        bookingType: selectedOffer
          ? selectedOffer.bookingType
          : metrics.airportCode
          ? 'airport'
          : bookingType,
        scheduledAt: whenText.slice(0, 40),
        status: 'pending',
        notes: (store.enablePassengerNotes !== false ? notes : '').trim().slice(0, 240),
      });
      if (isPublicSlugRoute && clientUser?.emailVerified && onSaveClientProfile && !clientProfile) {
        onSaveClientProfile({
          fullName: nameText,
          email: (passengerEmail.trim() || clientUser.email || '').slice(0, 120),
          phone: passengerPhone.trim().slice(0, 32),
          favoriteAddress: pickupLabel.slice(0, 160),
          preferredPayment: paymentMethod,
        }).catch(() => {});
      }
      setLastBooking({
        id: typeof createdId === 'string' ? createdId : '',
        serviceType,
        vehicleName: selectedVehicle.name,
        fareEur: finalFareEur,
        tipEur: activeTip,
        pickup: pickupLabel,
        dropoff: dropoffLabel,
        scheduledAt: whenText,
        paymentMethod,
        cancelled: false,
      });
      setNotes('');
      setTipEur(0);
      setSelectedAddonIds([]);
      setAppliedPromo(null);
      setPromoInput('');
      setCheckoutOpen(false);
      setDockTab('ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelTicket = async () => {
    const cancelId = activeTicket?.id;
    if (!cancelId || !onCancelClientBooking) return;
    setCancellingTicket(true);
    try {
      await onCancelClientBooking(cancelId);
      setLastBooking((prev) =>
        prev && prev.id === cancelId ? { ...prev, cancelled: true } : prev
      );
    } finally {
      setCancellingTicket(false);
    }
  };

  // Match client ticket with live Firestore/state bookings for real-time 2/3-App sync
  const activeTicket = useMemo(() => {
    const matched = lastBooking?.id
      ? liveBookings?.find((b) => b.id === lastBooking.id)
      : liveBookings?.find((b) => ['pending', 'accepted', 'en_route'].includes(b.status)) ||
        liveBookings?.[0];

    if (matched) {
      return {
        id: matched.id,
        serviceType: matched.serviceType || 'vtc_passenger',
        vehicleName: matched.vehicleName,
        fareEur: matched.fareEur,
        tipEur: matched.tipEur || 0,
        pickup: matched.pickupAddress,
        dropoff: matched.dropoffAddress,
        scheduledAt: matched.scheduledAt,
        paymentMethod: matched.paymentMethod || 'Direct',
        status: matched.status,
        assignedDriverName: matched.assignedDriverName,
        cancelled: matched.status === 'cancelled',
      };
    }

    if (lastBooking) {
      return {
        ...lastBooking,
        status: lastBooking.cancelled ? ('cancelled' as const) : ('pending' as const),
        assignedDriverName: store.operatingMode === 'solo' ? store.driverDisplayName : undefined,
      };
    }

    return null;
  }, [lastBooking, liveBookings, store.operatingMode, store.driverDisplayName]);

  const visibleVehicles = showAllFleet
    ? activeVehicles
    : activeVehicles.slice(0, isFullScreen ? 6 : 3);

  const canBookNow = store.isOnline || bookingType !== 'immediate';
  const showCoverImage = store.coverMode !== 'none';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`relative overflow-hidden ${
        isPublicSlugRoute
          ? 'min-h-[100dvh] w-full'
          : isFullScreen
          ? 'rounded-[32px] border border-white/10 shadow-2xl max-w-6xl mx-auto'
          : 'rounded-[38px] border-[7px] border-[#23262E] shadow-[0_28px_80px_rgba(0,0,0,0.65)]'
      }`}
    >
      {/* Top Announcement Ribbon (hidden on full-bleed map reservation screen to keep map full-height) */}
      {store.announcementBanner && dockTab !== 'route' && (
        <div
          className="px-4 py-1.5 text-center text-[11px] font-semibold text-white truncate"
          style={{ backgroundColor: ctaBg }}
        >
          {store.announcementBanner}
        </div>
      )}

      {/* Top Photographic or Compact Hero Header (replaced by Full-Bleed Map when dockTab === 'route') */}
      {dockTab !== 'route' && (
      <div
        className={`relative bg-[#111315] overflow-hidden ${
          showCoverImage ? 'h-64 sm:h-72' : 'pt-4 pb-6'
        }`}
      >
        {showCoverImage && !imgErrors['hero'] && (
          <img
            src={heroSrc}
            alt={`Vitrine ${store.brandName}`}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => setImgErrors((p) => ({ ...p, hero: true }))}
            className="w-full h-full object-cover object-center"
          />
        )}
        <div
          className={
            showCoverImage
              ? 'absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-black/85'
              : 'absolute inset-0 bg-gradient-to-b from-slate-900 to-[#111315]'
          }
        />

        {/* Hero Internal iOS Header Row */}
        <div
          className={`${
            showCoverImage ? 'absolute top-0 left-0 right-0 pt-4' : 'relative'
          } px-5 flex items-center justify-between text-white`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {onBackToSaas && (
              <button
                type="button"
                onClick={onBackToSaas}
                aria-label="Retour à l’Atelier SaaS"
                className="h-8 px-2.5 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-white/25 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">SaaS</span>
              </button>
            )}
            <BrandEmblemBadge
              emblem={store.brandEmblem}
              logoDataUrl={store.brandLogoDataUrl}
              brandName={store.brandName}
              accentColor={store.accentColor}
              size="sm"
            />
            <span className="font-display text-sm font-semibold tracking-tight truncate max-w-[165px]">
              {store.brandName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              aria-label={t.accountLabel}
              className="h-9 px-3 rounded-full bg-white/15 backdrop-blur-sm flex items-center gap-1.5 text-xs font-semibold hover:bg-white/25 transition-colors cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span className="max-w-[76px] truncate">
                {clientUser
                  ? (clientProfile?.fullName || clientUser.displayName || t.accountLabel).split(' ')[0]
                  : t.accountLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDockTab('route')}
              aria-label="Ouvrir la carte"
              className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setDockTab(store.showDriverCard ? 'driver' : 'ticket')}
              aria-label="Profil chauffeur"
              className="w-9 h-9 rounded-full overflow-hidden border border-white/35 bg-slate-800 shrink-0 cursor-pointer"
            >
              {!imgErrors['avatar'] ? (
                <img
                  src={avatarSrc}
                  alt={store.driverDisplayName}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((p) => ({ ...p, avatar: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-semibold">VTC</span>
              )}
            </button>
          </div>
        </div>

        {/* Hero Editorial Title & Frosted-Glass Pill Search Bar */}
        <div
          className={
            showCoverImage
              ? 'absolute inset-x-5 bottom-4 space-y-2.5'
              : 'relative px-5 pt-5 space-y-2.5'
          }
        >
          <div className="flex items-start justify-between gap-2">
            <div className="text-center sm:text-left space-y-1 flex-1 min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight text-balance">
                {store.heroTitle || 'Bonjour, réservez votre chauffeur privé'}
              </h2>
              <p className="text-xs text-slate-200/90 truncate">
                {store.city} · {store.isOnline ? t.availableNow : t.onReservation} · {t.zeroCommission}
              </p>
            </div>
            {onSelectEditorSection && (
              <button
                type="button"
                onClick={() => onSelectEditorSection('landing')}
                aria-label="Modifier l’en-tête dans l’Atelier"
                className="shrink-0 min-h-[28px] px-2.5 rounded-full bg-black/45 hover:bg-black/65 border border-white/25 text-[11px] font-medium text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>Éditer</span>
              </button>
            )}
          </div>

          <div className="ios-glass-dark rounded-full p-1.5 pl-4 flex items-center justify-between gap-2 shadow-lg">
            <button
              type="button"
              onClick={() => {
                setDockTab('route');
                setRouteEditorOpen(true);
              }}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
            >
              <Search className="w-4 h-4 text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {bookingType === 'hourly'
                    ? `Mise à disposition · ${hourlyHours}h`
                    : `${pickupStop.shortLabel} → ${dropoffStop.shortLabel}`}
                </div>
                <div className="text-[11px] text-white/75 truncate">
                  Où allez-vous ? ·{' '}
                  {bookingType === 'immediate'
                    ? 'Maintenant'
                    : bookingType === 'hourly'
                    ? store.city
                    : scheduledDate}{' '}
                  · {metrics.distanceKm} km
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setDockTab('route');
                setRouteEditorOpen(true);
              }}
              aria-label="Configurer le trajet"
              className="w-9 h-9 rounded-full bg-white text-slate-950 flex items-center justify-center shrink-0 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {PARIS_STOPS.slice(6)
              .concat(PARIS_STOPS.slice(0, 2))
              .map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => {
                    setDropoffAddress(stop.label);
                    setDropoffCustomStop(stop);
                    setDockTab('route');
                    setRouteEditorOpen(false);
                  }}
                  className="px-2.5 py-1 rounded-full bg-black/40 hover:bg-black/60 border border-white/15 text-[11px] font-medium text-white/95 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  → {stop.shortLabel}
                </button>
              ))}
          </div>
        </div>
      </div>
      )}

      {/* Main Theme-Responsive Storefront Canvas */}
      <div
        className={`relative overflow-hidden ${
          dockTab === 'route'
            ? isPublicSlugRoute
              ? 'h-[100dvh] min-h-[640px]'
              : isFullScreen
              ? 'h-[calc(100dvh-6rem)] min-h-[640px] max-h-[900px]'
              : 'h-[730px]'
            : `${isPublicSlugRoute ? 'min-h-[calc(100dvh-16rem)]' : ''} px-4 sm:px-6 pt-5 pb-24 space-y-6 ${canvasClass}`
        }`}
        style={dockTab === 'route' ? undefined : canvasBackdropStyle}
      >
        {!store.isOnline && dockTab !== 'route' && (
          <div className={`${cardClass} rounded-2xl px-4 py-3 text-xs flex items-center gap-2.5`}>
            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{store.pauseMessage || 'Chauffeur momentanément indisponible.'}</span>
          </div>
        )}

        {/* HOME VIEW */}
        {dockTab === 'home' && (
          <div className="space-y-6">
            {/* Service Kind Switcher: Course VTC / Coursier express / Collecte coursier */}
            {enabledServices.length > 1 && (
              <div className={`flex items-center gap-1 p-1 rounded-2xl ${cardClass}`}>
                {enabledServices.map((svc) => {
                  const active = serviceType === svc.id;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => setServiceType(svc.id)}
                      className={`flex-1 min-h-[36px] px-2.5 rounded-xl text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                        active ? 'text-white shadow-sm' : mutedTextClass
                      }`}
                      style={active ? { backgroundColor: ctaBg } : undefined}
                    >
                      {svc.id === 'vtc_passenger' ? (
                        <CarFront className="w-3.5 h-3.5" />
                      ) : (
                        <Package className="w-3.5 h-3.5" />
                      )}
                      {svc.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* App Store Style Header Card + 9:16 Carousel + Highlights */}
            {store.landingLayout === 'app_store' && (
              <section className={`${cardClass} rounded-[26px] p-4 space-y-4`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <BrandEmblemBadge
                      emblem={store.brandEmblem}
                      logoDataUrl={store.brandLogoDataUrl}
                      brandName={store.brandName}
                      accentColor={store.accentColor}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h3 className={`font-display text-base font-bold truncate ${titleTextClass}`}>
                        {store.brandName}
                      </h3>
                      <p className={`text-xs truncate ${mutedTextClass}`}>
                        {store.tagline}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDockTab('route')}
                    className="min-h-[34px] px-4 rounded-full text-xs font-semibold text-white shrink-0 cursor-pointer"
                    style={{ backgroundColor: ctaBg }}
                  >
                    Réserver
                  </button>
                </div>

                {store.showReviewsBanner && (
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-current/10">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className={titleTextClass}>4,9 ★</span>
                      <span className={mutedTextClass}>· 128 avis vérifiés</span>
                    </div>
                    <span className={`font-mono text-[11px] ${mutedTextClass}`}>
                      {store.operatingMode === 'fleet' ? 'Flotte VTC' : 'Chauffeur Privé'}
                    </span>
                  </div>
                )}

                {store.highlights?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    {store.highlights.map((hl, i) => (
                      <div key={i} className={`flex items-center gap-1.5 ${mutedTextClass}`}>
                        <Sparkles className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                        <span className="truncate">{hl}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Reviews + Highlights compact strip in Chauffeur Showcase mode */}
            {store.landingLayout !== 'app_store' &&
              (store.showReviewsBanner || store.highlights?.length > 0) && (
                <section className={`${cardClass} rounded-[22px] px-4 py-3 space-y-2`}>
                  {store.showReviewsBanner && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className={titleTextClass}>4,9 / 5</span>
                        <span className={mutedTextClass}>· Ponctualité & confort garantis</span>
                      </span>
                      <span className={`text-[11px] ${mutedTextClass}`}>
                        {store.freeWaitMinutes} min attente
                      </span>
                    </div>
                  )}
                  {store.highlights?.length > 0 && (
                    <div className="flex flex-wrap gap-2 text-[11px]">
                      {store.highlights.slice(0, 3).map((hl, i) => (
                        <span
                          key={i}
                          className={`inline-flex items-center gap-1 ${mutedTextClass}`}
                        >
                          <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                          {hl}
                        </span>
                      ))}
                    </div>
                  )}
                </section>
              )}

            {/* 9:16 Visual App Carousel */}
            {store.showAppCarousel && store.carouselSlides?.length > 0 && (
              <section className="space-y-2">
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {store.carouselSlides.map((src, idx) => (
                    <div
                      key={`${idx}-${src.slice(0, 16)}`}
                      className="w-28 sm:w-32 aspect-[9/16] rounded-2xl overflow-hidden shrink-0 border border-white/15 bg-slate-900 shadow-md"
                    >
                      <img
                        src={src}
                        alt={`Aperçu ${idx + 1}`}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Section 1: Owner's Custom Fixed Offers & Packages */}
            {store.showAirportDeals && activeOffers.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <h3 className={`font-display text-base sm:text-lg font-bold ${titleTextClass}`}>
                      {t.dealsTitle}
                    </h3>
                    <p className={`text-xs ${mutedTextClass}`}>{t.dealsSub}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {onSelectEditorSection && (
                      <button
                        type="button"
                        onClick={() => onSelectEditorSection('forfaits')}
                        className={`text-[11px] font-medium inline-flex items-center gap-1 opacity-75 hover:opacity-100 cursor-pointer ${mutedTextClass}`}
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Éditer</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDockTab('route');
                        setRouteEditorOpen(true);
                      }}
                      className={`text-xs font-semibold whitespace-nowrap cursor-pointer ${titleTextClass}`}
                    >
                      {t.estimateCta}
                    </button>
                  </div>
                </div>

                <div
                  className={`grid gap-3.5 ${
                    isFullScreen
                      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                      : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {activeOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className={`${cardClass} rounded-[24px] p-4 flex flex-col justify-between gap-3`}
                    >
                      <div className={`flex items-center justify-between text-[11px] font-semibold tracking-wide ${mutedTextClass}`}>
                        <span className="truncate">{offer.routeLabel}</span>
                        <span className={`font-mono tabular-nums shrink-0 ${titleTextClass}`}>
                          {offer.priceEur.toFixed(0)} €
                        </span>
                      </div>

                      <div className="h-28 rounded-2xl overflow-hidden bg-slate-900/20">
                        <img
                          src={IMAGE_ASSETS[offer.imageKey] || IMAGE_ASSETS.vehicle_berline_pro}
                          alt={offer.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="text-center space-y-1">
                        <h4 className={`font-display text-base font-bold ${titleTextClass}`}>
                          {offer.title}
                        </h4>
                        <p className={`text-[11px] leading-snug line-clamp-2 ${mutedTextClass}`}>
                          {offer.subtitle}
                          {offer.badgeText ? ` · ${offer.badgeText}` : ''}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openOfferCheckout(offer)}
                        className="w-full min-h-[42px] rounded-full text-xs font-semibold text-white transition-transform active:scale-[0.98] cursor-pointer"
                        style={{ backgroundColor: ctaBg }}
                      >
                        Réserver · {offer.priceEur.toFixed(0)} €
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Section 2: Flotte disponible */}
            {store.showFleetRanges !== false && (
              <section className="space-y-3">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <h3 className={`font-display text-base sm:text-lg font-bold ${titleTextClass}`}>
                      {t.fleetTitle}
                    </h3>
                    <p className={`text-xs ${mutedTextClass}`}>
                      {bookingType === 'hourly'
                        ? `Mise à disposition ${hourlyHours}h`
                        : `${pickupStop.shortLabel} → ${dropoffStop.shortLabel}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {onSelectEditorSection && (
                      <button
                        type="button"
                        onClick={() => onSelectEditorSection('services')}
                        className={`text-[11px] font-medium inline-flex items-center gap-1 opacity-75 hover:opacity-100 cursor-pointer ${mutedTextClass}`}
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Éditer</span>
                      </button>
                    )}
                    {activeVehicles.length > 2 && !isFullScreen && (
                      <button
                        type="button"
                        onClick={() => setShowAllFleet((s) => !s)}
                        className={`text-xs font-semibold whitespace-nowrap cursor-pointer ${titleTextClass}`}
                      >
                        {showAllFleet ? 'Réduire' : `Tout voir (${activeVehicles.length})`}
                      </button>
                    )}
                  </div>
                </div>

              {activeVehicles.length === 0 ? (
                <div className={`${cardClass} rounded-[24px] p-8 text-center text-sm ${mutedTextClass}`}>
                  Aucun véhicule actif dans cette boutique.
                </div>
              ) : (
                <div
                  className={`grid gap-3.5 ${
                    isFullScreen
                      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                      : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {visibleVehicles.map((vehicle) => {
                    const fare = computeCurrentFare(vehicle);
                    const vImg =
                      IMAGE_ASSETS[vehicle.imageKey] ||
                      IMAGE_ASSETS.vehicle_berline_pro;

                    return (
                      <div
                        key={vehicle.id}
                        className={`${cardClass} rounded-[24px] p-4 flex flex-col justify-between gap-3`}
                      >
                        <div className={`flex items-center justify-between text-[11px] font-semibold ${mutedTextClass}`}>
                          <span>
                            {vehicle.category} · {vehicle.etaMinutes} min
                          </span>
                          <span className={`font-mono tabular-nums text-sm font-bold ${titleTextClass}`}>
                            {fare.toFixed(2).replace('.', ',')} €
                          </span>
                        </div>

                        <div className="h-28 rounded-2xl overflow-hidden bg-slate-900/20">
                          {!imgErrors[vehicle.id] ? (
                            <img
                              src={vImg}
                              alt={vehicle.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setImgErrors((p) => ({
                                  ...p,
                                  [vehicle.id]: true,
                                }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <CarFront className="w-8 h-8" />
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h4 className={`font-display text-base font-bold truncate ${titleTextClass}`}>
                            {vehicle.name}
                          </h4>
                          {vehicle.description && (
                            <p className={`text-[11px] line-clamp-1 ${mutedTextClass}`}>
                              {vehicle.description}
                            </p>
                          )}
                          <div className={`flex items-center gap-2 text-xs ${mutedTextClass}`}>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5" />
                              {vehicle.seats}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Briefcase className="w-3.5 h-3.5" />
                              {vehicle.luggage}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {vehicle.features[0] || 'Confort VTC'}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!canBookNow}
                          onClick={() => openVehicleBooking(vehicle)}
                          className="w-full min-h-[42px] rounded-full text-xs font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                          style={{ backgroundColor: ctaBg }}
                        >
                          Choisir · {fare.toFixed(2).replace('.', ',')} €
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              </section>
            )}
          </div>
        )}

        {/* ROUTE & ESTIMATOR VIEW: FULL-BLEED OPEN-SOURCE MAP + BOTTOM-SHEET SELECTOR */}
        {dockTab === 'route' && (() => {
          const fastestEta = activeVehicles.reduce(
            (min, v) => Math.min(min, v.etaMinutes),
            activeVehicles[0]?.etaMinutes ?? 5
          );
          const highlightedPromo = activePromos[0] || null;
          const promoPreviewFactor = highlightedPromo
            ? highlightedPromo.discountType === 'percent'
              ? 1 - highlightedPromo.discountValue / 100
              : 1
            : 1;
          const isEmeraldDark = isDarkCanvas && store.glassTheme === 'emerald';
          const sheetSurface = isEmeraldDark
            ? 'bg-[#0C1B18]/95 border-t border-emerald-200/15 text-white'
            : isDarkCanvas
            ? 'bg-[#14171F]/95 border-t border-white/12 text-white'
            : 'bg-white/95 border-t border-slate-200/90 text-slate-950';
          const sheetMuted = isDarkCanvas ? 'text-slate-400' : 'text-slate-500';
          const pillTopBg = isEmeraldDark
            ? 'bg-[#0E221E]/92 border border-emerald-200/20 text-white shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
            : isDarkCanvas
            ? 'bg-[#161922]/90 border border-white/15 text-white shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
            : 'bg-white/92 border border-slate-200/80 text-slate-950 shadow-[0_10px_28px_rgba(15,23,42,0.16)]';
          const listVehicles = sheetCompact && selectedVehicle ? [selectedVehicle] : activeVehicles;
          const primaryPillStyle =
            ctaBg === '#111315' && isDarkCanvas
              ? { backgroundColor: '#F8FAFC', color: '#0B0C0E' }
              : { backgroundColor: ctaBg, color: '#FFFFFF' };

          const cycleBookingMode = () => {
            const available: BookingType[] = [];
            if (store.allowImmediate) available.push('immediate');
            if (store.allowScheduled) available.push('scheduled');
            if (store.allowHourly) available.push('hourly');
            if (available.length === 0) return;
            const nextIdx = (available.indexOf(bookingType) + 1) % available.length;
            const nextMode = available[nextIdx];
            setBookingType(nextMode);
            if (nextMode !== 'immediate') {
              setRouteEditorOpen(true);
            }
          };

          const cycleServiceType = () => {
            if (enabledServices.length <= 1) return;
            const idx = enabledServices.findIndex((s) => s.id === serviceType);
            const next = enabledServices[(idx + 1) % enabledServices.length];
            setServiceType(next.id);
          };

          const activeServiceLabel =
            enabledServices.find((s) => s.id === serviceType)?.label || 'Personnel';

          const nowPlusMinutes = (mins: number) => {
            const d = new Date(Date.now() + mins * 60000);
            return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
          };

          return (
            <div className="relative w-full h-full overflow-hidden">
              {/* Background Full-Bleed Open-Source Interactive Map */}
              <div className="absolute inset-0 z-0">
                <RideMapCanvas
                  fullBleed
                  appearanceMode={isDarkCanvas ? 'dark' : 'light'}
                  pickup={pickupStop}
                  dropoff={dropoffStop}
                  accentColor={ctaBg === '#111315' ? '#10B981' : ctaBg}
                  distanceKm={metrics.distanceKm}
                  durationMin={metrics.durationMin}
                  etaMinutes={selectedVehicle?.etaMinutes ?? fastestEta}
                  isOnline={store.isOnline}
                  bottomInsetPx={sheetCompact ? 255 : 410}
                  topInsetPx={78}
                  isHourly={bookingType === 'hourly'}
                />
              </div>

              {/* Top Floating Navigation Bar (Back Arrow + Centered Route Summary Pill) */}
              <div className="absolute top-3.5 inset-x-3.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
                <button
                  type="button"
                  onClick={() => {
                    setRouteEditorOpen(false);
                    setDockTab('home');
                  }}
                  aria-label="Retour à l’accueil"
                  className={`pointer-events-auto w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer shrink-0 ${pillTopBg}`}
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setRouteEditorOpen((o) => !o)}
                  className={`pointer-events-auto flex-1 max-w-[238px] mx-auto rounded-2xl px-3.5 py-1.5 backdrop-blur-md text-center transition-transform active:scale-[0.98] cursor-pointer ${pillTopBg}`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: ctaBg === '#111315' ? '#38BDF8' : ctaBg }}
                    />
                    <span className="truncate opacity-85">
                      {pickupStop.shortLabel}
                    </span>
                    <ChevronDown
                      className={`w-3 h-3 shrink-0 opacity-65 transition-transform ${
                        routeEditorOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                  <div className="text-xs font-semibold truncate">
                    {bookingType === 'hourly'
                      ? `Mise à disposition · ${hourlyHours}h`
                      : dropoffStop.shortLabel}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDockTab('ticket')}
                  aria-label="Mes réservations"
                  className={`pointer-events-auto w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer shrink-0 ${pillTopBg}`}
                >
                  <ReceiptText className="w-4 h-4" />
                </button>
              </div>

              {/* Expandable Route, Addresses & Schedule Popover over Map */}
              {routeEditorOpen && (
                <div
                  className={`absolute top-16 inset-x-3.5 z-30 rounded-[24px] p-4 space-y-3 backdrop-blur-xl shadow-2xl border ${
                    isDarkCanvas
                      ? 'bg-[#161922]/96 border-white/15 text-white'
                      : 'bg-white/96 border-slate-200 text-slate-950'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold uppercase tracking-wider opacity-75">
                      Configurer le trajet · {metrics.distanceKm} km
                    </span>
                    <button
                      type="button"
                      onClick={() => setRouteEditorOpen(false)}
                      className="text-xs font-semibold px-2.5 py-1 rounded-full bg-current/10 cursor-pointer"
                    >
                      OK
                    </button>
                  </div>

                  {/* Mode segmented switcher */}
                  <div
                    className={`grid gap-1 p-1 rounded-full ${
                      isDarkCanvas ? 'bg-black/35' : 'bg-slate-100'
                    }`}
                    style={{
                      gridTemplateColumns: `repeat(${Math.max(
                        1,
                        [store.allowImmediate, store.allowScheduled, store.allowHourly].filter(Boolean).length
                      )}, minmax(0, 1fr))`,
                    }}
                  >
                    {store.allowImmediate && (
                      <button
                        type="button"
                        onClick={() => setBookingType('immediate')}
                        className={`min-h-[34px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          bookingType === 'immediate'
                            ? isDarkCanvas
                              ? 'bg-white text-slate-950'
                              : 'bg-slate-950 text-white'
                            : sheetMuted
                        }`}
                      >
                        {t.immediateLabel}
                      </button>
                    )}
                    {store.allowScheduled && (
                      <button
                        type="button"
                        onClick={() => setBookingType('scheduled')}
                        className={`min-h-[34px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          bookingType === 'scheduled'
                            ? isDarkCanvas
                              ? 'bg-white text-slate-950'
                              : 'bg-slate-950 text-white'
                            : sheetMuted
                        }`}
                      >
                        {t.scheduledLabel}
                      </button>
                    )}
                    {store.allowHourly && (
                      <button
                        type="button"
                        onClick={() => setBookingType('hourly')}
                        className={`min-h-[34px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          bookingType === 'hourly'
                            ? isDarkCanvas
                              ? 'bg-white text-slate-950'
                              : 'bg-slate-950 text-white'
                            : sheetMuted
                        }`}
                      >
                        {t.hourlyLabel}
                      </button>
                    )}
                  </div>

                  {bookingType === 'hourly' ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className={sheetMuted}>Durée de mise à disposition</span>
                        <span className="font-mono font-bold text-sm">{hourlyHours} heures</span>
                      </div>
                      <input
                        type="range"
                        min={store.minHourlyHours || 1}
                        max={12}
                        step={1}
                        value={hourlyHours}
                        onChange={(e) => setHourlyHours(Number(e.target.value))}
                        className="w-full accent-rose-500 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={pickupAddress}
                        onFocus={() => setActiveSuggestField('pickup')}
                        onChange={(e) => {
                          setPickupAddress(e.target.value);
                          setPickupCustomStop(null);
                          setActiveSuggestField('pickup');
                        }}
                        maxLength={160}
                        placeholder="Adresse de prise en charge..."
                        className={`w-full min-h-[40px] rounded-xl px-3 text-base sm:text-xs focus:outline-none ${
                          isDarkCanvas ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-950'
                        }`}
                      />
                    </div>
                  ) : (
                    <div className="space-y-2 relative">
                      <div
                        className={`flex items-center gap-2 rounded-xl px-3 min-h-[42px] ${
                          isDarkCanvas ? 'bg-white/10' : 'bg-slate-100'
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                        <input
                          type="text"
                          value={pickupAddress}
                          onFocus={() => setActiveSuggestField('pickup')}
                          onChange={(e) => {
                            setPickupAddress(e.target.value);
                            setPickupCustomStop(null);
                            setActiveSuggestField('pickup');
                          }}
                          maxLength={160}
                          placeholder="Adresse de départ..."
                          className="flex-1 min-w-0 bg-transparent text-base sm:text-xs font-medium focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleUseMyLocation}
                          disabled={locatingGps}
                          title="Utiliser ma position GPS"
                          aria-label="Utiliser ma position GPS"
                          className="p-1.5 rounded-full hover:bg-current/10 cursor-pointer shrink-0 text-emerald-400 disabled:opacity-50"
                        >
                          {locatingGps ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <LocateFixed className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleSwap}
                          aria-label="Inverser départ et arrivée"
                          className="p-1.5 rounded-full hover:bg-current/10 cursor-pointer shrink-0"
                        >
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div
                        className={`flex items-center gap-2 rounded-xl px-3 min-h-[42px] ${
                          isDarkCanvas ? 'bg-white/10' : 'bg-slate-100'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <input
                          type="text"
                          value={dropoffAddress}
                          onFocus={() => setActiveSuggestField('dropoff')}
                          onChange={(e) => {
                            setDropoffAddress(e.target.value);
                            setDropoffCustomStop(null);
                            setActiveSuggestField('dropoff');
                          }}
                          maxLength={160}
                          placeholder="Adresse d’arrivée..."
                          className="flex-1 min-w-0 bg-transparent text-base sm:text-xs font-medium focus:outline-none"
                        />
                        {activeSuggestField && (
                          <button
                            type="button"
                            onClick={() => setActiveSuggestField(null)}
                            aria-label="Fermer les suggestions"
                            className="p-1 rounded-full hover:bg-current/10 cursor-pointer shrink-0 opacity-70"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Live Open-Source OSM Photon / Nominatim Suggestions */}
                      {activeSuggestField && (searchingAddress || suggestions.length > 0) && (
                        <div
                          className={`rounded-2xl border overflow-hidden divide-y max-h-48 overflow-y-auto shadow-xl ${
                            isDarkCanvas
                              ? 'bg-[#10131A] border-white/15 divide-white/10 text-white'
                              : 'bg-white border-slate-200 divide-slate-100 text-slate-900'
                          }`}
                        >
                          {searchingAddress && suggestions.length === 0 ? (
                            <div className="px-3 py-2.5 text-xs opacity-70 flex items-center gap-2">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Recherche d’adresse...</span>
                            </div>
                          ) : (
                            suggestions.map((place) => (
                              <button
                                key={place.id}
                                type="button"
                                onClick={() => {
                                  const stop = placeToRouteStop(place, activeSuggestField);
                                  if (activeSuggestField === 'pickup') {
                                    setPickupAddress(place.label);
                                    setPickupCustomStop(stop);
                                  } else {
                                    setDropoffAddress(place.label);
                                    setDropoffCustomStop(stop);
                                  }
                                  setActiveSuggestField(null);
                                }}
                                className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  isDarkCanvas ? 'hover:bg-white/[0.08]' : 'hover:bg-slate-50'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold truncate">
                                    {place.shortLabel}
                                  </div>
                                  <div className="text-[11px] opacity-65 truncate">
                                    {place.label}
                                  </div>
                                </div>
                                <span className="text-[10px] font-medium opacity-60 shrink-0">
                                  {place.district}
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                        {PARIS_STOPS.slice(0, 4)
                          .concat(PARIS_STOPS.slice(6))
                          .map((stop) => (
                            <button
                              key={stop.id}
                              type="button"
                              onClick={() => {
                                setDropoffAddress(stop.label);
                                setDropoffCustomStop(stop);
                                setActiveSuggestField(null);
                              }}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                                isDarkCanvas
                                  ? 'bg-white/10 hover:bg-white/20 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                              }`}
                            >
                              {stop.shortLabel}
                            </button>
                          ))}
                      </div>

                      {bookingType === 'scheduled' && (
                        <input
                          type="text"
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                          maxLength={40}
                          placeholder="Date et heure souhaitée"
                          className={`w-full min-h-[40px] rounded-xl px-3 text-base sm:text-xs focus:outline-none ${
                            isDarkCanvas ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-950'
                          }`}
                        />
                      )}
                    </div>
                  )}

                  {(store.nightSurchargePct > 0 || store.weekendSurchargePct > 0) && (
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-current/10">
                      <span className={sheetMuted}>Majoration horaire</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSurchargeMode('none')}
                          className={`px-2.5 py-1 rounded-full cursor-pointer ${
                            surchargeMode === 'none'
                              ? isDarkCanvas
                                ? 'bg-white text-slate-950 font-semibold'
                                : 'bg-slate-950 text-white font-semibold'
                              : sheetMuted
                          }`}
                        >
                          Jour
                        </button>
                        {store.nightSurchargePct > 0 && (
                          <button
                            type="button"
                            onClick={() => setSurchargeMode('night')}
                            className={`px-2.5 py-1 rounded-full cursor-pointer ${
                              surchargeMode === 'night'
                                ? isDarkCanvas
                                  ? 'bg-white text-slate-950 font-semibold'
                                  : 'bg-slate-950 text-white font-semibold'
                                : sheetMuted
                            }`}
                          >
                            Nuit (+{store.nightSurchargePct}%)
                          </button>
                        )}
                        {store.weekendSurchargePct > 0 && (
                          <button
                            type="button"
                            onClick={() => setSurchargeMode('weekend')}
                            className={`px-2.5 py-1 rounded-full cursor-pointer ${
                              surchargeMode === 'weekend'
                                ? isDarkCanvas
                                  ? 'bg-white text-slate-950 font-semibold'
                                  : 'bg-slate-950 text-white font-semibold'
                                : sheetMuted
                            }`}
                          >
                            Week-end (+{store.weekendSurchargePct}%)
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Bottom-Sheet Vehicle & Option Selector Popup */}
              <div
                className={`absolute inset-x-0 bottom-0 z-20 rounded-t-[28px] backdrop-blur-xl shadow-[0_-18px_48px_rgba(0,0,0,0.45)] transition-all duration-200 ${sheetSurface}`}
              >
                {/* Drag / Expand Toggle Handle */}
                <button
                  type="button"
                  onClick={() => setSheetCompact((c) => !c)}
                  aria-label={sheetCompact ? 'Déplier la liste des véhicules' : 'Réduire le panneau'}
                  className="w-full pt-2.5 pb-1.5 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span
                    className={`w-9 h-1 rounded-full ${
                      isDarkCanvas ? 'bg-white/25' : 'bg-slate-300'
                    }`}
                  />
                </button>

                {/* Promo / 0% Commission Perk Banner */}
                <div className="px-4 pb-2 flex items-center justify-center gap-2 text-[11px] font-medium">
                  {highlightedPromo ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPromoInput(highlightedPromo.code);
                        setAppliedPromo(highlightedPromo);
                        setPromoError(null);
                      }}
                      className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-85"
                    >
                      <span className="text-emerald-400 font-semibold">
                        Code {highlightedPromo.code}
                      </span>
                      <span className="text-rose-400 font-semibold inline-flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        {highlightedPromo.discountType === 'percent'
                          ? `-${highlightedPromo.discountValue}%`
                          : `-${highlightedPromo.discountValue} €`}
                      </span>
                      <span className={sheetMuted}>· 0 % commission</span>
                    </button>
                  ) : (
                    <span className={sheetMuted}>
                      {store.isOnline
                        ? `0 % commission · Prix fixe garanti · ${metrics.distanceKm} km`
                        : store.pauseMessage || 'Réservation à l’avance ouverte'}
                    </span>
                  )}
                </div>

                {/* Scrollable Vehicle Selection List */}
                <div
                  className={`px-3.5 space-y-2 overflow-y-auto no-scrollbar ${
                    sheetCompact ? 'max-h-[112px]' : 'max-h-[248px]'
                  }`}
                >
                  {listVehicles.map((vehicle) => {
                    const isSelected = selectedVehicle?.id === vehicle.id;
                    const rawFare = computeCurrentFare(vehicle);
                    const discountedFare =
                      appliedPromo && appliedPromo.id === highlightedPromo?.id
                        ? appliedPromo.discountType === 'percent'
                          ? rawFare * promoPreviewFactor
                          : Math.max(1, rawFare - appliedPromo.discountValue)
                        : rawFare;
                    const isFastest = vehicle.etaMinutes <= fastestEta;
                    const vImg =
                      IMAGE_ASSETS[vehicle.imageKey] || IMAGE_ASSETS.vehicle_berline_pro;

                    return (
                      <button
                        key={vehicle.id}
                        type="button"
                        onClick={() => {
                          setSelectedOffer(null);
                          setSelectedVehicleId(vehicle.id);
                        }}
                        className={`w-full rounded-[18px] p-2.5 flex items-center gap-3 text-left transition-all cursor-pointer border-2 ${
                          isSelected
                            ? isDarkCanvas
                              ? 'border-white bg-white/[0.08]'
                              : 'border-slate-950 bg-slate-900/[0.04]'
                            : isDarkCanvas
                            ? 'border-transparent bg-white/[0.03] hover:bg-white/[0.06]'
                            : 'border-transparent bg-slate-100/75 hover:bg-slate-100'
                        }`}
                      >
                        <div className="w-16 h-11 rounded-xl overflow-hidden bg-slate-900/30 shrink-0">
                          {!imgErrors[vehicle.id] ? (
                            <img
                              src={vImg}
                              alt={vehicle.name}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setImgErrors((p) => ({ ...p, [vehicle.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <CarFront className="w-5 h-5 opacity-60" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-sm font-bold truncate">
                              {vehicle.name}
                            </span>
                            <span
                              className={`inline-flex items-center gap-0.5 text-[11px] font-medium shrink-0 ${sheetMuted}`}
                            >
                              <Users className="w-3 h-3" />
                              {vehicle.seats}
                            </span>
                          </div>
                          <div className={`text-[11px] ${sheetMuted} tabular-nums`}>
                            {bookingType === 'immediate'
                              ? `${nowPlusMinutes(vehicle.etaMinutes)} · ${vehicle.etaMinutes} min`
                              : bookingType === 'hourly'
                              ? `Mise à dispo ${hourlyHours}h · ${vehicle.luggage} bag.`
                              : `${scheduledDate} · ${vehicle.etaMinutes} min`}
                          </div>
                          {isFastest && (
                            <span
                              className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold text-white"
                              style={{
                                backgroundColor:
                                  ctaBg === '#111315' ? '#2563EB' : ctaBg,
                              }}
                            >
                              <Zap className="w-2.5 h-2.5 fill-current" />
                              {t.fastestLabel}
                            </span>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-display text-[15px] font-bold tabular-nums">
                            {discountedFare.toFixed(2).replace('.', ',')} €
                          </div>
                          {appliedPromo && discountedFare < rawFare ? (
                            <div
                              className={`text-[11px] line-through tabular-nums ${sheetMuted}`}
                            >
                              {rawFare.toFixed(2).replace('.', ',')} €
                            </div>
                          ) : (
                            <div className={`text-[10px] ${sheetMuted}`}>
                              {vehicle.category}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Expand/Collapse subtle cue when > 1 vehicle */}
                {activeVehicles.length > 1 && (
                  <div className="px-4 pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSheetCompact((c) => !c)}
                      className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${sheetMuted}`}
                    >
                      {sheetCompact ? (
                        <>
                          <span>Voir les {activeVehicles.length} gammes</span>
                          <ChevronUp className="w-3 h-3" />
                        </>
                      ) : (
                        <>
                          <span>Vue carte agrandie</span>
                          <ChevronDown className="w-3 h-3" />
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Compact Service + Payment Selector Row + Sticky CTA */}
                <div className="px-3.5 pt-2 pb-4 pb-safe-bottom space-y-2.5">
                  <div
                    className={`rounded-2xl px-3 py-2 flex items-center justify-between gap-3 border ${
                      isDarkCanvas
                        ? 'bg-white/[0.04] border-white/10'
                        : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={cycleServiceType}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer flex-1"
                    >
                      <div
                        className={`h-7 px-2 rounded-full flex items-center gap-1.5 shrink-0 ${
                          isDarkCanvas
                            ? 'bg-white/15 text-white'
                            : 'bg-slate-900 text-white'
                        }`}
                      >
                        {serviceType === 'vtc_passenger' ? (
                          <UserIcon className="w-3.5 h-3.5" />
                        ) : (
                          <Package className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {activeServiceLabel}
                        </div>
                        <div className={`text-[11px] truncate ${sheetMuted}`}>
                          {paymentMethod}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const methods = store.paymentMethods || [];
                        if (methods.length > 1) {
                          const idx = methods.indexOf(paymentMethod);
                          setPaymentMethod(methods[(idx + 1) % methods.length]);
                        }
                      }}
                      aria-label="Changer le mode de paiement"
                      className={`p-1.5 rounded-full hover:bg-current/10 cursor-pointer ${sheetMuted}`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOffer(null);
                        if (selectedVehicle) setCheckoutOpen(true);
                      }}
                      disabled={!canBookNow || !selectedVehicle}
                      className="flex-1 min-h-[48px] rounded-full font-display font-bold text-sm shadow-lg transition-transform active:scale-[0.98] disabled:opacity-40 cursor-pointer px-4 truncate"
                      style={primaryPillStyle}
                    >
                      {!canBookNow
                        ? t.driverPaused
                        : selectedVehicle
                        ? `${t.choosePrefix} ${selectedVehicle.name} · ${finalFareEur
                            .toFixed(2)
                            .replace('.', ',')} €`
                        : t.bookNow}
                    </button>

                    <button
                      type="button"
                      onClick={cycleBookingMode}
                      aria-label="Changer entre départ immédiat, planifié ou mise à disposition"
                      title={
                        bookingType === 'immediate'
                          ? 'Départ immédiat'
                          : bookingType === 'scheduled'
                          ? 'Réservation planifiée'
                          : 'Mise à disposition horaire'
                      }
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer border ${
                        isDarkCanvas
                          ? 'bg-white/[0.08] border-white/15 text-white hover:bg-white/[0.14]'
                          : 'bg-slate-100 border-slate-200 text-slate-900 hover:bg-slate-200'
                      }`}
                    >
                      <CalendarClock className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* DRIVER PROFILE & GUARANTEES VIEW */}
        {dockTab === 'driver' && (
          <div className={`${cardClass} rounded-[26px] p-5 space-y-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-800 shrink-0">
                  <img
                    src={avatarSrc}
                    alt={store.driverDisplayName}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className={`font-display text-lg font-bold truncate ${titleTextClass}`}>
                    {store.driverDisplayName}
                  </h3>
                  <p className={`text-xs truncate ${mutedTextClass}`}>
                    {store.brandName}
                    {store.companyName ? ` · ${store.companyName}` : ''} · {store.city}
                  </p>
                  {store.languages && (
                    <p className={`text-[11px] mt-0.5 truncate ${mutedTextClass}`}>
                      {store.languages}
                    </p>
                  )}
                </div>
              </div>
              {onSelectEditorSection && (
                <button
                  type="button"
                  onClick={() => onSelectEditorSection('legal')}
                  className={`shrink-0 text-[11px] font-medium inline-flex items-center gap-1 opacity-75 hover:opacity-100 cursor-pointer ${mutedTextClass}`}
                >
                  <Pencil className="w-3 h-3" />
                  <span>Éditer</span>
                </button>
              )}
            </div>

            <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
              {store.tagline}
            </p>

            {/* Direct Contact Channels configured by owner */}
            {store.showContactButtons !== false && (store.phone || store.whatsapp || store.contactEmail) && (
              <div className="flex flex-wrap gap-2">
                {store.phone && (
                  <a
                    href={`tel:${store.phone}`}
                    className="flex-1 min-w-[110px] min-h-[40px] rounded-full bg-black/5 hover:bg-black/10 px-3 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Appeler
                  </a>
                )}
                {store.whatsapp && (
                  <a
                    href={`https://wa.me/${store.whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 min-w-[110px] min-h-[40px] rounded-full bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 px-3 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                )}
                {store.contactEmail && (
                  <a
                    href={`mailto:${store.contactEmail}`}
                    className="flex-1 min-w-[110px] min-h-[40px] rounded-full bg-black/5 hover:bg-black/10 px-3 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Email
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-current/10 text-xs">
              <div className="rounded-2xl bg-black/5 p-3">
                <div className={mutedTextClass}>Attente offerte</div>
                <div className={`font-mono font-bold mt-0.5 ${titleTextClass}`}>
                  {store.freeWaitMinutes} min · {store.airportWaitMinutes} min aéroport
                </div>
              </div>
              <div className="rounded-2xl bg-black/5 p-3">
                <div className={mutedTextClass}>Tarif / km</div>
                <div className={`font-mono tabular-nums font-bold mt-0.5 ${titleTextClass}`}>
                  {store.pricePerKm.toFixed(2)} € (min. {store.minFare} €)
                </div>
              </div>
            </div>

            {store.cancellationPolicy && (
              <div className={`flex items-start gap-2 text-xs ${mutedTextClass}`}>
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{store.cancellationPolicy}</span>
              </div>
            )}

            {store.paymentMethods?.length > 0 && (
              <div className={`text-[11px] ${mutedTextClass}`}>
                Paiements : {store.paymentMethods.join(' · ')}
              </div>
            )}

            <button
              type="button"
              onClick={() => setDockTab('home')}
              className="w-full min-h-[44px] rounded-full font-semibold text-xs text-white cursor-pointer"
              style={{ backgroundColor: ctaBg }}
            >
              Réserver avec {store.driverDisplayName}
            </button>
          </div>
        )}

        {/* BOOKING TICKET / LIVE 2-3 APP TRACKING VIEW */}
        {dockTab === 'ticket' && (() => {
          const ticketPickupStop = activeTicket
            ? resolveRouteStop(activeTicket.pickup, store.city, 'pickup')
            : pickupStop;
          const ticketDropoffStop = activeTicket
            ? resolveRouteStop(activeTicket.dropoff, store.city, 'dropoff')
            : dropoffStop;
          const ticketMetrics = estimateRouteMetrics(ticketPickupStop, ticketDropoffStop);
          const ticketEta =
            activeTicket?.status === 'en_route'
              ? 3
              : activeTicket?.status === 'accepted'
              ? 4
              : activeTicket?.status === 'pending'
              ? 6
              : 0;

          return (
          <div className={`${cardClass} rounded-[26px] p-5 space-y-4`}>
            {activeTicket ? (
              <>
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      activeTicket.cancelled
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {activeTicket.cancelled ? (
                      <X className="w-5 h-5" />
                    ) : (
                      <Check className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className={`font-display text-base font-bold ${titleTextClass}`}>
                      {activeTicket.cancelled
                        ? t.ticketCancelled
                        : activeTicket.status === 'completed'
                        ? 'Course terminée · Merci'
                        : activeTicket.status === 'en_route'
                        ? 'Chauffeur en route vers l’arrivée'
                        : activeTicket.status === 'accepted'
                        ? 'Course acceptée par le chauffeur'
                        : t.ticketSent}
                    </h3>
                    <p className={`text-xs truncate ${mutedTextClass}`}>
                      {activeTicket.serviceType === 'courier_express'
                        ? 'Coursier express'
                        : activeTicket.serviceType === 'courier_collect'
                        ? 'Collecte coursier'
                        : 'Course VTC'}{' '}
                      · {activeTicket.scheduledAt} · {activeTicket.vehicleName}
                    </p>
                  </div>
                </div>

                {/* Live Ride Map Tracking inside Passenger Ticket */}
                {!activeTicket.cancelled && (
                  <RideMapCanvas
                    appearanceMode={isDarkCanvas ? 'dark' : 'light'}
                    pickup={ticketPickupStop}
                    dropoff={ticketDropoffStop}
                    accentColor={ctaBg === '#111315' ? '#10B981' : ctaBg}
                    distanceKm={ticketMetrics.distanceKm}
                    durationMin={ticketMetrics.durationMin}
                    etaMinutes={ticketEta}
                    isOnline={store.isOnline}
                    compact
                  />
                )}

                {/* Live 4-step progress tracker */}
                {!activeTicket.cancelled && (
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {(
                      [
                        { key: 'pending', label: 'Envoyée' },
                        { key: 'accepted', label: 'Confirmée' },
                        { key: 'en_route', label: 'En route' },
                        { key: 'completed', label: 'Arrivée' },
                      ] as const
                    ).map((step, idx) => {
                      const order = ['pending', 'accepted', 'en_route', 'completed'];
                      const currentIdx = Math.max(0, order.indexOf(activeTicket.status));
                      const reached = idx <= currentIdx;
                      return (
                        <div key={step.key} className="space-y-1 text-center">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              reached ? 'bg-emerald-500' : 'bg-current opacity-15'
                            }`}
                          />
                          <div
                            className={`text-[11px] font-semibold ${
                              reached ? titleTextClass : mutedTextClass
                            }`}
                          >
                            {step.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className={`rounded-2xl p-4 space-y-2 text-sm ${isDarkCanvas ? 'bg-white/[0.05]' : 'bg-black/5'}`}>
                  {activeTicket.assignedDriverName && (
                    <div className="flex justify-between gap-2">
                      <span className={mutedTextClass}>Chauffeur assigné</span>
                      <span className={`font-semibold text-right ${titleTextClass}`}>
                        {activeTicket.assignedDriverName}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className={mutedTextClass}>Trajet</span>
                    <span className={`font-semibold text-right ${titleTextClass}`}>
                      {activeTicket.pickup} → {activeTicket.dropoff}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className={mutedTextClass}>Règlement</span>
                    <span className={titleTextClass}>{activeTicket.paymentMethod}</span>
                  </div>
                  {activeTicket.tipEur > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className={mutedTextClass}>Pourboire inclus</span>
                      <span className={titleTextClass}>+{activeTicket.tipEur} €</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className={mutedTextClass}>Total net chauffeur</span>
                    <span className={`font-mono tabular-nums font-bold ${titleTextClass}`}>
                      {activeTicket.fareEur.toFixed(2).replace('.', ',')} €
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {store.showDriverCallOnTracking !== false && store.phone && (
                    <a
                      href={`tel:${store.phone}`}
                      className="flex-1 min-h-[42px] rounded-full bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {t.callDriver}
                    </a>
                  )}
                  {store.showDriverCallOnTracking !== false && store.whatsapp && (
                    <a
                      href={`https://wa.me/${store.whatsapp.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 min-h-[42px] rounded-full bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  )}
                  {store.allowClientCancel !== false &&
                    onCancelClientBooking &&
                    activeTicket.id &&
                    !activeTicket.cancelled &&
                    activeTicket.status !== 'completed' && (
                      <button
                        type="button"
                        disabled={cancellingTicket}
                        onClick={handleCancelTicket}
                        className="flex-1 min-h-[42px] rounded-full bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        {cancellingTicket ? 'Annulation...' : t.cancelBooking}
                      </button>
                    )}
                </div>
              </>
            ) : (
              <div className="text-center py-6 space-y-2">
                <ReceiptText className="w-8 h-8 text-slate-400 mx-auto" />
                <h3 className={`font-display text-base font-bold ${titleTextClass}`}>
                  Aucune réservation récente
                </h3>
                <p className={`text-xs ${mutedTextClass}`}>
                  Choisissez un véhicule ou un forfait pour recevoir votre pass de course.
                </p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAccountModalOpen(true)}
                className={`flex-1 min-h-[44px] rounded-full font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isDarkCanvas ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-black/10 hover:bg-black/15 text-slate-900'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                {clientUser ? 'Mon compte client' : 'Créer un compte'}
              </button>
              <button
                type="button"
                onClick={() => setDockTab('home')}
                className="flex-1 min-h-[44px] rounded-full font-semibold text-xs text-white cursor-pointer"
                style={{ backgroundColor: ctaBg }}
              >
                {t.backToShop}
              </button>
            </div>
          </div>
          );
        })()}
      </div>

      {/* Signature Floating Frosted-Glass Pill Dock (theme-responsive; hidden on map view where bottom-sheet owns the edge) */}
      {dockTab !== 'route' && (
      <div className="fixed sm:absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
        <div
          className={`${
            isDarkCanvas ? 'ios-glass-dock-dark' : 'ios-glass-dock'
          } rounded-full p-1.5 flex items-center gap-1.5`}
        >
          {(
            [
              { id: 'home', icon: <Home className="w-4 h-4" />, label: 'Vitrine' },
              { id: 'route', icon: <CalendarClock className="w-4 h-4" />, label: 'Trajet' },
              ...(store.showDriverCard
                ? [{ id: 'driver' as const, icon: <UserIcon className="w-4 h-4" />, label: 'Chauffeur' }]
                : []),
              { id: 'ticket', icon: <Plane className="w-4 h-4" />, label: 'Billet' },
            ] as const
          ).map((tab) => {
            const active = dockTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-label={tab.label}
                onClick={() => setDockTab(tab.id)}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  active
                    ? 'text-white shadow-md'
                    : isDarkCanvas
                    ? 'text-slate-300 hover:bg-white/10'
                    : 'text-slate-700 hover:bg-black/5'
                }`}
                style={active ? { backgroundColor: ctaBg } : undefined}
              >
                {tab.icon}
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Uber Express Slide-up Checkout Sheet (Theme-Aware & Zero Mobile Safari Zoom) */}
      {checkoutOpen && selectedVehicle && (() => {
        const checkoutSheetBg = isDarkCanvas
          ? 'bg-[#161922]/96 border-t border-white/15 text-white'
          : 'bg-white/96 border-t border-slate-200 text-slate-950';
        const checkoutInputBg = isDarkCanvas
          ? 'bg-white/[0.08] border border-white/10 text-white placeholder:text-slate-400'
          : 'bg-slate-100 border border-transparent text-slate-950 placeholder:text-slate-500';
        const checkoutSub = isDarkCanvas ? 'text-slate-400' : 'text-slate-500';
        const extrasCount =
          selectedAddonIds.length +
          (appliedPromo ? 1 : 0) +
          (tipEur > 0 ? 1 : 0) +
          (flightNumber.trim() ? 1 : 0) +
          (notes.trim() ? 1 : 0);

        return (
        <div
          className={`${
            isPublicSlugRoute || isFullScreen ? 'fixed' : 'absolute'
          } inset-0 z-30 bg-black/55 backdrop-blur-xs flex items-end`}
        >
          <form
            onSubmit={handleBook}
            className={`w-full backdrop-blur-xl rounded-t-[28px] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3 shadow-2xl max-h-[90dvh] overflow-y-auto ${checkoutSheetBg}`}
          >
            <div
              className={`w-10 h-1.5 rounded-full mx-auto ${
                isDarkCanvas ? 'bg-white/20' : 'bg-slate-200'
              }`}
            />
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="font-display text-base font-bold truncate">
                  {selectedOffer ? selectedOffer.title : selectedVehicle.name}
                </h4>
                <p className={`text-xs truncate ${checkoutSub}`}>
                  {selectedOffer
                    ? selectedOffer.routeLabel
                    : bookingType === 'hourly'
                    ? `Mise à disposition ${hourlyHours}h`
                    : `${pickupStop.shortLabel} → ${dropoffStop.shortLabel} · ${metrics.distanceKm} km`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Fermer"
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                  isDarkCanvas ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {enabledServices.length > 1 && (
                <div className="grid grid-cols-3 gap-1.5">
                  {enabledServices.map((svc) => (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => setServiceType(svc.id)}
                      className={`min-h-[36px] px-2 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                        serviceType === svc.id
                          ? isDarkCanvas
                            ? 'bg-white text-slate-950 border-white'
                            : 'bg-slate-900 text-white border-slate-900'
                          : isDarkCanvas
                          ? 'bg-white/[0.06] text-slate-300 border-white/10'
                          : 'bg-slate-100 text-slate-700 border-transparent'
                      }`}
                    >
                      {svc.label}
                    </button>
                  ))}
                </div>
              )}

              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
                placeholder={
                  serviceType === 'vtc_passenger'
                    ? 'Nom complet *'
                    : 'Expéditeur / Société *'
                }
                className={`w-full min-h-[42px] rounded-xl px-3 text-base sm:text-sm focus:outline-none ${checkoutInputBg}`}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  required={store.requirePassengerPhone !== false}
                  maxLength={32}
                  value={passengerPhone}
                  onChange={(e) => setPassengerPhone(e.target.value)}
                  placeholder={
                    store.requirePassengerPhone !== false
                      ? 'Téléphone *'
                      : 'Téléphone'
                  }
                  className={`min-h-[42px] rounded-xl px-3 text-base sm:text-xs focus:outline-none ${checkoutInputBg}`}
                />
                <input
                  type="email"
                  maxLength={120}
                  value={passengerEmail}
                  onChange={(e) => setPassengerEmail(e.target.value)}
                  placeholder="Email (facture)"
                  className={`min-h-[42px] rounded-xl px-3 text-base sm:text-xs focus:outline-none ${checkoutInputBg}`}
                />
              </div>

              {/* Payment Method Selector directly surfaced for Express 1-tap booking */}
              {store.paymentMethods?.length > 0 && (
                <div className="space-y-1">
                  <label className={`text-[11px] font-semibold block ${checkoutSub}`}>
                    Mode de règlement
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className={`w-full min-h-[42px] rounded-xl px-3 text-base sm:text-xs font-medium focus:outline-none ${
                      isDarkCanvas
                        ? 'bg-[#10131A] border border-white/15 text-white'
                        : 'bg-slate-100 text-slate-950'
                    }`}
                  >
                    {store.paymentMethods.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Collapsible Uber Express Details Accordion (Pax, Vol, Options, Code Promo, Pourboire, Consignes) */}
              <div
                className={`rounded-2xl border overflow-hidden ${
                  isDarkCanvas ? 'border-white/10 bg-white/[0.03]' : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCheckoutDetailsOpen((o) => !o)}
                  className="w-full min-h-[42px] px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer"
                >
                  <span className="truncate">
                    Options, vol, code promo & pourboire
                    {extrasCount > 0 ? ` (${extrasCount} actif${extrasCount > 1 ? 's' : ''})` : ''}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      checkoutDetailsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {checkoutDetailsOpen && (
                  <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-current/10">
                    {serviceType === 'vtc_passenger' ? (
                      <div className="grid grid-cols-3 gap-2">
                        <label className={`rounded-xl px-2.5 py-1.5 text-xs flex items-center justify-between ${checkoutInputBg}`}>
                          <span>Pax</span>
                          <input
                            type="number"
                            min={1}
                            max={selectedVehicle.seats}
                            value={passengersCount}
                            onChange={(e) => setPassengersCount(Number(e.target.value))}
                            className="w-10 bg-transparent text-right font-mono font-bold text-base sm:text-xs focus:outline-none"
                          />
                        </label>
                        <label className={`rounded-xl px-2.5 py-1.5 text-xs flex items-center justify-between ${checkoutInputBg}`}>
                          <span>Bag.</span>
                          <input
                            type="number"
                            min={0}
                            max={selectedVehicle.luggage + 2}
                            value={luggageCount}
                            onChange={(e) => setLuggageCount(Number(e.target.value))}
                            className="w-10 bg-transparent text-right font-mono font-bold text-base sm:text-xs focus:outline-none"
                          />
                        </label>
                        <input
                          type="text"
                          maxLength={30}
                          value={flightNumber}
                          onChange={(e) => setFlightNumber(e.target.value)}
                          placeholder="N° vol / train"
                          className={`rounded-xl px-2.5 text-base sm:text-xs focus:outline-none ${checkoutInputBg}`}
                        />
                      </div>
                    ) : (
                      <input
                        type="text"
                        maxLength={30}
                        value={flightNumber}
                        onChange={(e) => setFlightNumber(e.target.value)}
                        placeholder="Destinataire / Référence pli coursier"
                        className={`w-full min-h-[40px] rounded-xl px-3 text-base sm:text-xs focus:outline-none ${checkoutInputBg}`}
                      />
                    )}

                    {/* Owner's Custom Add-ons */}
                    {activeAddons.length > 0 && (
                      <div className="space-y-1.5">
                        <div className={`text-[11px] font-semibold ${checkoutSub}`}>
                          Options à bord
                        </div>
                        <div className="space-y-1.5">
                          {activeAddons.map((addon) => {
                            const checked = selectedAddonIds.includes(addon.id);
                            return (
                              <button
                                key={addon.id}
                                type="button"
                                onClick={() => toggleAddon(addon.id)}
                                className={`w-full rounded-xl px-3 py-2 text-left text-xs flex items-center justify-between border transition-colors cursor-pointer ${
                                  checked
                                    ? isDarkCanvas
                                      ? 'bg-white text-slate-950 border-white'
                                      : 'bg-slate-900 text-white border-slate-900'
                                    : isDarkCanvas
                                    ? 'bg-white/[0.04] text-slate-200 border-white/10'
                                    : 'bg-white text-slate-800 border-slate-200'
                                }`}
                              >
                                <span className="truncate pr-2">{addon.name}</span>
                                <span className="font-mono font-semibold shrink-0">
                                  {addon.priceEur === 0 ? 'Inclus' : `+${addon.priceEur} €`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Promo Code Input */}
                    {activePromos.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Tag className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${checkoutSub}`} />
                            <input
                              type="text"
                              maxLength={24}
                              value={promoInput}
                              onChange={(e) => setPromoInput(sanitizePromoCode(e.target.value))}
                              placeholder="Code promo (ex: DIRECT10)"
                              className={`w-full min-h-[40px] rounded-xl pl-8 pr-3 text-base sm:text-xs font-mono focus:outline-none ${checkoutInputBg}`}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleApplyPromo}
                            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                              isDarkCanvas
                                ? 'bg-white text-slate-950'
                                : 'bg-slate-900 text-white'
                            }`}
                          >
                            Appliquer
                          </button>
                        </div>
                        {promoError && (
                          <p className="text-[11px] text-rose-500">{promoError}</p>
                        )}
                        {appliedPromo && discountEur > 0 && (
                          <p className="text-[11px] text-emerald-500 font-medium">
                            Code {appliedPromo.code} appliqué : -{discountEur.toFixed(2)} €
                          </p>
                        )}
                      </div>
                    )}

                    {/* Tip Presets if enabled */}
                    {store.allowClientTips && (
                      <div className="space-y-1.5">
                        <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${checkoutSub}`}>
                          <Heart className="w-3 h-3 text-rose-500" />
                          <span>Pourboire chauffeur (optionnel)</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setTipEur(0)}
                            className={`min-h-[36px] rounded-xl text-xs font-semibold cursor-pointer ${
                              tipEur === 0
                                ? isDarkCanvas
                                  ? 'bg-white text-slate-950'
                                  : 'bg-slate-900 text-white'
                                : isDarkCanvas
                                ? 'bg-white/[0.08] text-slate-300'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            Aucun
                          </button>
                          {(store.tipPresets?.length === 3 ? store.tipPresets : [2, 5, 10]).map(
                            (amt, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setTipEur(amt)}
                                className={`min-h-[36px] rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                                  tipEur === amt
                                    ? isDarkCanvas
                                      ? 'bg-white text-slate-950'
                                      : 'bg-slate-900 text-white'
                                    : isDarkCanvas
                                    ? 'bg-white/[0.08] text-slate-300'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                +{amt} €
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {store.enablePassengerNotes !== false && (
                      <input
                        type="text"
                        maxLength={240}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Digicode ou consigne chauffeur"
                        className={`w-full min-h-[40px] rounded-xl px-3 text-base sm:text-xs focus:outline-none ${checkoutInputBg}`}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className={`flex items-center justify-between text-xs pt-1 ${checkoutSub}`}>
              <span>
                {store.companyName || store.brandName} · TVA {store.vatRatePct}% incluse
              </span>
              <span className={`font-mono tabular-nums text-base font-bold ${isDarkCanvas ? 'text-white' : 'text-slate-950'}`}>
                {finalFareEur.toFixed(2).replace('.', ',')} €
              </span>
            </div>

            {isPublicSlugRoute && (!clientUser || !clientUser.emailVerified) && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                <span>
                  {clientUser
                    ? 'Vérifiez votre email pour enregistrer la course.'
                    : 'Compte client requis pour recevoir votre billet.'}
                </span>
                <button
                  type="button"
                  onClick={() => setAccountModalOpen(true)}
                  className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  {clientUser ? 'Vérifier' : 'Se connecter'}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-full font-display font-semibold text-sm text-white cursor-pointer disabled:opacity-45 shadow-lg"
              style={{ backgroundColor: ctaBg }}
            >
              {submitting
                ? 'Confirmation...'
                : `${t.confirmPrefix} · ${finalFareEur.toFixed(2).replace('.', ',')} €`}
            </button>
          </form>
        </div>
        );
      })()}

      {/* Client Account Creation, Verification & Profile Modal */}
      {accountModalOpen && (
        <div
          className={`${
            isPublicSlugRoute || isFullScreen ? 'fixed' : 'absolute'
          } inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-white text-slate-950 rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandEmblemBadge
                  emblem={store.brandEmblem}
                  logoDataUrl={store.brandLogoDataUrl}
                  brandName={store.brandName}
                  accentColor={store.accentColor}
                  size="sm"
                />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950">
                    {clientUser ? 'Mon espace passager' : 'Compte client · ' + store.brandName}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {clientUser
                      ? clientUser.email || 'Passager connecté'
                      : 'Suivi temps réel, adresses favorites & factures'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                aria-label="Fermer"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {authError && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{authError}</span>
              </div>
            )}

            {authInfoMsg && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800">
                {authInfoMsg}
              </div>
            )}

            {!clientUser ? (
              <div className="space-y-4">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleClientAuth}
                  className="w-full min-h-[44px] rounded-full bg-slate-950 text-white hover:bg-slate-800 font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  Continuer avec Google (accès instantané)
                </button>

                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <span className="flex-1 h-px bg-slate-200" />
                  <span>ou par email</span>
                  <span className="flex-1 h-px bg-slate-200" />
                </div>

                <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signup');
                      setAuthError(null);
                    }}
                    className={`min-h-[34px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      authTab === 'signup' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Créer un compte
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signin');
                      setAuthError(null);
                    }}
                    className={`min-h-[34px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      authTab === 'signin' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Se connecter
                  </button>
                </div>

                <form onSubmit={handleEmailClientAuth} className="space-y-2.5">
                  {authTab === 'signup' && (
                    <>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Nom complet *"
                        className="w-full min-h-[42px] rounded-xl bg-slate-100 px-3 text-base sm:text-xs text-slate-950 placeholder:text-slate-500 focus:outline-none"
                      />
                      <input
                        type="tel"
                        maxLength={32}
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                        placeholder="Téléphone mobile"
                        className="w-full min-h-[42px] rounded-xl bg-slate-100 px-3 text-base sm:text-xs text-slate-950 placeholder:text-slate-500 focus:outline-none"
                      />
                    </>
                  )}
                  <input
                    type="email"
                    required
                    maxLength={120}
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Adresse email *"
                    className="w-full min-h-[42px] rounded-xl bg-slate-100 px-3 text-base sm:text-xs text-slate-950 placeholder:text-slate-500 focus:outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Mot de passe (6 caractères min) *"
                    className="w-full min-h-[42px] rounded-xl bg-slate-100 px-3 text-base sm:text-xs text-slate-950 placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full min-h-[44px] rounded-full font-display font-semibold text-xs text-white cursor-pointer disabled:opacity-50"
                    style={{ backgroundColor: ctaBg }}
                  >
                    {authBusy
                      ? 'Patientez...'
                      : authTab === 'signup'
                      ? 'Créer mon compte client'
                      : 'Me connecter'}
                  </button>
                </form>
              </div>
            ) : !clientUser.emailVerified ? (
              <div className="space-y-3">
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-2">
                  <div className="font-semibold">Vérification email requise</div>
                  <p>
                    Cliquez sur le lien reçu sur{' '}
                    <span className="font-mono font-semibold">{clientUser.email}</span> puis actualisez votre statut.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleResendVerification}
                    className="min-h-[40px] rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-900 cursor-pointer"
                  >
                    Renvoyer l’email
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onRefreshAuthUser?.();
                    }}
                    className="min-h-[40px] rounded-full bg-slate-950 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    J’ai vérifié
                  </button>
                </div>
                {onSignOutClient && (
                  <button
                    type="button"
                    onClick={onSignOutClient}
                    className="w-full min-h-[38px] rounded-full text-xs text-slate-500 hover:text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Changer de compte
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <form onSubmit={handleSaveProfileForm} className="space-y-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500">Nom complet</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={profileFullName}
                      onChange={(e) => setProfileFullName(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl bg-slate-100 px-3 text-base sm:text-xs text-slate-950 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500">Téléphone</label>
                      <input
                        type="tel"
                        maxLength={32}
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        placeholder="+33 6 ..."
                        className="w-full min-h-[40px] rounded-xl bg-slate-100 px-3 text-base sm:text-xs text-slate-950 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500">Paiement favori</label>
                      <select
                        value={profilePayment}
                        onChange={(e) => setProfilePayment(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl bg-slate-100 px-2.5 text-base sm:text-xs text-slate-950 focus:outline-none"
                      >
                        {(store.paymentMethods || ['CB à bord (TPE)']).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold text-slate-500">
                        Adresse favorite (domicile / bureau)
                      </label>
                      {profileFavoriteAddress.trim().length >= 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            setPickupAddress(profileFavoriteAddress.trim());
                            setPickupCustomStop(null);
                            setAccountModalOpen(false);
                          }}
                          className="text-[11px] font-semibold text-emerald-700 underline cursor-pointer"
                        >
                          Utiliser en départ
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      maxLength={160}
                      value={profileFavoriteAddress}
                      onChange={(e) => setProfileFavoriteAddress(e.target.value)}
                      placeholder="Ex: 14 Rue de Rivoli, Paris"
                      className="w-full min-h-[40px] rounded-xl bg-slate-100 px-3 text-base sm:text-xs text-slate-950 focus:outline-none"
                    />
                  </div>
                  {onSaveClientProfile && (
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="w-full min-h-[42px] rounded-full font-display font-semibold text-xs text-white cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: ctaBg }}
                    >
                      {savingProfile ? 'Enregistrement...' : 'Enregistrer mon profil'}
                    </button>
                  )}
                </form>

                {liveBookings && liveBookings.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                      Mes courses récentes ({liveBookings.length})
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {liveBookings.slice(0, 5).map((b) => (
                        <div
                          key={b.id}
                          className="rounded-xl bg-slate-100 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">
                              {b.pickupAddress.split(',')[0]} → {b.dropoffAddress.split(',')[0]}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {b.scheduledAt} · {b.status}
                            </div>
                          </div>
                          <span className="font-mono font-bold text-slate-950 shrink-0">
                            {b.fareEur.toFixed(0)} €
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {onSignOutClient && (
                  <button
                    type="button"
                    onClick={onSignOutClient}
                    className="w-full min-h-[38px] rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Déconnexion
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
