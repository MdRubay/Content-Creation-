import React, { useState } from 'react';
import { Check, Copy, Download, Film, Info, Loader2, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createDocument,
  logGenerationHistory,
} from '../../services/firebase/firestoreService';
import { callVideoStudioApi } from '../../services/gemini/client';
import { exportContentFile, type ExportFormat } from '../../utils/exportDocument';
import type { AppLanguage, VideoScriptPlan } from '../../types';

const VIDEO_TOOLS = [
  'YouTube Long-Form Script',
  'YouTube Shorts Script',
  'TikTok Script',
  'Facebook Reels Script',
  'UGC Commercial Script',
  'Product Advertisement Script',
  'Educational Video Script',
  'Storytelling Script',
  'Scene-by-Scene Prompt Generator',
  'Voiceover Script Generator',
];

function formatPlanAsMarkdown(plan: VideoScriptPlan): string {
  const header = `# ${plan.title}\n\n**Hook:** ${plan.hook}\n\n**Summary:** ${plan.summary}\n\n`;
  const scenes = plan.scenes
    .map(
      (s) =>
        `## Scene ${s.sceneNumber} (${s.duration})\n` +
        `- **Visual Description:** ${s.visualDescription}\n` +
        `- **Camera Direction:** ${s.cameraDirection}\n` +
        `- **Character Description:** ${s.characterDescription}\n` +
        `- **Dialogue:** ${s.dialogue}\n` +
        `- **Voiceover:** ${s.voiceover}\n` +
        `- **Sound Effects:** ${s.soundEffects}\n` +
        `- **Background Music:** ${s.backgroundMusic}\n` +
        `- **AI Video Prompt:** ${s.aiVideoPrompt}\n`
    )
    .join('\n');
  return `${header}${scenes}\n**Call to Action:** ${plan.callToAction}`;
}

