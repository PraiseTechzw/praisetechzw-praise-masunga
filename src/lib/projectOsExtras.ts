import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, handleFirestoreError, OperationType } from './firebase';
import { logAdminActivity, sanitizeSafeHttpOrPath } from './adminData';
import { readCache, writeCache } from './offlineCache';

export interface TaskSubtask {
  id: string;
  title: string;
  done: boolean;
}

export type SprintStatus = 'planned' | 'active' | 'completed';

export interface WorkspaceSprint {
  id: string;
  name: string;
  goal: string;
  status: SprintStatus;
  startDate: string;
  endDate: string;
  milestoneTag: string;
  projectIds: string[];
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type UpsertWorkspaceSprintInput = Omit<
  WorkspaceSprint,
  'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'
> & { id?: string };

export type ChangelogCategory = 'release' | 'feature' | 'improvement' | 'fix' | 'milestone';

export interface ChangelogEntry {
  id: string;
  title: string;
  version: string;
  category: ChangelogCategory;
  summary: string;
  highlights: string[];
  projectName: string;
  projectUrl: string;
  releaseUrl: string;
  dateKey: string;
  published: boolean;
  pinned: boolean;
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type UpsertChangelogInput = Omit<
  ChangelogEntry,
  'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'
> & { id?: string };

export const CHANGELOG_CATEGORY_META: Record<
  ChangelogCategory,
  { label: string; color: string; bg: string }
> = {
  release: { label: 'Release', color: '#38BDF8', bg: 'rgba(56,189,248,0.16)' },
  feature: { label: 'Feature', color: '#A78BFA', bg: 'rgba(167,139,250,0.16)' },
  improvement: { label: 'Polish', color: '#34D399', bg: 'rgba(52,211,153,0.16)' },
  fix: { label: 'Fix', color: '#FB7185', bg: 'rgba(251,113,133,0.16)' },
  milestone: { label: 'Milestone', color: '#FBBF24', bg: 'rgba(251,191,36,0.16)' },
};

const SPRINTS_CACHE_KEY = 'admin:ws-sprints-v1';
const CHANGELOG_CACHE_KEY = 'admin:changelog-v1';
const PUBLIC_CHANGELOG_CACHE_KEY = 'public:changelog-v1';

const sprintListeners = new Set<(items: WorkspaceSprint[], fromCache: boolean) => void>();
const changelogListeners = new Set<(items: ChangelogEntry[], fromCache: boolean) => void>();

function clamp(str: string, max: number): string {
  return (str ?? '').trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || `item-${Date.now().toString(36)}`
  );
}

function safeDate(raw?: string): string {
  const s = (raw ?? '').trim();
  return /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s) ? s : '';
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function toMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    const fn = (val as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  return Date.now();
}

export function sanitizeSubtasks(raw: unknown): TaskSubtask[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 20)
    .map((item, idx) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      const title = clamp(String(obj.title ?? ''), 120);
      if (!title) return null;
      return {
        id: sanitizeId(String(obj.id ?? `sub-${idx}-${Date.now().toString(36)}`)),
        title,
        done: Boolean(obj.done),
      };
    })
    .filter((s): s is TaskSubtask => Boolean(s));
}

