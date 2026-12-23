"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/query-factory";
import { requestGeneration } from "@/services/generations";
import { materializePodcastStudioScript } from "@/services/podcast-scripts";
import {
  pollGenerationUntilTerminal,
  GenerationTimeoutError,
} from "@/lib/generation-polling";
import {
  PODCAST_STUDIO_PROMPT_VERSION,
  PODCAST_STUDIO_STAGES,
  type PodcastStudioConfig,
  type PodcastStudioResource,
  type PodcastStudioStageId,
} from "@/types/podcast-studio";

export type PodcastStudioPhase =
  | "idle"
  | "queued"
  | "processing"
  | "done"
  | "failed"
  | "timeout";

export interface PodcastStudioProgress {
  phase: PodcastStudioPhase;
  /** 0..1 coarse progress across the single v2 run (never a fabricated %). */
  progress: number;
  error?: string;
  /** When `phase === "timeout"`, the still-running generation we lost track of. */
  pendingGenerationId?: string;
}

export interface UsePodcastStudioGenerationOptions {
  projectId: string;
  collectionId: string;
  sourceIds: string[];
  config: PodcastStudioConfig;
  title?: string;
  brief?: string;
}

export interface UsePodcastStudioGenerationResult {
  progress: PodcastStudioProgress;
  script: PodcastStudioResource | null;
  start: () => Promise<void>;
  /**
   * Re-attaches to the still-running generation after a `timeout` phase. Safe
   * to call repeatedly — the server dedupes by input fingerprint, so this
   * never spawns a duplicate run.
   */
  resume: () => Promise<void>;
  reset: () => void;
}

interface StageStatus {
  id: PodcastStudioStageId;
  label: string;
  status: "idle" | "running" | "done";
}

/** Coarse stage index derived ONLY from the generation record phase — the
 *  backend does not expose live per-stage progress, so we never fabricate one.
 *  `queued` => sources prepping; `processing` => the AI stages are running.
 */
function runningIndexFor(phase: PodcastStudioPhase): number {
  switch (phase) {
    case "queued":
      return 0; // sources
    case "processing":
      return 1; // topics (first AI stage)
    default:
      return -1; // idle / done / failed / timeout
  }
}

function stagesForPhase(phase: PodcastStudioPhase): StageStatus[] {
  const runningIdx = runningIndexFor(phase);
  return PODCAST_STUDIO_STAGES.map((stage, i) => {
    if (phase === "done") return { ...stage, status: "done" as const };
    if (phase === "failed" || phase === "timeout" || runningIdx === -1) {
      return { ...stage, status: "idle" as const };
    }
    if (i < runningIdx) return { ...stage, status: "done" as const };
    if (i === runningIdx) return { ...stage, status: "running" as const };
    return { ...stage, status: "idle" as const };
  });
}

/**
 * Client-driven single-call v2 podcast generation:
 *   request -> `podcast.script.v2` with `input.podcastConfig + sourceIds`
 * The backend runs the staged engine inside ONE generation row; the worker
 * completion hook materializes the `podcast_scripts` row, which this hook then
 * refetches so the studio editor opens with the canonical script.
 */
export function usePodcastStudioGeneration({
  projectId,
  collectionId,
  sourceIds,
  config,
  title,
  brief,
}: UsePodcastStudioGenerationOptions): UsePodcastStudioGenerationResult {
  const queryClient = useQueryClient();
  const abortRef = React.useRef<AbortController | null>(null);
  const [progress, setProgress] = React.useState<PodcastStudioProgress>({
    phase: "idle",
    progress: 0,
  });
  const [script, setScript] = React.useState<PodcastStudioResource | null>(null);
  const pendingRef = React.useRef<string | null>(null);

  const setFailed = React.useCallback((message: string) => {
    pendingRef.current = null;
    setProgress({ phase: "failed", progress: 0, error: message });
  }, []);

  const setTimedOut = React.useCallback((err: GenerationTimeoutError) => {
    pendingRef.current = err.generationId;
    setProgress({
      phase: "timeout",
      progress: 0.6,
      error: err.message,
      pendingGenerationId: err.generationId,
    });
  }, []);

  /**
   * The worker's `onCompleted` hook materializes the podcast_scripts row AFTER
   * marking the generation as `completed`. Retries give the hook time to run;
   * if the row still doesn't exist (orphaned generation), the materialize
   * endpoint re-runs the hook server-side.
   */
  const settle = React.useCallback(async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.podcastScripts.detail(projectId),
      });
      const refetched = await queryClient.fetchQuery({
        queryKey: queryKeys.podcastScripts.detail(projectId),
      });
      if (refetched) {
        setScript((refetched as PodcastStudioResource | null) ?? null);
        setProgress({ phase: "done", progress: 1 });
        pendingRef.current = null;
        return;
      }
      if (attempt < 4) {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    // Retries exhausted — try materialize endpoint
    try {
      const materialized = await materializePodcastStudioScript(projectId);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.podcastScripts.detail(projectId),
      });
      setScript(materialized);
      setProgress({ phase: "done", progress: 1 });
      pendingRef.current = null;
    } catch {
      setScript(null);
      setProgress({ phase: "done", progress: 1 });
      pendingRef.current = null;
    }
  }, [projectId, queryClient]);

  const runGeneration = React.useCallback(
    async (generationId: string, signal: AbortSignal) => {
      await pollGenerationUntilTerminal(generationId, {
        signal,
        stallMs: 5 * 60 * 1000, // 5 minutes — podcast generation can take several minutes
        onProgress: (g) =>
          setProgress({
            phase: g.status === "queued" ? "queued" : "processing",
            progress: g.status === "queued" ? 0.15 : 0.5,
          }),
      });
      await settle();
    },
    [settle],
  );

  const start = React.useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setProgress({ phase: "queued", progress: 0.05 });

    try {
      const req = await requestGeneration({
        type: "podcast",
        projectId,
        collectionId,
        promptVersion: PODCAST_STUDIO_PROMPT_VERSION,
        input: {
          title: title?.trim() || undefined,
          brief,
          sourceIds,
          podcastConfig: config,
        },
      });
      pendingRef.current = req.generation.id;
      await runGeneration(req.generation.id, controller.signal);
    } catch (err) {
      controller.abort();
      if ((err as { name?: string })?.name === "AbortError") return;
      if (err instanceof GenerationTimeoutError) {
        setTimedOut(err);
        return;
      }
      setFailed(err instanceof Error ? err.message : "Podcast studio generation failed.");
    }
  }, [
    projectId,
    collectionId,
    sourceIds,
    config,
    title,
    brief,
    runGeneration,
    setFailed,
    setTimedOut,
  ]);

  const resume = React.useCallback(async () => {
    const pending = pendingRef.current;
    if (!pending) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      setProgress({ phase: "processing", progress: 0.5 });
      await runGeneration(pending, controller.signal);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      if (err instanceof GenerationTimeoutError) {
        setTimedOut(err);
        return;
      }
      setFailed(err instanceof Error ? err.message : "Podcast studio generation failed.");
    }
  }, [runGeneration, setFailed, setTimedOut]);

  const reset = React.useCallback(() => {
    abortRef.current?.abort();
    setScript(null);
    pendingRef.current = null;
    setProgress({ phase: "idle", progress: 0 });
  }, []);

  React.useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  return { progress, script, start, resume, reset };
}

export { stagesForPhase };
export type { StageStatus };
