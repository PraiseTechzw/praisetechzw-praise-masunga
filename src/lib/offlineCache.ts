export const CACHE_PREFIX = 'praisetechzw-cache-v1:';
export const OUTBOX_KEY = 'praisetechzw-offline-outbox-v1';
export const OUTBOX_EVENT = 'praisetechzw-outbox-change';

export interface CacheEnvelope<T> {
  data: T;
  savedAtMs: number;
}

export function readCache<T>(key: string): CacheEnvelope<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.savedAtMs !== 'number' || !('data' in parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    const envelope: CacheEnvelope<T> = { data, savedAtMs: Date.now() };
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearAppDataCaches(): number {
  if (typeof window === 'undefined') return 0;
  let removed = 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith(CACHE_PREFIX) || k.startsWith('praisetechzw-gh-cache:'))) {
        keys.push(k);
      }
    }
    keys.forEach((k) => {
      window.localStorage.removeItem(k);
      removed += 1;
    });
  } catch {
    // Ignore
  }
  return removed;
}

export type OfflineQueueItem =
  | {
      id: string;
      kind: 'brief';
      createdAtMs: number;
      payload: {
        briefCode: string;
        projectType: string;
        features: string[];
        timeline: string;
        budget: string;
        referenceProject?: string;
        summary: string;
        clientName: string;
        clientEmail: string;
        organization: string;
        phone: string;
        contactMethod: 'Email' | 'WhatsApp / Phone' | 'Either';
      };
    }
  | {
      id: string;
      kind: 'feedback';
      createdAtMs: number;
      payload: {
        category: 'bug' | 'idea' | 'compliment' | 'accessibility' | 'other';
        sentiment: 1 | 2 | 3 | 4 | 5;
        message: string;
        contactEmail: string;
        pageContext: string;
      };
    };

function notifyOutbox(items: OfflineQueueItem[]): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<number>(OUTBOX_EVENT, { detail: items.length }));
}

export function getOfflineQueue(): OfflineQueueItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineQueueItem[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineItem(item: Omit<OfflineQueueItem, 'id' | 'createdAtMs'>): OfflineQueueItem {
  const full = {
    ...item,
    id: `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    createdAtMs: Date.now(),
  } as OfflineQueueItem;
  const current = getOfflineQueue();
  const next = [full, ...current].slice(0, 25);
  try {
    window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  notifyOutbox(next);
  return full;
}

export function saveOfflineQueue(items: OfflineQueueItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
  } catch {
    // Ignore
  }
  notifyOutbox(items);
}

export function formatCacheAge(savedAtMs: number | null | undefined): string {
  if (!savedAtMs) return 'Not cached yet';
  const diffMs = Math.max(0, Date.now() - savedAtMs);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Cached just now';
  if (mins < 60) return `Cached ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Cached ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `Cached ${days}d ago`;
}
