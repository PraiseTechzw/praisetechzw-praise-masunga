import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { hasAnalyticsConsent } from './consent';

export type TrafficEventType =
  | 'page_view'
  | 'project_open'
  | 'cv_open'
  | 'cv_download'
  | 'skill_tree_open'
  | 'note_open'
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
export type CountrySource = 'geo' | 'timezone' | 'locale' | 'unknown';

const SESSION_VIEW_KEY = 'praisetechzw-session-viewed';
const SESSION_GEO_KEY = 'praisetechzw-geo-country-v1';
const RETURNING_KEY = 'praisetechzw-visited-v1';

let analyticsEnabledFlag = true;
let analyticsConsentFlag = hasAnalyticsConsent();

export function setAnalyticsEnabled(enabled: boolean): void {
  analyticsEnabledFlag = enabled;
}

export function setAnalyticsConsent(granted: boolean): void {
  analyticsConsentFlag = granted;
}

export function isAnalyticsActive(): boolean {
  return analyticsEnabledFlag && analyticsConsentFlag;
}

function canTrackAnalytics(): boolean {
  return analyticsEnabledFlag && analyticsConsentFlag && typeof window !== 'undefined';
}

// Common timezone -> ISO 3166-1 alpha-2 country mapping (instant offline fallback)
const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Africa/Harare': 'ZW',
  'Africa/Johannesburg': 'ZA',
  'Africa/Gaborone': 'BW',
  'Africa/Lusaka': 'ZM',
  'Africa/Maputo': 'MZ',
  'Africa/Blantyre': 'MW',
  'Africa/Nairobi': 'KE',
  'Africa/Lagos': 'NG',
  'Africa/Accra': 'GH',
  'Africa/Cairo': 'EG',
  'Africa/Dar_es_Salaam': 'TZ',
  'Africa/Kampala': 'UG',
  'Africa/Kigali': 'RW',
  'Africa/Windhoek': 'NA',
  'Africa/Addis_Ababa': 'ET',
  'Africa/Casablanca': 'MA',
  'Africa/Algiers': 'DZ',
  'Africa/Tunis': 'TN',
  'Africa/Luanda': 'AO',
  'Africa/Kinshasa': 'CD',
  'Africa/Lubumbashi': 'CD',
  'Africa/Maseru': 'LS',
  'Africa/Mbabane': 'SZ',
  'Europe/London': 'GB',
  'Europe/Dublin': 'IE',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Lisbon': 'PT',
  'Europe/Zurich': 'CH',
  'Europe/Vienna': 'AT',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Helsinki': 'FI',
  'Europe/Warsaw': 'PL',
  'Europe/Prague': 'CZ',
  'Europe/Athens': 'GR',
  'Europe/Istanbul': 'TR',
  'Europe/Kyiv': 'UA',
  'Europe/Moscow': 'RU',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Anchorage': 'US',
  'Pacific/Honolulu': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Montreal': 'CA',
  'America/Mexico_City': 'MX',
  'America/Sao_Paulo': 'BR',
  'America/Argentina/Buenos_Aires': 'AR',
  'America/Bogota': 'CO',
  'America/Santiago': 'CL',
  'America/Lima': 'PE',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Qatar': 'QA',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Karachi': 'PK',
  'Asia/Dhaka': 'BD',
  'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Bangkok': 'TH',
  'Asia/Jakarta': 'ID',
  'Asia/Manila': 'PH',
  'Asia/Hong_Kong': 'HK',
  'Asia/Shanghai': 'CN',
  'Asia/Taipei': 'TW',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Jerusalem': 'IL',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Pacific/Auckland': 'NZ',
};

const VALID_ISO2 = /^[A-Z]{2}$/;

function isValidIso2(code: string): boolean {
  return VALID_ISO2.test(code) && code !== 'ZZ';
}

export function countryCodeToName(code?: string): string {
  const upper = (code ?? '').trim().toUpperCase();
  if (!isValidIso2(upper)) return 'Unknown';
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'region' });
    return dn.of(upper) || upper;
  } catch {
    return upper;
  }
}

export function countryCodeToFlag(code?: string): string {
  const upper = (code ?? '').trim().toUpperCase();
  if (!isValidIso2(upper)) return '🌍';
  const offset = 0x1f1e6 - 65;
  return String.fromCodePoint(upper.charCodeAt(0) + offset, upper.charCodeAt(1) + offset);
}

function getTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

function getLanguage(): string {
  try {
    return (navigator.language || '').slice(0, 20);
  } catch {
    return '';
  }
}

