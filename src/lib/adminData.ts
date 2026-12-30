import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  Timestamp,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';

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
  kind: 'brief' | 'project' | 'system' | 'auth';
  actorEmail: string;
  createdAtMs: number;
}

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
  if (!auth.currentUser) return;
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

export async function fetchBriefs(): Promise<CloudProjectBrief[]> {
  const path = 'projectBriefs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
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
        contactMethod:
          data.contactMethod === 'WhatsApp / Phone' || data.contactMethod === 'Either'
            ? data.contactMethod
            : 'Email',
        status: (data.status as BriefStatus) || 'new',
        priority: (data.priority as BriefPriority) || 'normal',
        adminNotes: String(data.adminNotes ?? ''),
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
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
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        subtitle: String(data.subtitle ?? ''),
        category: (data.category as ManagedProjectRecord['category']) || 'Web',
        group: data.group === 'product' ? 'product' : 'platform',
        status: (data.status as ManagedProjectRecord['status']) || 'In Progress',
        year: String(data.year ?? '2026'),
        summary: String(data.summary ?? ''),
        stack: Array.isArray(data.stack) ? data.stack.map(String) : [],
        liveUrl: String(data.liveUrl ?? ''),
        published: Boolean(data.published),
        featured: Boolean(data.featured),
        ownerId: String(data.ownerId ?? ''),
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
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
  published: boolean;
  featured: boolean;
}

export async function saveManagedProject(
  input: UpsertProjectInput,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Must be signed in to manage projects.');

  const safeStack = input.stack.map((s) => clamp(s, 40)).filter(Boolean).slice(0, 10);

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
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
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
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
