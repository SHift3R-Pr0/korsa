export type GlassTheme = 'obsidian' | 'frost' | 'emerald';
export type BrandEmblem = 'monogram' | 'berline' | 'crown' | 'shield' | 'compass' | 'diamond';
export type OperatingMode = 'solo' | 'fleet';
export type AppLocale = 'fr' | 'en' | 'ar';
export type VisualStyle = 'ios' | 'glass' | 'neumorph';
export type AppearanceMode = 'dark' | 'light';
export type BackdropPreset = 'paris_nuit' | 'salon_berline' | 'terminal_vip' | 'cote_azur' | 'none';
export type LandingLayout = 'app_store' | 'chauffeur_showcase';
export type CoverMode = 'none' | 'fleet' | 'custom';
export type ServiceKind = 'vtc_passenger' | 'courier_express' | 'courier_collect';
export type ClientSegment = 'vip' | 'entreprise' | 'regulier';

export type VehicleCategory = 'Berline' | 'Van VIP' | 'Green EV' | 'Première';
export type BookingType = 'immediate' | 'scheduled' | 'airport' | 'fixed_route' | 'hourly';
export type BookingStatus = 'pending' | 'accepted' | 'en_route' | 'completed' | 'cancelled';
export type OfferType = 'airport' | 'fixed_route' | 'hourly';
export type DiscountType = 'percent' | 'fixed';
export type SaasPlan = 'starter' | 'pro' | 'fleet';
export type AppTab = 'atelier' | 'flotte' | 'courses' | 'tarifs' | 'business';
export type DriverStatus = 'available' | 'on_ride' | 'offline';