function getLocaleCountry(): string {
  try {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const lang of langs) {
      const match = (lang ?? '').match(/[-_]([A-Za-z]{2})\b/);
      if (match) {
        const iso = match[1].toUpperCase();
        if (isValidIso2(iso)) return iso;
      }
    }
  } catch {
    // Ignore
  }
  return '';
}

let inFlightCountryPromise: Promise<{ country: string; countrySource: CountrySource }> | null =
  null;

async function resolveCountry(): Promise<{ country: string; countrySource: CountrySource }> {
  // 1) Session cache first
  try {
    const cached = window.sessionStorage.getItem(SESSION_GEO_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as { country?: string; countrySource?: CountrySource };
      if (parsed.country && isValidIso2(parsed.country)) {
        return {
          country: parsed.country,
          countrySource: parsed.countrySource ?? 'geo',
        };
      }
    }
  } catch {
    // Ignore storage issues
  }

  // 2) Fast HTTPS country-only lookup (raw IP is discarded immediately in memory)
  if (typeof fetch !== 'undefined' && navigator.onLine !== false) {
    if (!inFlightCountryPromise) {
      inFlightCountryPromise = (async () => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 2500);
        try {
          const res = await fetch('https://api.country.is/', {
            signal: controller.signal,
            credentials: 'omit',
          });
          if (res.ok) {
            const data = (await res.json()) as { country?: unknown };
            const code = String(data.country ?? '').trim().toUpperCase();
            if (isValidIso2(code)) {
              const result: { country: string; countrySource: CountrySource } = {
                country: code,
                countrySource: 'geo',
              };
              try {
                window.sessionStorage.setItem(SESSION_GEO_KEY, JSON.stringify(result));
              } catch {
                // Ignore
              }
              return result;
            }
          }
        } catch {
          // Offline, blocked, or timed out — fall back to timezone/locale below
        } finally {
          window.clearTimeout(timer);
        }

        const tz = getTimezone();
        const tzCountry = TIMEZONE_TO_COUNTRY[tz];
        if (tzCountry && isValidIso2(tzCountry)) {
          const result: { country: string; countrySource: CountrySource } = {
            country: tzCountry,
            countrySource: 'timezone',
          };
          try {
            window.sessionStorage.setItem(SESSION_GEO_KEY, JSON.stringify(result));
          } catch {
            // Ignore
          }
          return result;
        }

        const locCountry = getLocaleCountry();
        if (locCountry && isValidIso2(locCountry)) {
          return { country: locCountry, countrySource: 'locale' };
        }
        return { country: 'ZZ', countrySource: 'unknown' };
      })();
    }
    return inFlightCountryPromise;
  }

  // 3) Instant offline fallback
  const tzCountry = TIMEZONE_TO_COUNTRY[getTimezone()];
  if (tzCountry && isValidIso2(tzCountry)) {
    return { country: tzCountry, countrySource: 'timezone' };
  }
  const locCountry = getLocaleCountry();
  if (locCountry && isValidIso2(locCountry)) {
    return { country: locCountry, countrySource: 'locale' };
  }
  return { country: 'ZZ', countrySource: 'unknown' };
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
      combined.includes('tiktok.') ||
      combined.includes('youtube.') ||
      combined.includes('youtu.be')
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

interface NavigatorUAData {
  mobile?: boolean;
  platform?: string;
  brands?: { brand: string; version: string }[];
  getHighEntropyValues?: (
    hints: string[]
  ) => Promise<{ model?: string; platform?: string; platformVersion?: string }>;
}

