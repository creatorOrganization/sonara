"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/query-factory";
import { requestGeneration } from "@/services/generations";
import { materializeNewsletter } from "@/services/newsletters";
import {
  pollGenerationUntilTerminal,
  GenerationTimeoutError,
} from "@/lib/generation-polling";
import type { NewsletterPlan, NewsletterResource } from "@/types/newsletter";
import { NEWSLETTER_GENERATION_PROMPT_VERSION, NEWSLETTER_PLAN_PROMPT_VERSION } from "@/types/newsletter";
import type { NewsletterConfig } from "@/types/newsletter";

export type NewsletterGenerationPhase =
  | "idle"
  | "planning"
  | "planning-done"
  | "generating"
  | "done"
  | "failed"
  | "timeout";

export interface NewsletterGenerationProgress {
  phase: NewsletterGenerationPhase;
  /** 0..1 overall progress across the two AI calls. */
  progress: number;
  error?: string;
  /** When `phase === "timeout"`, the still-running generation we lost track of. */
  pendingGenerationId?: string;
}

export interface UseNewsletterGenerationOptions {
  projectId: string;
  collectionId: string;
  sourceIds: string[];
  config: NewsletterConfig;
  brief?: string;
}

export interface UseNewsletterGenerationResult {
  progress: NewsletterGenerationProgress;
  newsletter: NewsletterResource | null;
  start: () => Promise<void>;
  /**
   * Re-attaches to the still-running generation after a `timeout` phase. Safe
   * to call repeatedly — the server dedupes by input fingerprint, so this
   * never spawns a duplicate run.
   */
  resume: () => Promise<void>;
  reset: () => void;
}

/**
 * Client-driven two-call newsletter generation:
 *   planning    -> `newsletter.plan.v1` with `input.newsletterConfig`
 *   generating  -> `newsletter.generation.v1` with
 *                  `input.newsletterConfig + input.newsletterPlan`
 * The worker completion hook materializes the `newsletters` row; this hook
 * then refetches it so the editor opens with the canonical edition.
 */