export const DEFAULT_CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    id: 'project-os-upgrade',
    title: 'Project OS: Sprints, Subtasks & Command Palette',
    version: 'v2.4.0',
    category: 'feature',
    summary:
      'Upgraded the internal Project OS studio with sprint cycles, release milestone tracking, task detail drawers with interactive subtasks, a Cmd/Ctrl+K command palette, and server-side GitHub proxying for private repos.',
    highlights: [
      'Global Cmd/Ctrl+K command palette across portfolio and admin',
      'Sprint cycles with milestone progress bars and linked projects',
      'Task detail drawer with due dates, subtasks, and GitHub refs',
      'Server-side /api/github proxy keeping tokens off the browser',
      'Streamlined mobile bottom navigation inside Admin',
    ],
    projectName: 'PraiseTechzw Portfolio',
    projectUrl: 'https://www.praisetechzw.co.zw/',
    releaseUrl: 'https://github.com/PraiseTechzw',
    dateKey: '2026-12-30',
    published: true,
    pinned: true,
    ownerId: 'system',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  },
  {
    id: 'airlink-encrypted-p2p',
    title: 'AirLink Encrypted P2P File Sharing',
    version: 'v1.4.0',
    category: 'release',
    summary:
      'Offline-first peer-to-peer file sharing engineered for fast local transfers without relying on cloud relays or cellular data bundles.',
    highlights: [
      'Encrypted device-to-device discovery and transfers',
      'Cross-platform Android and desktop build pipeline',
      'Direct GitHub Release artifact sync on project detail drawer',
    ],
    projectName: 'AirLink',
    projectUrl: 'https://www.praisetechzw.co.zw/',
    releaseUrl: 'https://github.com/PraiseTechzw',
    dateKey: '2026-11-18',
    published: true,
    pinned: false,
    ownerId: 'system',
    createdAtMs: Date.now() - 86400000 * 42,
    updatedAtMs: Date.now() - 86400000 * 42,
  },
  {
    id: 'wordverse-900-stages',
    title: 'WordVerse Reaches 90 Word Games & 900 Stages',
    version: 'v1.2.0',
    category: 'milestone',
    summary:
      'Expanded WordVerse with structured progression across ninety offline-ready puzzle challenges and tuned mobile touch feedback.',
    highlights: [
      '90 word game modes spanning 900 progressive stages',
      'Offline-first local persistence with zero data required',
    ],
    projectName: 'WordVerse',
    projectUrl: 'https://www.praisetechzw.co.zw/',
    releaseUrl: 'https://github.com/PraiseTechzw',
    dateKey: '2026-10-05',
    published: true,
    pinned: false,
    ownerId: 'system',
    createdAtMs: Date.now() - 86400000 * 86,
    updatedAtMs: Date.now() - 86400000 * 86,
  },
];

function notifySprintListeners(items: WorkspaceSprint[], fromCache: boolean): void {
  writeCache(SPRINTS_CACHE_KEY, items);
  sprintListeners.forEach((fn) => fn(items, fromCache));
}

function notifyChangelogListeners(items: ChangelogEntry[], fromCache: boolean): void {
  writeCache(CHANGELOG_CACHE_KEY, items);
  changelogListeners.forEach((fn) => fn(items, fromCache));
}