function getUAData(): NavigatorUAData | undefined {
  return (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData;
}

function detectBrowser(ua: string): string {
  const lower = ua.toLowerCase();
  if (lower.includes('samsungbrowser/')) return 'Samsung Internet';
  if (lower.includes('edg/') || lower.includes('edga/') || lower.includes('edgios/')) {
    return 'Edge';
  }
  if (lower.includes('opr/') || lower.includes('opera/')) return 'Opera';
  if (lower.includes('ucbrowser/')) return 'UC Browser';
  if (lower.includes('fxios/') || lower.includes('firefox/')) return 'Firefox';
  if (lower.includes('brave')) return 'Brave';
  if (lower.includes('instagram')) return 'Instagram In-App';
  if (lower.includes('fban') || lower.includes('fbav')) return 'Facebook In-App';
  if (lower.includes('whatsapp')) return 'WhatsApp In-App';
  if (lower.includes('wv)') && lower.includes('android')) return 'Android WebView';
  if (lower.includes('crios/') || lower.includes('chrome/')) return 'Chrome';
  if (lower.includes('safari/') && !lower.includes('chrome/')) return 'Safari';
  return 'Other';
}

function detectOS(ua: string, platformHint?: string, platformVersion?: string): string {
  const lower = ua.toLowerCase();
  const plat = (platformHint ?? '').toLowerCase();

  if (/android/i.test(ua) || plat === 'android') {
    const match = ua.match(/Android\s+(\d+(?:\.\d+)?)/i);
    const ver = match?.[1] || (platformVersion ? platformVersion.split('.')[0] : '');
    return ver ? `Android ${ver}` : 'Android';
  }
  if (/iphone|ipad|ipod/i.test(ua) || plat === 'ios') {
    const match = ua.match(/OS\s+(\d+)[_.](\d+)/i);
    const ver = match ? `${match[1]}.${match[2]}` : '';
    return /ipad/i.test(ua)
      ? ver
        ? `iPadOS ${ver}`
        : 'iPadOS'
      : ver
        ? `iOS ${ver}`
        : 'iOS';
  }
  if (/windows nt/i.test(ua) || plat === 'windows') {
    const major = platformVersion ? Number(platformVersion.split('.')[0]) : 0;
    if (major >= 13) return 'Windows 11';
    if (/windows nt 10\.0/i.test(ua)) return 'Windows 10/11';
    if (/windows nt 6\.3/i.test(ua)) return 'Windows 8.1';
    return 'Windows';
  }
  if (/cros/i.test(ua) || plat === 'chrome os') return 'ChromeOS';
  if (/mac os x|macintosh/i.test(ua) || plat === 'macos') return 'macOS';
  if (/linux/i.test(ua) || plat === 'linux') return 'Linux';
  return 'Unknown OS';
}

function formatModelCode(rawModel: string): string {
  const m = rawModel.trim();
  if (!m) return '';
  if (/^SM-[ASMGNFX]\d/i.test(m)) return `Samsung (${m.toUpperCase()})`;
  if (/^GT-/i.test(m)) return `Samsung (${m.toUpperCase()})`;
  if (/^Pixel\b/i.test(m)) return `Google ${m}`;
  if (/^TECNO\b/i.test(m)) return m.replace(/^TECNO\s*/i, 'Tecno ');
  if (/^Infinix\b/i.test(m)) return m;
  if (/^itel\b/i.test(m)) return m.replace(/^itel\s*/i, 'Itel ');
  if (/^(Redmi|POCO|Mi\s|M\d{4})/i.test(m)) return `Xiaomi ${m}`;
  if (/^(HUAWEI|YAL-|VOG-|ELE-|MAR-|STK-|JNY-)/i.test(m)) return `Huawei ${m}`;
  if (/^(CPH|OPPO)/i.test(m)) return `Oppo ${m}`;
  if (/^(V\d{4}|vivo)/i.test(m)) return `Vivo ${m}`;
  if (/^(ONEPLUS|LE\d{4}|NE\d{4}|IN\d{4})/i.test(m)) return `OnePlus ${m}`;
  if (/^Nokia/i.test(m)) return m;
  if (/^moto/i.test(m)) return `Motorola ${m}`;
  return m.slice(0, 60);
}

function detectDeviceModelFromUA(ua: string, deviceType: TrafficDevice): string {
  if (/iphone/i.test(ua)) return 'iPhone';
  if (/ipad/i.test(ua)) return 'iPad';
  if (/ipod/i.test(ua)) return 'iPod';
  if (/samsung|sm-[a-z]\d{3}|gt-[a-z]\d{4}/i.test(ua)) {
    const match = ua.match(/(SM-[A-Z0-9]+|GT-[A-Z0-9]+)/i);
    return match ? `Samsung (${match[1].toUpperCase()})` : 'Samsung Phone';
  }
  if (/pixel/i.test(ua)) {
    const match = ua.match(/(Pixel\s?[0-9a-zA-Z ]{0,10})/i);
    return match ? `Google ${match[1].trim()}` : 'Google Pixel';
  }
  if (/tecno/i.test(ua)) {
    const match = ua.match(/(TECNO\s+[A-Z0-9-]+)/i);
    return match ? match[1].replace(/^TECNO/i, 'Tecno') : 'Tecno';
  }
  if (/infinix/i.test(ua)) {
    const match = ua.match(/(Infinix\s+[A-Z0-9-]+)/i);
    return match ? match[1] : 'Infinix';
  }
  if (/\bitel\b/i.test(ua)) return 'Itel';
  if (/redmi|poco|xiaomi|\smi\s\d/i.test(ua)) {
    const match = ua.match(/(Redmi\s+[A-Z0-9+ ]{1,12}|POCO\s+[A-Z0-9 ]{1,10})/i);
    return match ? match[1].trim() : 'Xiaomi / Redmi';
  }
  if (/huawei|honor/i.test(ua)) return /honor/i.test(ua) ? 'Honor' : 'Huawei';
  if (/oneplus/i.test(ua)) return 'OnePlus';
  if (/oppo|\bcph\d{4}/i.test(ua)) return 'Oppo';
  if (/vivo/i.test(ua)) return 'Vivo';
  if (/realme/i.test(ua)) return 'Realme';
  if (/nokia/i.test(ua)) return 'Nokia';
  if (/motorola|moto\s/i.test(ua)) return 'Motorola';
  if (/android/i.test(ua)) {
    return deviceType === 'tablet' ? 'Android Tablet' : 'Android Phone';
  }
  if (/cros/i.test(ua)) return 'Chromebook';
  if (/macintosh|mac os x/i.test(ua)) return 'Mac';
  if (/windows/i.test(ua)) return 'Windows PC';
  if (/linux/i.test(ua)) return 'Linux PC';
  return deviceType === 'mobile' ? 'Smartphone' : deviceType === 'tablet' ? 'Tablet' : 'Desktop PC';
}

function detectDeviceType(ua: string, mobileHint?: boolean): TrafficDevice {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  if (
    mobileHint === true ||
    /iphone|ipod|android.*mobile|windows phone|blackberry|opera mini|iemobile/i.test(lower)
  ) {
    return 'mobile';
  }
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024 && navigator.maxTouchPoints > 0) return 'tablet';
  return 'desktop';
}

