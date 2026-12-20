"use client";

import * as React from "react";
import type { Project } from "@/types/projects";
import type {
  PodcastStudioConfig,
  PodcastStudioResource,
  PodcastStudioScript,
} from "@/types/podcast-studio";
import { useCollectionDetail } from "@/hooks/use-collections";
import { usePodcastStudioScript } from "@/hooks/use-podcast-script";
import { PodcastStudioConfig as StudioConfigForm } from "./podcast-studio-config";
import { PodcastStudioGeneration } from "./podcast-studio-generation";
import { PodcastStudioEditor } from "./podcast-studio-editor";
import { PodcastStudioPreview } from "./podcast-studio-preview";

export type PodcastStudioStep = "config" | "generating" | "editor" | "preview";

/**
 * The Podcast Scripting Studio — the v2 step machine.
 *
 * dispatch (by version, new = v2):
 *   - no script            → studio config → generate → editor → preview
 *   - v2 script exists     → studio editor (straight in)
 *   - v1 script exists     → NOT this component — `PodcastProject` keeps the
 *                            v1 flow untouched (dispatches before this mounts).
 */
export function PodcastStudio({ project }: { project: Project }) {
  const [step, setStep] = React.useState<PodcastStudioStep>("config");
  const [config, setConfig] = React.useState<PodcastStudioConfig | null>(null);
  const [title, setTitle] = React.useState<string | undefined>(undefined);
  const [script, setScript] = React.useState<PodcastStudioScript | null>(null);
  const [currentScript, setCurrentScript] = React.useState<PodcastStudioResource | null>(null);
  const [focusMode, setFocusMode] = React.useState<boolean>(false);

  const { data: collectionDetail, isLoading: isCollectionLoading } = useCollectionDetail(
    project.collectionId
  );
  const { data: scriptRow, isLoading: isScriptLoading } = usePodcastStudioScript(project.publicId);

  const collection = collectionDetail?.collection;
  const sources = collectionDetail?.items || [];

  // Keep the editor's script prop in sync with the query cache (autosave
  // writes the saved row back; a 409 conflict triggers a refetch).
  React.useEffect(() => {
    if (scriptRow) setCurrentScript(scriptRow);
  }, [scriptRow]);

  // If a v2 script already exists, jump straight into the studio editor.
  const bootstrappedRef = React.useRef(false);
  React.useEffect(() => {
    if (bootstrappedRef.current) return;
    if (isScriptLoading) return;
    bootstrappedRef.current = true;

    if (scriptRow?.content) {
      setCurrentScript(scriptRow);
      setScript(scriptRow.content);
      setConfig(scriptRow.config);
      setStep("editor");
    }
  }, [scriptRow, isScriptLoading]);

  const handleGenerate = (nextConfig: PodcastStudioConfig, episodeTitle?: string) => {
    setConfig(nextConfig);
    setTitle(episodeTitle);
    setStep("generating");
  };

  const handleGenerationComplete = React.useCallback((generated: PodcastStudioResource) => {
    setCurrentScript(generated);
    setScript(generated.content);
    setStep("editor");
  }, []);

  const loading = isCollectionLoading || (isScriptLoading && !scriptRow);

  if (loading) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        <span className="text-sm text-muted-foreground font-semibold">Loading studio workspace...</span>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative flex flex-col">
      {step === "config" && (
        <StudioConfigForm
          project={project}
          collection={collection}
          sources={sources}
          initialConfig={config ?? undefined}
          onGenerate={handleGenerate}
        />
      )}

      {step === "generating" && config && (
        <PodcastStudioGeneration
          project={project}
          collectionId={collection?.publicId ?? project.collectionId}
          sources={sources}
          config={config}
          title={title}
          onComplete={handleGenerationComplete}
        />
      )}

      {step === "editor" && currentScript?.content && (
        <PodcastStudioEditor
          project={project}
          script={currentScript}
          sources={sources}
          onScriptChange={setScript}
          focusMode={focusMode}
          onFocusModeChange={setFocusMode}
          onPreviewToggle={() => setStep("preview")}
        />
      )}

      {step === "preview" && (
        <PodcastStudioPreview
          project={project}
          script={script ?? currentScript?.content ?? emptyStudioScript(project)}
          sources={sources}
          onBackToEditor={() => setStep("editor")}
        />
      )}
    </div>
  );
}

/** Fallback blank v2 script (a canonical row must exist to reach the editor). */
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
