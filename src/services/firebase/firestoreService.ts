import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
} from './config';
import { handleFirestoreError, OperationType } from './errors';
import type {
  AdminSettings,
  AppLanguage,
  ContentDocument,
  ContentLength,
  ContentTemplate,
  ErrorLogItem,
  GenerationHistoryItem,
  NotificationItem,
  PromptEntry,
  ThemeMode,
  UserPreference,
  UserProfile,
} from '../../types';

function createValidId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
}

function clamp(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'string') return new Date(ts).getTime() || 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const ref = doc(db, 'users', params.uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return existing.data() as UserProfile;
    }

    const payload: UserProfile = {
      uid: clamp(params.uid, 128),
      email: clamp(params.email, 254),
      displayName: clamp(params.displayName || params.email.split('@')[0] || 'Writer', 120),
      ...(params.photoURL ? { photoURL: clamp(params.photoURL, 512) } : {}),
      role: 'user',
      status: 'active',
      preferredLanguage: 'English',
      defaultTone: 'Professional',
      defaultLength: 'Medium',
      theme: 'light',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const created = await getDoc(ref);
    return created.exists() ? (created.data() as UserProfile) : payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    displayName?: string;
    photoURL?: string;
    preferredLanguage?: AppLanguage;
    defaultTone?: string;
    defaultLength?: ContentLength;
    theme?: ThemeMode;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.displayName !== undefined) payload.displayName = clamp(updates.displayName, 120) || 'Writer';
    if (updates.photoURL !== undefined) payload.photoURL = clamp(updates.photoURL, 512);
    if (updates.preferredLanguage !== undefined) payload.preferredLanguage = updates.preferredLanguage;
    if (updates.defaultTone !== undefined) payload.defaultTone = clamp(updates.defaultTone, 60);
    if (updates.defaultLength !== undefined) payload.defaultLength = updates.defaultLength;
    if (updates.theme !== undefined) payload.theme = updates.theme;

    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsAdminUser(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (emailVerified && email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getUserPreferences(uid: string): Promise<UserPreference | null> {
  const path = `user_preferences/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'user_preferences', uid));
    return snap.exists() ? (snap.data() as UserPreference) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPreferences(
  uid: string,
  prefs: Partial<Omit<UserPreference, 'userId' | 'updatedAt'>>
): Promise<void> {
  const path = `user_preferences/${uid}`;
  try {
    const ref = doc(db, 'user_preferences', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const updatePayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (prefs.preferredLanguage !== undefined) {
        updatePayload.preferredLanguage = prefs.preferredLanguage;
      }
      if (prefs.defaultTone !== undefined) {
        updatePayload.defaultTone = clamp(prefs.defaultTone || 'Professional', 60);
      }
      if (prefs.defaultLength !== undefined) {
        updatePayload.defaultLength = prefs.defaultLength;
      }
      if (prefs.theme !== undefined) {
        updatePayload.theme = prefs.theme;
      }
      if (prefs.emailNotifications !== undefined) {
        updatePayload.emailNotifications = Boolean(prefs.emailNotifications);
      }
      if (prefs.productUpdates !== undefined) {
        updatePayload.productUpdates = Boolean(prefs.productUpdates);
      }
      await updateDoc(ref, updatePayload);
    } else {
      await setDoc(ref, {
        userId: uid,
        preferredLanguage: prefs.preferredLanguage || 'English',
        defaultTone: clamp(prefs.defaultTone || 'Professional', 60),
        defaultLength: prefs.defaultLength || 'Long',
        theme: prefs.theme || 'light',
        emailNotifications: prefs.emailNotifications ?? true,
        productUpdates: prefs.productUpdates ?? true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Documents CRUD
export async function listUserDocuments(uid: string): Promise<ContentDocument[]> {
  const path = 'documents';
  try {
    const q = query(
      collection(db, 'documents'),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<ContentDocument, 'id'>), id: d.id }))
      .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt))
      .slice(0, 50);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDocument(params: {
  userId: string;
  title: string;
  content: string;
  toolId: string;
  toolName: string;
  category: string;
  language: AppLanguage;
  tone?: string;
}): Promise<ContentDocument> {
  const id = createValidId('doc');
  const path = `documents/${id}`;
  const cleanContent = clamp(params.content, 100000);
  const words = cleanContent ? cleanContent.split(/\s+/).filter(Boolean).length : 0;
  const chars = cleanContent.length;

  try {
    const payload = {
      userId: clamp(params.userId, 128),
      title: clamp(params.title, 200) || 'Untitled Document',
      content: cleanContent || ' ',
      toolId: clamp(params.toolId, 100),
      toolName: clamp(params.toolName, 120),
      category: clamp(params.category, 80),
      language: params.language,
      tone: clamp(params.tone || 'Professional', 60),
      wordCount: words,
      charCount: chars,
      isFavorite: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'documents', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSavedDocument(
  id: string,
  updates: {
    title?: string;
    content?: string;
    tone?: string;
    language?: AppLanguage;
    isFavorite?: boolean;
  }
): Promise<void> {
  const path = `documents/${id}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.title !== undefined) payload.title = clamp(updates.title, 200) || 'Untitled Document';
    if (updates.content !== undefined) {
      const cleanContent = clamp(updates.content, 100000) || ' ';
      payload.content = cleanContent;
      payload.wordCount = cleanContent.split(/\s+/).filter(Boolean).length;
      payload.charCount = cleanContent.length;
    }
    if (updates.tone !== undefined) payload.tone = clamp(updates.tone, 60);
    if (updates.language !== undefined) payload.language = updates.language;
    if (updates.isFavorite !== undefined) payload.isFavorite = updates.isFavorite;

    await updateDoc(doc(db, 'documents', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSavedDocument(id: string): Promise<void> {
  const path = `documents/${id}`;
  try {
    await deleteDoc(doc(db, 'documents', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Generation History
export async function listGenerationHistory(uid: string): Promise<GenerationHistoryItem[]> {
  const path = 'generation_history';
  try {
    const q = query(
      collection(db, 'generation_history'),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<GenerationHistoryItem, 'id'>), id: d.id }))
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt))
      .slice(0, 50);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logGenerationHistory(params: {
  userId: string;
  toolId: string;
  toolName: string;
  category: string;
  language: AppLanguage;
  promptSummary?: string;
  outputPreview?: string;
  wordCount?: number;
}): Promise<void> {
  const id = createValidId('hist');
  const path = `generation_history/${id}`;
  try {
    await setDoc(doc(db, 'generation_history', id), {
      userId: clamp(params.userId, 128),
      toolId: clamp(params.toolId, 100),
      toolName: clamp(params.toolName, 120),
      category: clamp(params.category, 80),
      language: params.language,
      promptSummary: clamp(params.promptSummary || '', 400),
      outputPreview: clamp(params.outputPreview || '', 600),
      wordCount: params.wordCount ?? 0,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteHistoryItem(id: string): Promise<void> {
  const path = `generation_history/${id}`;
  try {
    await deleteDoc(doc(db, 'generation_history', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Templates
export async function listTemplates(uid: string): Promise<ContentTemplate[]> {
  const path = 'templates';
  try {
    const [systemSnap, userSnap] = await Promise.all([
      getDocs(query(collection(db, 'templates'), where('isSystem', '==', true), limit(50))),
      getDocs(query(collection(db, 'templates'), where('userId', '==', uid), limit(50))),
    ]);
    const map = new Map<string, ContentTemplate>();
    systemSnap.docs.forEach((d) => map.set(d.id, { ...(d.data() as Omit<ContentTemplate, 'id'>), id: d.id }));
    userSnap.docs.forEach((d) => map.set(d.id, { ...(d.data() as Omit<ContentTemplate, 'id'>), id: d.id }));
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTemplate(params: {
  userId: string;
  title: string;
  description?: string;
  category: ContentTemplate['category'];
  toolId: string;
  body: string;
  language?: AppLanguage;
  isSystem?: boolean;
}): Promise<ContentTemplate> {
  const id = createValidId('tpl');
  const path = `templates/${id}`;
  try {
    const payload = {
      userId: clamp(params.userId, 128),
      title: clamp(params.title, 160),
      description: clamp(params.description || '', 500),
      category: params.category,
      toolId: clamp(params.toolId, 100),
      body: clamp(params.body, 15000),
      language: params.language || ('English' as AppLanguage),
      isSystem: Boolean(params.isSystem),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'templates', id), payload);
    return { ...payload, id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTemplate(
  id: string,
  updates: Partial<Pick<ContentTemplate, 'title' | 'description' | 'category' | 'toolId' | 'body' | 'language'>>
): Promise<void> {
  const path = `templates/${id}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) payload.title = clamp(updates.title, 160);
    if (updates.description !== undefined) payload.description = clamp(updates.description, 500);
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.toolId !== undefined) payload.toolId = clamp(updates.toolId, 100);
    if (updates.body !== undefined) payload.body = clamp(updates.body, 15000);
    if (updates.language !== undefined) payload.language = updates.language;
    await updateDoc(doc(db, 'templates', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTemplate(id: string): Promise<void> {
  const path = `templates/${id}`;
  try {
    await deleteDoc(doc(db, 'templates', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Prompt Library
export async function listPrompts(uid: string): Promise<PromptEntry[]> {
  const path = 'prompt_library';
  try {
    const [systemSnap, userSnap] = await Promise.all([
      getDocs(query(collection(db, 'prompt_library'), where('isSystem', '==', true), limit(50))),
      getDocs(query(collection(db, 'prompt_library'), where('userId', '==', uid), limit(50))),
    ]);
    const map = new Map<string, PromptEntry>();
    systemSnap.docs.forEach((d) => map.set(d.id, { ...(d.data() as Omit<PromptEntry, 'id'>), id: d.id }));
    userSnap.docs.forEach((d) => map.set(d.id, { ...(d.data() as Omit<PromptEntry, 'id'>), id: d.id }));
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPromptEntry(params: {
  userId: string;
  title: string;
  category: string;
  platform: string;
  topic?: string;
  language?: AppLanguage;
  tone?: string;
  promptText: string;
  isSystem?: boolean;
}): Promise<PromptEntry> {
  const id = createValidId('prm');
  const path = `prompt_library/${id}`;
  try {
    const payload = {
      userId: clamp(params.userId, 128),
      title: clamp(params.title, 160),
      category: clamp(params.category, 80),
      platform: clamp(params.platform, 60),
      topic: clamp(params.topic || '', 400),
      language: params.language || ('English' as AppLanguage),
      tone: clamp(params.tone || 'Expert', 60),
      promptText: clamp(params.promptText, 20000),
      isSystem: Boolean(params.isSystem),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'prompt_library', id), payload);
    return { ...payload, id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePromptEntry(id: string): Promise<void> {
  const path = `prompt_library/${id}`;
  try {
    await deleteDoc(doc(db, 'prompt_library', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Notifications
export async function listNotifications(uid: string): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const [personalSnap, globalSnap] = await Promise.all([
      getDocs(query(collection(db, 'notifications'), where('userId', '==', uid), limit(30))),
      getDocs(query(collection(db, 'notifications'), where('userId', '==', 'all'), limit(20))),
    ]);
    const list: NotificationItem[] = [];
    personalSnap.docs.forEach((d) => list.push({ ...(d.data() as Omit<NotificationItem, 'id'>), id: d.id }));
    globalSnap.docs.forEach((d) => list.push({ ...(d.data() as Omit<NotificationItem, 'id'>), id: d.id }));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createAnnouncement(params: {
  title: string;
  message: string;
  type?: NotificationItem['type'];
  userId?: string;
}): Promise<void> {
  const id = createValidId('notif');
  const path = `notifications/${id}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      userId: clamp(params.userId || 'all', 128),
      title: clamp(params.title, 160),
      message: clamp(params.message, 1000),
      type: params.type || 'announcement',
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Admin Settings & Console Operations
export async function getPlatformSettings(): Promise<AdminSettings> {
  const path = 'admin_settings/global';
  try {
    const snap = await getDoc(doc(db, 'admin_settings', 'global'));
    if (snap.exists()) {
      return snap.data() as AdminSettings;
    }
  } catch {
    // Fall back to safe defaults if global settings doc has not been initialized yet
  }
  return {
    defaultModel: 'gemini-3.5-flash-lite',
    siteName: "It's Rubay Content Writer",
    announcementText: '',
    maintenanceMode: false,
    disabledToolIds: [],
    customTools: [],
  };
}

export async function savePlatformSettings(
  settings: Omit<AdminSettings, 'updatedAt'>,
  adminUid: string
): Promise<void> {
  const path = 'admin_settings/global';
  try {
    await setDoc(doc(db, 'admin_settings', 'global'), {
      defaultModel: clamp(settings.defaultModel, 100),
      siteName: clamp(settings.siteName, 120),
      announcementText: clamp(settings.announcementText || '', 500),
      maintenanceMode: Boolean(settings.maintenanceMode),
      disabledToolIds: (settings.disabledToolIds || []).slice(0, 200),
      customTools: (settings.customTools || []).slice(0, 100),
      updatedBy: clamp(adminUid, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateUserRoleAndStatus(
  targetUser: UserProfile,
  updates: { role?: 'user' | 'admin'; status?: 'active' | 'suspended' }
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    const nextRole = updates.role ?? targetUser.role;
    const nextStatus = updates.status ?? targetUser.status;
    await updateDoc(doc(db, 'users', targetUser.uid), {
      role: nextRole,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    if (updates.role === 'admin') {
      await setDoc(doc(db, 'admins', targetUser.uid), {
        uid: targetUser.uid,
        email: targetUser.email,
        grantedAt: serverTimestamp(),
      });
    } else if (updates.role === 'user') {
      await deleteDoc(doc(db, 'admins', targetUser.uid));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getAdminOverviewCounts(): Promise<{
  totalUsers: number;
  totalDocuments: number;
  totalGenerations: number;
}> {
  try {
    const [usersCount, docsCount, histCount] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(collection(db, 'documents')),
      getCountFromServer(collection(db, 'generation_history')),
    ]);
    return {
      totalUsers: usersCount.data().count,
      totalDocuments: docsCount.data().count,
      totalGenerations: histCount.data().count,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_overview');
  }
}

export async function listRecentAdminActivity(): Promise<GenerationHistoryItem[]> {
  const path = 'generation_history';
  try {
    const snap = await getDocs(
      query(collection(db, 'generation_history'), orderBy('createdAt', 'desc'), limit(25))
    );
    return snap.docs.map((d) => ({ ...(d.data() as Omit<GenerationHistoryItem, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logErrorToFirestore(params: {
  userId: string;
  toolId?: string;
  errorMessage: string;
  severity?: 'warning' | 'error';
}): Promise<void> {
  const id = createValidId('err');
  try {
    await setDoc(doc(db, 'error_logs', id), {
      userId: clamp(params.userId, 128),
      toolId: clamp(params.toolId || 'system', 100),
      errorMessage: clamp(params.errorMessage, 1000),
      severity: params.severity || 'error',
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking error logger
  }
}

export async function listErrorLogsAdmin(): Promise<ErrorLogItem[]> {
  const path = 'error_logs';
  try {
    const snap = await getDocs(
      query(collection(db, 'error_logs'), orderBy('createdAt', 'desc'), limit(50))
    );
    return snap.docs.map((d) => ({ ...(d.data() as Omit<ErrorLogItem, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteErrorLogAdmin(id: string): Promise<void> {
  const path = `error_logs/${id}`;
  try {
    await deleteDoc(doc(db, 'error_logs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