interface ClientDetails {
  device: TrafficDevice;
  os: string;
  browser: string;
  deviceModel: string;
  screen: string;
  language: string;
  timezone: string;
  returning: boolean;
}

let cachedClientDetails: ClientDetails | null = null;
let clientDetailsPromise: Promise<ClientDetails> | null = null;

async function detectClientDetails(): Promise<ClientDetails> {
  if (cachedClientDetails) return cachedClientDetails;
  if (clientDetailsPromise) return clientDetailsPromise;

  clientDetailsPromise = (async () => {
    const ua = navigator.userAgent || '';
    const uaData = getUAData();
    let highModel = '';
    let highPlatform = uaData?.platform || '';
    let highPlatformVersion = '';

    if (uaData?.getHighEntropyValues) {
      try {
        const vals = await uaData.getHighEntropyValues([
          'model',
          'platform',
          'platformVersion',
        ]);
        if (vals.model) highModel = vals.model;
        if (vals.platform) highPlatform = vals.platform;
        if (vals.platformVersion) highPlatformVersion = vals.platformVersion;
      } catch {
        // Browsers may restrict high-entropy hints
      }
    }

    const device = detectDeviceType(ua, uaData?.mobile);
    const os = detectOS(ua, highPlatform, highPlatformVersion).slice(0, 40);
    const browser = detectBrowser(ua).slice(0, 40);
    const rawModel = highModel ? formatModelCode(highModel) : '';
    const deviceModel = (rawModel || detectDeviceModelFromUA(ua, device)).slice(0, 60);
    const screen =
      window.screen?.width && window.screen?.height
        ? `${window.screen.width}x${window.screen.height}`.slice(0, 20)
        : '';
    const language = getLanguage();
    const timezone = getTimezone().slice(0, 60);

    let returning = false;
    try {
      returning = window.localStorage.getItem(RETURNING_KEY) === '1';
      window.localStorage.setItem(RETURNING_KEY, '1');
    } catch {
      returning = false;
    }

    const details: ClientDetails = {
      device,
      os,
      browser,
      deviceModel,
      screen,
      language,
      timezone,
      returning,
    };
    cachedClientDetails = details;
    return details;
  })();

  return clientDetailsPromise;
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
  if (!isFirebaseConfigured || !canTrackAnalytics()) return;
  if (window.location.hash === '#admin' && type === 'page_view') return;

  const eventId = makeEventId(type);
  const safeTarget = target.trim().slice(0, 80);

  try {
    const [client, geo] = await Promise.all([detectClientDetails(), resolveCountry()]);
    await setDoc(doc(db, 'trafficEvents', eventId), {
      type,
      target: safeTarget,
      source: detectSource(),
      device: client.device,
      os: client.os,
      browser: client.browser,
      deviceModel: client.deviceModel,
      screen: client.screen,
      language: client.language,
      timezone: client.timezone,
      country: geo.country,
      countrySource: geo.countrySource,
      returning: client.returning,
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
