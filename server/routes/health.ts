import express from 'express';
import { DEFAULT_GEMINI_MODEL } from '../services/geminiService.ts';

export const healthRouter = express.Router();

healthRouter.get('/', (_req, res) => {
  const key = process.env.GEMINI_API_KEY;
  const providerConfigured = Boolean(key && key !== 'MY_GEMINI_API_KEY');
  res.json({
    status: 'ok',
    providerConfigured,
    defaultModel: DEFAULT_GEMINI_MODEL,
    timestamp: new Date().toISOString(),
  });
});
