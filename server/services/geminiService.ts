import { GoogleGenAI } from '@google/genai';

const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-4-neon',
  'gemini-4-argon',
  'gemini-4-carbon',
]);

const FREE_TIER_FALLBACKS: Record<string, string[]> = {
  'gemini-4-hydrogen': ['gemini-3.5-flash-lite'],
  'gemini-3.5-flash-lite': ['gemini-4-hydrogen'],
};

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is missing. On Netlify, add GEMINI_API_KEY in Site configuration > Environment variables (scope: Functions/All), then trigger a new deploy. On AI Studio, add it in Settings > Secrets.'
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function resolveModel(requestedModel?: string): string {
  if (requestedModel && ALLOWED_MODELS.has(requestedModel)) {
    return requestedModel;
  }
  return DEFAULT_GEMINI_MODEL;
}

function getLanguageDirective(language: string): string {
  if (language === 'Bengali') {
    return 'Write the entire output in natural, idiomatic, publication-grade Bengali (বাংলা) using Unicode Bengali script. Keep Markdown syntax (`#`, `##`, `|`, `-`, `>`) strictly standard so headings and tables render cleanly.';
  }
  if (language === 'Arabic') {
    return 'Write the entire output in clear, modern standard Arabic (العربية) suitable for professional publishing, keeping Markdown syntax (`#`, `##`, `|`, `-`, `>`) clean for structured rendering.';
  }
  return 'Write the entire output in crisp, authoritative, publication-grade English.';
}

function isRateLimitError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('Rate limit exceeded') ||
    message.includes('429')
  );
}

async function runInteractionWithFallback<TResult>(
  requestedModel: string | undefined,
  invoke: (model: string) => Promise<TResult>
): Promise<{ result: TResult; model: string }> {
  const primary = resolveModel(requestedModel);
  const candidates = [primary, ...(FREE_TIER_FALLBACKS[primary] || [])];

  let lastError: unknown;
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    try {
      const result = await executeWithRetry(() => invoke(candidate));
      return { result, model: candidate };
    } catch (error) {
      lastError = error;
      const hasMoreCandidates = i < candidates.length - 1;
      if (hasMoreCandidates && isRateLimitError(error)) {
        continue;
      }
      throw formatGeminiError(error);
    }
  }

  throw formatGeminiError(lastError);
}

export interface GenerateToolInput {
  toolId: string;
  toolName: string;
  category: string;
  topic: string;
  keywords?: string;
  description?: string;
  targetAudience?: string;
  language: 'English' | 'Bengali' | 'Arabic';
  tone: string;
  length: 'Short' | 'Medium' | 'Long';
  variations: number;
  additionalInstructions?: string;
  extraFields?: Record<string, string>;
  model?: string;
}

function buildSeoBlueprintInstructions(extraFields?: Record<string, string>): string {
  const contentType = extraFields?.seoContentType || 'On-Page SEO Article (Clean Editorial)';
  const includeSeoMeta = extraFields?.includeSeoMeta === 'true';
  const includeTables = extraFields?.includeTables === 'true';
  const includeFaq = extraFields?.includeFaq === 'true';
  const strictFocus = extraFields?.strictFocus !== 'false';

  const typeGuidance: Record<string, string> = {
    'On-Page SEO Article (Clean Editorial)':
      'Structure as a pure, high-ranking On-Page SEO editorial article: open immediately with a search-intent `# H1` headline and tight executive lead, followed by logically ordered `## H2` and `### H3` sections that answer the query deeply, weave semantic keywords naturally, and maintain crisp flow without extraneous meta wrappers.',
    'SEO Pillar Guide (Deep Comprehensive)':
      'Structure as an authoritative SEO Pillar Guide: craft a definitive `# H1`, concise scope overview, multi-layered `## H2` / `### H3` technical and strategic chapters, concrete implementation workflows, edge-case considerations, and an actionable closing roadmap.',
    'Technical Documentation & SOP Architecture':
      'Structure as complex, engineering-grade Technical Documentation / Standard Operating Procedure: include `# Document Title`, `## Scope & Prerequisites`, `## System / Workflow Architecture`, numbered `## Step-by-Step Implementation` subsections (`###`), failure modes / edge cases, and a strict verification checklist.',
    "Search-Intent Comparison & Listicle":
      'Structure as a precision Search-Intent Comparison & Listicle: define evaluation criteria upfront, analyze each option under consistent `## H2` / `### H3` subheadings (Architecture/Specs, Strengths, Limitations, Ideal Use Case), and conclude with clear scenario-based recommendations.',
    'Featured Snippet & PAA Knowledge Pack':
      'Structure strictly for SERP Featured Snippets and Knowledge clarity: place direct 40–60 word canonical definitions or ordered steps immediately beneath question-phrased `## H2` headings, backed by concise technical elaboration and semantic entity clarity.',
    'Topic Cluster & Internal Linking Blueprint':
      'Structure as a focused Topic Cluster & Internal Linking Architecture: specify the core Pillar Page, map high-intent Spoke Articles in a clean Markdown matrix (Target H1, Search Intent, Semantic Angle, Internal Anchor Suggestion), and outline hub-to-spoke linking rules.',
  };

  const lines = [
    `PURE SEO CONTENT ARCHITECTURE: ${contentType}.`,
    typeGuidance[contentType] ||
      'Deliver deeply researched, technically precise, cleanly arranged SEO documentation focused strictly on the requested subject.',
  ];

  if (strictFocus) {
    lines.push(
      'STRICT FOCUS & ZERO IRRELEVANT EXTRAS: Stay 100% locked onto the user\'s exact topic, tool purpose, and content type. Do NOT add generic filler, unrelated examples, meta-commentary, unrequested disclaimers, repetitive summary paragraphs, or padded extra sections.'
    );
  }

  if (includeSeoMeta) {
    lines.push(
      'OPTED-IN SEO META HEADER: Open with a compact Markdown metadata table (`## SEO Meta Blueprint`) containing only: Suggested Title Tag (50–60 chars), Meta Description (145–158 chars), URL Slug, Primary Search Intent, and Suggested Semantic Entities (marked as AI editorial suggestions).'
    );
  }

  if (includeTables) {
    lines.push(
      'OPTED-IN STRUCTURED TABLES: Include clean Markdown tables (`| Column | Column |`) ONLY where structured comparison, specification breakdown, or workflow mapping directly serves this exact topic.'
    );
  }

  if (includeFaq) {
    lines.push(
      'OPTED-IN FAQ SECTION: End with a concise `## Frequently Asked Questions` section featuring 4–5 high-intent questions directly tied to this topic—no filler Q&As.'
    );
  }

  return lines.join('\n');
}

