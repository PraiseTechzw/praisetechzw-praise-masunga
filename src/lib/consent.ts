export const CONSENT_STORAGE_KEY = 'praisetechzw-consent-v1';
export const CONSENT_EVENT_NAME = 'praisetechzw-consent-change';
export const CONSENT_VERSION = 1;

export type ConsentMethod = 'accept_all' | 'reject_optional' | 'custom';

export interface ConsentPreferences {
  version: number;
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  updatedAt: string;
  method: ConsentMethod;
}

export function detectPrivacySignal(): { gpc: boolean; dnt: boolean } {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { gpc: false, dnt: false };
  }
  const nav = navigator as Navigator & {
    globalPrivacyControl?: boolean;
    doNotTrack?: string | null;
  };
  const win = window as Window & { doNotTrack?: string | null };
  const gpc = Boolean(nav.globalPrivacyControl);
  const dnt = nav.doNotTrack === '1' || win.doNotTrack === '1';
  return { gpc, dnt };
}

export function loadConsent(): ConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    if (
      parsed &&
      parsed.version === CONSENT_VERSION &&
      typeof parsed.analytics === 'boolean' &&
      typeof parsed.preferences === 'boolean' &&
      typeof parsed.updatedAt === 'string'
    ) {
      return {
        version: CONSENT_VERSION,
        necessary: true,
        preferences: parsed.preferences,
        analytics: parsed.analytics,
        updatedAt: parsed.updatedAt,
        method:
          parsed.method === 'accept_all' ||
          parsed.method === 'reject_optional' ||
          parsed.method === 'custom'
            ? parsed.method
            : 'custom',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function hasConsentDecision(): boolean {
  return loadConsent() !== null;
}

export function hasAnalyticsConsent(): boolean {
  const current = loadConsent();
  if (current) return current.analytics;
  return false;
}

export function saveConsent(
  prefs: { preferences: boolean; analytics: boolean },
  method: ConsentMethod
): ConsentPreferences {
  const record: ConsentPreferences = {
    version: CONSENT_VERSION,
    necessary: true,
    preferences: prefs.preferences,
    analytics: prefs.analytics,
    updatedAt: new Date().toISOString(),
    method,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Storage may be restricted inside some frames
    }
    if (!prefs.analytics) {
      try {
        window.sessionStorage.removeItem('praisetechzw-session-viewed');
      } catch {
        // Ignore
      }
    }
    window.dispatchEvent(new CustomEvent<ConsentPreferences>(CONSENT_EVENT_NAME, { detail: record }));
  }
  return record;
}

export function resetConsentAndOptionalData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    window.localStorage.removeItem('praisetechzw-project-briefs');
    window.sessionStorage.removeItem('praisetechzw-session-viewed');
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent<null>(CONSENT_EVENT_NAME, { detail: null }));
}
