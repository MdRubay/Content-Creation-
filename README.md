# It's Rubay Content Writer

**Create Smarter. Write Better. Grow with AI.**

An all-in-one AI-powered content writing, SEO, social media, digital marketing, business, productivity, prompt engineering, and video script platform supporting **English**, **Bengali (বাংলা)**, and **Arabic (العربية)**.

## Features
- **119+ Specialized AI Tools**: Organized across AI Writing (25), SEO Tools (20), Social Media (20), Digital Marketing (20), Business Tools (18), and Productivity Tools (16).
- **Universal AI Output Editor**: Editable output area with word/character counts, Regenerate, Rewrite, Improve, Expand, Shorten, Translate, Copy, Save to Documents, Save as Template, and export to **TXT**, **Markdown**, **DOCX**, and **PDF**.
- **AI Prompt Generator & Library**: Dedicated studio for ChatGPT, Gemini, Claude, and visual AI models with Generate & Improve modes.
- **AI Video Script Studio**: Scene-by-scene scripts with visual descriptions, camera directions, character cues, dialogue, voiceover, sound effects, music suggestions, and AI video prompts.
- **Firebase Authentication & Cloud Firestore**: Email/Password registration & login, Google Sign-In, password reset, per-user document isolation, and role-based Admin Console.
- **Zero Plans, Zero Credits**: Every authenticated user has full access to all AI tools without credit deduction or paywalls.

## Environment Setup
1. Copy `.env.example` to `.env` (or configure secrets in AI Studio Settings > Secrets):
   - `GEMINI_API_KEY`: Server-side Google Gemini API key (never exposed to browser bundles).
   - `APP_URL`: Hosted application URL.
2. Firebase client configuration is stored in `firebase-applet-config.json` and security rules are in `firestore.rules`.
3. If using Email/Password login in Firebase Auth, ensure the **Email/Password** sign-in provider is enabled in your Firebase Console under **Authentication > Sign-in method**.

## Scripts
- `npm run dev` — Start the Express + Vite development server on port 3000.
- `npm run build` — Build the production frontend into `dist/`.
- `npm start` — Run the production server (`node server.ts`).
- `npm run lint` — TypeScript type checking (`tsc --noEmit`).
