"use client";

import * as React from "react";
import type { Project } from "@/types/projects";
import type { Collection } from "@/types/collections";
import type { Source } from "@/types/sources";
import type { NewsletterResource, NewsletterConfig } from "@/types/newsletter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Check, Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useNewsletterGeneration,
  type NewsletterGenerationPhase,
} from "@/hooks/use-newsletter-generation";

export interface NewsletterGenerationStateProps {
  project: Project;
  collection?: Collection;
  sources: Source[];
  config: NewsletterConfig;
  onComplete: (newsletter: NewsletterResource) => void;
}

interface Step {
  id: string;
  label: string;
  status: "idle" | "running" | "done";
}

// Checklist mirrors the backend's real pipeline: the worker builds the
// context pack, `newsletter.plan.v1` produces the edition blueprint, then
// `newsletter.generation.v1` writes the edition sections from the plan.
const INITIAL_STEPS: Step[] = [
  { id: "prepare", label: "Preparing sources & evidence", status: "idle" },
  { id: "plan", label: "Building the edition blueprint", status: "idle" },
  { id: "write", label: "Writing the edition sections", status: "idle" },
];

function runningIndexFor(phase: NewsletterGenerationPhase): number {
  switch (phase) {
    case "planning":
      return 0; // sources / context pack
    case "planning-done":
      return 1; // edition blueprint resolved
    case "generating":
      return 2; // edition sections written from the plan
    default:
      return -1; // idle / done / failed / timeout
  }
}

function stepsForPhase(phase: NewsletterGenerationPhase): Step[] {
  const runningIdx = runningIndexFor(phase);
  return INITIAL_STEPS.map((step, i) => {
    if (phase === "done") return { ...step, status: "done" as const };
    if (runningIdx === -1) return { ...step, status: "idle" as const };
    if (i < runningIdx) return { ...step, status: "done" as const };
    if (i === runningIdx) return { ...step, status: "running" as const };
    return { ...step, status: "idle" as const };
  });
}

export function NewsletterGenerationState({
  project,
  collection,
  sources,
  config,
  onComplete,
}: NewsletterGenerationStateProps) {
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  const { progress, newsletter, start, resume } = useNewsletterGeneration({
    projectId: project.publicId,
    collectionId: collection?.publicId ?? project.collectionId,
    sourceIds: sources.map((t) => t.publicId),
    config,
  });

  // Kick off generation on mount. `start`'s identity is NOT stable (it closes
  // over `config`/`sourceIds` recreated each render), so depend on nothing and
  // call through a ref. One-shot via `startedRef`, which the cleanup resets:
  // under React 18 StrictMode the dev-only mount → cleanup → remount sequence
  // then starts a SECOND, un-aborted poll. That second call is safe — the
  // server's input-fingerprint dedup reuses the same generation.
  const startRef = React.useRef(start);
  startRef.current = start;
  const startedRef = React.useRef(false);
  React.useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void startRef.current();
    return () => {
      startedRef.current = false;
    };
  }, []);

  // Surface the materialized edition to the parent exactly once.
  const completedRef = React.useRef(false);
  React.useEffect(() => {
    if (progress.phase === "done" && newsletter && !completedRef.current) {
      completedRef.current = true;
      onCompleteRef.current(newsletter);
    }
    if (progress.phase === "failed" || progress.phase === "timeout") {
      completedRef.current = false;
    }
  }, [progress.phase, newsletter]);

  const steps = React.useMemo(() => stepsForPhase(progress.phase), [progress.phase]);
  const isTimeout = progress.phase === "timeout";
  const isFailed = progress.phase === "failed";

  return (
    <div className="flex-1 w-full flex items-center justify-center p-6 bg-background">
      <Card className="max-w-md w-full border-border/15 bg-card/65 shadow-xl backdrop-blur-md">
        <CardContent className="p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center animate-pulse">
              <Sparkles className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold tracking-widest text-primary uppercase">Sonara AI Pipeline</span>
              <h2 className="text-xl font-bold text-foreground">
                {isFailed ? "Generation Failed" : isTimeout ? "Still Generating" : "Structuring Edition"}
              </h2>
              <p className="text-xs text-muted-foreground max-w-xs mt-1">
                {isFailed
                  ? "We couldn't finish the email edition. Please try again."
                  : isTimeout
                    ? "The edition is still being written in the background — this screen just lost the live connection. Keep checking, or leave and return later."
                    : "Running the two-pass pipeline: edition planning, then writing the sections from the plan."}
              </p>
            </div>
          </div>

          {/* Steps list */}
          <div className="border border-border/10 bg-secondary/15 rounded-xl p-4.5 space-y-3.5">
            {steps.map((step) => (
              <div key={step.id} className="flex items-center justify-between text-xs font-semibold">
                <span className={cn(
                  "transition-colors",
                  step.status === "done" && "text-muted-foreground line-through font-normal",
                  step.status === "running" && "text-foreground font-bold",
                  step.status === "idle" && "text-muted-foreground/60"
                )}>
                  {step.label}
                </span>

                <div className="shrink-0 flex items-center justify-center h-5 w-5">
                  {step.status === "done" && (
                    <div className="h-4.5 w-4.5 rounded-full bg-success/10 text-success flex items-center justify-center">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </div>
                  )}
                  {step.status === "running" && (
                    <Loader2 className="h-4 w-4 text-primary animate-spin" />
                  )}
                  {step.status === "idle" && (
                    <div className="h-2 w-2 rounded-full bg-muted-foreground/20" />
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="w-full bg-secondary/35 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-primary h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${Math.round(progress.progress * 100)}%` }}
            />
          </div>

          {isFailed && progress.error && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2 max-w-full">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="break-words">{progress.error}</span>
              </div>
              <Button
                size="sm"
                onClick={() => void start()}
                className="h-9 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Try Again
              </Button>
            </div>
          )}

          {isTimeout && progress.error && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2 max-w-full">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="break-words">{progress.error}</span>
              </div>
              <Button
                size="sm"
                onClick={() => void resume()}
                className="h-9 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Keep Checking
              </Button>
            </div>
          )}

          {!isFailed && progress.phase === "done" && (
            <p className="text-center text-[11px] text-muted-foreground font-semibold">
              Edition complete — opening editor...
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}