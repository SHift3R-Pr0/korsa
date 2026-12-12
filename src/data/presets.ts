import {
  BackdropPreset,
  RouteStop,
  SaasPlan,
  VtcAddon,
  VtcBooking,
  VtcClient,
  VtcDriver,
  VtcOffer,
  VtcPromo,
  VtcStore,
  VtcVehicle,
} from '../types/vtc';

export const IMAGE_ASSETS: Record<string, string> = {
  hero_vtc_fleet: '/src/assets/images/hero_vtc_fleet_1796854917635.jpg',
  vehicle_berline_pro: '/src/assets/images/vehicle_berline_pro_1796854917908.jpg',
  vehicle_van_vip: '/src/assets/images/vehicle_van_vip_1796854918850.jpg',
  vehicle_green_ev: '/src/assets/images/vehicle_green_ev_1796854918457.jpg',
  driver_avatar_sample: '/src/assets/images/driver_avatar_sample_1796854918346.jpg',
};

export const IMAGE_CHOICES = [
  { key: 'hero_vtc_fleet', label: 'Flotte Prestige Nuit' },
  { key: 'vehicle_berline_pro', label: 'Berline Executive' },
  { key: 'vehicle_green_ev', label: 'Berline Électrique EV' },
  { key: 'vehicle_van_vip', label: 'Van Salon VIP' },
];

export const BACKDROP_PRESETS: {
  id: BackdropPreset;
  label: string;
  gradient: string;
  swatch: string;
}[] = [
  {
    id: 'paris_nuit',
    label: 'Paris Nuit',
    gradient:
      'radial-gradient(640px circle at 12% 10%, rgba(190, 18, 60, 0.22), transparent 68%), radial-gradient(560px circle at 88% 25%, rgba(30, 58, 138, 0.24), transparent 70%), radial-gradient(620px circle at 40% 92%, rgba(15, 23, 42, 0.45), transparent 72%)',
    swatch: '#1E1B4B',
  },
  {
    id: 'salon_berline',
    label: 'Salon Berline',
    gradient:
      'radial-gradient(640px circle at 15% 12%, rgba(217, 119, 6, 0.2), transparent 68%), radial-gradient(560px circle at 85% 28%, rgba(120, 113, 108, 0.22), transparent 70%), radial-gradient(620px circle at 35% 90%, rgba(28, 25, 23, 0.45), transparent 72%)',
    swatch: '#78350F',
  },
  {
    id: 'terminal_vip',
    label: 'Terminal VIP',
    gradient:
      'radial-gradient(640px circle at 10% 8%, rgba(5, 150, 105, 0.22), transparent 68%), radial-gradient(560px circle at 90% 30%, rgba(14, 116, 144, 0.24), transparent 70%), radial-gradient(620px circle at 32% 92%, rgba(17, 24, 39, 0.45), transparent 72%)',
    swatch: '#065F46',
  },
  {
    id: 'cote_azur',
    label: 'Côte d’Azur',
    gradient:
      'radial-gradient(640px circle at 14% 12%, rgba(37, 99, 235, 0.24), transparent 68%), radial-gradient(560px circle at 86% 24%, rgba(6, 182, 212, 0.2), transparent 70%), radial-gradient(620px circle at 36% 90%, rgba(15, 23, 42, 0.45), transparent 72%)',
    swatch: '#0284C7',
  },
  {
    id: 'none',
    label: 'Épuré',
    gradient: 'none',
    swatch: '#18181B',
  },
];

export const CAROUSEL_TEMPLATE_MAP: { id: string; label: string; src: string }[] = [
  { id: 'tpl-fleet', label: 'Flotte Nuit', src: IMAGE_ASSETS.hero_vtc_fleet },
  { id: 'tpl-berline', label: 'Berline VIP', src: IMAGE_ASSETS.vehicle_berline_pro },
  { id: 'tpl-ev', label: 'Électrique', src: IMAGE_ASSETS.vehicle_green_ev },
  { id: 'tpl-van', label: 'Van Salon', src: IMAGE_ASSETS.vehicle_van_vip },
];

