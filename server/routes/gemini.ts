import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.ts';
import {
  generateStudioPrompt,
  generateToolContent,
  generateVideoScript,
  transformContent,
} from '../services/geminiService.ts';

export const geminiRouter = express.Router();

geminiRouter.use(requireAuth);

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

geminiRouter.post('/generate', async (req, res) => {
  const parsed = generateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid generation input.',
    });
    return;
  }

  try {
    const result = await generateToolContent(parsed.data);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Generation failed.';
    res.status(502).json({ error: message });
  }
});

geminiRouter.post('/transform', async (req, res) => {
  const parsed = transformSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid transformation input.',
    });
    return;
  }

  try {
    const result = await transformContent(parsed.data);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Transformation failed.';
    res.status(502).json({ error: message });
  }
});

geminiRouter.post('/prompt-studio', async (req, res) => {
  const parsed = promptStudioSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid prompt studio input.',
    });
    return;
  }

  try {
    const result = await generateStudioPrompt(parsed.data);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Prompt generation failed.';
    res.status(502).json({ error: message });
  }
});

geminiRouter.post('/video-studio', async (req, res) => {
  const parsed = videoStudioSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid video studio input.',
    });
    return;
  }

  try {
    const result = await generateVideoScript(parsed.data);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Video script generation failed.';
    res.status(502).json({ error: message });
  }
});
