"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Project } from "@/types/projects";
import type { Article, ArticleDraft } from "@/types/articles";
import { useCollectionDetail } from "@/hooks/use-collections";
import { useArticle, useCreateArticle } from "@/hooks/use-article";
import { queryKeys } from "@/services/query-factory";
import { ApiError } from "@/services/api-client";
import { emptyDraft } from "@/lib/article/convert";
import type { ArticleGenerationResume } from "@/hooks/use-article-generation";
import { getLatestGeneration } from "@/services/generations";
import { ARTICLE_PLAN_PROMPT_VERSION, type EditorialPlan } from "@/types/articles";
import { ArticleGenerationConfig } from "./article-generation-config";
import { ArticleGenerationState } from "./article-generation-state";
import { ArticleRegenerateRunner } from "./article-regenerate-runner";
import { ArticleEditor } from "./article-editor";
import { ArticlePreview } from "./article-preview";

export type ArticleStep = "config" | "generating" | "regenerating" | "editor" | "preview";

export interface GenerationConfigValues {
  primaryGoal: string;
  targetAudience: string;
  toneProfessional: number;
  toneConcise: number;
  targetLength: "short" | "medium" | "long";
}

const DEFAULT_CONFIG: GenerationConfigValues = {
  primaryGoal: "Explain & Educate",
  targetAudience: "Technical (Developers, Engineers)",
  toneProfessional: 50,
  toneConcise: 50,
  targetLength: "medium",
};

/** True when a generation `result` is a materialized editorial blueprint. */
function isPlanResult(result: unknown): result is EditorialPlan {
  return (
    typeof result === "object" &&
    result !== null &&
    "workingTitle" in result &&
    "thesis" in result &&
    Array.isArray((result as { sections?: unknown }).sections)
  );
}

/**
 * The server normalizes a freshly-created blank draft by dropping empty blocks,
 * which would leave the manual editor with a heading but nothing to type into.
 * When a stored draft is still completely blank (empty summary + no section
 * blocks), re-seed it with a fresh editable paragraph.
 */
function seedEditorDraft(draft: ArticleDraft, fallbackTitle: string): ArticleDraft {
  const hasBlocks = draft.sections.some((section) => section.blocks.length > 0);
  if (!hasBlocks && !draft.summary.trim()) {
    return emptyDraft(draft.title.trim() || fallbackTitle);
  }
  return draft;
}