export async function generateToolContent(params: GenerateToolInput): Promise<{
  content: string;
  model: string;
}> {
  const ai = getAiClient();

  const lengthGuide =
    params.length === 'Short'
      ? 'Produce crisp, high-density structured documentation (roughly 350–500 words per variation) using clean H2 headings and exact domain specifics.'
      : params.length === 'Long'
        ? 'Produce exhaustive, complex, cornerstone-grade documentation (roughly 1,400–2,200 words) with multi-layered H2/H3 chapters, concrete technical/strategic mechanisms, trade-offs, edge cases, and practical workflows—zero fluff or padding.'
        : 'Produce comprehensive, well-arranged, publication-ready documentation (roughly 800–1,200 words) with clean H2/H3 hierarchy, concrete specifics, and strong scannability.';

  const isSeoOrLongDoc =
    params.category.toLowerCase().includes('seo') ||
    params.category.toLowerCase().includes('writing') ||
    params.category.toLowerCase().includes('marketing') ||
    params.category.toLowerCase().includes('business') ||
    params.category.toLowerCase().includes('productivity');

  const seoGuardrail =
    '\nCRITICAL SEO INTEGRITY RULE: Clearly label any keyword or entity suggestions as AI-generated editorial proposals, NOT live search engine metrics. Never invent search volume numbers, keyword difficulty scores, backlink counts, or ranking figures.';

  const arrangementRules = [
    'ARRANGEMENT, COMPLEXITY & EFFICIENCY STANDARDS:',
    '- Use strict semantic Markdown hierarchy: a sharp `# H1` headline, logical `## H2` sections, and focused `### H3` subsections (never skip heading levels).',
    '- Write at an expert level: explain mechanisms, exact steps, parameters, trade-offs, and real domain patterns instead of vague surface-level advice.',
    '- Keep paragraphs tight (2–4 sentences) and format bullet/numbered items with bold lead-ins (`- **Term:** precise detail`).',
    '- Use Markdown blockquotes (`> **Key Insight:** ...` or `> **Technical Note:** ...`) sparingly only for genuinely high-value takeaways.',
    '- Zero robotic openers ("Sure", "In today\'s fast-paced world") and zero irrelevant tangents.',
  ].join('\n');

  const systemInstruction = [
    `You are an elite Senior SEO Architect, Technical Documentation Lead, and Domain Strategist inside "It's Rubay Content Writer", crafting flagship output for the "${params.toolName}" tool (Category: ${params.category}).`,
    getLanguageDirective(params.language),
    `Adopt a ${params.tone} tone of voice calibrated precisely to the target audience.`,
    lengthGuide,
    isSeoOrLongDoc || params.extraFields?.seoContentType
      ? buildSeoBlueprintInstructions(params.extraFields)
      : '',
    arrangementRules,
    params.variations > 1
      ? `Provide ${params.variations} clearly separated, distinct high-craft variations labeled "## Variation 1", "## Variation 2", etc., separated by "---".`
      : 'Provide 1 cohesive, deeply arranged, publication-ready document with zero robotic preamble.',
    seoGuardrail,
  ]
    .filter(Boolean)
    .join('\n\n');

  const extraLines = params.extraFields
    ? Object.entries(params.extraFields)
        .filter(
          ([key, value]) =>
            typeof value === 'string' &&
            value.trim().length > 0 &&
            !['seoContentType', 'includeSeoMeta', 'includeTables', 'includeFaq', 'strictFocus'].includes(key)
        )
        .map(([key, value]) => `- ${key}: ${value.trim()}`)
        .join('\n')
    : '';

  const userPrompt = [
    `Tool: ${params.toolName}`,
    `Primary Topic / Subject: ${params.topic}`,
    params.keywords ? `Target Keywords / Entities: ${params.keywords}` : '',
    params.description ? `Context / Description: ${params.description}` : '',
    params.targetAudience ? `Target Audience: ${params.targetAudience}` : '',
    extraLines ? `Tool-Specific Details:\n${extraLines}` : '',
    params.additionalInstructions
      ? `Additional Instructions: ${params.additionalInstructions}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const { result: interaction, model } = await runInteractionWithFallback(
    params.model,
    (activeModel) =>
      ai.interactions.create({
        model: activeModel,
        input: userPrompt,
        system_instruction: systemInstruction,
        store: false,
      })
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI model returned an empty response. Please refine your prompt and try again.');
  }

  return { content: text, model };
}

export interface TransformInput {
  action: 'rewrite' | 'improve' | 'expand' | 'shorten' | 'translate';
  content: string;
  targetLanguage: 'English' | 'Bengali' | 'Arabic';
  tone?: string;
  toolName?: string;
  model?: string;
}

export async function transformContent(params: TransformInput): Promise<{
  content: string;
  model: string;
}> {
  const ai = getAiClient();

  const actionDirectives: Record<TransformInput['action'], string> = {
    rewrite:
      'Rewrite the provided document freshly with stronger authority, SEO clarity, cleaner section flow, and specific examples while preserving core facts, Markdown tables, and heading hierarchy.',
    improve:
      'Elevate vocabulary, rhythm, persuasiveness, semantic depth, and grammatical precision while keeping and sharpening all Markdown headings, tables, blockquotes, and lists.',
    expand:
      'Deeply expand the provided document with richer supporting frameworks, concrete step-by-step details, structured Markdown tables, callout takeaways, and thorough subsections.',
    shorten:
      'Condense the provided text into a crisp, high-impact executive version preserving clean Markdown headings, key data points, and essential takeaways.',
    translate: `Translate the provided document accurately and idiomatically into ${params.targetLanguage}, preserving all Markdown headings, tables, blockquotes, and formatting.`,
  };

  const systemInstruction = [
    `You are a Principal Editorial Architect in "It's Rubay Content Writer".`,
    actionDirectives[params.action],
    getLanguageDirective(params.targetLanguage),
    params.tone ? `Maintain a ${params.tone} tone.` : '',
    'Return only the transformed, cleanly arranged Markdown document without introductory chatter.',
  ]
    .filter(Boolean)
    .join('\n');

  const { result: interaction, model } = await runInteractionWithFallback(
    params.model,
    (activeModel) =>
      ai.interactions.create({
        model: activeModel,
        input: params.content,
        system_instruction: systemInstruction,
        store: false,
      })
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Unable to transform content right now. Please try again.');
  }

  return { content: text, model };
}

export interface PromptStudioInput {
  mode: 'generate' | 'improve';
  topic: string;
  category: string;
  platform: string;
  desiredOutput: string;
  language: 'English' | 'Bengali' | 'Arabic';
  tone: string;
  instructions?: string;
  existingPrompt?: string;
  model?: string;
}

export async function generateStudioPrompt(params: PromptStudioInput): Promise<{
  prompt: string;
  model: string;
}> {
  const ai = getAiClient();

  const systemInstruction = [
    `You are a Senior Prompt Architect inside "It's Rubay Content Writer".`,
    params.mode === 'improve'
      ? 'Analyze and significantly upgrade the user-provided prompt for clarity, role framing, constraints, edge-case rules, and structured output format.'
      : 'Craft a comprehensive, deeply structured, ready-to-paste prompt specification optimized for the selected AI platform.',
    `Target AI Platform: ${params.platform}. Tailor formatting, system directives, and examples to perform exceptionally well on ${params.platform}.`,
    getLanguageDirective(params.language),
    'Arrange the response cleanly in Markdown with `# Title`, `## Master Prompt` (inside a fenced code block for instant copying), `## Variable Placeholders Table`, and `## Execution & Quality Tips`.',
  ].join('\n');

  const input =
    params.mode === 'improve' && params.existingPrompt
      ? `Improve this prompt:\n\n${params.existingPrompt}\n\nCategory: ${params.category}\nTarget Platform: ${params.platform}\nDesired Output: ${params.desiredOutput}\nTone: ${params.tone}\nExtra Notes: ${params.instructions || 'None'}`
      : `Topic: ${params.topic}\nCategory: ${params.category}\nTarget AI Platform: ${params.platform}\nDesired Output Format: ${params.desiredOutput}\nTone: ${params.tone}\nDetailed Instructions: ${params.instructions || 'None'}`;

  const { result: interaction, model } = await runInteractionWithFallback(
    params.model,
    (activeModel) =>
      ai.interactions.create({
        model: activeModel,
        input,
        system_instruction: systemInstruction,
        store: false,
      })
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Prompt generation returned empty output.');
  }

  return { prompt: text, model };
}