export function VideoStudioPage() {
  const { firebaseUser, preferences, platformSettings } = useAuth();
  const { showToast } = useToast();

  const [toolType, setToolType] = useState(VIDEO_TOOLS[0]);
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('Digital creators, entrepreneurs & learners');
  const [platform, setPlatform] = useState('YouTube');
  const [duration, setDuration] = useState('3–5 minutes');
  const [language, setLanguage] = useState<AppLanguage>(preferences?.preferredLanguage || 'English');
  const [style, setStyle] = useState('Modern Documentary / Studio Presenter');
  const [tone, setTone] = useState('Engaging & Clear');
  const [objective, setObjective] = useState('Educate viewers and drive subscriptions');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [plan, setPlan] = useState<VideoScriptPlan | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      showToast('Video topic required', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await callVideoStudioApi({
        toolType,
        topic: topic.trim(),
        audience: audience.trim(),
        platform,
        duration,
        language,
        style,
        tone,
        objective,
        model: platformSettings.defaultModel,
      });
      setPlan(res.script);

      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        const md = formatPlanAsMarkdown(res.script);
        void logGenerationHistory({
          userId: firebaseUser.uid,
          toolId: 'video-studio',
          toolName: toolType,
          category: 'Video Studio',
          language,
          promptSummary: topic.trim().slice(0, 350),
          outputPreview: res.script.hook.slice(0, 500),
          wordCount: md.split(/\s+/).filter(Boolean).length,
        }).catch(() => {});
      }
      showToast('Scene-by-scene script ready', 'success');
    } catch (error) {
      showToast('Video Studio Error', 'error', error instanceof Error ? error.message : 'Script generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied to clipboard', 'success');
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleSave = async () => {
    if (!plan || !firebaseUser?.uid) return;
    setSaving(true);
    try {
      const md = formatPlanAsMarkdown(plan);
      await createDocument({
        userId: firebaseUser.uid,
        title: plan.title || `${toolType}: ${topic.slice(0, 50)}`,
        content: md,
        toolId: 'video-studio',
        toolName: toolType,
        category: 'Video Studio',
        language,
        tone,
      });
      showToast('Script saved to Documents', 'success');
    } catch (error) {
      showToast('Save failed', 'error', error instanceof Error ? error.message : 'Could not save script.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (!plan) return;
    await exportContentFile({
      title: plan.title,
      subtitle: `${toolType} · ${platform} · ${language} · It's Rubay Content Writer`,
      content: formatPlanAsMarkdown(plan),
      format,
    });
    showToast(`Exported ${format.toUpperCase()}`, 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
          AI Video Script Studio
        </h1>
        <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
          Generate structured scene-by-scene video scripts, camera directions, voiceover lines, and AI video prompts.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-400 bg-[#C4DCFF] p-3.5 text-xs text-[#061634] dark:border-blue-700/60 dark:bg-[#0F244D] dark:text-sky-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-sky-400" />
        <span>
          Script & Prompt Studio Notice: Video Studio produces text scripts, audio cues, and AI video prompts you can paste into dedicated video rendering services — it does not render MP4 video files directly.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleGenerate}
          className="space-y-4 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 lg:col-span-4 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
        >
          <div>
            <label htmlFor="vs-tool" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Video Script Format
            </label>
            <select
              id="vs-tool"
              value={toolType}
              onChange={(e) => setToolType(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            >
              {VIDEO_TOOLS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="vs-topic" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Video Topic *
            </label>
            <textarea
              id="vs-topic"
              rows={3}
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., How creative freelancers use AI workflows to deliver client articles 3x faster"
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
          </div>

          <div>
            <label htmlFor="vs-audience" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Target Audience
            </label>
            <input
              id="vs-audience"
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="vs-platform" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Video Platform
              </label>
              <select
                id="vs-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                <option value="YouTube">YouTube</option>
                <option value="YouTube Shorts">YouTube Shorts</option>
                <option value="TikTok">TikTok</option>
                <option value="Facebook Reels">Facebook Reels</option>
                <option value="Instagram Reels">Instagram Reels</option>
                <option value="LinkedIn">LinkedIn</option>
              </select>
            </div>
            <div>
              <label htmlFor="vs-duration" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Video Duration
              </label>
              <input
                id="vs-duration"
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="vs-lang" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Language
              </label>
              <select
                id="vs-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali (বাংলা)</option>
                <option value="Arabic">Arabic (العربية)</option>
              </select>
            </div>
            <div>
              <label htmlFor="vs-tone" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Tone
              </label>
              <input
                id="vs-tone"
                type="text"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="vs-style" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Video Style
            </label>
            <input
              id="vs-style"
              type="text"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            />
          </div>

          <div>
            <label htmlFor="vs-obj" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Content Objective
            </label>
            <input
              id="vs-obj"
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
            {loading ? 'Directing Script...' : 'Generate Scene Script'}
          </button>
        </form>

        {/* Right Scene-by-Scene Storyboard Output */}
        <div className="space-y-4 lg:col-span-8">
          {!plan ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-blue-400 bg-[#D6E6FF] p-10 text-center dark:border-[#24447E] dark:bg-[#0B1C3E]">
              <Film className="h-10 w-10 text-blue-700 dark:text-sky-400" />
              <h2 className="mt-3 font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
                Ready to build your scene-by-scene script
              </h2>
              <p className="mt-1 max-w-md text-sm text-[#1E3F78] dark:text-blue-200">
                Choose a script format, describe your video topic, and generate structured scenes with visual direction, dialogue, voiceover, sound effects, and AI video prompts.
              </p>
            </div>
          ) : (
            <div dir={language === 'Arabic' ? 'rtl' : 'ltr'} className="space-y-5">
              <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-blue-800 dark:text-sky-400">
                      {toolType} · {platform} · {duration}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
                      {plan.title}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopy(formatPlanAsMarkdown(plan), 'all')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                    >
                      {copiedKey === 'all' ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      Copy Full Script
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSave()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? 'Saving...' : 'Save Script'}
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 border-t border-blue-300 pt-4 sm:grid-cols-2 dark:border-[#1B3568]">
                  <div>
                    <p className="text-xs font-semibold text-[#1E3F78] dark:text-blue-300">Opening Hook</p>
                    <p className="mt-1 text-sm text-[#0D244D] dark:text-blue-100">{plan.hook}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#1E3F78] dark:text-blue-300">Call to Action</p>
                    <p className="mt-1 text-sm text-[#0D244D] dark:text-blue-100">{plan.callToAction}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-blue-300 pt-3 dark:border-[#1B3568]">
                  <span className="inline-flex items-center gap-1 text-xs text-[#1E3F78] dark:text-blue-300">
                    <Download className="h-3.5 w-3.5" /> Export Script:
                  </span>
                  {(['txt', 'md', 'docx', 'pdf'] as ExportFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => void handleExport(fmt)}
                      className="rounded-lg border border-blue-400 bg-[#E2EEFF] px-2.5 py-1 text-xs font-semibold uppercase text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {plan.scenes.map((scene) => (
                <div
                  key={scene.sceneNumber}
                  className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-blue-300 pb-3 dark:border-[#1B3568]">
                    <h3 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50 tabular-nums">
                      Scene {scene.sceneNumber} · {scene.duration}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void handleCopy(scene.aiVideoPrompt, `scene_${scene.sceneNumber}`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 hover:underline dark:text-sky-400"
                    >
                      {copiedKey === `scene_${scene.sceneNumber}` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copy AI Video Prompt
                    </button>
                  </div>

                  <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-[#1E3F78] dark:text-blue-300">Visual Description</p>
                      <p className="mt-1 text-[#0D244D] dark:text-blue-100">{scene.visualDescription}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#1E3F78] dark:text-blue-300">Camera Direction</p>
                      <p className="mt-1 text-[#0D244D] dark:text-blue-100">{scene.cameraDirection}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#1E3F78] dark:text-blue-300">Character Description</p>
                      <p className="mt-1 text-[#0D244D] dark:text-blue-100">{scene.characterDescription}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#1E3F78] dark:text-blue-300">Dialogue</p>
                      <p className="mt-1 text-[#0D244D] dark:text-blue-100">{scene.dialogue}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#1E3F78] dark:text-blue-300">Voiceover</p>
                      <p className="mt-1 text-[#0D244D] dark:text-blue-100">{scene.voiceover}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#1E3F78] dark:text-blue-300">Sound Effects & Music</p>
                      <p className="mt-1 text-[#0D244D] dark:text-blue-100">
                        SFX: {scene.soundEffects} · Music: {scene.backgroundMusic}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-blue-300 bg-[#C4DCFF] p-3.5 dark:border-[#24447E] dark:bg-[#081533]">
                    <p className="text-xs font-semibold text-blue-800 dark:text-sky-400">AI Video Prompt</p>
                    <p className="mt-1 font-mono text-xs text-[#061634] dark:text-blue-100">
                      {scene.aiVideoPrompt}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