export function useNewsletterGeneration({
  projectId,
  collectionId,
  sourceIds,
  config,
  brief,
}: UseNewsletterGenerationOptions): UseNewsletterGenerationResult {
  const queryClient = useQueryClient();
  const abortRef = React.useRef<AbortController | null>(null);
  const [progress, setProgress] = React.useState<NewsletterGenerationProgress>({
    phase: "idle",
    progress: 0,
  });
  const [newsletter, setNewsletter] = React.useState<NewsletterResource | null>(null);
  // Which step timed out, so `resume` can re-attach to the right generation.
  const pendingRef = React.useRef<{
    id: string;
    step: "planning" | "generating";
    plan?: NewsletterPlan | null;
  } | null>(null);

  const setFailed = React.useCallback((message: string) => {
    pendingRef.current = null;
    setProgress({ phase: "failed", progress: 0, error: message });
  }, []);

  const setTimedOut = React.useCallback((err: GenerationTimeoutError, progressValue: number) => {
    pendingRef.current = { id: err.generationId, step: pendingRef.current?.step ?? "planning" };
    setProgress({
      phase: "timeout",
      progress: progressValue,
      error: err.message,
      pendingGenerationId: err.generationId,
    });
  }, []);

  /**
   * The worker's `onCompleted` hook materializes the newsletters row AFTER
   * marking the generation as `completed`. A single fetch right after polling
   * finishes can race and miss it. This helper retries a few times with short
   * delays so the row has time to appear. If retries are exhausted (orphaned
   * generation from before the table existed), it calls the materialize
   * endpoint to re-run the completion hook server-side.
   */
  const fetchNewsletterWithRetry = React.useCallback(
    async (maxAttempts = 5, delayMs = 500): Promise<NewsletterResource | null> => {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.newsletters.detail(projectId),
        });
        const refetched = await queryClient.fetchQuery({
          queryKey: queryKeys.newsletters.detail(projectId),
        });
        if (refetched) return refetched as NewsletterResource;
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, delayMs));
        }
      }
      // Retries exhausted — the generation completed but the completion hook
      // never materialized the row (e.g. table was missing). Ask the server
      // to re-run the hook.
      try {
        const materialized = await materializeNewsletter(projectId);
        await queryClient.invalidateQueries({
          queryKey: queryKeys.newsletters.detail(projectId),
        });
        return materialized;
      } catch {
        return null;
      }
    },
    [projectId, queryClient],
  );

  const start = React.useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setProgress({ phase: "planning", progress: 0.05 });

    try {
      // 1. Planning call — produces the edition blueprint.
      const planReq = await requestGeneration({
        type: "newsletter",
        projectId,
        collectionId,
        promptVersion: NEWSLETTER_PLAN_PROMPT_VERSION,
        input: { newsletterConfig: config, sourceIds, brief },
      });
      pendingRef.current = { id: planReq.generation.id, step: "planning" };
      const planGeneration = await pollGenerationUntilTerminal(
        planReq.generation.id,
        {
          signal: controller.signal,
          onProgress: (g) =>
            setProgress({
              phase: "planning",
              progress: 0.05 + (g.status === "processing" ? 0.6 : 0.2) * 0.35,
            }),
        },
      );
      const plan = planGeneration.result as unknown as NewsletterPlan | null;
      pendingRef.current = { id: planReq.generation.id, step: "generating", plan };
      setProgress({ phase: "planning-done", progress: 0.45 });

      // 2. Generation call — grounded on the plan + the same config.
      const draftReq = await requestGeneration({
        type: "newsletter",
        projectId,
        collectionId,
        promptVersion: NEWSLETTER_GENERATION_PROMPT_VERSION,
        input: { newsletterConfig: config, newsletterPlan: plan ?? undefined, sourceIds, brief },
      });
      pendingRef.current = { id: draftReq.generation.id, step: "generating", plan };
      await pollGenerationUntilTerminal(
        draftReq.generation.id,
        {
          signal: controller.signal,
          onProgress: (g) =>
            setProgress({
              phase: "generating",
              progress: 0.5 + (g.status === "processing" ? 0.6 : 0.2) * 0.4,
            }),
        },
      );
      setProgress({ phase: "generating", progress: 0.95 });

      // 3. Worker hook materialized the row — refetch with retries because the
      //    onCompleted hook runs AFTER markCompleted makes the poll return.
      const newsletterResult = await fetchNewsletterWithRetry();
      setNewsletter(newsletterResult);
      setProgress({ phase: "done", progress: 1 });
      pendingRef.current = null;
    } catch (err) {
      controller.abort();
      if ((err as { name?: string })?.name === "AbortError") return;
      if (err instanceof GenerationTimeoutError) {
        setTimedOut(err, 0.2);
        return;
      }
      setFailed(err instanceof Error ? err.message : "Newsletter generation failed.");
    }
  }, [projectId, collectionId, sourceIds, config, brief, queryClient, setFailed, setTimedOut, fetchNewsletterWithRetry]);

  const resume = React.useCallback(async () => {
    const pending = pendingRef.current;
    if (!pending) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (pending.step === "planning") {
        setProgress({ phase: "planning", progress: 0.05 });
        const planGeneration = await pollGenerationUntilTerminal(pending.id, {
          signal: controller.signal,
          onProgress: (g) =>
            setProgress({
              phase: "planning",
              progress: 0.05 + (g.status === "processing" ? 0.6 : 0.2) * 0.35,
            }),
        });
        const plan = planGeneration.result as unknown as NewsletterPlan | null;
        pendingRef.current = { id: pending.id, step: "generating", plan };
        setProgress({ phase: "planning-done", progress: 0.45 });

        const draftReq = await requestGeneration({
          type: "newsletter",
          projectId,
          collectionId,
          promptVersion: NEWSLETTER_GENERATION_PROMPT_VERSION,
          input: { newsletterConfig: config, newsletterPlan: plan ?? undefined, sourceIds, brief },
        });
        pendingRef.current = { id: draftReq.generation.id, step: "generating", plan };
        await pollGenerationUntilTerminal(draftReq.generation.id, {
          signal: controller.signal,
          onProgress: (g) =>
            setProgress({
              phase: "generating",
              progress: 0.5 + (g.status === "processing" ? 0.6 : 0.2) * 0.4,
            }),
        });
      } else {
        setProgress({ phase: "generating", progress: 0.5 });
        await pollGenerationUntilTerminal(pending.id, {
          signal: controller.signal,
          onProgress: (g) =>
            setProgress({
              phase: "generating",
              progress: 0.5 + (g.status === "processing" ? 0.6 : 0.2) * 0.4,
            }),
        });
      }

      setProgress({ phase: "generating", progress: 0.95 });
      const newsletterResult = await fetchNewsletterWithRetry();
      setNewsletter(newsletterResult);
      setProgress({ phase: "done", progress: 1 });
      pendingRef.current = null;
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      if (err instanceof GenerationTimeoutError) {
        setTimedOut(err, pending.step === "planning" ? 0.2 : 0.5);
        return;
      }
      setFailed(err instanceof Error ? err.message : "Newsletter generation failed.");
    }
  }, [projectId, collectionId, sourceIds, config, brief, queryClient, setFailed, setTimedOut, fetchNewsletterWithRetry]);

  const reset = React.useCallback(() => {
    abortRef.current?.abort();
    setNewsletter(null);
    pendingRef.current = null;
    setProgress({ phase: "idle", progress: 0 });
  }, []);

  React.useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  return { progress, newsletter, start, resume, reset };
}