function mapSprintDoc(d: { id: string; data: () => Record<string, unknown> }): WorkspaceSprint {
  const data = d.data();
  return {
    id: d.id,
    name: String(data.name ?? 'Untitled Sprint'),
    goal: String(data.goal ?? ''),
    status: (data.status as SprintStatus) || 'planned',
    startDate: String(data.startDate ?? ''),
    endDate: String(data.endDate ?? ''),
    milestoneTag: String(data.milestoneTag ?? ''),
    projectIds: Array.isArray(data.projectIds) ? data.projectIds.map(String).slice(0, 20) : [],
    ownerId: String(data.ownerId ?? ''),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

function mapChangelogDoc(d: { id: string; data: () => Record<string, unknown> }): ChangelogEntry {
  const data = d.data();
  return {
    id: d.id,
    title: String(data.title ?? 'Untitled update'),
    version: String(data.version ?? ''),
    category: (data.category as ChangelogCategory) || 'release',
    summary: String(data.summary ?? ''),
    highlights: Array.isArray(data.highlights)
      ? data.highlights.map((h) => clamp(String(h), 180)).filter(Boolean).slice(0, 12)
      : [],
    projectName: String(data.projectName ?? ''),
    projectUrl: sanitizeSafeHttpOrPath(data.projectUrl, 300),
    releaseUrl: sanitizeSafeHttpOrPath(data.releaseUrl, 300),
    dateKey: safeDate(String(data.dateKey ?? '')) || todayKey(),
    published: Boolean(data.published),
    pinned: Boolean(data.pinned),
    ownerId: String(data.ownerId ?? ''),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

function readLocalSprints(): WorkspaceSprint[] {
  return readCache<WorkspaceSprint[]>(SPRINTS_CACHE_KEY)?.data ?? [];
}

function readLocalChangelog(): ChangelogEntry[] {
  const cached = readCache<ChangelogEntry[]>(CHANGELOG_CACHE_KEY)?.data;
  if (cached && cached.length > 0) return cached;
  return DEFAULT_CHANGELOG_ENTRIES;
}

export function subscribeWorkspaceSprints(
  onData: (items: WorkspaceSprint[], fromCache: boolean) => void
): () => void {
  sprintListeners.add(onData);
  const local = readLocalSprints();
  onData(local, true);

  if (!isFirebaseConfigured) {
    return () => {
      sprintListeners.delete(onData);
    };
  }

  const q = query(collection(db, 'workspaceSprints'), orderBy('updatedAt', 'desc'), limit(40));
  const unsub = onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapSprintDoc(d));
      writeCache(SPRINTS_CACHE_KEY, items);
      onData(items, snap.metadata.fromCache);
    },
    (err) => {
      console.warn('workspaceSprints subscription warning:', err.message);
    }
  );
  return () => {
    sprintListeners.delete(onData);
    unsub();
  };
}

export async function saveWorkspaceSprint(
  input: UpsertWorkspaceSprintInput,
  existing?: WorkspaceSprint | null
): Promise<string> {
  const isEdit = Boolean(existing?.id || input.id);
  const docId = isEdit
    ? sanitizeId(existing?.id || input.id || '')
    : sanitizeId(`spr-${input.name}-${Date.now().toString(36).slice(-4)}`);
  const cleanProjectIds = Array.from(new Set(input.projectIds.map(String).filter(Boolean))).slice(
    0,
    20
  );

  if (!isFirebaseConfigured || !auth?.currentUser?.uid) {
    const list = readLocalSprints();
    const now = Date.now();
    const nextRecord: WorkspaceSprint = {
      id: docId,
      name: clamp(input.name, 100) || 'Sprint Cycle',
      goal: clamp(input.goal, 400),
      status: input.status,
      startDate: safeDate(input.startDate),
      endDate: safeDate(input.endDate),
      milestoneTag: clamp(input.milestoneTag, 60),
      projectIds: cleanProjectIds,
      ownerId: existing?.ownerId || 'local',
      createdAtMs: existing?.createdAtMs || now,
      updatedAtMs: now,
    };
    const nextList = isEdit
      ? list.map((s) => (s.id === docId ? nextRecord : s))
      : [nextRecord, ...list];
    notifySprintListeners(nextList, true);
    return docId;
  }

  const uid = auth.currentUser.uid;
  const path = `workspaceSprints/${docId}`;
  const payload = {
    name: clamp(input.name, 100) || 'Sprint Cycle',
    goal: clamp(input.goal, 400),
    status: input.status,
    startDate: safeDate(input.startDate),
    endDate: safeDate(input.endDate),
    milestoneTag: clamp(input.milestoneTag, 60),
    projectIds: cleanProjectIds,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isEdit && existing) {
      await updateDoc(doc(db, 'workspaceSprints', docId), payload);
      await logAdminActivity('Updated sprint', payload.name, 'sprint');
    } else {
      await setDoc(doc(db, 'workspaceSprints', docId), {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
      await logAdminActivity('Created sprint', payload.name, 'sprint');
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteWorkspaceSprint(sprint: WorkspaceSprint): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser?.uid) {
    const next = readLocalSprints().filter((s) => s.id !== sprint.id);
    notifySprintListeners(next, true);
    return;
  }
  const path = `workspaceSprints/${sprint.id}`;
  try {
    await deleteDoc(doc(db, 'workspaceSprints', sprint.id));
    await logAdminActivity('Deleted sprint', clamp(sprint.name, 80), 'sprint');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeChangelogEntries(
  onData: (items: ChangelogEntry[], fromCache: boolean) => void
): () => void {
  changelogListeners.add(onData);
  onData(readLocalChangelog(), true);

  if (!isFirebaseConfigured) {
    return () => {
      changelogListeners.delete(onData);
    };
  }

  const q = query(collection(db, 'changelogEntries'), orderBy('dateKey', 'desc'), limit(60));
  const unsub = onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapChangelogDoc(d));
      writeCache(CHANGELOG_CACHE_KEY, items);
      writeCache(
        PUBLIC_CHANGELOG_CACHE_KEY,
        items.filter((e) => e.published)
      );
      onData(items, snap.metadata.fromCache);
    },
    (err) => {
      console.warn('changelogEntries subscription warning:', err.message);
    }
  );
  return () => {
    changelogListeners.delete(onData);
    unsub();
  };
}

export async function fetchPublishedChangelogPublic(): Promise<ChangelogEntry[]> {
  if (!isFirebaseConfigured) {
    const local = readLocalChangelog().filter((e) => e.published);
    return local.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.dateKey.localeCompare(a.dateKey));
  }
  try {
    const q = query(
      collection(db, 'changelogEntries'),
      where('published', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    const items = snap.docs
      .map((d) => mapChangelogDoc(d))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.dateKey.localeCompare(a.dateKey));
    writeCache(PUBLIC_CHANGELOG_CACHE_KEY, items);
    return items.length > 0 ? items : DEFAULT_CHANGELOG_ENTRIES;
  } catch {
    const cached = readCache<ChangelogEntry[]>(PUBLIC_CHANGELOG_CACHE_KEY)?.data;
    return cached && cached.length > 0 ? cached : DEFAULT_CHANGELOG_ENTRIES;
  }
}

export async function saveChangelogEntry(
  input: UpsertChangelogInput,
  existing?: ChangelogEntry | null
): Promise<string> {
  const isEdit = Boolean(existing?.id || input.id);
  const docId = isEdit
    ? sanitizeId(existing?.id || input.id || '')
    : sanitizeId(`cl-${input.title}-${Date.now().toString(36).slice(-4)}`);
  const cleanHighlights = input.highlights
    .map((h) => clamp(h, 180))
    .filter(Boolean)
    .slice(0, 12);
  const safeDateKey = safeDate(input.dateKey) || todayKey();

  if (!isFirebaseConfigured || !auth?.currentUser?.uid) {
    const list = readLocalChangelog();
    const now = Date.now();
    const nextRecord: ChangelogEntry = {
      id: docId,
      title: clamp(input.title, 120) || 'Release Update',
      version: clamp(input.version, 40),
      category: input.category,
      summary: clamp(input.summary, 1200) || 'Update shipped.',
      highlights: cleanHighlights,
      projectName: clamp(input.projectName, 80),
      projectUrl: sanitizeSafeHttpOrPath(input.projectUrl, 300),
      releaseUrl: sanitizeSafeHttpOrPath(input.releaseUrl, 300),
      dateKey: safeDateKey,
      published: Boolean(input.published),
      pinned: Boolean(input.pinned),
      ownerId: existing?.ownerId || 'local',
      createdAtMs: existing?.createdAtMs || now,
      updatedAtMs: now,
    };
    const nextList = isEdit
      ? list.map((e) => (e.id === docId ? nextRecord : e))
      : [nextRecord, ...list];
    notifyChangelogListeners(nextList, true);
    writeCache(
      PUBLIC_CHANGELOG_CACHE_KEY,
      nextList.filter((e) => e.published)
    );
    return docId;
  }

  const uid = auth.currentUser.uid;
  const path = `changelogEntries/${docId}`;
  const payload = {
    title: clamp(input.title, 120) || 'Release Update',
    version: clamp(input.version, 40),
    category: input.category,
    summary: clamp(input.summary, 1200) || 'Update shipped.',
    highlights: cleanHighlights,
    projectName: clamp(input.projectName, 80),
    projectUrl: sanitizeSafeHttpOrPath(input.projectUrl, 300),
    releaseUrl: sanitizeSafeHttpOrPath(input.releaseUrl, 300),
    dateKey: safeDateKey,
    published: Boolean(input.published),
    pinned: Boolean(input.pinned),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isEdit && existing) {
      await updateDoc(doc(db, 'changelogEntries', docId), payload);
      await logAdminActivity('Updated changelog entry', payload.title, 'changelog');
    } else {
      await setDoc(doc(db, 'changelogEntries', docId), {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
      await logAdminActivity('Published changelog entry', payload.title, 'changelog');
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteChangelogEntry(entry: ChangelogEntry): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser?.uid) {
    const next = readLocalChangelog().filter((e) => e.id !== entry.id);
    notifyChangelogListeners(next, true);
    writeCache(
      PUBLIC_CHANGELOG_CACHE_KEY,
      next.filter((e) => e.published)
    );
    return;
  }
  const path = `changelogEntries/${entry.id}`;
  try {
    await deleteDoc(doc(db, 'changelogEntries', entry.id));
    await logAdminActivity('Deleted changelog entry', clamp(entry.title, 80), 'changelog');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
