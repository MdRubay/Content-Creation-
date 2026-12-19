import { z } from 'zod';
import { verifyFirebaseIdToken } from '../../server/middleware/auth.ts';
import {
  DEFAULT_GEMINI_MODEL,
  generateStudioPrompt,
  generateToolContent,
  generateVideoScript,
  transformContent,
} from '../../server/services/geminiService.ts';

interface NetlifyEvent {
  httpMethod: string;
  path: string;
  headers: Record<string, string | undefined>;
  body: string | null;
  isBase64Encoded?: boolean;
}

interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const generateSchema = z.object({
  toolId: z.string().min(1).max(100),
  toolName: z.string().min(1).max(120),
  category: z.string().min(1).max(80),
  topic: z.string().min(1, 'Please provide a topic or primary input.').max(4000),
  keywords: z.string().max(1000).optional(),
  description: z.string().max(4000).optional(),
  targetAudience: z.string().max(500).optional(),
  language: z.enum(['English', 'Bengali', 'Arabic']).default('English'),
  tone: z.string().min(1).max(60).default('Professional'),
  length: z.enum(['Short', 'Medium', 'Long']).default('Medium'),
  variations: z.number().int().min(1).max(3).default(1),
  additionalInstructions: z.string().max(2000).optional(),
  extraFields: z.record(z.string(), z.string().max(2000)).optional(),
  model: z.string().max(100).optional(),
});

const transformSchema = z.object({
  action: z.enum(['rewrite', 'improve', 'expand', 'shorten', 'translate']),
  content: z.string().min(1, 'Editor content cannot be empty.').max(50000),
  targetLanguage: z.enum(['English', 'Bengali', 'Arabic']).default('English'),
  tone: z.string().max(60).optional(),
  toolName: z.string().max(120).optional(),
  model: z.string().max(100).optional(),
});

const promptStudioSchema = z.object({
  mode: z.enum(['generate', 'improve']).default('generate'),
  topic: z.string().min(1).max(2000),
  category: z.string().min(1).max(80),
  platform: z.string().min(1).max(60),
  desiredOutput: z.string().min(1).max(1000),
  language: z.enum(['English', 'Bengali', 'Arabic']).default('English'),
  tone: z.string().min(1).max(60).default('Expert'),
  instructions: z.string().max(2000).optional(),
  existingPrompt: z.string().max(15000).optional(),
  model: z.string().max(100).optional(),
});

const videoStudioSchema = z.object({
  toolType: z.string().min(1).max(100),
  topic: z.string().min(1).max(2000),
  audience: z.string().min(1).max(500),
  platform: z.string().min(1).max(80),
  duration: z.string().min(1).max(60),
  language: z.enum(['English', 'Bengali', 'Arabic']).default('English'),
  style: z.string().min(1).max(80),
  tone: z.string().min(1).max(60),
  objective: z.string().min(1).max(500),
  model: z.string().max(100).optional(),
});

const JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function jsonResponse(statusCode: number, data: unknown): NetlifyResponse {
  return {
    statusCode,
    headers: JSON_HEADERS,
    body: JSON.stringify(data),
  };
}

function normalizeRoute(rawPath: string): string {
  const withoutFn = rawPath.replace(/^\/\.netlify\/functions\/api/, '');
  const withoutApi = withoutFn.replace(/^\/api/, '');
  const clean = withoutApi.replace(/\/+$/, '');
  return clean || '/';
}

function getHeader(
  headers: Record<string, string | undefined>,
  name: string
): string | undefined {
  const lower = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lower) {
      return value;
    }
  }
  return undefined;
}

function parseJsonBody(event: NetlifyEvent): unknown {
  if (!event.body) return {};
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf-8')
    : event.body;
  return JSON.parse(raw);
}

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  const method = (event.httpMethod || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    return { statusCode: 204, headers: JSON_HEADERS, body: '' };
  }

  const route = normalizeRoute(event.path || '/');

  if (route === '/health' && method === 'GET') {
    const key = process.env.GEMINI_API_KEY;
    const providerConfigured = Boolean(key && key !== 'MY_GEMINI_API_KEY');
    return jsonResponse(200, {
      status: 'ok',
      providerConfigured,
      defaultModel: DEFAULT_GEMINI_MODEL,
      timestamp: new Date().toISOString(),
    });
  }

  if (method !== 'POST') {
    return jsonResponse(404, { error: `API route not found: ${method} ${route}` });
  }

  // Require valid Firebase ID token for all Gemini endpoints
  try {
    const authHeader = getHeader(event.headers || {}, 'authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return jsonResponse(401, {
        error: 'Authentication required. Please sign in to generate content.',
      });
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return jsonResponse(401, { error: 'Missing authentication token.' });
    }
    await verifyFirebaseIdToken(token);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unauthorized request.';
    return jsonResponse(401, { error: message });
  }

  let body: unknown;
  try {
    body = parseJsonBody(event);
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON request body.' });
  }

  try {
    if (route === '/gemini/generate') {
      const parsed = generateSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(400, {
          error: parsed.error.issues[0]?.message || 'Invalid generation input.',
        });
      }
      const result = await generateToolContent(parsed.data);
      return jsonResponse(200, result);
    }

    if (route === '/gemini/transform') {
      const parsed = transformSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(400, {
          error: parsed.error.issues[0]?.message || 'Invalid transformation input.',
        });
      }
      const result = await transformContent(parsed.data);
      return jsonResponse(200, result);
    }

    if (route === '/gemini/prompt-studio') {
      const parsed = promptStudioSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(400, {
          error: parsed.error.issues[0]?.message || 'Invalid prompt studio input.',
        });
      }
      const result = await generateStudioPrompt(parsed.data);
      return jsonResponse(200, result);
    }

    if (route === '/gemini/video-studio') {
      const parsed = videoStudioSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(400, {
          error: parsed.error.issues[0]?.message || 'Invalid video studio input.',
        });
      }
      const result = await generateVideoScript(parsed.data);
      return jsonResponse(200, result);
    }

    return jsonResponse(404, { error: `API route not found: ${method} ${route}` });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI generation failed.';
    return jsonResponse(502, { error: message });
  }
}
