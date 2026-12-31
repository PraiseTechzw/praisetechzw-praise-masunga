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
  deleteDoc,
  where,
  Timestamp,
} from 'firebase/firestore';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import {
  db,
  auth,
  storage,
  isFirebaseConfigured,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { CvConfig, DEFAULT_CV_CONFIG, normalizeCvPdfUrl } from '../data/cv';
import {
  getOfflineQueue,
  readCache,
  saveOfflineQueue,
  writeCache,
  type OfflineQueueItem,
} from './offlineCache';

export type BriefStatus = 'new' | 'reviewing' | 'in_progress' | 'completed' | 'archived';
export type BriefPriority = 'normal' | 'high' | 'urgent';

export interface CloudProjectBrief {
  id: string;
  briefCode: string;
  projectType: string;
  features: string[];
  timeline: string;
  budget: string;
  referenceProject: string;
  summary: string;
  clientName: string;
  clientEmail: string;
  organization: string;
  phone: string;
  contactMethod: 'Email' | 'WhatsApp / Phone' | 'Either';
  status: BriefStatus;
  priority: BriefPriority;
  adminNotes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type ManagedPlatformId =
  | 'android'
  | 'linux'
  | 'windows'
  | 'wearos'
  | 'playstore'
  | 'desktop'
  | 'web';

const VALID_PLATFORMS: ReadonlySet<ManagedPlatformId> = new Set([
  'android',
  'linux',
  'windows',
  'wearos',
  'playstore',
  'desktop',
  'web',
]);

export function sanitizePlatformList(raw: unknown): ManagedPlatformId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<ManagedPlatformId>();
  const out: ManagedPlatformId[] = [];
  for (const item of raw) {
    const id = String(item ?? '').toLowerCase() as ManagedPlatformId;
    if (VALID_PLATFORMS.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
    if (out.length >= 7) break;
  }
  return out;
}

export function sanitizeSafeHttpOrPath(raw: unknown, maxLen = 500): string {
  const val = String(raw ?? '').trim().slice(0, maxLen);
  if (!val) return '';
  if (val.startsWith('/') && !val.startsWith('//')) return val;
  if (/^https?:\/\//i.test(val)) return val;
  return '';
}

export interface ManagedProjectRecord {
  id: string;
  name: string;
  subtitle: string;
  category: 'Apps' | 'Games' | 'AI' | 'Web';
  group: 'product' | 'platform';
  status: 'Live' | 'Beta' | 'In Progress' | 'Demo' | 'Release';
  year: string;
  summary: string;
  stack: string[];
  liveUrl: string;
  repoUrl: string;
  platforms?: ManagedPlatformId[];
  screenshotUrl?: string;
  releaseTag?: string;
  downloadUrl?: string;
  repoSlug?: string;
  published: boolean;
  featured: boolean;
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ActivityLogRecord {
  id: string;
  action: string;
  target: string;
  kind:
    | 'brief'
    | 'project'
    | 'system'
    | 'auth'
    | 'github'
    | 'settings'
    | 'seo'
    | 'cv'
    | 'feedback'
    | 'sprint'
    | 'changelog';
  actorEmail: string;
  createdAtMs: number;
}

export type FeedbackCategory = 'bug' | 'idea' | 'compliment' | 'accessibility' | 'other';
export type FeedbackStatus = 'new' | 'reviewed' | 'resolved' | 'archived';

export interface UserFeedbackRecord {
  id: string;
  category: FeedbackCategory;
  sentiment: 1 | 2 | 3 | 4 | 5;
  message: string;
  contactEmail: string;
  pageContext: string;
  status: FeedbackStatus;
  adminNotes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface TrafficEventRecord {
  id: string;
  type:
    | 'page_view'
    | 'project_open'
    | 'cv_open'
    | 'cv_download'
    | 'skill_tree_open'
    | 'note_open'
    | 'brief_open'
    | 'brief_submit'
    | 'outbound_click';
  target: string;
  source: 'direct' | 'google' | 'github' | 'linkedin' | 'x' | 'social' | 'referral';
  device: 'desktop' | 'mobile' | 'tablet';
  os?: string;
  browser?: string;
  deviceModel?: string;
  screen?: string;
  language?: string;
  timezone?: string;
  country?: string;
  countrySource?: 'geo' | 'timezone' | 'locale' | 'unknown';
  returning?: boolean;
  dayKey: string;
  createdAtMs: number;
}

export interface SiteSettings {
  githubUsername: string;
  availabilityText: string;
  acceptingProjects: boolean;
  contactEmail: string;
  seoTitle: string;
  seoDescription: string;
  analyticsEnabled: boolean;
  updatedAtMs?: number;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  githubUsername: 'PraiseTechzw',
  availabilityText: 'Available for roles & product builds',
  acceptingProjects: true,
  contactEmail: 'praisetechzw@gmail.com',
  seoTitle: 'PraiseTechzw — Praise Masunga | Software Engineer',
  seoDescription:
    "Explore Praise Masunga's portfolio of Android apps, offline-first tools, AI companions, and full-stack web platforms built in Chinhoyi, Zimbabwe.",
  analyticsEnabled: true,
};

function clamp(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned || `id-${Date.now()}`;
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export interface SubmitBriefInput {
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
}

export async function submitProjectBriefToFirestore(input: SubmitBriefInput): Promise<string> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured.');
  }
  const docId = sanitizeId(`${input.briefCode}-${Date.now().toString(36)}`);
  const safeCode = input.briefCode.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32) || 'PTZ-2026-0001';
  const safeFeatures = input.features
    .map((f) => clamp(f, 60))
    .filter(Boolean)
    .slice(0, 12);

  const payload = {
    briefCode: safeCode,
    projectType: clamp(input.projectType, 80) || 'Web Project',
    features: safeFeatures,
    timeline: clamp(input.timeline, 60) || 'Standard',
    budget: clamp(input.budget, 60) || "Let's Discuss",
    referenceProject: clamp(input.referenceProject ?? '', 80),
    summary: clamp(input.summary, 2000),
    clientName: clamp(input.clientName, 100),
    clientEmail: clamp(input.clientEmail, 160),
    organization: clamp(input.organization, 120),
    phone: clamp(input.phone, 40),
    contactMethod: input.contactMethod,
    status: 'new' as BriefStatus,
    priority: 'normal' as BriefPriority,
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'projectBriefs', docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `projectBriefs/${docId}`);
  }
}

export async function logAdminActivity(
  action: string,
  target: string,
  kind: ActivityLogRecord['kind']
): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser) return;
  const logId = sanitizeId(`log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
  try {
    await setDoc(doc(db, 'activityLogs', logId), {
      action: clamp(action, 80),
      target: clamp(target, 120),
      kind,
      actorEmail: clamp(auth.currentUser.email ?? '', 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `activityLogs/${logId}`);
  }
}

function mapBriefDoc(d: { id: string; data: () => Record<string, unknown> }): CloudProjectBrief {
  const data = d.data();
  return {
    id: d.id,
    briefCode: String(data.briefCode ?? ''),
    projectType: String(data.projectType ?? ''),
    features: Array.isArray(data.features) ? data.features.map(String) : [],
    timeline: String(data.timeline ?? ''),
    budget: String(data.budget ?? ''),
    referenceProject: String(data.referenceProject ?? ''),
    summary: String(data.summary ?? ''),
    clientName: String(data.clientName ?? ''),
    clientEmail: String(data.clientEmail ?? ''),
    organization: String(data.organization ?? ''),
    phone: String(data.phone ?? ''),
    contactMethod: (
      data.contactMethod === 'WhatsApp / Phone' || data.contactMethod === 'Either'
        ? data.contactMethod
        : 'Email'
    ) as CloudProjectBrief['contactMethod'],
    status: (data.status as BriefStatus) || 'new',
    priority: (data.priority as BriefPriority) || 'normal',
    adminNotes: String(data.adminNotes ?? ''),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export async function fetchBriefs(): Promise<CloudProjectBrief[]> {
  const path = 'projectBriefs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapBriefDoc(d));
    writeCache('admin:briefs', items);
    return items;
  } catch (error) {
    const cached = readCache<CloudProjectBrief[]>('admin:briefs');
    if (cached) return cached.data;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeBriefs(
  onData: (items: CloudProjectBrief[], fromCache: boolean) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!isFirebaseConfigured) {
    const cached = readCache<CloudProjectBrief[]>('admin:briefs');
    onData(cached?.data ?? [], true);
    return () => {};
  }
  const path = 'projectBriefs';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapBriefDoc(d));
      writeCache('admin:briefs', items);
      onData(items, snap.metadata.fromCache);
    },
    (error) => {
      const cached = readCache<CloudProjectBrief[]>('admin:briefs');
      if (cached) onData(cached.data, true);
      onError?.(error);
    }
  );
}

export async function updateBriefAdminFields(
  id: string,
  briefCode: string,
  patch: { status: BriefStatus; priority: BriefPriority; adminNotes: string }
): Promise<void> {
  const path = `projectBriefs/${id}`;
  try {
    await updateDoc(doc(db, 'projectBriefs', id), {
      status: patch.status,
      priority: patch.priority,
      adminNotes: clamp(patch.adminNotes, 1500),
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity(`Updated status to ${patch.status.replace('_', ' ')}`, briefCode, 'brief');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBriefRecord(id: string, briefCode: string): Promise<void> {
  const path = `projectBriefs/${id}`;
  try {
    await deleteDoc(doc(db, 'projectBriefs', id));
    await logAdminActivity('Deleted project brief', briefCode, 'brief');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchManagedProjects(): Promise<ManagedProjectRecord[]> {
  const path = 'managedProjects';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        subtitle: String(data.subtitle ?? ''),
        category: (data.category as ManagedProjectRecord['category']) || 'Web',
        group: (data.group === 'product' ? 'product' : 'platform') as 'product' | 'platform',
        status: (data.status as ManagedProjectRecord['status']) || 'In Progress',
        year: String(data.year ?? '2026'),
        summary: String(data.summary ?? ''),
        stack: Array.isArray(data.stack) ? data.stack.map(String) : [],
        liveUrl: String(data.liveUrl ?? ''),
        repoUrl: String(data.repoUrl ?? ''),
        platforms: sanitizePlatformList(data.platforms),
        screenshotUrl: sanitizeSafeHttpOrPath(data.screenshotUrl),
        releaseTag: String(data.releaseTag ?? ''),
        downloadUrl: sanitizeSafeHttpOrPath(data.downloadUrl),
        repoSlug: String(data.repoSlug ?? ''),
        published: Boolean(data.published),
        featured: Boolean(data.featured),
        ownerId: String(data.ownerId ?? ''),
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
    writeCache('admin:projects', items);
    return items;
  } catch (error) {
    const cached = readCache<ManagedProjectRecord[]>('admin:projects');
    if (cached) return cached.data;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublishedProjectsPublic(): Promise<ManagedProjectRecord[]> {
  if (!isFirebaseConfigured) {
    const cached = readCache<ManagedProjectRecord[]>('public:projects');
    return cached?.data ?? [];
  }
  try {
    const q = query(
      collection(db, 'managedProjects'),
      where('published', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    const items = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          subtitle: String(data.subtitle ?? ''),
          category: (data.category as ManagedProjectRecord['category']) || 'Web',
          group: (data.group === 'product' ? 'product' : 'platform') as 'product' | 'platform',
          status: (data.status as ManagedProjectRecord['status']) || 'Live',
          year: String(data.year ?? '2026'),
          summary: String(data.summary ?? ''),
          stack: Array.isArray(data.stack) ? data.stack.map(String) : [],
          liveUrl: String(data.liveUrl ?? ''),
          repoUrl: String(data.repoUrl ?? ''),
          platforms: sanitizePlatformList(data.platforms),
          screenshotUrl: sanitizeSafeHttpOrPath(data.screenshotUrl),
          releaseTag: String(data.releaseTag ?? ''),
          downloadUrl: sanitizeSafeHttpOrPath(data.downloadUrl),
          repoSlug: String(data.repoSlug ?? ''),
          published: true,
          featured: Boolean(data.featured),
          ownerId: String(data.ownerId ?? ''),
          createdAtMs: toMs(data.createdAt),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    writeCache('public:projects', items);
    return items;
  } catch {
    const cached = readCache<ManagedProjectRecord[]>('public:projects');
    return cached?.data ?? [];
  }
}

export interface UpsertProjectInput {
  name: string;
  subtitle: string;
  category: 'Apps' | 'Games' | 'AI' | 'Web';
  group: 'product' | 'platform';
  status: 'Live' | 'Beta' | 'In Progress' | 'Demo' | 'Release';
  year: string;
  summary: string;
  stack: string[];
  liveUrl: string;
  repoUrl?: string;
  platforms?: ManagedPlatformId[];
  screenshotUrl?: string;
  releaseTag?: string;
  downloadUrl?: string;
  repoSlug?: string;
  published: boolean;
  featured: boolean;
}

export async function saveManagedProject(
  input: UpsertProjectInput,
  existingId?: string
): Promise<string> {
  const uid = auth?.currentUser?.uid;
  if (!uid) throw new Error('Must be signed in to manage projects.');

  const safeStack = input.stack.map((s) => clamp(s, 40)).filter(Boolean).slice(0, 10);
  const safePlatforms = sanitizePlatformList(input.platforms ?? []);
  const safeScreenshot = sanitizeSafeHttpOrPath(input.screenshotUrl ?? '');
  const safeDownload = sanitizeSafeHttpOrPath(input.downloadUrl ?? '');
  const safeTag = clamp(input.releaseTag ?? '', 60);
  const safeRepoSlug = clamp(input.repoSlug ?? '', 120);

  if (existingId) {
    const path = `managedProjects/${existingId}`;
    try {
      await updateDoc(doc(db, 'managedProjects', existingId), {
        name: clamp(input.name, 100),
        subtitle: clamp(input.subtitle, 120),
        category: input.category,
        group: input.group,
        status: input.status,
        year: clamp(input.year, 10) || '2026',
        summary: clamp(input.summary, 600),
        stack: safeStack,
        liveUrl: clamp(input.liveUrl, 240),
        repoUrl: clamp(input.repoUrl ?? '', 240),
        platforms: safePlatforms,
        screenshotUrl: safeScreenshot,
        releaseTag: safeTag,
        downloadUrl: safeDownload,
        repoSlug: safeRepoSlug,
        published: input.published,
        featured: input.featured,
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Updated project', clamp(input.name, 80), 'project');
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const newId = sanitizeId(`${input.name.toLowerCase()}-${Date.now().toString(36)}`);
  const path = `managedProjects/${newId}`;
  try {
    await setDoc(doc(db, 'managedProjects', newId), {
      name: clamp(input.name, 100),
      subtitle: clamp(input.subtitle, 120),
      category: input.category,
      group: input.group,
      status: input.status,
      year: clamp(input.year, 10) || '2026',
      summary: clamp(input.summary, 600),
      stack: safeStack,
      liveUrl: clamp(input.liveUrl, 240),
      repoUrl: clamp(input.repoUrl ?? '', 240),
      platforms: safePlatforms,
      screenshotUrl: safeScreenshot,
      releaseTag: safeTag,
      downloadUrl: safeDownload,
      repoSlug: safeRepoSlug,
      published: input.published,
      featured: input.featured,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity('Added project', clamp(input.name, 80), 'project');
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteManagedProject(id: string, name: string): Promise<void> {
  const path = `managedProjects/${id}`;
  try {
    await deleteDoc(doc(db, 'managedProjects', id));
    await logAdminActivity('Deleted project', clamp(name, 80), 'project');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchActivityLogs(): Promise<ActivityLogRecord[]> {
  const path = 'activityLogs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        action: String(data.action ?? ''),
        target: String(data.target ?? ''),
        kind: (data.kind as ActivityLogRecord['kind']) || 'system',
        actorEmail: String(data.actorEmail ?? ''),
        createdAtMs: toMs(data.createdAt),
      };
    });
    writeCache('admin:logs', items);
    return items;
  } catch (error) {
    const cached = readCache<ActivityLogRecord[]>('admin:logs');
    if (cached) return cached.data;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeActivityLogs(
  onData: (items: ActivityLogRecord[], fromCache: boolean) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!isFirebaseConfigured) {
    const cached = readCache<ActivityLogRecord[]>('admin:logs');
    onData(cached?.data ?? [], true);
    return () => {};
  }
  const path = 'activityLogs';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          action: String(data.action ?? ''),
          target: String(data.target ?? ''),
          kind: (data.kind as ActivityLogRecord['kind']) || 'system',
          actorEmail: String(data.actorEmail ?? ''),
          createdAtMs: toMs(data.createdAt),
        };
      });
      writeCache('admin:logs', items);
      onData(items, snap.metadata.fromCache);
    },
    (error) => {
      const cached = readCache<ActivityLogRecord[]>('admin:logs');
      if (cached) onData(cached.data, true);
      onError?.(error);
    }
  );
}

export async function fetchTrafficEvents(): Promise<TrafficEventRecord[]> {
  const path = 'trafficEvents';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(400));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        type: (data.type as TrafficEventRecord['type']) || 'page_view',
        target: String(data.target ?? ''),
        source: (data.source as TrafficEventRecord['source']) || 'direct',
        device: (data.device as TrafficEventRecord['device']) || 'desktop',
        os: typeof data.os === 'string' ? data.os : undefined,
        browser: typeof data.browser === 'string' ? data.browser : undefined,
        deviceModel: typeof data.deviceModel === 'string' ? data.deviceModel : undefined,
        screen: typeof data.screen === 'string' ? data.screen : undefined,
        language: typeof data.language === 'string' ? data.language : undefined,
        timezone: typeof data.timezone === 'string' ? data.timezone : undefined,
        country: typeof data.country === 'string' ? data.country : undefined,
        countrySource:
          data.countrySource === 'geo' ||
          data.countrySource === 'timezone' ||
          data.countrySource === 'locale' ||
          data.countrySource === 'unknown'
            ? data.countrySource
            : undefined,
        returning: typeof data.returning === 'boolean' ? data.returning : undefined,
        dayKey: String(data.dayKey ?? ''),
        createdAtMs: toMs(data.createdAt),
      };
    });
    writeCache('admin:traffic', items);
    return items;
  } catch (error) {
    const cached = readCache<TrafficEventRecord[]>('admin:traffic');
    if (cached) return cached.data;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (!isFirebaseConfigured) {
    return readCache<SiteSettings>('public:settings')?.data ?? DEFAULT_SITE_SETTINGS;
  }
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'portfolio'));
    if (!snap.exists()) {
      return readCache<SiteSettings>('public:settings')?.data ?? DEFAULT_SITE_SETTINGS;
    }
    const data = snap.data();
    const parsed: SiteSettings = {
      githubUsername: String(data.githubUsername ?? DEFAULT_SITE_SETTINGS.githubUsername),
      availabilityText: String(data.availabilityText ?? DEFAULT_SITE_SETTINGS.availabilityText),
      acceptingProjects:
        typeof data.acceptingProjects === 'boolean'
          ? data.acceptingProjects
          : DEFAULT_SITE_SETTINGS.acceptingProjects,
      contactEmail: String(data.contactEmail ?? DEFAULT_SITE_SETTINGS.contactEmail),
      seoTitle: String(data.seoTitle ?? DEFAULT_SITE_SETTINGS.seoTitle),
      seoDescription: String(data.seoDescription ?? DEFAULT_SITE_SETTINGS.seoDescription),
      analyticsEnabled:
        typeof data.analyticsEnabled === 'boolean'
          ? data.analyticsEnabled
          : DEFAULT_SITE_SETTINGS.analyticsEnabled,
      updatedAtMs: toMs(data.updatedAt),
    };
    writeCache('public:settings', parsed);
    return parsed;
  } catch {
    return readCache<SiteSettings>('public:settings')?.data ?? DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const path = 'siteSettings/portfolio';
  const cleanGithub = settings.githubUsername
    .trim()
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .slice(0, 60);

  const payload = {
    githubUsername: cleanGithub || 'PraiseTechzw',
    availabilityText: clamp(settings.availabilityText, 100) || DEFAULT_SITE_SETTINGS.availabilityText,
    acceptingProjects: Boolean(settings.acceptingProjects),
    contactEmail: clamp(settings.contactEmail, 160) || DEFAULT_SITE_SETTINGS.contactEmail,
    seoTitle: clamp(settings.seoTitle, 90) || DEFAULT_SITE_SETTINGS.seoTitle,
    seoDescription: clamp(settings.seoDescription, 200) || DEFAULT_SITE_SETTINGS.seoDescription,
    analyticsEnabled: Boolean(settings.analyticsEnabled),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'siteSettings', 'portfolio'), payload);
    writeCache('public:settings', { ...settings, updatedAtMs: Date.now() });
    await logAdminActivity('Saved portfolio settings', payload.githubUsername, 'settings');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCvConfig(): Promise<CvConfig> {
  if (!isFirebaseConfigured) {
    return readCache<CvConfig>('public:cv')?.data ?? DEFAULT_CV_CONFIG;
  }
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'cv'));
    if (!snap.exists()) {
      return readCache<CvConfig>('public:cv')?.data ?? DEFAULT_CV_CONFIG;
    }
    const data = snap.data();
    const parsed: CvConfig = {
      fullName: String(data.fullName ?? DEFAULT_CV_CONFIG.fullName),
      brandName: String(data.brandName ?? DEFAULT_CV_CONFIG.brandName),
      headline: String(data.headline ?? DEFAULT_CV_CONFIG.headline),
      location: String(data.location ?? DEFAULT_CV_CONFIG.location),
      email: String(data.email ?? DEFAULT_CV_CONFIG.email),
      phone: String(data.phone || DEFAULT_CV_CONFIG.phone),
      website: String(data.website ?? DEFAULT_CV_CONFIG.website),
      availability: String(data.availability ?? DEFAULT_CV_CONFIG.availability),
      summary: String(data.summary ?? DEFAULT_CV_CONFIG.summary),
      languages: Array.isArray(data.languages)
        ? data.languages.map(String).filter(Boolean).slice(0, 10)
        : DEFAULT_CV_CONFIG.languages,
      certifications: Array.isArray(data.certifications)
        ? data.certifications.map(String).filter(Boolean).slice(0, 15)
        : [],
      showFeaturedProducts:
        typeof data.showFeaturedProducts === 'boolean' ? data.showFeaturedProducts : true,
      showWebPlatforms:
        typeof data.showWebPlatforms === 'boolean' ? data.showWebPlatforms : true,
      experience: Array.isArray(data.experience)
        ? data.experience.slice(0, 12).map((item, idx) => ({
            id: String((item as Record<string, unknown>)?.id ?? `exp-${idx}`),
            role: clamp(String((item as Record<string, unknown>)?.role ?? ''), 100),
            organization: clamp(String((item as Record<string, unknown>)?.organization ?? ''), 100),
            location: clamp(String((item as Record<string, unknown>)?.location ?? ''), 80),
            period: clamp(String((item as Record<string, unknown>)?.period ?? ''), 60),
            summary: clamp(String((item as Record<string, unknown>)?.summary ?? ''), 500),
            highlights: Array.isArray((item as Record<string, unknown>)?.highlights)
              ? ((item as Record<string, unknown>).highlights as unknown[])
                  .map((h) => clamp(String(h ?? ''), 240))
                  .filter(Boolean)
                  .slice(0, 6)
              : [],
          }))
        : DEFAULT_CV_CONFIG.experience,
      education: Array.isArray(data.education)
        ? data.education.slice(0, 10).map((item, idx) => ({
            id: String((item as Record<string, unknown>)?.id ?? `edu-${idx}`),
            qualification: clamp(String((item as Record<string, unknown>)?.qualification ?? ''), 120),
            institution: clamp(String((item as Record<string, unknown>)?.institution ?? ''), 120),
            location: clamp(String((item as Record<string, unknown>)?.location ?? ''), 80),
            period: clamp(String((item as Record<string, unknown>)?.period ?? ''), 60),
            details: clamp(String((item as Record<string, unknown>)?.details ?? ''), 300),
          }))
        : [],
      skillGroups: Array.isArray(data.skillGroups)
        ? data.skillGroups.slice(0, 8).map((item, idx) => ({
            id: String((item as Record<string, unknown>)?.id ?? `sg-${idx}`),
            label: clamp(String((item as Record<string, unknown>)?.label ?? ''), 60),
            items: Array.isArray((item as Record<string, unknown>)?.items)
              ? ((item as Record<string, unknown>).items as unknown[])
                  .map((s) => clamp(String(s ?? ''), 40))
                  .filter(Boolean)
                  .slice(0, 16)
              : [],
          }))
        : DEFAULT_CV_CONFIG.skillGroups,
      pdfUrl: normalizeCvPdfUrl(String(data.pdfUrl ?? '')).isSafe
        ? String(data.pdfUrl ?? '').trim()
        : '',
      pdfFileName: clamp(String(data.pdfFileName ?? ''), 160),
      pdfSizeBytes:
        typeof data.pdfSizeBytes === 'number' && Number.isFinite(data.pdfSizeBytes)
          ? Math.max(0, Math.round(data.pdfSizeBytes))
          : 0,
      pdfUpdatedAtMs:
        typeof data.pdfUpdatedAtMs === 'number' && Number.isFinite(data.pdfUpdatedAtMs)
          ? Math.max(0, Math.round(data.pdfUpdatedAtMs))
          : 0,
      preferUploadedPdf:
        typeof data.preferUploadedPdf === 'boolean' ? data.preferUploadedPdf : true,
      updatedAtMs: toMs(data.updatedAt),
    };
    writeCache('public:cv', parsed);
    return parsed;
  } catch {
    return readCache<CvConfig>('public:cv')?.data ?? DEFAULT_CV_CONFIG;
  }
}

export async function saveCvConfig(cv: CvConfig): Promise<void> {
  const path = 'siteSettings/cv';
  const payload = {
    fullName: clamp(cv.fullName, 100) || DEFAULT_CV_CONFIG.fullName,
    brandName: clamp(cv.brandName, 80) || DEFAULT_CV_CONFIG.brandName,
    headline: clamp(cv.headline, 120) || DEFAULT_CV_CONFIG.headline,
    location: clamp(cv.location, 100) || DEFAULT_CV_CONFIG.location,
    email: clamp(cv.email, 160) || DEFAULT_CV_CONFIG.email,
    phone: clamp(cv.phone, 40),
    website: clamp(cv.website, 160) || DEFAULT_CV_CONFIG.website,
    availability: clamp(cv.availability, 140),
    summary: clamp(cv.summary, 1200) || DEFAULT_CV_CONFIG.summary,
    languages: cv.languages.map((l) => clamp(l, 40)).filter(Boolean).slice(0, 10),
    certifications: cv.certifications.map((c) => clamp(c, 160)).filter(Boolean).slice(0, 15),
    showFeaturedProducts: Boolean(cv.showFeaturedProducts),
    showWebPlatforms: Boolean(cv.showWebPlatforms),
    experience: cv.experience.slice(0, 12).map((e, i) => ({
      id: clamp(e.id || `exp-${i}`, 40),
      role: clamp(e.role, 100),
      organization: clamp(e.organization, 100),
      location: clamp(e.location, 80),
      period: clamp(e.period, 60),
      summary: clamp(e.summary, 500),
      highlights: e.highlights.map((h) => clamp(h, 240)).filter(Boolean).slice(0, 6),
    })),
    education: cv.education.slice(0, 10).map((ed, i) => ({
      id: clamp(ed.id || `edu-${i}`, 40),
      qualification: clamp(ed.qualification, 120),
      institution: clamp(ed.institution, 120),
      location: clamp(ed.location, 80),
      period: clamp(ed.period, 60),
      details: clamp(ed.details, 300),
    })),
    skillGroups: cv.skillGroups.slice(0, 8).map((sg, i) => ({
      id: clamp(sg.id || `sg-${i}`, 40),
      label: clamp(sg.label, 60),
      items: sg.items.map((item) => clamp(item, 40)).filter(Boolean).slice(0, 16),
    })),
    pdfUrl: (() => {
      const trimmed = (cv.pdfUrl ?? '').trim();
      if (!trimmed) return '';
      return normalizeCvPdfUrl(trimmed).isSafe ? clamp(trimmed, 1000) : '';
    })(),
    pdfFileName: clamp(cv.pdfFileName ?? '', 160),
    pdfSizeBytes: Math.max(0, Math.min(10485760, Math.round(cv.pdfSizeBytes ?? 0))),
    pdfUpdatedAtMs: Math.max(0, Math.round(cv.pdfUpdatedAtMs ?? 0)),
    preferUploadedPdf: cv.preferUploadedPdf !== false,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'siteSettings', 'cv'), payload);
    writeCache('public:cv', {
      ...cv,
      pdfUrl: payload.pdfUrl,
      pdfFileName: payload.pdfFileName,
      pdfSizeBytes: payload.pdfSizeBytes,
      pdfUpdatedAtMs: payload.pdfUpdatedAtMs,
      preferUploadedPdf: payload.preferUploadedPdf,
      updatedAtMs: Date.now(),
    });
    await logAdminActivity('Updated live CV', payload.fullName, 'cv');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export const CV_PDF_STORAGE_PATH = 'cv/praise-masunga-cv.pdf';

export interface UploadedCvPdfResult {
  url: string;
  fileName: string;
  sizeBytes: number;
  updatedAtMs: number;
}

export async function uploadCvPdfToStorage(file: File): Promise<UploadedCvPdfResult> {
  const storageRef = ref(storage, CV_PDF_STORAGE_PATH);
  try {
    await uploadBytes(storageRef, file, {
      contentType: 'application/pdf',
      customMetadata: {
        originalName: clamp(file.name, 120),
        uploadedBy: auth.currentUser?.email ?? 'admin',
      },
    });
    const url = await getDownloadURL(storageRef);
    const updatedAtMs = Date.now();
    await logAdminActivity('Uploaded CV PDF', clamp(file.name, 100), 'cv');
    return {
      url,
      fileName: clamp(file.name, 160),
      sizeBytes: file.size,
      updatedAtMs,
    };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'storage/unauthorized') {
      throw new Error(
        'STORAGE_UNAUTHORIZED: Firebase Storage blocked this upload. Enable Storage rules for /cv/** in Firebase Console, or paste a direct PDF link below (e.g. Google Drive or /cv.pdf).'
      );
    }
    if (code === 'storage/bucket-not-found' || code === 'storage/unknown') {
      throw new Error(
        'STORAGE_UNAVAILABLE: Firebase Storage is not initialized for this project yet. Enable Storage in Firebase Console, or paste a direct PDF link below (e.g. Google Drive or /cv.pdf).'
      );
    }
    if (code === 'storage/retry-limit-exceeded') {
      throw new Error(
        'STORAGE_NETWORK: Upload timed out. Check your connection or paste a hosted PDF link below.'
      );
    }
    throw new Error(
      err instanceof Error
        ? err.message
        : 'Unable to upload PDF right now. You can also paste a direct PDF link below.'
    );
  }
}

export async function removeCvPdfFromStorage(): Promise<void> {
  try {
    await deleteObject(ref(storage, CV_PDF_STORAGE_PATH));
  } catch {
    // Ignore if file was externally hosted or already deleted
  }
}

// ───────────────────────────────────────────────────────────────
// User Feedback CRUD + Offline Outbox Sync
// ───────────────────────────────────────────────────────────────

export interface SubmitFeedbackInput {
  category: FeedbackCategory;
  sentiment: 1 | 2 | 3 | 4 | 5;
  message: string;
  contactEmail: string;
  pageContext: string;
}

export async function submitUserFeedbackToFirestore(input: SubmitFeedbackInput): Promise<string> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured.');
  }
  const docId = sanitizeId(`fb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`);
  const cleanEmail = clamp(input.contactEmail, 160);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ? cleanEmail : '';
  const payload = {
    category: input.category,
    sentiment: Math.min(5, Math.max(1, Math.round(input.sentiment))) as 1 | 2 | 3 | 4 | 5,
    message: clamp(input.message, 1000),
    contactEmail: validEmail,
    pageContext: clamp(input.pageContext, 120),
    status: 'new' as FeedbackStatus,
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'userFeedback', docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `userFeedback/${docId}`);
  }
}

function mapFeedbackDoc(d: { id: string; data: () => Record<string, unknown> }): UserFeedbackRecord {
  const data = d.data();
  const s = Number(data.sentiment ?? 3);
  return {
    id: d.id,
    category: (data.category as FeedbackCategory) || 'other',
    sentiment: (Math.min(5, Math.max(1, Math.round(s))) as 1 | 2 | 3 | 4 | 5) || 3,
    message: String(data.message ?? ''),
    contactEmail: String(data.contactEmail ?? ''),
    pageContext: String(data.pageContext ?? ''),
    status: (data.status as FeedbackStatus) || 'new',
    adminNotes: String(data.adminNotes ?? ''),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export async function fetchUserFeedback(): Promise<UserFeedbackRecord[]> {
  const path = 'userFeedback';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(80));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapFeedbackDoc(d));
    writeCache('admin:feedback', items);
    return items;
  } catch (error) {
    const cached = readCache<UserFeedbackRecord[]>('admin:feedback');
    if (cached) return cached.data;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeUserFeedback(
  onData: (items: UserFeedbackRecord[], fromCache: boolean) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!isFirebaseConfigured) {
    const cached = readCache<UserFeedbackRecord[]>('admin:feedback');
    onData(cached?.data ?? [], true);
    return () => {};
  }
  const path = 'userFeedback';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapFeedbackDoc(d));
      writeCache('admin:feedback', items);
      onData(items, snap.metadata.fromCache);
    },
    (error) => {
      const cached = readCache<UserFeedbackRecord[]>('admin:feedback');
      if (cached) onData(cached.data, true);
      onError?.(error);
    }
  );
}

export async function updateFeedbackAdminFields(
  id: string,
  category: FeedbackCategory,
  patch: { status: FeedbackStatus; adminNotes: string }
): Promise<void> {
  const path = `userFeedback/${id}`;
  try {
    await updateDoc(doc(db, 'userFeedback', id), {
      status: patch.status,
      adminNotes: clamp(patch.adminNotes, 1000),
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity(`Marked feedback ${patch.status}`, category, 'feedback');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFeedbackRecord(id: string, category: FeedbackCategory): Promise<void> {
  const path = `userFeedback/${id}`;
  try {
    await deleteDoc(doc(db, 'userFeedback', id));
    await logAdminActivity('Deleted feedback entry', category, 'feedback');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function flushOfflineOutbox(): Promise<{ synced: number; remaining: number }> {
  if (!isFirebaseConfigured || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { synced: 0, remaining: getOfflineQueue().length };
  }
  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining: OfflineQueueItem[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      if (item.kind === 'brief') {
        await submitProjectBriefToFirestore(item.payload);
      } else {
        await submitUserFeedbackToFirestore(item.payload);
      }
      synced += 1;
    } catch {
      remaining.push(item);
    }
  }

  saveOfflineQueue(remaining);
  return { synced, remaining: remaining.length };
}

