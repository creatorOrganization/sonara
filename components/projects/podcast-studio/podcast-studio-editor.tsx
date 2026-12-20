"use client";

import * as React from "react";
import type { Project } from "@/types/projects";
import type { Source } from "@/types/sources";
import type {
  PodcastStudioBlock,
  PodcastStudioBreak,
  PodcastStudioResource,
  PodcastStudioScript,
} from "@/types/podcast-studio";
import { EditorShell } from "@/components/projects/editor-shell";
import { ProjectStatusActions } from "@/components/projects/project-status-actions";
import { PodcastStudioReviewPanel } from "./podcast-studio-review";
import { PodcastStudioVersions } from "./podcast-studio-versions";
import { ConversationTimeline } from "./conversation-timeline";
import { EpisodeHeader } from "./episode-header";
import { EpisodeSidebar } from "./episode-sidebar";
import { cn } from "@/lib/utils";
import { usePodcastStudioAutosave } from "@/hooks/use-podcast-studio-autosave";
import {
  computeStudioLiveMetrics,
  formatSeconds,
} from "@/lib/podcast/studio-metrics";

export interface PodcastStudioEditorProps {
  project: Project;
  /** Current v2 script row — the canonical script lives here. */
  script: PodcastStudioResource;
  /** The collection's sources, used to resolve source references for display. */
  sources?: Source[];
  /** Called on every edit with the latest canonical script (drives preview). */
  onScriptChange?: (script: PodcastStudioScript) => void;
  focusMode: boolean;
  onFocusModeChange: (focused: boolean) => void;
  onPreviewToggle: () => void;
}

function emptyStudioScript(project: Project): PodcastStudioScript {
  return {
    version: "v2",
    promptVersion: "podcast.script.v2",
    title: project.name,
    description: "",
    hosts: [],
    topics: [],
    blocks: [
      { blockId: "intro", kind: "intro", title: "Opening", summary: "", sourceIds: [], dialogue: [] },
      { blockId: "outro", kind: "outro", title: "Closing", summary: "", sourceIds: [], dialogue: [] },
    ],
    transitions: [],
    breaks: [],
    wordCount: 0,
    duration: {
      spokenWords: 0,
      spokenSeconds: 0,
      breakSeconds: 0,
      totalSeconds: 0,
      speakingRateWpm: 150,
    },
  };
}

/**
 * The podcast STUDIO editor. Unlike the v1 TipTap editor (which edits an HTML
 * projection), this edits the canonical v2 script structurally: blocks with
 * per-line dialogue, first-class breaks positioned after blocks, and a live
 * runtime readout — all persisted through the shared PATCH save path (now v2
 * aware) with optimistic concurrency.
 */
