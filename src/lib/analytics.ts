import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { hasAnalyticsConsent } from './consent';

export type TrafficEventType =
  | 'page_view'
  | 'project_open'
  | 'cv_open'
  | 'skill_tree_open'
  | 'brief_open'
  | 'brief_submit'
  | 'outbound_click';

export type TrafficSource =
  | 'direct'
  | 'google'
  | 'github'
  | 'linkedin'
  | 'x'
  | 'social'
  | 'referral';

export type TrafficDevice = 'desktop' | 'mobile' | 'tablet';

const SESSION_VIEW_KEY = 'praisetechzw-session-viewed';

let analyticsEnabledFlag = true;
let analyticsConsentFlag = hasAnalyticsConsent();

export function setAnalyticsEnabled(enabled: boolean): void {
  analyticsEnabledFlag = enabled;
}

export function setAnalyticsConsent(granted: boolean): void {
  analyticsConsentFlag = granted;
}

function canTrackAnalytics(): boolean {
  return analyticsEnabledFlag && analyticsConsentFlag && typeof window !== 'undefined';
}

function detectSource(): TrafficSource {
  if (typeof window === 'undefined') return 'direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = (params.get('utm_source') ?? '').toLowerCase();
    const ref = (document.referrer ?? '').toLowerCase();
    const combined = `${utm} ${ref}`;
    if (!combined.trim()) return 'direct';
    if (combined.includes('google.') || combined.includes('utm=google') || utm === 'google') {
      return 'google';
    }
    if (combined.includes('github.')) return 'github';
    if (combined.includes('linkedin.') || combined.includes('lnkd.in')) return 'linkedin';
    if (combined.includes('t.co') || combined.includes('x.com') || combined.includes('twitter.')) {
      return 'x';
    }
    if (
      combined.includes('instagram.') ||
      combined.includes('facebook.') ||
      combined.includes('whatsapp') ||
      combined.includes('tiktok.')
    ) {
      return 'social';
    }
    if (ref) {
      try {
        const refHost = new URL(ref).hostname;
        if (refHost && refHost === window.location.hostname) return 'direct';
      } catch {
        // Ignore malformed referrer
      }
      return 'referral';
    }
    return 'direct';
  } catch {
    return 'direct';
  }
}

function detectDevice(): TrafficDevice {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1100) return 'tablet';
  return 'desktop';
}

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function makeEventId(type: TrafficEventType): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${type}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '-');
}

export async function trackEvent(
  type: TrafficEventType,
  target = ''
): Promise<void> {
  if (!canTrackAnalytics()) return;
  if (window.location.hash === '#admin' && type === 'page_view') return;

  const eventId = makeEventId(type);
  const safeTarget = target.trim().slice(0, 80);

  try {
    await setDoc(doc(db, 'trafficEvents', eventId), {
      type,
      target: safeTarget,
      source: detectSource(),
      device: detectDevice(),
      dayKey: todayKey(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking: analytics never interrupt user experience
  }
}

export function trackSessionPageView(): void {
  if (!canTrackAnalytics()) return;
  if (window.location.hash === '#admin') return;
  try {
    if (window.sessionStorage.getItem(SESSION_VIEW_KEY) === '1') return;
    window.sessionStorage.setItem(SESSION_VIEW_KEY, '1');
  } catch {
    // Proceed silently if sessionStorage is restricted
  }
  void trackEvent('page_view', window.location.pathname || '/');
}