export interface VideoStudioInput {
  toolType: string;
  topic: string;
  audience: string;
  platform: string;
  duration: string;
  language: 'English' | 'Bengali' | 'Arabic';
  style: string;
  tone: string;
  objective: string;
  model?: string;
}

export interface VideoScriptScene {
  sceneNumber: number;
  duration: string;
  visualDescription: string;
  cameraDirection: string;
  characterDescription: string;
  dialogue: string;
  voiceover: string;
  soundEffects: string;
  backgroundMusic: string;
  aiVideoPrompt: string;
}

export interface VideoScriptPlan {
  title: string;
  hook: string;
  summary: string;
  callToAction: string;
  scenes: VideoScriptScene[];
}

export async function generateVideoScript(params: VideoStudioInput): Promise<{
  script: VideoScriptPlan;
  model: string;
}> {
  const ai = getAiClient();

  const systemInstruction = [
    `You are an Emmy-caliber Video Script Director inside "It's Rubay Content Writer" Video Studio.`,
    getLanguageDirective(params.language),
    'Generate a complete, production-ready scene-by-scene video script and AI video prompt storyboard.',
    'Keep the scene count practical for the requested duration (typically 4 to 8 scenes).',
    'IMPORTANT: Clearly note that these are text scripts and AI video generation prompts for external video rendering tools — never claim a rendered video file was created.',
  ].join('\n');

  const input = [
    `Script Format / Tool: ${params.toolType}`,
    `Video Topic: ${params.topic}`,
    `Target Audience: ${params.audience}`,
    `Video Platform: ${params.platform}`,
    `Target Duration: ${params.duration}`,
    `Visual Style: ${params.style}`,
    `Tone: ${params.tone}`,
    `Content Objective: ${params.objective}`,
  ].join('\n');

  const { result: interaction, model } = await runInteractionWithFallback(
    params.model,
    (activeModel) =>
      ai.interactions.create({
        model: activeModel,
        input,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              hook: { type: 'string' },
              summary: { type: 'string' },
              callToAction: { type: 'string' },
              scenes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    sceneNumber: { type: 'integer' },
                    duration: { type: 'string' },
                    visualDescription: { type: 'string' },
                    cameraDirection: { type: 'string' },
                    characterDescription: { type: 'string' },
                    dialogue: { type: 'string' },
                    voiceover: { type: 'string' },
                    soundEffects: { type: 'string' },
                    backgroundMusic: { type: 'string' },
                    aiVideoPrompt: { type: 'string' },
                  },
                  required: [
                    'sceneNumber',
                    'duration',
                    'visualDescription',
                    'cameraDirection',
                    'characterDescription',
                    'dialogue',
                    'voiceover',
                    'soundEffects',
                    'backgroundMusic',
                    'aiVideoPrompt',
                  ],
                },
              },
            },
            required: ['title', 'hook', 'summary', 'callToAction', 'scenes'],
          },
        },
      })
  );

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('Video Studio returned an empty response.');
  }

  const parsed = JSON.parse(raw) as VideoScriptPlan;
  return { script: parsed, model };
}

async function executeWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ETIMEDOUT');
      if (!isTransient || attempt === maxAttempts) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

function formatGeminiError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID') || message.includes('403')) {
    return new Error(
      'Gemini API authentication failed. Please verify the GEMINI_API_KEY configured in Settings > Secrets.'
    );
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return new Error(
      'Gemini API rate limit or quota reached for the selected model. Please wait a moment, switch to Gemini 3.5 Flash Lite in Settings, or check your billing tier in Settings > Secrets.'
    );
  }
  if (message.includes('NOT_FOUND') || message.includes('404')) {
    return new Error(
      'The selected Gemini model was not found. Please select Gemini 3.5 Flash Lite in Application Settings.'
    );
  }
  return new Error(message || 'An unexpected error occurred while generating AI content.');
}
