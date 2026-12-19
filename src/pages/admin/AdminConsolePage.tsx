import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Search,
  Send,
  Shield,
  Trash2,
} from 'lucide-react';
import { ALL_AI_TOOLS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  adminUpdateUserRoleAndStatus,
  createAnnouncement,
  deleteErrorLogAdmin,
  getAdminOverviewCounts,
  listAllUsersAdmin,
  listErrorLogsAdmin,
  listRecentAdminActivity,
  savePlatformSettings,
} from '../../services/firebase/firestoreService';
import { fetchHealthStatus } from '../../services/gemini/client';
import type {
  CustomToolConfig,
  ErrorLogItem,
  GenerationHistoryItem,
  ToolCategory,
  UserProfile,
} from '../../types';

const MODEL_OPTIONS = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite (Fast & High-Quota Default)' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Capable — Lower Free Quota)' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Complex Reasoning — Paid Key)' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Deep Reasoning — Paid Key)' },
];

export function AdminConsolePage() {
  const { firebaseUser, isAdmin, platformSettings, refreshWorkspaceData } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'users' | 'tools' | 'settings'>('overview');
  const [counts, setCounts] = useState({ totalUsers: 0, totalDocuments: 0, totalGenerations: 0 });
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [recentActivity, setRecentActivity] = useState<GenerationHistoryItem[]>([]);
  const [errorLogs, setErrorLogs] = useState<ErrorLogItem[]>([]);
  const [providerStatus, setProviderStatus] = useState<{
    status: string;
    providerConfigured: boolean;
    defaultModel: string;
  } | null>(null);

  const [userSearch, setUserSearch] = useState('');
  const [toolSearch, setToolSearch] = useState('');

  // Settings form
  const [defaultModel, setDefaultModel] = useState(platformSettings.defaultModel);
  const [siteName, setSiteName] = useState(platformSettings.siteName);
  const [announcementText, setAnnouncementText] = useState(platformSettings.announcementText || '');
  const [maintenanceMode, setMaintenanceMode] = useState(platformSettings.maintenanceMode);
  const [disabledToolIds, setDisabledToolIds] = useState<string[]>(
    platformSettings.disabledToolIds || []
  );
  const [customTools, setCustomTools] = useState<CustomToolConfig[]>(
    platformSettings.customTools || []
  );

  // New Custom Tool Form
  const [newToolName, setNewToolName] = useState('');
  const [newToolCat, setNewToolCat] = useState<ToolCategory>('AI Writing');
  const [newToolDesc, setNewToolDesc] = useState('');

  // Announcement broadcast
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');

  useEffect(() => {
    setDefaultModel(platformSettings.defaultModel);
    setSiteName(platformSettings.siteName);
    setAnnouncementText(platformSettings.announcementText || '');
    setMaintenanceMode(platformSettings.maintenanceMode);
    setDisabledToolIds(platformSettings.disabledToolIds || []);
    setCustomTools(platformSettings.customTools || []);
  }, [platformSettings]);

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      getAdminOverviewCounts().catch(() => ({ totalUsers: 0, totalDocuments: 0, totalGenerations: 0 })),
      listAllUsersAdmin().catch(() => []),
      listRecentAdminActivity().catch(() => []),
      listErrorLogsAdmin().catch(() => []),
      fetchHealthStatus().catch(() => null),
    ]).then(([c, u, act, errs, health]) => {
      setCounts(c);
      setUsers(u);
      setRecentActivity(act);
      setErrorLogs(errs);
      setProviderStatus(health);
    });
  }, [isAdmin]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    const all = [...ALL_AI_TOOLS];
    if (!q) return all;
    return all.filter(
      (t) => t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
    );
  }, [toolSearch]);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-400 bg-[#D6E6FF] p-8 text-center dark:border-rose-900/50 dark:bg-[#0B1C3E]">
        <Shield className="mx-auto h-10 w-10 text-rose-700 dark:text-rose-400" />
        <h1 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-[#1E3F78] dark:text-blue-200">
          Only verified administrators can access the Admin Console.
        </p>
      </div>
    );
  }

  const persistSettings = async (nextDisabled = disabledToolIds, nextCustom = customTools) => {
    if (!firebaseUser?.uid) return;
    try {
      await savePlatformSettings(
        {
          defaultModel,
          siteName: siteName.trim() || "It's Rubay Content Writer",
          announcementText: announcementText.trim(),
          maintenanceMode,
          disabledToolIds: nextDisabled,
          customTools: nextCustom,
        },
        firebaseUser.uid
      );
      await refreshWorkspaceData();
      showToast('Platform settings updated', 'success');
    } catch (error) {
      showToast('Save failed', 'error', error instanceof Error ? error.message : 'Permission denied.');
    }
  };

  const handleToggleTool = async (toolId: string) => {
    const next = disabledToolIds.includes(toolId)
      ? disabledToolIds.filter((id) => id !== toolId)
      : [...disabledToolIds, toolId];
    setDisabledToolIds(next);
    await persistSettings(next, customTools);
  };

  const handleAddCustomTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newToolName.trim() || !newToolDesc.trim()) return;
    const custom: CustomToolConfig = {
      id: `custom-${Date.now().toString(36)}`,
      name: newToolName.trim(),
      category: newToolCat,
      shortDescription: newToolDesc.trim(),
      topicLabel: 'Topic or Subject',
      topicPlaceholder: `Enter details for ${newToolName.trim()}...`,
    };
    const next = [custom, ...customTools];
    setCustomTools(next);
    setNewToolName('');
    setNewToolDesc('');
    await persistSettings(disabledToolIds, next);
  };

  const handleDeleteCustomTool = async (id: string) => {
    const next = customTools.filter((t) => t.id !== id);
    setCustomTools(next);
    await persistSettings(disabledToolIds, next);
  };

  const handleUserRoleChange = async (target: UserProfile, role: 'user' | 'admin') => {
    try {
      await adminUpdateUserRoleAndStatus(target, { role });
      setUsers((prev) => prev.map((u) => (u.uid === target.uid ? { ...u, role } : u)));
      showToast(`Updated ${target.displayName} role to ${role}`, 'success');
    } catch (error) {
      showToast('Update failed', 'error', error instanceof Error ? error.message : 'Error');
    }
  };

  const handleUserStatusChange = async (target: UserProfile, status: 'active' | 'suspended') => {
    try {
      await adminUpdateUserRoleAndStatus(target, { status });
      setUsers((prev) => prev.map((u) => (u.uid === target.uid ? { ...u, status } : u)));
      showToast(`${target.displayName} is now ${status}`, 'success');
    } catch (error) {
      showToast('Update failed', 'error', error instanceof Error ? error.message : 'Error');
    }
  };

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMsg.trim()) return;
    try {
      await createAnnouncement({
        title: broadcastTitle.trim(),
        message: broadcastMsg.trim(),
        type: 'announcement',
        userId: 'all',
      });
      setBroadcastTitle('');
      setBroadcastMsg('');
      showToast('Announcement published to all users', 'success');
    } catch (error) {
      showToast('Failed to publish', 'error', error instanceof Error ? error.message : 'Error');
    }
  };

  const activeUsersCount = users.filter((u) => u.status === 'active').length;
  const availableToolsCount =
    ALL_AI_TOOLS.filter((t) => !disabledToolIds.includes(t.id)).length + customTools.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
            Manage users, AI tools, Gemini model configuration, announcements, and error logs.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-[#A9CAFD] p-1 dark:bg-[#081633]">
          {(['overview', 'users', 'tools', 'settings'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold capitalize transition-colors ${
                tab === t
                  ? 'bg-blue-700 text-sky-50 shadow-sm dark:bg-blue-600'
                  : 'text-[#0D244D] hover:text-[#05132E] dark:text-blue-200 dark:hover:text-sky-50'
              }`}
            >
              {t === 'settings' ? 'Platform & Logs' : t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
              <p className="text-xs text-[#1E3F78] dark:text-blue-300">Total Registered Users</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#05132E] dark:text-sky-50">
                {counts.totalUsers}
              </p>
            </div>
            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
              <p className="text-xs text-[#1E3F78] dark:text-blue-300">Active Users</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#05132E] dark:text-sky-50">
                {activeUsersCount}
              </p>
            </div>
            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
              <p className="text-xs text-[#1E3F78] dark:text-blue-300">Total Documents</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#05132E] dark:text-sky-50">
                {counts.totalDocuments}
              </p>
            </div>
            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
              <p className="text-xs text-[#1E3F78] dark:text-blue-300">Available AI Tools</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#05132E] dark:text-sky-50">
                {availableToolsCount}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
              <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                AI Provider & System Status
              </h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-blue-300 pb-2 dark:border-[#1B3568]">
                  <span className="text-[#1E3F78] dark:text-blue-300">Gemini API Key</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#05132E] dark:text-sky-50">
                    {providerStatus?.providerConfigured ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        Configured
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        Not Configured
                      </>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-blue-300 pb-2 dark:border-[#1B3568]">
                  <span className="text-[#1E3F78] dark:text-blue-300">Active Default Model</span>
                  <span className="font-mono text-xs font-semibold text-blue-800 dark:text-sky-400">
                    {defaultModel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#1E3F78] dark:text-blue-300">Total Generations Logged</span>
                  <span className="font-mono font-semibold tabular-nums text-[#05132E] dark:text-sky-50">
                    {counts.totalGenerations}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
              <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                Recent Platform Activities
              </h2>
              <div className="mt-4 space-y-3">
                {recentActivity.slice(0, 6).map((act) => (
                  <div key={act.id} className="border-b border-blue-300 pb-2 text-xs dark:border-[#1B3568]">
                    <p className="font-semibold text-[#05132E] dark:text-sky-50">
                      {act.toolName} · {act.language}
                    </p>
                    <p className="truncate text-[#1E3F78] dark:text-blue-300">
                      {act.promptSummary || act.category}
                    </p>
                  </div>
                ))}
                {recentActivity.length === 0 && (
                  <p className="text-xs text-[#1E3F78] dark:text-blue-300">No recent activities recorded yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-700 dark:text-sky-400" />
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name, email, or role..."
              className="w-full rounded-xl border border-blue-400 bg-[#E2EEFF] py-2.5 pr-4 pl-10 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-blue-300 bg-[#D6E6FF] dark:border-[#1B3568] dark:bg-[#0B1C3E]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-blue-300 bg-[#C4DCFF] text-xs text-[#1E3F78] dark:border-[#1B3568] dark:bg-[#081533] dark:text-blue-300">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-300 dark:divide-[#1B3568]">
                {filteredUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="px-4 py-3 font-medium text-[#05132E] dark:text-sky-50">
                      {u.displayName}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#1E3F78] dark:text-blue-300">
                      {u.email}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => void handleUserRoleChange(u, e.target.value as 'user' | 'admin')}
                        className="rounded-lg border border-blue-400 bg-[#E2EEFF] px-2.5 py-1 text-xs text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold capitalize">
                      {u.status === 'active' ? (
                        <span className="text-emerald-700 dark:text-emerald-400">Active</span>
                      ) : (
                        <span className="text-rose-700 dark:text-rose-400">Suspended</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.uid !== firebaseUser?.uid && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleUserStatusChange(u, u.status === 'active' ? 'suspended' : 'active')
                          }
                          className="rounded-lg border border-blue-400 bg-[#E2EEFF] px-3 py-1 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'tools' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCustomTool}
            className="space-y-4 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
          >
            <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
              Add Custom AI Tool
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <input
                type="text"
                required
                value={newToolName}
                onChange={(e) => setNewToolName(e.target.value)}
                placeholder="Tool Name (e.g., Grant Proposal Writer)"
                className="rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
              <select
                value={newToolCat}
                onChange={(e) => setNewToolCat(e.target.value as ToolCategory)}
                className="rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                <option value="AI Writing">AI Writing</option>
                <option value="SEO Tools">SEO Tools</option>
                <option value="Social Media">Social Media</option>
                <option value="Digital Marketing">Digital Marketing</option>
                <option value="Business Tools">Business Tools</option>
                <option value="Productivity">Productivity</option>
              </select>
              <input
                type="text"
                required
                value={newToolDesc}
                onChange={(e) => setNewToolDesc(e.target.value)}
                placeholder="Short description..."
                className="rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Tool
            </button>
          </form>

          {customTools.length > 0 && (
            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
              <h3 className="font-display text-sm font-bold text-[#05132E] dark:text-sky-50">
                Custom Tools ({customTools.length})
              </h3>
              <div className="mt-3 divide-y divide-blue-300 dark:divide-[#1B3568]">
                {customTools.map((ct) => (
                  <div key={ct.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-sm font-semibold text-[#05132E] dark:text-sky-50">{ct.name}</p>
                      <p className="text-xs text-[#1E3F78] dark:text-blue-300">{ct.category} · {ct.shortDescription}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCustomTool(ct.id)}
                      className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                Enable / Disable Built-in AI Tools
              </h3>
              <input
                type="search"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Filter tools..."
                className="rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-xs text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
            </div>

            <div className="max-h-96 divide-y divide-blue-300 overflow-y-auto dark:divide-[#1B3568]">
              {filteredTools.map((t) => {
                const disabled = disabledToolIds.includes(t.id);
                return (
                  <div key={t.id} className="flex items-center justify-between gap-4 py-2.5">
                    <div>
                      <p className="text-sm font-medium text-[#05132E] dark:text-sky-50">{t.name}</p>
                      <p className="text-xs text-[#1E3F78] dark:text-blue-300">{t.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleTool(t.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        disabled
                          ? 'bg-[#B7D2FF] text-[#1E3F78] dark:bg-[#102652] dark:text-blue-200'
                          : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {disabled ? 'Disabled — Enable' : 'Enabled'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
            <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
              Platform & Gemini Model Settings
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Default Gemini Model
              </label>
              <select
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Platform Banner Announcement
              </label>
              <input
                type="text"
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                placeholder="Optional top banner notice for signed-in users..."
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-[#0D244D] dark:text-blue-100">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="h-4 w-4 rounded border-blue-400 text-blue-700"
              />
              Enable Maintenance Mode Banner
            </label>

            <button
              type="button"
              onClick={() => void persistSettings()}
              className="rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Save Platform Settings
            </button>
          </div>

          <form
            onSubmit={handleSendAnnouncement}
            className="space-y-4 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
          >
            <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
              Broadcast Notification to All Users
            </h2>
            <div>
              <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Announcement Title
              </label>
              <input
                type="text"
                required
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Message
              </label>
              <textarea
                rows={3}
                required
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Send className="h-3.5 w-3.5" />
              Publish Announcement
            </button>
          </form>

          <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 lg:col-span-2 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
            <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
              Recent Error Logs ({errorLogs.length})
            </h2>
            {errorLogs.length === 0 ? (
              <p className="mt-3 text-xs text-[#1E3F78] dark:text-blue-300">No errors logged.</p>
            ) : (
              <div className="mt-4 divide-y divide-blue-300 dark:divide-[#1B3568]">
                {errorLogs.map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-rose-700 dark:text-rose-400">
                        {log.toolId || 'system'} · {log.severity}
                      </p>
                      <p className="mt-0.5 text-[#0D244D] dark:text-blue-200">{log.errorMessage}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteErrorLogAdmin(log.id);
                        setErrorLogs((prev) => prev.filter((e) => e.id !== log.id));
                      }}
                      className="rounded-lg p-1.5 text-[#1E3F78] hover:text-rose-700 dark:text-blue-300 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
