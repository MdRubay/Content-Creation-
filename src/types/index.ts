export type AppLanguage = 'English' | 'Bengali' | 'Arabic';
export type ContentLength = 'Short' | 'Medium' | 'Long';
export type ThemeMode = 'light' | 'dark';

export type ToolCategory =
  | 'AI Writing'
  | 'SEO Tools'
  | 'Social Media'
  | 'Digital Marketing'
  | 'Business Tools'
  | 'Productivity';

export interface AIToolDefinition {
  id: string;
  name: string;
  category: ToolCategory;
  shortDescription: string;
  topicLabel: string;
  topicPlaceholder: string;
  keywordsLabel?: string;
  keywordsPlaceholder?: string;
  descriptionLabel?: string;
  descriptionPlaceholder?: string;
  audiencePlaceholder?: string;
  recommendedTones?: string[];
  popular?: boolean;
  quickAccess?: boolean;
  isSeoTool?: boolean;
  isCustom?: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  preferredLanguage: AppLanguage;
  defaultTone?: string;
  defaultLength?: ContentLength;
  theme?: ThemeMode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContentDocument {
  id: string;
  userId: string;
  title: string;
  content: string;
  toolId: string;
  toolName: string;
  category: string;
  language: AppLanguage;
  tone?: string;
  wordCount: number;
  charCount: number;
  isFavorite?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GenerationHistoryItem {
  id: string;
  userId: string;
  toolId: string;
  toolName: string;
  category: string;
  language: AppLanguage;
  promptSummary?: string;
  outputPreview?: string;
  wordCount?: number;
  createdAt?: unknown;
}

export type TemplateCategory =
  | 'Blog Writing'
  | 'SEO'
  | 'Marketing'
  | 'Social Media'
  | 'Business'
  | 'Email'
  | 'Video'
  | 'Education';

export interface ContentTemplate {
  id: string;
  userId: string;
  title: string;
  description?: string;
  category: TemplateCategory;
  toolId: string;
  body: string;
  language?: AppLanguage;
  isSystem: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PromptEntry {
  id: string;
  userId: string;
  title: string;
  category: string;
  platform: string;
  topic?: string;
  language?: AppLanguage;
  tone?: string;
  promptText: string;
  isSystem: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPreference {
  userId: string;
  preferredLanguage: AppLanguage;
  defaultTone?: string;
  defaultLength?: ContentLength;
  theme: ThemeMode;
  emailNotifications?: boolean;
  productUpdates?: boolean;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'announcement';
  isRead: boolean;
  createdAt?: unknown;
}

export interface CustomToolConfig {
  id: string;
  name: string;
  category: ToolCategory;
  shortDescription: string;
  topicLabel: string;
  topicPlaceholder: string;
}

export interface AdminSettings {
  defaultModel: string;
  siteName: string;
  announcementText?: string;
  maintenanceMode: boolean;
  disabledToolIds?: string[];
  customTools?: CustomToolConfig[];
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface ErrorLogItem {
  id: string;
  userId: string;
  toolId?: string;
  errorMessage: string;
  severity: 'warning' | 'error';
  createdAt?: unknown;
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

export type BulkQueueContentKind =
  | 'seo-blog-outline'
  | 'seo-pillar-outline'
  | 'social-linkedin'
  | 'social-instagram'
  | 'social-facebook'
  | 'social-x-thread';

export type BulkQueueItemStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface BulkQueueItem {
  id: string;
  topic: string;
  kind: BulkQueueContentKind;
  keywords: string;
  language: AppLanguage;
  tone: string;
  length: ContentLength;
  status: BulkQueueItemStatus;
  output: string;
  error?: string;
  model?: string;
  wordCount?: number;
  savedDocId?: string;
}

export type AppRoute =
  | '/'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/about'
  | '/contact'
  | '/privacy'
  | '/terms'
  | '/dashboard'
  | '/tools'
  | '/writing'
  | '/seo'
  | '/social-media'
  | '/marketing'
  | '/business'
  | '/productivity'
  | '/research'
  | '/bulk-queue'
  | '/video-studio'
  | '/prompt-generator'
  | '/history'
  | '/templates'
  | '/profile'
  | '/notifications'
  | '/settings'
  | '/admin';
