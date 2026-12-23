"use client";

import * as React from "react";
import type { Project } from "@/types/projects";
import type { Source } from "@/types/sources";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Check, Loader2, AlertTriangle, ListMusic } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  usePodcastStudioGeneration,
  stagesForPhase,
  type PodcastStudioPhase,
} from "@/hooks/use-podcast-studio-generation";
import type {
  PodcastStudioConfig,
  PodcastStudioResource,
} from "@/types/podcast-studio";

export interface PodcastStudioGenerationProps {
  project: Project;
  collectionId: string;
  sources: Source[];
  config: PodcastStudioConfig;
  title?: string;
  onComplete: (script: PodcastStudioResource) => void;
}

function headingFor(phase: PodcastStudioPhase, hasError: boolean): string {
  if (hasError) return "Generation Failed";
  if (phase === "timeout") return "Still Generating";
  if (phase === "done") return "Episode Complete";
  return "Writing the Episode";
}

function subtextFor(phase: PodcastStudioPhase, hasError: boolean): string {
  if (hasError) return "We couldn't finish the episode script. Please try again.";
  if (phase === "timeout")
    return "The episode is still being written in the background — this screen just lost the live connection. Keep checking, or leave and return later.";
  if (phase === "done") return "The staged engine finished the script — opening the studio editor.";
  return "The engine runs a staged pipeline in one pass: sources, topics, structure, dialogue, transitions, breaks and duration.";
}

export function PodcastStudioGeneration({
  project,
  collectionId,
  sources,
  config,
  title,
  onComplete,
}: PodcastStudioGenerationProps) {
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  const { progress, script, start, resume } = usePodcastStudioGeneration({
    projectId: project.publicId,
    collectionId,
    sourceIds: sources.map((t) => t.publicId),
    config,
    title,
  });

  // Kick off generation on mount through a ref (start closes over recreated
  // config each render). One-shot via startedRef, reset by the cleanup for
  // StrictMode's dev-only mount→cleanup→remount.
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

  // Surface the materialized script to the parent exactly once.
  const completedRef = React.useRef(false);
  React.useEffect(() => {
    if (progress.phase === "done" && script && !completedRef.current) {
      completedRef.current = true;
      onCompleteRef.current(script);
    }
    if (progress.phase === "failed") {
      completedRef.current = false;
    }
  }, [progress.phase, script]);

  const isFailed = progress.phase === "failed";
  const isTimeout = progress.phase === "timeout";
  const hasError = isFailed || (isTimeout && Boolean(progress.error));
  const steps = React.useMemo(() => stagesForPhase(progress.phase), [progress.phase]);

  return (
    <div className="flex-1 w-full flex items-center justify-center p-6 bg-background">
      <Card className="max-w-md w-full border-border/15 bg-card/65 shadow-xl backdrop-blur-md">
        <CardContent className="p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center animate-pulse">
              <Sparkles className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold tracking-widest text-primary uppercase">Sonara Studio Pipeline</span>
              <h2 className="text-xl font-bold text-foreground">{headingFor(progress.phase, hasError)}</h2>
              <p className="text-xs text-muted-foreground max-w-xs mt-1">{subtextFor(progress.phase, hasError)}</p>
            </div>
          </div>

          {/* Stages checklist */}
          <div className="border border-border/10 bg-secondary/15 rounded-xl p-4.5 space-y-3.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              <ListMusic className="h-3 w-3" />
              Engine Stages
            </div>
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
              Episode complete — opening editor...
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