export function PodcastStudioEditor({
  project,
  script,
  sources,
  onScriptChange,
  focusMode,
  onFocusModeChange,
  onPreviewToggle,
}: PodcastStudioEditorProps) {
  const [draft, setDraft] = React.useState<PodcastStudioScript>(() => ({
    ...(script.content ?? emptyStudioScript(project)),
  }));
  const draftRef = React.useRef(draft);
  draftRef.current = draft;

  const { state: autosaveState, markDirty, saveNow } = usePodcastStudioAutosave({
    projectId: project.publicId,
    script,
    getContent: () => draftRef.current,
  });

  const setDraftNext = React.useCallback((next: PodcastStudioScript) => {
    draftRef.current = next;
    setDraft(next);
    onScriptChange?.(next);
    markDirty();
  }, [onScriptChange, markDirty]);

  // External content replacement (regenerate completion / version restore /
  // conflict refetch) → adopt the freshest canonical script.
  React.useEffect(() => {
    if (!script.content) return;
    const next = script.content;
    if (next === draftRef.current) return;
    draftRef.current = next;
    setDraft(next);
    onScriptChange?.(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [script.content]);

  const hosts = draft.hosts;
  const saveStatus = React.useMemo(() => {
    switch (autosaveState.kind) {
      case "saving":
        return { label: "Saving...", icon: "saving" as const };
      case "dirty":
        return { label: "Unsaved changes", icon: "idle" as const };
      case "error":
        return { label: `Save failed — ${autosaveState.message}`, icon: "error" as const };
      case "conflict":
        return { label: "Conflict — reloaded", icon: "error" as const };
      case "saved":
        return {
          label: `Saved at ${new Date(autosaveState.at).toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}`,
          icon: "ok" as const,
        };
      default:
        return { label: "All changes saved", icon: "ok" as const };
    }
  }, [autosaveState]);

  const stats = React.useMemo(() => {
    const metrics = computeStudioLiveMetrics({
      title: draft.title,
      description: draft.description,
      blocks: draft.blocks,
      transitions: draft.transitions,
      breaks: draft.breaks,
      speakingRateWpm: draft.duration.speakingRateWpm,
    });
    let sourceCount = 0;
    for (const block of draft.blocks) {
      for (const line of block.dialogue) sourceCount += line.sourceIds?.length ?? 0;
    }
    for (const transition of draft.transitions) {
      for (const line of transition.dialogue) sourceCount += line.sourceIds?.length ?? 0;
    }
    return {
      wordCount: metrics.spokenWords,
      totalSeconds: metrics.totalSeconds,
      breakSeconds: metrics.breakSeconds,
      lineCount:
        draft.blocks.reduce((sum, b) => sum + b.dialogue.length, 0) +
        draft.transitions.reduce((sum, t) => sum + t.dialogue.length, 0),
      sourceCount,
      breakCount: draft.breaks.length,
    };
  }, [draft]);

  // ── Break edit helpers ───────────────────────────────────────────────
  const updateBreak = React.useCallback(
    (breakId: string, patch: Partial<PodcastStudioBreak>) => {
      setDraftNext({
        ...draftRef.current,
        breaks: draftRef.current.breaks.map((b) =>
          b.breakId === breakId ? { ...b, ...patch } : b,
        ),
      });
    },
    [setDraftNext],
  );

  const removeBreak = React.useCallback(
    (breakId: string) => {
      setDraftNext({
        ...draftRef.current,
        breaks: draftRef.current.breaks.filter((b) => b.breakId !== breakId),
      });
    },
    [setDraftNext],
  );

  // Ordered structure for left panel: blocks with their trailing breaks interleaved.
  const structure = React.useMemo(() => {
    const ordered: Array<
      | { kind: "block"; block: PodcastStudioBlock }
      | { kind: "break"; breakItem: PodcastStudioBreak }
    > = [];
    for (const block of draft.blocks) {
      ordered.push({ kind: "block", block });
      const after = draft.breaks.filter((b) => b.position.afterBlockId === block.blockId);
      for (const breakItem of after) ordered.push({ kind: "break", breakItem });
    }
    return ordered;
  }, [draft.blocks, draft.breaks]);

  const handleSaveVersionAsCurrent = React.useCallback(
    (versionScript: PodcastStudioScript) => {
      setDraftNext(versionScript);
      void saveNow();
    },
    [setDraftNext, saveNow],
  );

  const handleViewVersion = React.useCallback(
    (versionScript: PodcastStudioScript) => {
      // Load the version into the working copy WITHOUT forcing a save — the
      // user can review it in the editor and only "Save as Current" persists
      // it as a new version (bumping documentVersion).
      setDraftNext(versionScript);
    },
    [setDraftNext],
  );

  return (
    <EditorShell
      eyebrow="Podcast Project"
      projectName={project.name}
      badge="Studio Script"
      headerActions={<ProjectStatusActions project={project} />}
      saveStatus={saveStatus}
      onSave={saveNow}
      saveLabel="Save"
      focusMode={focusMode}
      onFocusModeChange={onFocusModeChange}
      onPreviewToggle={onPreviewToggle}
      leftPanel={
        <EpisodeSidebar
          script={draft}
          resource={script}
          targetDurationMinutes={draft.duration.totalSeconds / 60}
        />
      }
      center={
        <div className="max-w-2xl w-full flex-1 flex flex-col">
          {/* Episode header with duration indicator */}
          <EpisodeHeader
            script={draft}
            targetDurationMinutes={draft.duration.totalSeconds / 60}
            saveStatus={saveStatus}
            onSave={saveNow}
          />

          {/* Title + description */}
          <div className="px-6 md:px-12 py-6">
            <input
              value={draft.title}
              onChange={(e) => setDraftNext({ ...draftRef.current, title: e.target.value })}
              className="w-full bg-transparent text-2xl font-extrabold text-foreground outline-none placeholder:text-muted-foreground/40 mb-2"
              placeholder="Episode title"
            />
            <p className="w-full text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {draft.description || <span className="italic text-muted-foreground/40">Episode description...</span>}
            </p>
          </div>

          {/* Conversation timeline */}
          <div className="flex-1 px-6 md:px-12 pb-8">
            <ConversationTimeline
              script={draft}
              sources={sources}
              onScriptChange={setDraftNext}
              editable={true}
            />
          </div>
        </div>
      }
      tabs={[
        {
          id: "quality",
          label: "Quality",
          content: (
            <PodcastStudioReviewPanel
              script={script}
              onValidated={() => {
                // The regenerate/validate invalidates + refetches the script
                // query; the external-replacement effect adopts the result.
              }}
            />
          ),
        },
        {
          id: "versions",
          label: "Versions",
          content: (
            <PodcastStudioVersions
              projectId={project.publicId}
              currentDocumentVersion={script.documentVersion}
              onViewVersion={handleViewVersion}
              onSaveAsCurrent={handleSaveVersionAsCurrent}
            />
          ),
        },
      ]}
    />
  );
}