export function ArticleProject({
  project,
  regenerate = false,
}: {
  project: Project;
  regenerate?: boolean;
}) {
  const [step, setStep] = React.useState<ArticleStep>("config");
  const [configValues, setConfigValues] = React.useState<GenerationConfigValues>(DEFAULT_CONFIG);
  const [draft, setDraft] = React.useState<ArticleDraft | null>(null);
  const [currentArticle, setCurrentArticle] = React.useState<Article | null>(null);
  const [focusMode, setFocusMode] = React.useState<boolean>(false);
  /** Set when an interrupted article flow (plan done / generation live) is restored. */
  const [resumeState, setResumeState] = React.useState<ArticleGenerationResume | undefined>(undefined);
  const [resumeChecked, setResumeChecked] = React.useState(false);
  const [isStartingManual, setIsStartingManual] = React.useState(false);

  // Fetch the source collection details + the project's current draft row.
  const { data: collectionDetail, isLoading: isCollectionLoading } = useCollectionDetail(
    project.collectionId
  );
  const { data: article, isLoading: isArticleLoading } = useArticle(project.publicId);
  const createArticleMutation = useCreateArticle(project.publicId);
  const queryClient = useQueryClient();

  const collection = collectionDetail?.collection;
  const sources = collectionDetail?.items || [];

  // Keep the editor's article prop in sync with the query cache (autosave
  // writes the saved row back; a 409 conflict triggers a refetch).
  React.useEffect(() => {
    if (article) setCurrentArticle(article);
  }, [article]);

  // If a draft already exists, jump straight into the editor on first load.
  // When `regenerate` is true, rewrite the content via the backend-owned
  // `/article/regenerate` endpoint (reuses stored plan + intent + sources,
  // preserves version history). Only when there is no provenance generation to
  // reuse does it fall back to the full wizard.
  //
  // With NO draft yet, don't dump the user at the config screen and force a
  // second planning call: look up the project's latest article generation and
  // resume it. A completed editorial-plan run skips straight to the ideation
  // outline with its stored plan (zero AI calls); a queued/processing/failed
  // run re-attaches to that same generation id instead of enqueuing a new one.
  const bootstrappedRef = React.useRef(false);
  React.useEffect(() => {
    if (bootstrappedRef.current) return;
    if (isArticleLoading) return;
    if (regenerate && isCollectionLoading) return;
    bootstrappedRef.current = true;

    if (regenerate) {
      setStep(article?.generationId ? "regenerating" : "generating");
      return;
    }

    if (article?.content) {
      setCurrentArticle(article);
      setDraft(seedEditorDraft(article.content, project.name));
      setStep("editor");
      return;
    }

    void (async () => {
      try {
        const planGen = await getLatestGeneration(project.publicId, {
          type: "article",
          promptVersion: ARTICLE_PLAN_PROMPT_VERSION,
        });

        if (planGen) {
          if (planGen.status === "completed" && isPlanResult(planGen.result)) {
            setResumeState({ kind: "plan", plan: planGen.result });
            setStep("generating");
            setResumeChecked(true);
            return;
          }
          if (
            planGen.status === "queued" ||
            planGen.status === "processing" ||
            planGen.status === "failed"
          ) {
            setResumeState({ kind: "live", generationId: planGen.id, step: "planning" });
            setStep("generating");
            setResumeChecked(true);
            return;
          }
        }

        // A drafting run could still be in flight even though the plan run
        // never resolved usefully (e.g. cancelled) — attach to it.
        const anyGen = await getLatestGeneration(project.publicId, { type: "article" });
        if (
          anyGen &&
          anyGen.status !== "cancelled" &&
          anyGen.status !== "failed" &&
          anyGen.status !== "completed"
        ) {
          setResumeState({ kind: "live", generationId: anyGen.id, step: "drafting" });
          setStep("generating");
          setResumeChecked(true);
          return;
        }
      } catch {
        // Discovery failed — fall through to the config step.
      }
      setResumeChecked(true);
      setStep("config");
    })();
  }, [article, isArticleLoading, regenerate, isCollectionLoading, project.publicId, project.name]);

  const handleStartManual = React.useCallback(async () => {
    if (isStartingManual) return;
    setIsStartingManual(true);
    try {
      const created = await createArticleMutation.mutateAsync(emptyDraft(project.name));
      setCurrentArticle(created);
      setDraft(seedEditorDraft(created.content ?? emptyDraft(project.name), project.name));
      setStep("editor");
    } catch (err) {
      // A draft already exists (e.g. another tab won the create race) — recover
      // it instead of dead-ending on the config screen.
      if (err instanceof ApiError && err.code === "ARTICLE_ALREADY_EXISTS") {
        const existing = (err.data as { error?: { details?: { article?: Article } } })?.error
          ?.details?.article;
        if (existing) {
          queryClient.setQueryData(queryKeys.articles.detail(project.publicId), existing);
          setCurrentArticle(existing);
          setDraft(seedEditorDraft(existing.content ?? emptyDraft(project.name), project.name));
          setStep("editor");
          return;
        }
      }
      toast.error(
        err instanceof ApiError ? err.message : "Could not start the editor. Please try again."
      );
    } finally {
      setIsStartingManual(false);
    }
  }, [createArticleMutation, isStartingManual, project.name, project.publicId, queryClient]);

  const handleGenerate = (values: GenerationConfigValues) => {
    setConfigValues(values);
    setStep("generating");
  };

  const handleGenerationComplete = React.useCallback((generated: Article) => {
    setCurrentArticle(generated);
    setDraft(generated.content);
    setStep("editor");
  }, []);

  const loading =
    isCollectionLoading ||
    (isArticleLoading && !article) ||
    (!article?.content && !resumeChecked && !regenerate);

  if (loading) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        <span className="text-sm text-muted-foreground font-semibold">Loading project workspace...</span>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative flex flex-col">
      {step === "config" && (
        <ArticleGenerationConfig
          project={project}
          collection={collection}
          onStartManual={handleStartManual}
          onGenerate={handleGenerate}
          isStartingManual={isStartingManual}
        />
      )}

      {step === "generating" && (
        <ArticleGenerationState
          project={project}
          collection={collection}
          sources={sources}
          configValues={configValues}
          initial={resumeState}
          onComplete={handleGenerationComplete}
        />
      )}

      {step === "regenerating" && (
        <ArticleRegenerateRunner project={project} onDone={handleGenerationComplete} />
      )}

      {step === "editor" && currentArticle && (
        <ArticleEditor
          project={project}
          collection={collection}
          sources={sources}
          article={currentArticle}
          draft={draft}
          onDraftChange={setDraft}
          focusMode={focusMode}
          onFocusModeChange={setFocusMode}
          onPreviewToggle={() => setStep("preview")}
        />
      )}

      {step === "preview" && (
        <ArticlePreview
          project={project}
          collection={collection}
          sources={sources}
          draft={draft ?? currentArticle?.content ?? emptyDraft(project.name)}
          onBackToEditor={() => setStep("editor")}
        />
      )}
    </div>
  );
}