export const PAYMENT_METHOD_CHOICES = [
  'Apple Pay',
  'Carte CB',
  'CB à bord (TPE)',
  'Espèces',
  'Facture',
  'Virement instantané',
];

export const ACCENT_SWATCHES = [
  { name: 'Rouge Corsa', hex: '#BE123C' },
  { name: 'Noir Obsidienne', hex: '#111315' },
  { name: 'Rubis Vif', hex: '#DC2626' },
  { name: 'Corail', hex: '#F43F5E' },
  { name: 'Ambre Solaire', hex: '#D97706' },
  { name: 'Or Champagne', hex: '#CA8A04' },
  { name: 'Émeraude', hex: '#059669' },
  { name: 'Menthe', hex: '#10B981' },
  { name: 'Lagon', hex: '#0891B2' },
  { name: 'Bleu Nuit', hex: '#2563EB' },
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Violet Royal', hex: '#7C3AED' },
  { name: 'Fuchsia', hex: '#C026D3' },
  { name: 'Bronze', hex: '#92400E' },
  { name: 'Ardoise', hex: '#475569' },
  { name: 'Carbone', hex: '#27272A' },
];

export interface SaasPlanSpec {
  id: SaasPlan;
  name: string;
  audience: string;
  priceMonthlyEur: number;
  commissionPct: number;
  vehicleLimit: string;
  maxVehicles: number | null;
  driverLimit: string;
  appArchitectureLabel: string;
  offerLimit: string;
  customDomainIncluded: boolean;
  highlights: string[];
}

