import { auth } from '../firebase/config';
import type { AppLanguage, ContentLength, VideoScriptPlan } from '../../types';

async function authorizedPost<TResponse>(url: string, body: unknown): Promise<TResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to use AI generation tools.');
  }

  const token = await user.getIdToken();
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as TResponse & { error?: string };
  if (!response.ok) {
    if (response.status === 404 && !payload.error) {
      throw new Error(
        'AI API endpoint not found (404). Make sure the server or Netlify Functions are deployed with netlify.toml and GEMINI_API_KEY is set in your host environment variables.'
      );
    }
    throw new Error(payload.error || `Request failed with status ${response.status}.`);
  }

  return payload;
}

export interface GenerateRequest {
  toolId: string;
  toolName: string;
  category: string;
  topic: string;
  keywords?: string;
  description?: string;
  targetAudience?: string;
  language: AppLanguage;
  tone: string;
  length: ContentLength;
  variations: number;
  additionalInstructions?: string;
  extraFields?: Record<string, string>;
  model?: string;
}

export async function callGenerateApi(
  req: GenerateRequest
): Promise<{ content: string; model: string }> {
  return authorizedPost('/api/gemini/generate', req);
}

export interface TransformRequest {
  action: 'rewrite' | 'improve' | 'expand' | 'shorten' | 'translate';
  content: string;
  targetLanguage: AppLanguage;
  tone?: string;
  toolName?: string;
  model?: string;
}

export async function callTransformApi(
  req: TransformRequest
): Promise<{ content: string; model: string }> {
  return authorizedPost('/api/gemini/transform', req);
}

export interface PromptStudioRequest {
  mode: 'generate' | 'improve';
  topic: string;
  category: string;
  platform: string;
  desiredOutput: string;
  language: AppLanguage;
  tone: string;
  instructions?: string;
  existingPrompt?: string;
  model?: string;
}

export async function callPromptStudioApi(
  req: PromptStudioRequest
): Promise<{ prompt: string; model: string }> {
  return authorizedPost('/api/gemini/prompt-studio', req);
}

export interface VideoStudioRequest {
  toolType: string;
  topic: string;
  audience: string;
  platform: string;
  duration: string;
  language: AppLanguage;
  style: string;
  tone: string;
  objective: string;
  model?: string;
}

export async function callVideoStudioApi(
  req: VideoStudioRequest
): Promise<{ script: VideoScriptPlan; model: string }> {
  return authorizedPost('/api/gemini/video-studio', req);
}

export async function fetchHealthStatus(): Promise<{
  status: string;
  providerConfigured: boolean;
  defaultModel: string;
  timestamp: string;
}> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error('Failed to check AI provider status.');
  }
  return res.json();
}
