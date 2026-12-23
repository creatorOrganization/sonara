/**
 * Article domain types (Phase 5).
 *
 * Mirror the backend contract in `Server/src/article-generation/types.ts`,
 * `Server/src/editorial-planning/types.ts` and the `articles` table response
 * (`toArticleResponse`). The canonical document is the ArticleDraft — the
 * editor and preview both derive from it; there is never a second persistent
 * representation.
 */
import type { PodcastScript, PodcastScriptPlan } from "./podcast-scripts";
import type { NewsletterDraft, NewsletterPlan } from "./newsletter";


// ── Canonical article document ───────────────────────────────────────────

export const ARTICLE_DRAFT_VERSION = "v1" as const;
export const ARTICLE_GENERATION_PROMPT_VERSION = "article.generation.v1" as const;
export const ARTICLE_PLAN_PROMPT_VERSION = "article-editorial-plan-v1" as const;

export const ARTICLE_BLOCK_KINDS = [
  "paragraph",
  "heading",
  "quote",
  "list",
  "code",
  "divider",
  "callout",
] as const;

export type ArticleBlockKind = (typeof ARTICLE_BLOCK_KINDS)[number];

export interface ArticleBlock {
  kind: ArticleBlockKind;
  text?: string;
  items?: string[];
  level?: number;
  sourceId?: string;
  sourceIds?: string[];
  language?: string;
  /**
   * Rich HTML projection of this block as authored in the editor (Tiptap).
   * When present, renderers emit it verbatim (alignment, marks, links are
   * preserved) instead of rebuilding plain text. AI-generated drafts omit it.
   */
  html?: string;
}

export interface ArticleSection {
  id: string;
  heading: string;
  blocks: ArticleBlock[];
  /** Rich HTML of the section heading (`<h2>`) as authored in the editor. */
  headingHtml?: string;
}

export interface ArticleDraft {
  version: typeof ARTICLE_DRAFT_VERSION;
  promptVersion: typeof ARTICLE_GENERATION_PROMPT_VERSION;
  title: string;
  subtitle?: string;
  summary: string;
  sections: ArticleSection[];
  wordCount: number;
  /** Rich HTML of the title (`<h1>`) and summary (`<p class="summary">`) if authored. */
  titleHtml?: string;
  summaryHtml?: string;
}

// ── Article resource (the current draft for a Project) ──────────────────

export type ArticleStatus = "draft" | "ready" | "failed";

export interface Article {
  id: string;
  userId: string;
  projectId: string;
  /** Provenance: the generation whose completed result produced this draft. */
  generationId: string | null;
  status: ArticleStatus;
  title: string | null;
  content: ArticleDraft | null;
  /** Generation count — starts at 1 and only increments on regeneration (never edits). */
  documentVersion: number;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Generation intent (mirrors the dashboard config) ─────────────────────

export const ARTICLE_PRIMARY_GOALS = [
  "Explain & Educate",
  "Analyze & Compare",
  "Opinion & Thesis",
  "How-to Guide",
] as const;

export type ArticlePrimaryGoal = (typeof ARTICLE_PRIMARY_GOALS)[number];
export type ArticleTargetLength = "short" | "medium" | "long";

export interface GenerationIntent {
  primaryGoal: ArticlePrimaryGoal;
  targetAudience: string;
  toneProfessional: number;
  toneConcise: number;
  targetLength: ArticleTargetLength;
}

// ── Editorial plan (produced by the planning call, consumed by the draft call) ──

export type SourceRole =
  | "primary_evidence"
  | "supporting_evidence"
  | "counterpoint"
  | "example"
  | "context";

export type ClaimType = "fact" | "opinion" | "prediction" | "interpretation" | "anecdote";
export type Confidence = "high" | "medium" | "low";

export interface EditorialIntroduction {
  purpose: string;
  hookDirection: string;
  contextPoints: string[];
  sourceIds: string[];
}

export interface EditorialSection {
  id: string;
  heading: string;
  purpose: string;
  keyPoints: string[];
  sourceIds: string[];
  approximateWordCount: number;
}

export interface SourceMapping {
  sourceId: string;
  sectionId?: string;
  role: SourceRole;
}

export interface KeyInsight {
  id: string;
  statement: string;
  sourceIds: string[];
}

export interface EditorialClaim {
  statement: string;
  type: ClaimType;
  sourceIds: string[];
  confidence: Confidence;
}

export interface EditorialCounterpoint {
  statement: string;
  sourceIds: string[];
  resolution?: string;
}

export interface QuoteCandidate {
  sourceId: string;
  reason: string;
}

export interface EditorialConclusion {
  purpose: string;
  takeaway: string;
  direction: string;
}

export interface EditorialPlan {
  version: "v1";
  promptVersion: typeof ARTICLE_PLAN_PROMPT_VERSION;
  workingTitle: string;
  thesis: string;
  angle: string;
  audience: string;
  introduction: EditorialIntroduction;
  keyInsights: KeyInsight[];
  sections: EditorialSection[];
  sourceMappings: SourceMapping[];
  claims: EditorialClaim[];
  counterpoints: EditorialCounterpoint[];
  conclusion: EditorialConclusion;
  quoteCandidates: QuoteCandidate[];
  estimatedWordCount: number;
}

// ── Generation resource (drives the client two-call flow) ────────────────

export type GenerationType = "article" | "podcast" | "newsletter" | "thread" | "social_post";
export type GenerationStatus = "queued" | "processing" | "completed" | "failed" | "cancelled";

/**
 * A single article version (one completed `article.generation.v1` run) as
 * returned by `GET /api/projects/:id/article/versions`. History lives in the
 * `generations` table; the current draft carries provenance for the newest one.
 */
export interface ArticleVersion {
  id: string;
  publicId: string;
  /** The current draft's `documentVersion` — present only on the `isCurrent` version. */
  documentVersion: number | null;
  title: string | null;
  wordCount: number;
  label: string;
  isCurrent: boolean;
  isRegeneration: boolean;
  brief: string | null;
  createdAt: string;
  result: ArticleDraft | null;
}

export interface ArticleVersionsResult {
  versions: ArticleVersion[];
}

export interface Generation {
  id: string;
  publicId: string;
  userId: string;
  projectId: string;
  collectionId: string;
  type: GenerationType;
  status: GenerationStatus;
  provider: string | null;
  model: string | null;
  promptVersion: string;
  inputHash: string;
  result: EditorialPlan | ArticleDraft | PodcastScriptPlan | PodcastScript | NewsletterPlan | NewsletterDraft | null;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Payload for `POST /api/generations` (planning or artifact call). */
export interface RequestGenerationPayload {
  type: "article" | "podcast" | "newsletter";
  projectId: string;
  collectionId: string;
  promptVersion: string;
  input: {
    title?: string;
    brief?: string;
    sourceIds?: string[];
    notes?: string;
    intent?: GenerationIntent;
    editorialPlan?: EditorialPlan;
    podcastConfig?: unknown;
    podcastPlan?: unknown;
    newsletterConfig?: unknown;
    newsletterPlan?: unknown;
  };
}

// ── Editor / autosave surface ────────────────────────────────────────────

export type AutosaveState =
  | { kind: "idle" }
  | { kind: "dirty" }
  | { kind: "saving" }
  | { kind: "saved"; at: string }
  | { kind: "error"; message: string }
  | { kind: "conflict" };
