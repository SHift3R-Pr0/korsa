import {
  AppTab,
  DriverPrivateInfo,
  VtcAddon,
  VtcBooking,
  VtcClient,
  VtcDriver,
  VtcOffer,
  VtcPromo,
  VtcStore,
  VtcVehicle,
  sanitizeSlug,
} from '../types/vtc';

export interface PersistedWorkspaceState {
  store: VtcStore;
  vehicles: VtcVehicle[];
  offers: VtcOffer[];
  addons: VtcAddon[];
  promos: VtcPromo[];
  clients: VtcClient[];
  drivers: VtcDriver[];
  bookings: VtcBooking[];
  privateInfo: DriverPrivateInfo;
  activeTab: AppTab;
  updatedAtMs: number;
}

const WORKSPACE_PREFIX = 'korsa:workspace_v1:';
const SLUG_INDEX_KEY = 'korsa:local_slug_index_v1';
const LAST_SESSION_KEY = 'korsa:last_session_key_v1';

export function getSessionKey(uid?: string | null): string {
  return uid && uid.trim().length > 0 ? uid.trim() : 'guest';
}

function getStorageKey(sessionKey: string): string {
  return `${WORKSPACE_PREFIX}${sessionKey}`;
}

export function getLastSessionKey(): string {
  if (typeof window === 'undefined') return 'guest';
  try {
    return window.localStorage.getItem(LAST_SESSION_KEY) || 'guest';
  } catch {
    return 'guest';
  }
}

export function setLastSessionKey(sessionKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_SESSION_KEY, sessionKey);
  } catch {
    // Ignore storage quota or private-mode restriction
  }
}

function readSlugIndex(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SLUG_INDEX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

function writeSlugIndex(slug: string, sessionKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = sanitizeSlug(slug);
    const index = readSlugIndex();
    // Remove stale keys pointing to this same sessionKey
    for (const key of Object.keys(index)) {
      if (index[key] === sessionKey && key !== clean) {
        delete index[key];
      }
    }
    index[clean] = sessionKey;
    window.localStorage.setItem(SLUG_INDEX_KEY, JSON.stringify(index));
  } catch {
    // Ignore storage failure
  }
}

export function loadWorkspaceSession(
  sessionKey: string
): PersistedWorkspaceState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(sessionKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceState>;
    if (!parsed || !parsed.store || !Array.isArray(parsed.vehicles)) {
      return null;
    }
    return {
      store: parsed.store,
      vehicles: parsed.vehicles,
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      addons: Array.isArray(parsed.addons) ? parsed.addons : [],
      promos: Array.isArray(parsed.promos) ? parsed.promos : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      drivers: Array.isArray(parsed.drivers) ? parsed.drivers : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      privateInfo: parsed.privateInfo || ({} as DriverPrivateInfo),
      activeTab: parsed.activeTab || 'atelier',
      updatedAtMs: Number(parsed.updatedAtMs || Date.now()),
    };
  } catch {
    return null;
  }
}

export function saveWorkspaceSession(
  sessionKey: string,
  state: Omit<PersistedWorkspaceState, 'updatedAtMs'>
): void {
  if (typeof window === 'undefined') return;
  const payload: PersistedWorkspaceState = {
    ...state,
    updatedAtMs: Date.now(),
  };
  try {
    window.localStorage.setItem(getStorageKey(sessionKey), JSON.stringify(payload));
    writeSlugIndex(state.store.slug, sessionKey);
    setLastSessionKey(sessionKey);
  } catch {
    // Fallback: trim heavy custom base64 assets only if localStorage quota is full
    try {
      const compact: PersistedWorkspaceState = {
        ...payload,
        store: {
          ...payload.store,
          customCoverDataUrl: '',
          carouselSlides: payload.store.carouselSlides.filter(
            (s) => !s.startsWith('data:')
          ),
        },
      };
      window.localStorage.setItem(getStorageKey(sessionKey), JSON.stringify(compact));
      writeSlugIndex(state.store.slug, sessionKey);
    } catch {
      // Ignore if localStorage is completely unavailable
    }
  }
}

export function clearWorkspaceSession(sessionKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getStorageKey(sessionKey));
  } catch {
    // Ignore
  }
}

export function findLocalWorkspaceBySlug(slug: string): {
  sessionKey: string;
  workspace: PersistedWorkspaceState;
} | null {
  if (typeof window === 'undefined') return null;
  const clean = sanitizeSlug(slug);
  const index = readSlugIndex();
  const indexedKey = index[clean];
  if (indexedKey) {
    const ws = loadWorkspaceSession(indexedKey);
    if (ws && sanitizeSlug(ws.store.slug) === clean) {
      return { sessionKey: indexedKey, workspace: ws };
    }
  }

  // Fallback scan of korsa:workspace_v1:* entries
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(WORKSPACE_PREFIX)) continue;
      const sKey = k.slice(WORKSPACE_PREFIX.length);
      const ws = loadWorkspaceSession(sKey);
      if (ws && sanitizeSlug(ws.store.slug) === clean) {
        return { sessionKey: sKey, workspace: ws };
      }
    }
  } catch {
    // Ignore
  }
  return null;
}

export function hasCustomizedWorkspace(
  currentStore: VtcStore,
  defaultStore: VtcStore
): boolean {
  return (
    currentStore.brandName !== defaultStore.brandName ||
    currentStore.slug !== defaultStore.slug ||
    currentStore.accentColor !== defaultStore.accentColor ||
    currentStore.city !== defaultStore.city ||
    currentStore.driverDisplayName !== defaultStore.driverDisplayName ||
    currentStore.baseFare !== defaultStore.baseFare ||
    currentStore.pricePerKm !== defaultStore.pricePerKm ||
    currentStore.appearanceMode !== defaultStore.appearanceMode ||
    currentStore.visualStyle !== defaultStore.visualStyle ||
    currentStore.saasPlan !== defaultStore.saasPlan
  );
}