export const SAAS_PLANS: SaasPlanSpec[] = [
  {
    id: 'starter',
    name: 'Starter Solo (1 Véhicule)',
    audience: 'Chauffeur indépendant · App intégrée',
    priceMonthlyEur: 0,
    commissionPct: 0,
    vehicleLimit: '1 véhicule actif',
    maxVehicles: 1,
    driverLimit: '1 chauffeur (App intégrée)',
    appArchitectureLabel: '2 Apps : SaaS + Cockpit Chauffeur intégré ↔ App Client',
    offerLimit: '2 forfaits vitrine',
    customDomainIncluded: false,
    highlights: [
      'App Chauffeur & gestion de courses intégrées au SaaS',
      'Aperçu interactif App Client inclus (0 % commission)',
      'Lien vitrine korsa.app/c/votre-slug + QR appui-tête',
      'Navigation GPS Waze, Maps & Plans en 1 tap',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Indépendant',
    audience: 'Chauffeur établi multi-véhicules',
    priceMonthlyEur: 29,
    commissionPct: 0,
    vehicleLimit: 'Jusqu’à 5 véhicules',
    maxVehicles: 5,
    driverLimit: '1 titulaire (App intégrée)',
    appArchitectureLabel: '2 Apps : SaaS + Cockpit Chauffeur intégré ↔ App Client',
    offerLimit: 'Forfaits & options illimités',
    customDomainIncluded: true,
    highlights: [
      'App Chauffeur directement intégrée au cockpit SaaS',
      'Domaine personnalisé inclus (.fr / .com)',
      'Codes promo, mise à disposition & CRM clients',
      'Factures VTC TVA 10 % / 20 % & Export CSV',
    ],
  },
  {
    id: 'fleet',
    name: 'Flotte Multi-Chauffeurs',
    audience: 'Sociétés VTC & coopératives',
    priceMonthlyEur: 79,
    commissionPct: 0,
    vehicleLimit: 'Flotte illimitée',
    maxVehicles: null,
    driverLimit: 'Chauffeurs illimités (1 app / chauffeur)',
    appArchitectureLabel: '3 Apps : Super-Admin ↔ Apps Chauffeurs générées ↔ App Client',
    offerLimit: 'Forfaits, zones & options illimités',
    customDomainIncluded: true,
    highlights: [
      'Génération d’une App Chauffeur dédiée par chauffeur',
      'Visuels d’exemple interactifs par chauffeur dans le SaaS',
      'Dispatch centralisé avec assignation chauffeur & véhicule',
      'Majorations nuit/week-end & facturation entreprise',
    ],
  },
];

export const PARIS_STOPS: RouteStop[] = [
  { id: 'opera', label: 'Place de l’Opéra, Paris 9e', shortLabel: 'Opéra Garnier', district: 'Paris 9e', x: 51, y: 40, lat: 48.8707, lng: 2.3320 },
  { id: 'champs', label: 'Avenue des Champs-Élysées, Paris 8e', shortLabel: 'Champs-Élysées', district: 'Paris 8e', x: 34, y: 43, lat: 48.8719, lng: 2.3075 },
  { id: 'gare-nord', label: 'Gare du Nord · Eurostar, Paris 10e', shortLabel: 'Gare du Nord', district: 'Paris 10e', x: 60, y: 27, lat: 48.8809, lng: 2.3553 },
  { id: 'defense', label: 'Parvis de La Défense, Puteaux', shortLabel: 'La Défense', district: 'Hauts-de-Seine', x: 16, y: 31, lat: 48.8918, lng: 2.2385 },
  { id: 'eiffel', label: 'Champ de Mars · Tour Eiffel, Paris 7e', shortLabel: 'Tour Eiffel', district: 'Paris 7e', x: 30, y: 60, lat: 48.8584, lng: 2.2945 },
  { id: 'station-f', label: 'Station F · Parvis Alan Turing, Paris 13e', shortLabel: 'Station F', district: 'Paris 13e', x: 67, y: 74, lat: 48.8342, lng: 2.3709 },
  { id: 'cdg', label: 'Aéroport Paris-Charles de Gaulle (T2E)', shortLabel: 'Aéroport CDG', district: 'Roissy', x: 85, y: 15, lat: 49.0097, lng: 2.5479, isAirport: 'cdg' },
  { id: 'orly', label: 'Aéroport Paris-Orly (Orly 4)', shortLabel: 'Aéroport Orly', district: 'Orly', x: 56, y: 89, lat: 48.7262, lng: 2.3652, isAirport: 'orly' },
];

export function resolveRouteStop(
  address: string,
  fallbackCity = 'Paris',
  role: 'pickup' | 'dropoff' = 'pickup'
): RouteStop {
  const clean = address.trim();
  const lower = clean.toLowerCase();

  const direct = PARIS_STOPS.find(
    (s) =>
      lower.includes(s.shortLabel.toLowerCase()) ||
      lower.includes(s.label.toLowerCase()) ||
      (s.id === 'cdg' && (lower.includes('cdg') || lower.includes('roissy') || lower.includes('charles de gaulle'))) ||
      (s.id === 'orly' && lower.includes('orly')) ||
      (s.id === 'defense' && lower.includes('defense')) ||
      (s.id === 'opera' && lower.includes('opera')) ||
      (s.id === 'gare-nord' && lower.includes('gare du nord'))
  );
  if (direct) return direct;

  // Common extra Parisian hubs for instant offline/zero-latency resolution
  if (lower.includes('gare de lyon')) {
    return { id: 'gare-lyon', label: clean, shortLabel: 'Gare de Lyon', district: 'Paris 12e', x: 66, y: 62, lat: 48.8443, lng: 2.3744 };
  }
  if (lower.includes('montparnasse')) {
    return { id: 'montparnasse', label: clean, shortLabel: 'Montparnasse', district: 'Paris 15e', x: 40, y: 70, lat: 48.8414, lng: 2.3208 };
  }
  if (lower.includes('bastille')) {
    return { id: 'bastille', label: clean, shortLabel: 'Bastille', district: 'Paris 11e', x: 64, y: 55, lat: 48.8531, lng: 2.3691 };
  }
  if (lower.includes('louvre') || lower.includes('rivoli')) {
    return { id: 'louvre', label: clean, shortLabel: 'Louvre · Rivoli', district: 'Paris 1er', x: 50, y: 48, lat: 48.8606, lng: 2.3376 };
  }
  if (lower.includes('marais') || lower.includes('république') || lower.includes('republique')) {
    return { id: 'republique', label: clean, shortLabel: 'République', district: 'Paris 11e', x: 62, y: 44, lat: 48.8675, lng: 2.3638 };
  }

  // Deterministic Paris coordinates from string hash so custom typing moves pins smoothly
  let hash = 0;
  for (let i = 0; i < lower.length; i += 1) {
    hash = (hash * 31 + lower.charCodeAt(i)) % 9973;
  }
  const latOffset = ((hash % 60) - 30) * 0.0011 + (role === 'pickup' ? 0.008 : -0.012);
  const lngOffset = (((Math.floor(hash / 60)) % 80) - 40) * 0.0014 + (role === 'pickup' ? -0.014 : 0.018);

  return {
    id: `custom-${role}-${hash}`,
    label: clean || (role === 'pickup' ? 'Point de départ' : 'Destination'),
    shortLabel: clean.split(',')[0]?.trim() || (role === 'pickup' ? 'Départ' : 'Arrivée'),
    district: fallbackCity,
    x: role === 'pickup' ? 36 : 72,
    y: role === 'pickup' ? 44 : 28,
    lat: Number((48.858 + latOffset).toFixed(5)),
    lng: Number((2.342 + lngOffset).toFixed(5)),
  };
}

export const DEFAULT_STORE: VtcStore = {
  id: 'demo-store',
  ownerId: 'demo-owner',
  slug: 'maison-valmont',
  brandName: 'Maison Valmont',
  companyName: 'Maison Valmont Mobilité SAS',
  brandEmblem: 'crown',
  brandLogoDataUrl: '',
  announcementBanner: 'Transferts CDG & Orly garantis · 0 % commission intermédiaire',
  heroTitle: 'Bonjour, réservez votre chauffeur privé',
  tagline: 'Chauffeur privé Paris, gares & aéroports — 0 % commission',
  pauseMessage: 'Actuellement en course — réservez votre prochain créneau ci-dessous.',
  city: 'Paris & Île-de-France',
  driverDisplayName: 'Lucas Valmont',
  phone: '+33 6 42 89 10 24',
  whatsapp: '+33 6 42 89 10 24',
  contactEmail: 'bonjour@maisonvalmont.fr',
  languages: 'Français · Anglais',
  operatingMode: 'solo',
  appLocale: 'fr',
  visualStyle: 'glass',
  appearanceMode: 'dark',
  backdropPreset: 'paris_nuit',
  landingLayout: 'chauffeur_showcase',
  coverMode: 'fleet',
  customCoverDataUrl: '',
  carouselSlides: [
    IMAGE_ASSETS.hero_vtc_fleet,
    IMAGE_ASSETS.vehicle_berline_pro,
    IMAGE_ASSETS.vehicle_van_vip,
  ],
  highlights: [
    'Prise en charge ponctuelle · suivi vol temps réel',
    'Berline silencieuse Wi-Fi 5G & rafraîchissements',
    'Coursier express documents & plis sécurisés',
    'Facture TVA détaillée immédiate',
  ],
  accentColor: '#BE123C',
  glassTheme: 'obsidian',
  baseFare: 8,
  pricePerKm: 2.1,
  pricePerMin: 0.45,
  minFare: 18,
  airportFixedOrly: 58,
  airportFixedCdg: 75,
  hourlyRateEur: 68,
  minHourlyHours: 2,
  nightSurchargePct: 15,
  weekendSurchargePct: 10,
  vatRatePct: 10,
  freeWaitMinutes: 15,
  airportWaitMinutes: 60,
  cancellationPolicy: 'Annulation gratuite jusqu’à 2h avant la prise en charge.',
  serviceVtcPassengers: true,
  serviceCourierExpress: true,
  serviceCourierCollect: true,
  allowImmediate: true,
  allowScheduled: true,
  allowHourly: true,
  allowClientCancel: true,
  showDriverCallOnTracking: true,
  requirePassengerPhone: true,
  enablePassengerNotes: true,
  allowClientTips: true,
  tipPresets: [2, 5, 10],
  showReviewsBanner: true,
  showAppCarousel: true,
  showAirportDeals: true,
  showFleetRanges: true,
  showContactButtons: true,
  showDriverCard: true,
  paymentMethods: ['Apple Pay', 'Carte CB', 'CB à bord (TPE)', 'Facture'],
  saasPlan: 'pro',
  customDomain: 'reserver.maisonvalmont.fr',
  isOnline: true,
  isPublished: true,
  heroImageKey: 'hero_vtc_fleet',
};

export const DEFAULT_VEHICLES: VtcVehicle[] = [
  {
    id: 'veh-berline',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Berline Executive',
    category: 'Berline',
    description: 'Berline hybride silencieuse avec vitres teintées et charge rapide.',
    seats: 3,
    luggage: 3,
    multiplier: 1.0,
    hourlyRateEur: 68,
    etaMinutes: 4,
    platePreview: 'GK-482-PR',
    imageKey: 'vehicle_berline_pro',
    features: ['Wi-Fi 5G', 'Eau Evian', 'Chargeur USB-C', 'Cuir Nappa'],
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'veh-green',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Green EV Silence',
    category: 'Green EV',
    description: '100 % électrique zéro émission, toit panoramique et conduite fluide.',
    seats: 3,
    luggage: 2,
    multiplier: 0.92,
    hourlyRateEur: 62,
    etaMinutes: 6,
    platePreview: 'EV-910-FR',
    imageKey: 'vehicle_green_ev',
    features: ['100 % Électrique', 'Toit panoramique', 'Mode Silence'],
    isFeatured: false,
    isActive: true,
  },
  {
    id: 'veh-van',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Van Salon VIP',
    category: 'Van VIP',
    description: 'Salon cuir 7 places face-à-face idéal groupes, familles & roadshows.',
    seats: 7,
    luggage: 7,
    multiplier: 1.48,
    hourlyRateEur: 95,
    etaMinutes: 9,
    platePreview: 'VN-705-PR',
    imageKey: 'vehicle_van_vip',
    features: ['Salon face-à-face', '7 passagers', 'Accueil pancarte'],
    isFeatured: true,
    isActive: true,
  },
];

export const DEFAULT_OFFERS: VtcOffer[] = [
  {
    id: 'off-cdg',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    title: 'Forfait Aéroport CDG',
    routeLabel: 'PARIS ↔ ROISSY CDG',
    subtitle: 'Accueil terminal · 60 min d’attente vol incluse · Berline Executive',
    priceEur: 75,
    badgeText: 'Tarif fixe',
    vehicleId: 'veh-berline',
    bookingType: 'airport',
    durationHours: 0,
    imageKey: 'vehicle_berline_pro',
    isActive: true,
  },
  {
    id: 'off-orly',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    title: 'Forfait Aéroport Orly',
    routeLabel: 'PARIS ↔ ORLY',
    subtitle: 'Prise en charge 24/7 · Bagages inclus · 0 % commission',
    priceEur: 58,
    badgeText: 'Direct',
    vehicleId: 'veh-green',
    bookingType: 'airport',
    durationHours: 0,
    imageKey: 'vehicle_green_ev',
    isActive: true,
  },
  {
    id: 'off-shopping',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    title: 'Mise à disposition 3h',
    routeLabel: 'PARIS · SUR MESURE',
    subtitle: 'Chauffeur dédié rendez-vous d’affaires ou shopping Triangle d’Or',
    priceEur: 195,
    badgeText: 'Business',
    vehicleId: 'veh-berline',
    bookingType: 'hourly',
    durationHours: 3,
    imageKey: 'hero_vtc_fleet',
    isActive: true,
  },
];

export const DEFAULT_ADDONS: VtcAddon[] = [
  {
    id: 'add-sign',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Accueil pancarte nominative',
    description: 'Attente en zone arrivée aéroport ou quai de gare',
    priceEur: 12,
    isActive: true,
  },
  {
    id: 'add-baby',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Siège bébé / rehausseur',
    description: 'Siège Isofix homologué installé avant le départ',
    priceEur: 10,
    isActive: true,
  },
  {
    id: 'add-pet',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Animal de compagnie',
    description: 'Housse de protection dédiée à bord',
    priceEur: 15,
    isActive: true,
  },
];

export const DEFAULT_PROMOS: VtcPromo[] = [
  {
    id: 'prm-bienvenue',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    code: 'DIRECT10',
    discountType: 'percent',
    discountValue: 10,
    minFareEur: 30,
    usageCount: 14,
    isActive: true,
  },
  {
    id: 'prm-vip',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    code: 'VIP15',
    discountType: 'fixed',
    discountValue: 15,
    minFareEur: 70,
    usageCount: 6,
    isActive: true,
  },
];

export const DEFAULT_CLIENTS: VtcClient[] = [
  {
    id: 'cli-1',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Camille Laurent',
    phone: '+33 6 18 45 90 12',
    email: 'camille.laurent@atelier-paris.fr',
    segment: 'vip',
    notes: 'Préfère accueil pancarte T2E et bouteille d’eau plate.',
    ridesCount: 14,
    totalSpentEur: 1180,
    lastRoute: 'Opéra ↔ Aéroport CDG',
  },
  {
    id: 'cli-2',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Équipe Studio Lutetia',
    phone: '+33 1 42 55 80 00',
    email: 'direction@studiolutetia.com',
    segment: 'entreprise',
    notes: 'Facturation fin de mois 30 jours · Van Salon VIP privilégié.',
    ridesCount: 22,
    totalSpentEur: 2450,
    lastRoute: 'Champs-Élysées ↔ Orly 4',
  },
  {
    id: 'cli-3',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Thomas Mercier',
    phone: '+33 6 77 12 34 56',
    email: 't.mercier@finances-ld.fr',
    segment: 'regulier',
    notes: 'Navettes hebdomadaires La Défense ↔ Gare du Nord.',
    ridesCount: 9,
    totalSpentEur: 410,
    lastRoute: 'La Défense ↔ Gare du Nord',
  },
];

export const DEFAULT_DRIVERS: VtcDriver[] = [
  {
    id: 'drv-1',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Lucas Valmont',
    phone: '+33 6 42 89 10 24',
    email: 'lucas@maisonvalmont.fr',
    vehicleId: 'veh-berline',
    vehicleName: 'Berline Executive',
    licenseNumber: 'VTC-75-2026-08491',
    appCode: 'KORSA-LV01',
    status: 'available',
    isActive: true,
  },
  {
    id: 'drv-2',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    name: 'Nabil Benali',
    phone: '+33 6 58 31 44 19',
    email: 'nabil@maisonvalmont.fr',
    vehicleId: 'veh-van',
    vehicleName: 'Van Salon VIP',
    licenseNumber: 'VTC-92-2026-04120',
    appCode: 'KORSA-NB02',
    status: 'on_ride',
    isActive: true,
  },
];

export const DEFAULT_BOOKINGS: VtcBooking[] = [
  {
    id: 'bk-101',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    passengerUid: 'client-1',
    passengerName: 'Camille Laurent',
    passengerPhone: '+33 6 18 45 90 12',
    passengerEmail: 'camille.laurent@atelier-paris.fr',
    passengersCount: 2,
    luggageCount: 2,
    flightNumber: 'AF1180',
    pickupAddress: 'Place de l’Opéra, Paris 9e',
    dropoffAddress: 'Aéroport Paris-Charles de Gaulle (T2E)',
    vehicleId: 'veh-berline',
    vehicleName: 'Berline Executive',
    distanceKm: 28.4,
    durationMin: 38,
    fareEur: 92,
    tipEur: 5,
    discountEur: 0,
    promoCode: '',
    paymentMethod: 'CB à bord (TPE)',
    selectedAddons: ['Accueil pancarte nominative (+12 €)'],
    serviceType: 'vtc_passenger',
    bookingType: 'airport',
    scheduledAt: "Aujourd'hui · 16:30",
    status: 'pending',
    notes: 'Vol AF1180 — pancarte demandée',
    createdAtMs: Date.now() - 1000 * 60 * 14,
  },
  {
    id: 'bk-102',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    passengerUid: 'client-2',
    passengerName: 'Thomas Mercier',
    passengerPhone: '+33 6 77 12 34 56',
    passengerEmail: 't.mercier@finances-ld.fr',
    passengersCount: 1,
    luggageCount: 1,
    flightNumber: '',
    pickupAddress: 'Parvis de La Défense, Puteaux',
    dropoffAddress: 'Gare du Nord · Eurostar, Paris 10e',
    vehicleId: 'veh-green',
    vehicleName: 'Green EV Silence',
    assignedDriverId: 'drv-1',
    assignedDriverName: 'Lucas Valmont',
    distanceKm: 13.6,
    durationMin: 27,
    fareEur: 44.8,
    tipEur: 0,
    discountEur: 0,
    promoCode: '',
    paymentMethod: 'Apple Pay',
    selectedAddons: [],
    serviceType: 'vtc_passenger',
    bookingType: 'immediate',
    scheduledAt: 'Départ immédiat',
    status: 'en_route',
    notes: 'Sortie Tour Cœur Défense',
    createdAtMs: Date.now() - 1000 * 60 * 48,
  },
  {
    id: 'bk-103',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    passengerUid: 'client-3',
    passengerName: 'Cabinet Notarial Vendôme',
    passengerPhone: '+33 1 42 55 80 00',
    passengerEmail: 'accueil@notaires-vendome.fr',
    passengersCount: 0,
    luggageCount: 1,
    flightNumber: '',
    pickupAddress: 'Place Vendôme, Paris 1er',
    dropoffAddress: 'Parvis de La Défense, Puteaux',
    vehicleId: 'veh-berline',
    vehicleName: 'Berline Executive',
    assignedDriverId: 'drv-2',
    assignedDriverName: 'Nabil Benali',
    distanceKm: 9.4,
    durationMin: 24,
    fareEur: 36,
    tipEur: 2,
    discountEur: 0,
    promoCode: '',
    paymentMethod: 'Facture',
    selectedAddons: [],
    serviceType: 'courier_express',
    bookingType: 'scheduled',
    scheduledAt: 'Demain · 09:00',
    status: 'accepted',
    notes: 'Pli scellé à remettre en main propre au secrétariat',
    createdAtMs: Date.now() - 1000 * 60 * 180,
  },
  {
    id: 'bk-104',
    storeId: 'demo-store',
    ownerId: 'demo-owner',
    passengerUid: 'client-4',
    passengerName: 'Sophie Delacroix',
    passengerPhone: '+33 6 51 09 22 88',
    passengerEmail: 'sophie.delacroix@nova.io',
    passengersCount: 1,
    luggageCount: 0,
    flightNumber: '',
    pickupAddress: 'Station F · Parvis Alan Turing, Paris 13e',
    dropoffAddress: 'Champ de Mars · Tour Eiffel, Paris 7e',
    vehicleId: 'veh-berline',
    vehicleName: 'Berline Executive',
    assignedDriverId: 'drv-1',
    assignedDriverName: 'Lucas Valmont',
    distanceKm: 7.8,
    durationMin: 21,
    fareEur: 30.42,
    tipEur: 0,
    discountEur: 3.38,
    promoCode: 'DIRECT10',
    paymentMethod: 'CB à bord (TPE)',
    selectedAddons: [],
    serviceType: 'vtc_passenger',
    bookingType: 'immediate',
    scheduledAt: 'Terminée · 11:20',
    status: 'completed',
    notes: 'Facture PDF envoyée',
    createdAtMs: Date.now() - 1000 * 60 * 320,
  },
];

export function estimateRouteMetrics(
  pickup: RouteStop | string,
  dropoff: RouteStop | string
): {
  distanceKm: number;
  durationMin: number;
  airportCode: 'orly' | 'cdg' | null;
} {
  const pStop = typeof pickup === 'string' ? resolveRouteStop(pickup, 'Paris', 'pickup') : pickup;
  const dStop = typeof dropoff === 'string' ? resolveRouteStop(dropoff, 'Paris', 'dropoff') : dropoff;

  const airportCode: 'orly' | 'cdg' | null = pStop.isAirport || dStop.isAirport || null;

  if (pStop.id === dStop.id) {
    return { distanceKm: 3.2, durationMin: 12, airportCode: null };
  }

  if (
    typeof pStop.lat === 'number' &&
    typeof pStop.lng === 'number' &&
    typeof dStop.lat === 'number' &&
    typeof dStop.lng === 'number'
  ) {
    // Haversine earth distance * urban road winding factor (~1.32)
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(dStop.lat - pStop.lat);
    const dLng = toRad(dStop.lng - pStop.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(pStop.lat)) *
        Math.cos(toRad(dStop.lat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const roadKm = Number(Math.max(1.8, straightKm * 1.32).toFixed(1));
    const durationMin = Math.max(7, Math.round(roadKm * 1.55 + 5));
    return { distanceKm: roadKm, durationMin, airportCode };
  }

  const dx = pStop.x - dStop.x;
  const dy = pStop.y - dStop.y;
  const gridDist = Math.sqrt(dx * dx + dy * dy);
  const distanceKm = Number(Math.max(2.4, gridDist * 0.42).toFixed(1));
  const durationMin = Math.max(9, Math.round(distanceKm * 1.45 + 6));
  return { distanceKm, durationMin, airportCode };
}

export function computeVehicleFare(
  store: VtcStore,
  vehicle: VtcVehicle,
  distanceKm: number,
  durationMin: number,
  airportCode: 'orly' | 'cdg' | null,
  options?: {
    isHourly?: boolean;
    hours?: number;
    surchargeMode?: 'none' | 'night' | 'weekend';
  }
): number {
  let base = 0;

  if (options?.isHourly) {
    const hrs = Math.max(store.minHourlyHours || 1, options.hours || store.minHourlyHours || 2);
    const rate = vehicle.hourlyRateEur > 0 ? vehicle.hourlyRateEur : store.hourlyRateEur * vehicle.multiplier;
    base = rate * hrs;
  } else if (airportCode === 'cdg') {
    base = store.airportFixedCdg * vehicle.multiplier;
  } else if (airportCode === 'orly') {
    base = store.airportFixedOrly * vehicle.multiplier;
  } else {
    const raw =
      (store.baseFare + distanceKm * store.pricePerKm + durationMin * store.pricePerMin) *
      vehicle.multiplier;
    base = Math.max(store.minFare, raw);
  }

  if (options?.surchargeMode === 'night' && store.nightSurchargePct > 0) {
    base *= 1 + store.nightSurchargePct / 100;
  } else if (options?.surchargeMode === 'weekend' && store.weekendSurchargePct > 0) {
    base *= 1 + store.weekendSurchargePct / 100;
  }

  return Number(base.toFixed(2));
}
