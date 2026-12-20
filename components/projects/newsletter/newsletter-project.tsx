"use client";

import * as React from "react";
import type { Project } from "@/types/projects";
import type { NewsletterConfig, NewsletterDraft, NewsletterResource } from "@/types/newsletter";
import { useCollectionDetail } from "@/hooks/use-collections";
import { useNewsletter } from "@/hooks/use-newsletter";
import { NewsletterGenerationConfig } from "./newsletter-generation-config";
import { NewsletterGenerationState } from "./newsletter-generation-state";
import { NewsletterEditor } from "./newsletter-editor";
import { NewsletterPreview } from "./newsletter-preview";
import { emptyNewsletter } from "@/lib/newsletter/convert";

export type NewsletterStep = "config" | "generating" | "editor" | "preview";

export function NewsletterProject({
  project,
  regenerate = false,
}: {
  project: Project;
  regenerate?: boolean;
}) {
  const [step, setStep] = React.useState<NewsletterStep>("config");
  const [config, setConfig] = React.useState<NewsletterConfig | null>(null);
  const [draft, setDraft] = React.useState<NewsletterDraft | null>(null);
  const [currentNewsletter, setCurrentNewsletter] = React.useState<NewsletterResource | null>(null);
  const [focusMode, setFocusMode] = React.useState<boolean>(false);

  // Fetch the source collection details + the project's current newsletter row.
  const { data: collectionDetail, isLoading: isCollectionLoading } = useCollectionDetail(
    project.collectionId
  );
  const { data: newsletterRow, isLoading: isNewsletterLoading } = useNewsletter(project.publicId);

  const collection = collectionDetail?.collection;
  const sources = collectionDetail?.items || [];

  // Keep the editor's newsletter prop in sync with the query cache (autosave
  // writes the saved row back; a 409 conflict triggers a refetch).
  React.useEffect(() => {
    if (newsletterRow) setCurrentNewsletter(newsletterRow);
  }, [newsletterRow]);

  // If an edition already exists, jump straight into the editor on first load.
  // When `regenerate` is true, skip the editor and go straight to generation
  // (reusing the prior run's config snapshot when one exists).
  const bootstrappedRef = React.useRef(false);
  React.useEffect(() => {
    if (bootstrappedRef.current) return;
    if (isNewsletterLoading) return;
    if (regenerate && isCollectionLoading) return;
    bootstrappedRef.current = true;

    if (regenerate) {
      const priorConfig = newsletterRow?.config ?? null;
      setConfig(priorConfig);
      if (priorConfig) {
        setStep("generating");
      }
      return;
    }

    if (newsletterRow?.content) {
      setCurrentNewsletter(newsletterRow);
      setDraft(newsletterRow.content);
      setStep("editor");
    }
  }, [newsletterRow, isNewsletterLoading, regenerate, isCollectionLoading]);

  const handleGenerate = (nextConfig: NewsletterConfig) => {
    setConfig(nextConfig);
    setStep("generating");
  };

  const handleGenerationComplete = React.useCallback((generated: NewsletterResource) => {
    setCurrentNewsletter(generated);
    setDraft(generated.content ?? emptyNewsletter(generated.title ?? undefined));
    setStep("editor");
  }, []);

  const loading = isCollectionLoading || (isNewsletterLoading && !newsletterRow);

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
        <NewsletterGenerationConfig
          project={project}
          collection={collection}
          initialConfig={config}
          onGenerate={handleGenerate}
        />
      )}

      {step === "generating" && config && (
        <NewsletterGenerationState
          project={project}
          collection={collection}
          sources={sources}
          config={config}
          onComplete={handleGenerationComplete}
        />
      )}

      {step === "editor" && currentNewsletter && (
        <NewsletterEditor
          project={project}
          collection={collection}
          sources={sources}
          newsletter={currentNewsletter}
          draft={draft}
          onDraftChange={setDraft}
          focusMode={focusMode}
          onFocusModeChange={setFocusMode}
          onPreviewToggle={() => setStep("preview")}
        />
      )}

      {step === "preview" && (
        <NewsletterPreview
          project={project}
          draft={draft ?? currentNewsletter?.content ?? emptyNewsletter(project.name)}
          newsletter={currentNewsletter}
          onBackToEditor={() => setStep("editor")}
        />
      )}
    </div>
  );
}