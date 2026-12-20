"use client";

import * as React from "react";
import type { Project } from "@/types/projects";
import type { Source } from "@/types/sources";
import type {
  PodcastStudioBreak,
  PodcastStudioScript,
  PodcastStudioTopic,
} from "@/types/podcast-studio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { collectScriptSourceIds, resolvePodcastSources } from "@/lib/podcast/citations";
import {
  ArrowLeft,
  Share2,
  Globe,
  Database,
  Mic2,
  PauseCircle,
  Hash,
  Clock,
} from "lucide-react";
import { computeStudioLiveMetrics, formatSeconds } from "@/lib/podcast/studio-metrics";

export interface PodcastStudioPreviewProps {
  project: Project;
  /** The canonical v2 script — the preview renders the sanitized projection. */
  script: PodcastStudioScript;
  /** The collection's sources, used to resolve source references for display. */
  sources?: Source[];
  onBackToEditor: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * The studio preview — a v2 "screenplay" render. Structure is first-class:
 * opening/discussion/closing blocks render as sections, breaks appear as pause
 * beats between blocks, transitions as connective cues, and dialogue as the
 * speaker + text two-column layout. Every string is escaped (no raw HTML
 * reaches the DOM).
 */
export function PodcastStudioPreview({ project, script, sources, onBackToEditor }: PodcastStudioPreviewProps) {
  const metrics = React.useMemo(
    () =>
      computeStudioLiveMetrics({
        title: script.title,
        description: script.description,
        blocks: script.blocks,
        transitions: script.transitions,
        breaks: script.breaks,
        speakingRateWpm: script.duration.speakingRateWpm,
      }),
    [script],
  );

  const citedSources = React.useMemo(
    () => resolvePodcastSources(collectScriptSourceIds(script), sources ?? []),
    [script, sources],
  );

  return (
    <div className="w-full h-[calc(100vh-4rem)] bg-[#0d0d0e] text-[#f4f4f5] flex flex-col font-sans select-text">
      <header className="h-16 border-b border-border/10 flex items-center justify-between px-4 md:px-8 shrink-0 bg-[#0d0d0e]/80 backdrop-blur sticky top-0 z-15 select-none">
        <Button
          onClick={onBackToEditor}
          variant="ghost"
          size="sm"
          className="h-9 text-xs font-semibold hover:bg-secondary/40 text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer rounded-lg border border-border/10"
        >
          <ArrowLeft className="h-4 w-4" />
          Edit Script
        </Button>

        <div className="hidden md:flex flex-col items-center">
          <span className="text-[10px] font-bold bg-primary/15 text-primary border border-primary/25 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Studio Preview
          </span>
          <span className="text-[10px] text-muted-foreground mt-1.5 font-semibold">
            {formatSeconds(metrics.totalSeconds)} &bull; {metrics.spokenWords.toLocaleString()} Words
            &bull; {metrics.breakSeconds > 0 ? `${metrics.breakSeconds}s breaks` : "No breaks"}
            &bull; {citedSources.length} Sources
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="h-9 font-semibold text-xs border border-border/10 text-foreground hover:bg-secondary/40 cursor-pointer rounded-lg gap-1.5">
            <Share2 className="h-3.5 w-3.5" />
            Export
          </Button>
          <Button size="sm" className="h-9 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg gap-1.5 cursor-pointer shadow-sm shadow-primary/20">
            <Globe className="h-3.5 w-3.5" />
            Publish
          </Button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto py-16 px-6 flex flex-col items-center bg-[#0d0d0e]">
        <div className="max-w-3xl w-full space-y-8">
          <div className="space-y-6 text-center select-none">
            <span className="text-[10px] font-extrabold text-primary uppercase tracking-widest block">
              Podcast Episode
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
              {script.title || project.name || "Untitled Episode"}
            </h1>
            {script.description && (
              <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
                {script.description}
              </p>
            )}
            <div className="flex items-center justify-center gap-3">
              <span className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground">
                <Mic2 className="h-3.5 w-3.5 text-primary" />
                {script.hosts.map((h) => h.name).join(", ") || "No hosts configured"}
              </span>
            </div>
          </div>

          {/* Host roster */}
          <div className="flex flex-wrap justify-center gap-2 select-none">
            {script.hosts.map((host) => (
              <div key={host.id} className="flex items-center gap-2 border border-border/10 bg-secondary/10 rounded-full px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                <span className="text-xs font-bold text-foreground">{host.name}</span>
                <span className="text-[10px] text-muted-foreground">{host.role}</span>
              </div>
            ))}
          </div>

          {/* Topics strip */}
          {script.topics.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2 select-none">
              {script.topics.map((topic: PodcastStudioTopic) => (
                <span
                  key={topic.topicId}
                  className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground border border-border/10 bg-secondary/5 rounded-full px-2.5 py-1"
                >
                  <Hash className="h-3 w-3 text-primary" />
                  {topic.title}
                </span>
              ))}
            </div>
          )}

          {/* Structured body: blocks + breaks + transitions */}
          <div className="space-y-6">
            {script.blocks.map((block) => {
              const trailing = script.breaks.filter((b: PodcastStudioBreak) => b.position.afterBlockId === block.blockId);
              const isIntro = block.kind === "intro";
              const isOutro = block.kind === "outro";
              const headingLabel = isIntro ? "Opening" : isOutro ? "Closing" : block.title || "Discussion";
              return (
                <section key={block.blockId} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full shrink-0",
                        isIntro ? "bg-emerald-500" : isOutro ? "bg-sky-500" : "bg-primary",
                      )}
                    />
                    <h2 className="text-sm font-extrabold uppercase tracking-widest text-foreground">
                      {headingLabel}
                    </h2>
                    {!isIntro && !isOutro && block.summary && (
                      <span className="text-[10px] text-muted-foreground hidden sm:inline">
                        {block.summary}
                      </span>
                    )}
                  </div>

                  <div className="dialogue flex flex-col gap-3">
                    {block.dialogue.length === 0 && (
                      <p className="text-[11px] italic text-muted-foreground/60">No dialogue.</p>
                    )}
                    {block.dialogue.map((line, i) => {
                      const speaker = script.hosts.find((h) => h.id === line.speakerId);
                      const lineRefs = resolvePodcastSources(line.sourceIds, sources ?? []);
                      return (
                        <div
                          key={`${block.blockId}-${i}`}
                          className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 items-start"
                        >
                          <span className="text-right text-xs font-extrabold text-primary">
                            {speaker?.name ?? line.speakerId}
                          </span>
                          <p className="min-w-0 text-sm leading-relaxed text-[#e4e4e7]">
                            {escapeHtml(line.text)}
                            {lineRefs.length > 0 && (
                              <span className="inline-flex flex-wrap items-center align-middle gap-1 ml-2">
                                {lineRefs.map((ref) => (
                                  <span
                                    key={ref.id}
                                    title={ref.excerpt}
                                    className="inline-flex px-1.5 py-0.5 text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 rounded"
                                  >
                                    {ref.handle ? `@${ref.handle}` : ref.name}
                                  </span>
                                ))}
                              </span>
                            )}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {trailing.length > 0 && (
                    <div className="flex flex-col gap-2">
                      {trailing.map((breakItem) => (
                        <div
                          key={breakItem.breakId}
                          className="flex items-center gap-3 border border-dashed border-primary/25 bg-primary/5 rounded-xl px-4 py-2.5 select-none"
                        >
                          <PauseCircle className="h-4 w-4 text-primary shrink-0" />
                          <span className="text-[11px] font-extrabold uppercase tracking-widest text-primary">
                            Break
                          </span>
                          <span className="text-[10px] font-bold text-muted-foreground">
                            {formatSeconds(breakItem.durationSeconds)} of silence
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {/* Sources citation footer */}
          <section className="border-t border-border/10 pt-8 mt-12 space-y-4 select-none">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-2 uppercase tracking-wider">
              <Database className="h-4 w-4 text-primary shrink-0" />
              Cited Sources
            </h4>
            <div className="space-y-2">
              {citedSources.length > 0 ? (
                citedSources.map((ref, index) => (
                  <div
                    key={ref.id}
                    className="text-xs text-muted-foreground flex items-baseline gap-2 pb-2 border-b border-border/5"
                  >
                    <span className="font-bold text-primary shrink-0">{index + 1}.</span>
                    <span className="min-w-0">
                      <span className="font-bold text-foreground">
                        {ref.handle ? `@${ref.handle}` : ref.name}
                      </span>
                      {ref.handle && ref.name && (
                        <span className="text-muted-foreground"> · {ref.name}</span>
                      )}
                      <span className="block leading-relaxed">{ref.excerpt}</span>
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">No source references in this episode.</p>
              )}
            </div>
          </section>

          {/* Runtime footer */}
          <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-muted-foreground/70 select-none">
            <Clock className="h-3 w-3" />
            {formatSeconds(metrics.spokenSeconds)} spoken + {formatSeconds(metrics.breakSeconds)} breaks ={" "}
            {formatSeconds(metrics.totalSeconds)} total
          </div>
        </div>
      </main>
    </div>
  );
}