export interface VtcStore {
  id: string;
  ownerId: string;
  slug: string;
  brandName: string;
  companyName: string;
  brandEmblem: BrandEmblem;
  brandLogoDataUrl: string;
  announcementBanner: string;
  heroTitle: string;
  tagline: string;
  pauseMessage: string;
  city: string;
  driverDisplayName: string;
  phone: string;
  whatsapp: string;
  contactEmail: string;
  languages: string;
  operatingMode: OperatingMode;
  appLocale: AppLocale;
  visualStyle: VisualStyle;
  appearanceMode: AppearanceMode;
  backdropPreset: BackdropPreset;
  landingLayout: LandingLayout;
  coverMode: CoverMode;
  customCoverDataUrl: string;
  carouselSlides: string[];
  highlights: string[];
  accentColor: string;
  glassTheme: GlassTheme;
  baseFare: number;
  pricePerKm: number;
  pricePerMin: number;
  minFare: number;
  airportFixedOrly: number;
  airportFixedCdg: number;
  hourlyRateEur: number;
  minHourlyHours: number;
  nightSurchargePct: number;
  weekendSurchargePct: number;
  vatRatePct: number;
  freeWaitMinutes: number;
  airportWaitMinutes: number;
  cancellationPolicy: string;
  serviceVtcPassengers: boolean;
  serviceCourierExpress: boolean;
  serviceCourierCollect: boolean;
  allowImmediate: boolean;
  allowScheduled: boolean;
  allowHourly: boolean;
  allowClientCancel: boolean;
  showDriverCallOnTracking: boolean;
  requirePassengerPhone: boolean;
  enablePassengerNotes: boolean;
  allowClientTips: boolean;
  tipPresets: number[];
  showReviewsBanner: boolean;
  showAppCarousel: boolean;
  showAirportDeals: boolean;
  showFleetRanges: boolean;
  showContactButtons: boolean;
  showDriverCard: boolean;
  paymentMethods: string[];
  saasPlan: SaasPlan;
  customDomain: string;
  isOnline: boolean;
  isPublished: boolean;
  heroImageKey: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VtcVehicle {
  id: string;
  storeId: string;
  ownerId: string;
  name: string;
  category: VehicleCategory;
  description: string;
  seats: number;
  luggage: number;
  multiplier: number;
  hourlyRateEur: number;
  etaMinutes: number;
  platePreview: string;
  imageKey: string;
  features: string[];
  isFeatured: boolean;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VtcOffer {
  id: string;
  storeId: string;
  ownerId: string;
  title: string;
  routeLabel: string;
  subtitle: string;
  priceEur: number;
  badgeText: string;
  vehicleId: string;
  bookingType: OfferType;
  durationHours: number;
  imageKey: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VtcAddon {
  id: string;
  storeId: string;
  ownerId: string;
  name: string;
  description: string;
  priceEur: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VtcPromo {
  id: string;
  storeId: string;
  ownerId: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minFareEur: number;
  usageCount: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VtcClient {
  id: string;
  storeId: string;
  ownerId: string;
  name: string;
  phone: string;
  email: string;
  segment: ClientSegment;
  notes: string;
  ridesCount: number;
  totalSpentEur: number;
  lastRoute: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VtcDriver {
  id: string;
  storeId: string;
  ownerId: string;
  name: string;
  phone: string;
  email: string;
  vehicleId: string;
  vehicleName: string;
  licenseNumber: string;
  appCode: string;
  status: DriverStatus;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VtcBooking {
  id: string;
  storeId: string;
  ownerId: string;
  passengerUid: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail: string;
  passengersCount: number;
  luggageCount: number;
  flightNumber: string;
  pickupAddress: string;
  dropoffAddress: string;
  vehicleId: string;
  vehicleName: string;
  assignedDriverId?: string;
  assignedDriverName?: string;
  distanceKm: number;
  durationMin: number;
  fareEur: number;
  tipEur?: number;
  discountEur: number;
  promoCode: string;
  paymentMethod: string;
  selectedAddons: string[];
  serviceType?: ServiceKind;
  bookingType: BookingType;
  scheduledAt: string;
  status: BookingStatus;
  notes: string;
  createdAtMs?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DriverPrivateInfo {
  ownerId: string;
  email: string;
  companyName: string;
  vtcCardNumber: string;
  siren: string;
  evtcNumber: string;
  vatNumber: string;
  billingEmail: string;
  headquartersAddress: string;
  iban: string;
  bic: string;
  bankAccountHolder: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClientProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  favoriteAddress: string;
  preferredPayment: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreSlugRecord {
  slug: string;
  storeId: string;
  ownerId: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RouteStop {
  id: string;
  label: string;
  shortLabel: string;
  district: string;
  x: number;
  y: number;
  lat?: number;
  lng?: number;
  isAirport?: 'orly' | 'cdg';
}

// Validation limits synced verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  SLUG_PATTERN: /^[a-z0-9-]+$/,
  PROMO_CODE_PATTERN: /^[A-Z0-9-]+$/,
  HEX_COLOR_PATTERN: /^#[0-9a-fA-F]{6}$/,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  SLUG_MIN: 3,
  SLUG_MAX: 48,
  BRAND_NAME_MIN: 2,
  BRAND_NAME_MAX: 60,
  COMPANY_NAME_MAX: 80,
  BANNER_MAX: 120,
  DATA_URL_MAX: 70000,
  MAX_CAROUSEL_SLIDES: 6,
  MAX_HIGHLIGHTS: 4,
  HIGHLIGHT_MAX: 120,
  HERO_TITLE_MAX: 80,
  TAGLINE_MAX: 120,
  PAUSE_MESSAGE_MAX: 140,
  CITY_MIN: 2,
  CITY_MAX: 60,
  DRIVER_NAME_MIN: 2,
  DRIVER_NAME_MAX: 60,
  PHONE_MAX: 32,
  EMAIL_MAX: 120,
  LANGUAGES_MAX: 80,
  POLICY_MAX: 160,
  CUSTOM_DOMAIN_MAX: 80,
  VEHICLE_NAME_MIN: 2,
  VEHICLE_NAME_MAX: 60,
  VEHICLE_DESC_MAX: 140,
  PLATE_MAX: 20,
  MAX_FEATURES: 6,
  FEATURE_MAX: 40,
  MAX_PAYMENT_METHODS: 6,
  PAYMENT_METHOD_MAX: 40,
  OFFER_TITLE_MAX: 60,
  OFFER_ROUTE_MAX: 60,
  OFFER_SUBTITLE_MAX: 120,
  OFFER_BADGE_MAX: 24,
  ADDON_NAME_MAX: 50,
  ADDON_DESC_MAX: 100,
  PROMO_CODE_MIN: 2,
  PROMO_CODE_MAX: 24,
  PASSENGER_NAME_MAX: 80,
  FLIGHT_MAX: 30,
  ADDRESS_MAX: 160,
  NOTES_MAX: 240,
  MAX_SELECTED_ADDONS: 8,
  LICENSE_MAX: 32,
  APP_CODE_MAX: 24,
};

export function normalizeSlugInput(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, VALIDATION_LIMITS.SLUG_MAX);
}

export function sanitizeSlug(input: string): string {
  const cleaned = normalizeSlugInput(input).replace(/-+$/g, '');
  return cleaned.length >= VALIDATION_LIMITS.SLUG_MIN ? cleaned : 'ma-boutique-vtc';
}

export function sanitizePromoCode(input: string): string {
  return input
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9-]+/g, '')
    .slice(0, VALIDATION_LIMITS.PROMO_CODE_MAX);
}
