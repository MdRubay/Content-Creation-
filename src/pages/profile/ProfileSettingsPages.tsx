import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, KeyRound, LogOut, Save, Sliders, User } from 'lucide-react';
import { TONE_OPTIONS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import {
  listNotifications,
  markNotificationRead,
  saveUserPreferences,
  updateUserProfile,
} from '../../services/firebase/firestoreService';
import { fetchHealthStatus } from '../../services/gemini/client';
import type { AppLanguage, ContentLength, NotificationItem, ThemeMode } from '../../types';

export function ProfilePage() {
  const {
    firebaseUser,
    profile,
    preferences,
    requestPasswordReset,
    refreshWorkspaceData,
    logout,
  } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(
    profile?.displayName || firebaseUser?.displayName || ''
  );
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || firebaseUser?.photoURL || '');
  const [preferredLanguage, setPreferredLanguage] = useState<AppLanguage>(
    preferences?.preferredLanguage || profile?.preferredLanguage || 'English'
  );
  const [defaultTone, setDefaultTone] = useState(
    preferences?.defaultTone || profile?.defaultTone || 'Professional'
  );
  const [defaultLength, setDefaultLength] = useState<ContentLength>(
    preferences?.defaultLength || profile?.defaultLength || 'Medium'
  );
  const [emailNotifications, setEmailNotifications] = useState(
    preferences?.emailNotifications ?? true
  );
  const [productUpdates, setProductUpdates] = useState(preferences?.productUpdates ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPhotoURL(profile.photoURL || '');
    }
    if (preferences) {
      setPreferredLanguage(preferences.preferredLanguage);
      setDefaultTone(preferences.defaultTone || 'Professional');
      setDefaultLength(preferences.defaultLength || 'Medium');
      setEmailNotifications(preferences.emailNotifications ?? true);
      setProductUpdates(preferences.productUpdates ?? true);
    }
  }, [profile, preferences]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser?.uid) return;
    setSaving(true);
    try {
      await Promise.all([
        updateUserProfile(firebaseUser.uid, {
          displayName: displayName.trim() || 'Writer',
          photoURL: photoURL.trim(),
          preferredLanguage,
          defaultTone,
          defaultLength,
          theme,
        }),
        saveUserPreferences(firebaseUser.uid, {
          preferredLanguage,
          defaultTone,
          defaultLength,
          theme,
          emailNotifications,
          productUpdates,
        }),
      ]);
      await refreshWorkspaceData();
      showToast('Profile & preferences saved', 'success');
    } catch (error) {
      showToast('Save failed', 'error', error instanceof Error ? error.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!firebaseUser?.email) return;
    try {
      await requestPasswordReset(firebaseUser.email);
      showToast('Password reset link sent', 'success', `Check ${firebaseUser.email}`);
    } catch (error) {
      showToast('Could not send reset email', 'error', error instanceof Error ? error.message : 'Error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
          Profile & Preferences
        </h1>
        <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
          Customize your identity, default AI output preferences, appearance, and account security.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 sm:p-8 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
      >
        <div className="flex items-center gap-4 border-b border-blue-300 pb-6 dark:border-[#1B3568]">
          {photoURL ? (
            <img
              src={photoURL}
              alt={displayName || 'Profile'}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full border border-blue-400 object-cover dark:border-[#24447E]"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-700 text-lg font-bold text-sky-50 dark:bg-blue-600">
              <User className="h-7 w-7" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
              {displayName || 'Writer'}
            </h2>
            <p className="text-sm text-[#1E3F78] dark:text-blue-300">{firebaseUser?.email}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Full Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={firebaseUser?.email || ''}
              className="mt-1.5 w-full rounded-xl border border-blue-300 bg-[#C4DCFF] px-3.5 py-2.5 text-sm text-[#1E3F78] dark:border-[#1B3568] dark:bg-[#0A193A] dark:text-blue-300"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
            Profile Picture URL (Optional)
          </label>
          <input
            type="url"
            value={photoURL}
            onChange={(e) => setPhotoURL(e.target.value)}
            placeholder="https://..."
            className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Preferred Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as AppLanguage)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            >
              <option value="English">English</option>
              <option value="Bengali">Bengali (বাংলা)</option>
              <option value="Arabic">Arabic (العربية)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Default Tone
            </label>
            <select
              value={defaultTone}
              onChange={(e) => setDefaultTone(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Default Output Length
            </label>
            <select
              value={defaultLength}
              onChange={(e) => setDefaultLength(e.target.value as ContentLength)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            >
              <option value="Short">Short</option>
              <option value="Medium">Medium</option>
              <option value="Long">Long</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
            Theme Selection
          </label>
          <div className="mt-2 flex gap-3">
            {(['light', 'dark'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setTheme(mode);
                  if (firebaseUser?.uid && firebaseUser.emailVerified) {
                    void saveUserPreferences(firebaseUser.uid, { theme: mode }).catch(() => {});
                  }
                }}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                  theme === mode
                    ? 'border-blue-700 bg-blue-700 text-sky-50 dark:border-blue-500 dark:bg-blue-600'
                    : 'border-blue-400 bg-[#E2EEFF] text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]'
                }`}
              >
                {mode} Mode
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t border-blue-300 pt-5 dark:border-[#1B3568]">
          <p className="text-xs font-semibold text-[#0D244D] dark:text-blue-100">
            Notification Preferences
          </p>
          <label className="flex items-center gap-2.5 text-sm text-[#0D244D] dark:text-blue-100">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="h-4 w-4 rounded border-blue-400 text-blue-700"
            />
            Receive workspace announcements & export confirmations
          </label>
          <label className="flex items-center gap-2.5 text-sm text-[#0D244D] dark:text-blue-100">
            <input
              type="checkbox"
              checked={productUpdates}
              onChange={(e) => setProductUpdates(e.target.checked)}
              className="h-4 w-4 rounded border-blue-400 text-blue-700"
            />
            Receive new tool & prompt library updates
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-300 pt-5 dark:border-[#1B3568]">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handlePasswordReset()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-4 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Send Password Reset
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400 bg-rose-100/80 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-200/80 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function NotificationsPage() {
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) {
      setLoading(false);
      return;
    }
    listNotifications(firebaseUser.uid)
      .then((data) => setItems(data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  const handleMarkRead = async (item: NotificationItem) => {
    if (item.userId === 'all') {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      return;
    }
    try {
      await markNotificationRead(item.id);
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
    } catch (error) {
      showToast('Update failed', 'error', error instanceof Error ? error.message : 'Error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
          Notifications & Announcements
        </h1>
        <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
          Platform updates, notices, and workspace alerts.
        </p>
      </div>

      <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] dark:border-[#1B3568] dark:bg-[#0B1C3E]">
        {loading ? (
          <p className="p-8 text-center text-sm text-[#1E3F78] dark:text-blue-300">Loading notifications...</p>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="mx-auto h-8 w-8 text-blue-700 dark:text-sky-400" />
            <p className="mt-2 text-sm font-semibold text-[#05132E] dark:text-sky-50">
              You are all caught up
            </p>
            <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
              Announcements from administrators and account alerts will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-blue-300 dark:divide-[#1B3568]">
            {items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-4 p-5">
                <div>
                  <p className="text-xs font-medium text-blue-800 capitalize dark:text-sky-400">
                    {item.type} · {item.isRead ? 'Read' : 'Unread'}
                  </p>
                  <h2 className="mt-1 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#0D244D] dark:text-blue-100">{item.message}</p>
                </div>
                {!item.isRead && (
                  <button
                    type="button"
                    onClick={() => void handleMarkRead(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-400 bg-[#E2EEFF] px-3 py-1.5 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] whitespace-nowrap dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ApplicationSettingsPage() {
  const { firebaseUser, platformSettings } = useAuth();
  const { theme, setTheme } = useTheme();
  const [health, setHealth] = useState<{
    status: string;
    providerConfigured: boolean;
    defaultModel: string;
  } | null>(null);

  useEffect(() => {
    fetchHealthStatus()
      .then((h) => setHealth(h))
      .catch(() => setHealth(null));
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
          Application Settings
        </h1>
        <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
          Workspace configuration, active AI model info, and display settings.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
        <div className="flex items-start gap-3 border-b border-blue-300 pb-5 dark:border-[#1B3568]">
          <Sliders className="mt-0.5 h-5 w-5 text-blue-700 dark:text-sky-400" />
          <div>
            <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
              AI Generation Engine
            </h2>
            <p className="mt-1 text-sm text-[#0D244D] dark:text-blue-200">
              Configured Model:{' '}
              <span className="font-mono font-semibold text-[#05132E] dark:text-sky-50">
                {platformSettings.defaultModel}
              </span>
            </p>
            <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
              Server AI Key Status:{' '}
              {health
                ? health.providerConfigured
                  ? 'Configured on Server'
                  : 'Not Configured in Environment'
                : 'Checking...'}
            </p>
          </div>
        </div>

        <div>
          <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
            Interface Appearance
          </h2>
          <p className="mt-1 text-sm text-[#0D244D] dark:text-blue-200">
            Switch between Ocean Blue Light Mode and Midnight Navy Dark Mode anytime.
          </p>
          <div className="mt-3 flex gap-3">
            {(['light', 'dark'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setTheme(mode);
                  if (firebaseUser?.uid && firebaseUser.emailVerified) {
                    void saveUserPreferences(firebaseUser.uid, { theme: mode }).catch(() => {});
                  }
                }}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                  theme === mode
                    ? 'border-blue-700 bg-blue-700 text-sky-50 dark:border-blue-500 dark:bg-blue-600'
                    : 'border-blue-400 bg-[#E2EEFF] text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]'
                }`}
              >
                {mode} Mode
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
