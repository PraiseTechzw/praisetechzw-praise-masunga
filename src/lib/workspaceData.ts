import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, handleFirestoreError, OperationType } from './firebase';
import {
  logAdminActivity,
  sanitizePlatformList,
  sanitizeSafeHttpOrPath,
  type ManagedPlatformId,
} from './adminData';
import { readCache, writeCache } from './offlineCache';
import { sanitizeSubtasks, type TaskSubtask } from './projectOsExtras';

export type ProjectStage =
  | 'idea'
  | 'planning'
  | 'building'
  | 'testing'
  | 'shipping'
  | 'live'
  | 'paused'
  | 'archived';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done';
export type WorkspacePriority = 'urgent' | 'high' | 'medium' | 'low';
export type WorkspaceVisibility = 'public' | 'private' | 'concept';
export type WorkspaceCategory = 'Apps' | 'Games' | 'AI' | 'Web' | 'Tooling' | 'Idea';
export type TaskKind = 'feature' | 'bug' | 'idea' | 'release' | 'deploy' | 'docs' | 'design';

export interface WorkspaceProject {
  id: string;
  title: string;
  tagline: string;
  stage: ProjectStage;
  priority: WorkspacePriority;
  visibility: WorkspaceVisibility;
  category: WorkspaceCategory;
  repoSlug: string;
  repoUrl: string;
  liveUrl: string;
  releaseTag: string;
  targetDate: string;
  progress: number;
  stack: string[];
  platforms?: ManagedPlatformId[];
  screenshotUrl?: string;
  downloadUrl?: string;
  milestone?: string;
  hasDeploy: boolean;
  hasRelease: boolean;
  hasTag: boolean;
  hasReadme: boolean;
  hasTests: boolean;
  onPortfolio: boolean;
  notes: string;
  portfolioId: string;
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface WorkspaceTask {
  id: string;
  projectId: string;
  title: string;
  details: string;
  status: TaskStatus;
  priority: WorkspacePriority;
  kind: TaskKind;
  dueDate: string;
  githubRef: string;
  sprintId?: string;
  milestone?: string;
  subtasks?: TaskSubtask[];
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type UpsertWorkspaceProjectInput = Omit<
  WorkspaceProject,
  'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'
> & { id?: string };

export type UpsertWorkspaceTaskInput = Omit<
  WorkspaceTask,
  'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'
> & { id?: string };

export const PROJECT_STAGES: Array<{
  id: ProjectStage;
  label: string;
  color: string;
  board: boolean;
}> = [
  { id: 'idea', label: 'Ideas', color: '#A855F7', board: true },
  { id: 'planning', label: 'Planning', color: '#0EA5E9', board: true },
  { id: 'building', label: 'Building', color: '#4F6BFF', board: true },
  { id: 'testing', label: 'Testing', color: '#F59E0B', board: true },
  { id: 'shipping', label: 'Shipping', color: '#E6327C', board: true },
  { id: 'live', label: 'Live', color: '#22C55E', board: true },
  { id: 'paused', label: 'Paused', color: '#71717A', board: false },
  { id: 'archived', label: 'Archived', color: '#52525B', board: false },
];

export const TASK_STATUSES: Array<{ id: TaskStatus; label: string; color: string }> = [
  { id: 'backlog', label: 'Backlog', color: '#71717A' },
  { id: 'todo', label: 'To Do', color: '#0EA5E9' },
  { id: 'in_progress', label: 'In Progress', color: '#4F6BFF' },
  { id: 'review', label: 'Review', color: '#F59E0B' },
  { id: 'done', label: 'Done', color: '#22C55E' },
];

export const PRIORITY_META: Record<
  WorkspacePriority,
  { label: string; color: string; bg: string }
> = {
  urgent: { label: 'Urgent', color: '#FB7185', bg: 'rgba(244,63,94,0.16)' },
  high: { label: 'High', color: '#FBBF24', bg: 'rgba(245,158,11,0.16)' },
  medium: { label: 'Medium', color: '#60A5FA', bg: 'rgba(59,130,246,0.16)' },
  low: { label: 'Low', color: '#94A3B8', bg: 'rgba(148,163,184,0.14)' },
};

export const TASK_KIND_META: Record<TaskKind, { label: string; color: string }> = {
  feature: { label: 'Feature', color: '#4F6BFF' },
  bug: { label: 'Bug', color: '#F43F5E' },
  idea: { label: 'Idea', color: '#A855F7' },
  release: { label: 'Release', color: '#E6327C' },
  deploy: { label: 'Deploy', color: '#22C55E' },
  docs: { label: 'Docs', color: '#0EA5E9' },
  design: { label: 'Design', color: '#F59E0B' },
};

const WS_PROJECTS_CACHE = 'admin:ws-projects';
const WS_TASKS_CACHE = 'admin:ws-tasks';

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

function toMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    const fn = (val as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  return Date.now();
}

export function computeShipReadiness(p: WorkspaceProject): {
  score: number;
  done: number;
  total: number;
  missing: string[];
} {
  const checks: Array<{ ok: boolean; label: string; weight: number }> = [
    { ok: p.hasDeploy || Boolean(p.liveUrl.trim()), label: 'Deploy', weight: 25 },
    { ok: p.hasRelease, label: 'Release', weight: 25 },
    { ok: p.hasTag || Boolean(p.releaseTag.trim()), label: 'Tag', weight: 15 },
    { ok: p.hasReadme, label: 'README', weight: 10 },
    { ok: p.hasTests, label: 'Tests', weight: 10 },
    { ok: p.onPortfolio, label: 'Portfolio', weight: 15 },
  ];
  const score = checks.reduce((sum, c) => sum + (c.ok ? c.weight : 0), 0);
  const done = checks.filter((c) => c.ok).length;
  const missing = checks.filter((c) => !c.ok).map((c) => c.label);
  return { score, done, total: checks.length, missing };
}

function mapProjectDoc(d: { id: string; data: () => Record<string, unknown> }): WorkspaceProject {
  const data = d.data();
  return {
    id: d.id,
    title: String(data.title ?? 'Untitled'),
    tagline: String(data.tagline ?? ''),
    stage: (data.stage as ProjectStage) || 'idea',
    priority: (data.priority as WorkspacePriority) || 'medium',
    visibility: (data.visibility as WorkspaceVisibility) || 'concept',
    category: (data.category as WorkspaceCategory) || 'Web',
    repoSlug: String(data.repoSlug ?? ''),
    repoUrl: String(data.repoUrl ?? ''),
    liveUrl: String(data.liveUrl ?? ''),
    releaseTag: String(data.releaseTag ?? ''),
    targetDate: String(data.targetDate ?? ''),
    progress:
      typeof data.progress === 'number' && Number.isFinite(data.progress)
        ? Math.max(0, Math.min(100, Math.round(data.progress)))
        : 0,
    stack: Array.isArray(data.stack) ? data.stack.map(String).slice(0, 10) : [],
    platforms: sanitizePlatformList(data.platforms),
    screenshotUrl: sanitizeSafeHttpOrPath(data.screenshotUrl),
    downloadUrl: sanitizeSafeHttpOrPath(data.downloadUrl),
    milestone: String(data.milestone ?? ''),
    hasDeploy: Boolean(data.hasDeploy),
    hasRelease: Boolean(data.hasRelease),
    hasTag: Boolean(data.hasTag),
    hasReadme: Boolean(data.hasReadme),
    hasTests: Boolean(data.hasTests),
    onPortfolio: Boolean(data.onPortfolio),
    notes: String(data.notes ?? ''),
    portfolioId: String(data.portfolioId ?? ''),
    ownerId: String(data.ownerId ?? ''),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

function mapTaskDoc(d: { id: string; data: () => Record<string, unknown> }): WorkspaceTask {
  const data = d.data();
  return {
    id: d.id,
    projectId: String(data.projectId ?? ''),
    title: String(data.title ?? 'Untitled task'),
    details: String(data.details ?? ''),
    status: (data.status as TaskStatus) || 'todo',
    priority: (data.priority as WorkspacePriority) || 'medium',
    kind: (data.kind as TaskKind) || 'feature',
    dueDate: String(data.dueDate ?? ''),
    githubRef: String(data.githubRef ?? ''),
    sprintId: String(data.sprintId ?? ''),
    milestone: String(data.milestone ?? ''),
    subtasks: sanitizeSubtasks(data.subtasks),
    ownerId: String(data.ownerId ?? ''),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export function subscribeWorkspaceProjects(
  onData: (items: WorkspaceProject[], fromCache: boolean) => void
): () => void {
  const cached = readCache<WorkspaceProject[]>(WS_PROJECTS_CACHE);
  if (cached) onData(cached.data, true);
  if (!isFirebaseConfigured) return () => {};

  const q = query(collection(db, 'workspaceProjects'), orderBy('updatedAt', 'desc'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapProjectDoc(d));
      writeCache(WS_PROJECTS_CACHE, items);
      onData(items, snap.metadata.fromCache);
    },
    (err) => {
      console.warn('workspaceProjects subscription warning:', err.message);
    }
  );
}

export function subscribeWorkspaceTasks(
  onData: (items: WorkspaceTask[], fromCache: boolean) => void
): () => void {
  const cached = readCache<WorkspaceTask[]>(WS_TASKS_CACHE);
  if (cached) onData(cached.data, true);
  if (!isFirebaseConfigured) return () => {};

  const q = query(collection(db, 'workspaceTasks'), orderBy('updatedAt', 'desc'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapTaskDoc(d));
      writeCache(WS_TASKS_CACHE, items);
      onData(items, snap.metadata.fromCache);
    },
    (err) => {
      console.warn('workspaceTasks subscription warning:', err.message);
    }
  );
}

export async function saveWorkspaceProject(
  input: UpsertWorkspaceProjectInput,
  existing?: WorkspaceProject | null
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as admin to manage projects.');

  const isEdit = Boolean(existing?.id || input.id);
  const docId = isEdit
    ? sanitizeId(existing?.id || input.id || '')
    : sanitizeId(`${input.title}-${Date.now().toString(36).slice(-4)}`);
  const path = `workspaceProjects/${docId}`;

  const cleanStack = input.stack
    .map((s) => clamp(s, 32))
    .filter(Boolean)
    .slice(0, 10);

  const base = {
    title: clamp(input.title, 100) || 'Untitled Project',
    tagline: clamp(input.tagline, 180),
    stage: input.stage,
    priority: input.priority,
    visibility: input.visibility,
    category: input.category,
    repoSlug: clamp(input.repoSlug, 120),
    repoUrl: clamp(input.repoUrl, 240),
    liveUrl: clamp(input.liveUrl, 240),
    releaseTag: clamp(input.releaseTag, 60),
    targetDate: safeDate(input.targetDate),
    progress: Math.max(0, Math.min(100, Math.round(input.progress || 0))),
    stack: cleanStack,
    platforms: sanitizePlatformList(input.platforms ?? []),
    screenshotUrl: sanitizeSafeHttpOrPath(input.screenshotUrl ?? ''),
    downloadUrl: sanitizeSafeHttpOrPath(input.downloadUrl ?? ''),
    milestone: clamp(input.milestone ?? '', 80),
    hasDeploy: Boolean(input.hasDeploy),
    hasRelease: Boolean(input.hasRelease),
    hasTag: Boolean(input.hasTag),
    hasReadme: Boolean(input.hasReadme),
    hasTests: Boolean(input.hasTests),
    onPortfolio: Boolean(input.onPortfolio),
    notes: clamp(input.notes, 2000),
    portfolioId: clamp(input.portfolioId, 80),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isEdit && existing) {
      await updateDoc(doc(db, 'workspaceProjects', docId), base);
      await logAdminActivity('Updated workspace project', base.title, 'project');
    } else {
      await setDoc(doc(db, 'workspaceProjects', docId), {
        ...base,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
      await logAdminActivity('Created workspace project', base.title, 'project');
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function patchWorkspaceProject(
  project: WorkspaceProject,
  patch: Partial<Omit<WorkspaceProject, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>>
): Promise<void> {
  const path = `workspaceProjects/${project.id}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.title !== undefined) cleanPatch.title = clamp(patch.title, 100) || project.title;
  if (patch.tagline !== undefined) cleanPatch.tagline = clamp(patch.tagline, 180);
  if (patch.stage !== undefined) cleanPatch.stage = patch.stage;
  if (patch.priority !== undefined) cleanPatch.priority = patch.priority;
  if (patch.visibility !== undefined) cleanPatch.visibility = patch.visibility;
  if (patch.category !== undefined) cleanPatch.category = patch.category;
  if (patch.repoSlug !== undefined) cleanPatch.repoSlug = clamp(patch.repoSlug, 120);
  if (patch.repoUrl !== undefined) cleanPatch.repoUrl = clamp(patch.repoUrl, 240);
  if (patch.liveUrl !== undefined) cleanPatch.liveUrl = clamp(patch.liveUrl, 240);
  if (patch.releaseTag !== undefined) cleanPatch.releaseTag = clamp(patch.releaseTag, 60);
  if (patch.targetDate !== undefined) cleanPatch.targetDate = safeDate(patch.targetDate);
  if (patch.progress !== undefined) {
    cleanPatch.progress = Math.max(0, Math.min(100, Math.round(patch.progress)));
  }
  if (patch.stack !== undefined) {
    cleanPatch.stack = patch.stack.map((s) => clamp(s, 32)).filter(Boolean).slice(0, 10);
  }
  if (patch.platforms !== undefined) cleanPatch.platforms = sanitizePlatformList(patch.platforms);
  if (patch.screenshotUrl !== undefined) {
    cleanPatch.screenshotUrl = sanitizeSafeHttpOrPath(patch.screenshotUrl);
  }
  if (patch.downloadUrl !== undefined) {
    cleanPatch.downloadUrl = sanitizeSafeHttpOrPath(patch.downloadUrl);
  }
  if (patch.milestone !== undefined) cleanPatch.milestone = clamp(patch.milestone, 80);
  if (patch.hasDeploy !== undefined) cleanPatch.hasDeploy = Boolean(patch.hasDeploy);
  if (patch.hasRelease !== undefined) cleanPatch.hasRelease = Boolean(patch.hasRelease);
  if (patch.hasTag !== undefined) cleanPatch.hasTag = Boolean(patch.hasTag);
  if (patch.hasReadme !== undefined) cleanPatch.hasReadme = Boolean(patch.hasReadme);
  if (patch.hasTests !== undefined) cleanPatch.hasTests = Boolean(patch.hasTests);
  if (patch.onPortfolio !== undefined) cleanPatch.onPortfolio = Boolean(patch.onPortfolio);
  if (patch.notes !== undefined) cleanPatch.notes = clamp(patch.notes, 2000);
  if (patch.portfolioId !== undefined) cleanPatch.portfolioId = clamp(patch.portfolioId, 80);

  try {
    await updateDoc(doc(db, 'workspaceProjects', project.id), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkspaceProject(project: WorkspaceProject): Promise<void> {
  const path = `workspaceProjects/${project.id}`;
  try {
    await deleteDoc(doc(db, 'workspaceProjects', project.id));
    await logAdminActivity('Deleted workspace project', clamp(project.title, 80), 'project');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveWorkspaceTask(
  input: UpsertWorkspaceTaskInput,
  existing?: WorkspaceTask | null
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as admin to manage tasks.');

  const isEdit = Boolean(existing?.id || input.id);
  const docId = isEdit
    ? sanitizeId(existing?.id || input.id || '')
    : sanitizeId(`tsk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `workspaceTasks/${docId}`;

  const base = {
    projectId: clamp(input.projectId, 80),
    title: clamp(input.title, 140) || 'Untitled Task',
    details: clamp(input.details, 1000),
    status: input.status,
    priority: input.priority,
    kind: input.kind,
    dueDate: safeDate(input.dueDate),
    githubRef: clamp(input.githubRef, 200),
    sprintId: clamp(input.sprintId ?? '', 80),
    milestone: clamp(input.milestone ?? '', 80),
    subtasks: sanitizeSubtasks(input.subtasks ?? []),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isEdit && existing) {
      await updateDoc(doc(db, 'workspaceTasks', docId), base);
    } else {
      await setDoc(doc(db, 'workspaceTasks', docId), {
        ...base,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function patchWorkspaceTask(
  task: WorkspaceTask,
  patch: Partial<Omit<WorkspaceTask, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>>
): Promise<void> {
  const path = `workspaceTasks/${task.id}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.projectId !== undefined) cleanPatch.projectId = clamp(patch.projectId, 80);
  if (patch.title !== undefined) cleanPatch.title = clamp(patch.title, 140) || task.title;
  if (patch.details !== undefined) cleanPatch.details = clamp(patch.details, 1000);
  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.priority !== undefined) cleanPatch.priority = patch.priority;
  if (patch.kind !== undefined) cleanPatch.kind = patch.kind;
  if (patch.dueDate !== undefined) cleanPatch.dueDate = safeDate(patch.dueDate);
  if (patch.githubRef !== undefined) cleanPatch.githubRef = clamp(patch.githubRef, 200);
  if (patch.sprintId !== undefined) cleanPatch.sprintId = clamp(patch.sprintId, 80);
  if (patch.milestone !== undefined) cleanPatch.milestone = clamp(patch.milestone, 80);
  if (patch.subtasks !== undefined) cleanPatch.subtasks = sanitizeSubtasks(patch.subtasks);

  try {
    await updateDoc(doc(db, 'workspaceTasks', task.id), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkspaceTask(task: WorkspaceTask): Promise<void> {
  const path = `workspaceTasks/${task.id}`;
  try {
    await deleteDoc(doc(db, 'workspaceTasks', task.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function csvCell(val: unknown): string {
  const str = String(val ?? '');
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function exportWorkspaceCsv(projects: WorkspaceProject[], tasks: WorkspaceTask[]): void {
  const headers = [
    'Title',
    'Stage',
    'Priority',
    'Visibility',
    'Category',
    'Repo',
    'Deploy URL',
    'Release Tag',
    'Target Date',
    'Progress %',
    'Ship Score %',
    'Missing',
    'Open Tasks',
    'Done Tasks',
    'Stack',
  ];
  const rows = projects.map((p) => {
    const r = computeShipReadiness(p);
    const linked = tasks.filter((t) => t.projectId === p.id);
    return [
      p.title,
      p.stage,
      p.priority,
      p.visibility,
      p.category,
      p.repoSlug || p.repoUrl,
      p.liveUrl,
      p.releaseTag,
      p.targetDate,
      p.progress,
      r.score,
      r.missing.join(' | '),
      linked.filter((t) => t.status !== 'done').length,
      linked.filter((t) => t.status === 'done').length,
      p.stack.join(' / '),
    ];
  });
  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `praisetechzw-project-os-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
