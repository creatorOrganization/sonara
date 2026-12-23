"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { Source } from "@/types/sources";
import type {
  PodcastStudioBlock,
  PodcastStudioBreak,
  PodcastStudioScript,
  PodcastStudioTransition,
} from "@/types/podcast-studio";
import { TurnBlock } from "./turn-block";
import { Plus, AlertCircle } from "lucide-react";

export interface ConversationTimelineProps {
  /** The full script data */
  script: PodcastStudioScript;
  /** The collection's sources, used to resolve source references for display. */
  sources?: Source[];
  /** Callback to update the script */
  onScriptChange?: (script: PodcastStudioScript) => void;
  /** Whether editing is enabled */
  editable?: boolean;
  /** Set of turn IDs currently being generated */
  generatingTurns?: Set<string>;
  /** Map of turn IDs to error messages */
  turnErrors?: Map<string, string>;
  /** Callback when a turn is requested to be regenerated */
  onRegenerateTurn?: (blockId: string, index: number) => void;
  className?: string;
}

/**
 * The conversation timeline — a flat vertical sequence of turn blocks.
 * This is the main content area of the podcast editor, treating the script
 * as a conversation rather than a document.
 */
export function ConversationTimeline({
  script,
  sources,
  onScriptChange,
  editable = true,
  generatingTurns = new Set(),
  turnErrors = new Map(),
  onRegenerateTurn,
  className,
}: ConversationTimelineProps) {
  // Flatten all turns from blocks into a single timeline with metadata
  const timeline = React.useMemo(() => {
    const items: Array<{
      type: "turn" | "break";
      blockId: string;
      blockKind: string;
      blockTitle: string;
      index: number;
      line?: PodcastStudioBlock["dialogue"][number];
      breakItem?: PodcastStudioBreak;
      totalTurns: number;
    }> = [];

    for (const block of script.blocks) {
      // Add turns from this block
      block.dialogue.forEach((line, index) => {
        items.push({
          type: "turn",
          blockId: block.blockId,
          blockKind: block.kind,
          blockTitle: block.title,
          index,
          line,
          totalTurns: block.dialogue.length,
        });
      });

      // Add breaks after this block
      const blockBreaks = script.breaks.filter(
        (b) => b.position.afterBlockId === block.blockId
      );
      for (const breakItem of blockBreaks) {
        items.push({
          type: "break",
          blockId: block.blockId,
          blockKind: block.kind,
          blockTitle: block.title,
          index: -1,
          breakItem,
          totalTurns: 0,
        });
      }
    }

    return items;
  }, [script.blocks, script.breaks]);

  // Track consecutive speakers for visual grouping
  const getIsConsecutive = React.useCallback(
    (item: (typeof timeline)[number], prevItem?: (typeof timeline)[number]) => {
      if (!prevItem || prevItem.type !== "turn" || item.type !== "turn") {
        return false;
      }
      return prevItem.line?.speakerId === item.line?.speakerId;
    },
    []
  );

  const updateLine = React.useCallback(
    (
      blockId: string,
      index: number,
      patch: Partial<PodcastStudioBlock["dialogue"][number]>
    ) => {
      if (!onScriptChange) return;
      onScriptChange({
        ...script,
        blocks: script.blocks.map((b) =>
          b.blockId === blockId
            ? {
                ...b,
                dialogue: b.dialogue.map((line, i) =>
                  i === index ? { ...line, ...patch } : line
                ),
              }
            : b
        ),
      });
    },
    [script, onScriptChange]
  );

  const addTurn = React.useCallback(
    (afterBlockId: string, afterIndex: number) => {
      if (!onScriptChange) return;
      const hostId = script.hosts[0]?.id ?? "";
      onScriptChange({
        ...script,
        blocks: script.blocks.map((b) =>
          b.blockId === afterBlockId
            ? {
                ...b,
                dialogue: [
                  ...b.dialogue.slice(0, afterIndex + 1),
                  { speakerId: hostId, text: "", sourceIds: [] },
                  ...b.dialogue.slice(afterIndex + 1),
                ],
              }
            : b
        ),
      });
    },
    [script, onScriptChange]
  );

  const removeTurn = React.useCallback(
    (blockId: string, index: number) => {
      if (!onScriptChange) return;
      onScriptChange({
        ...script,
        blocks: script.blocks.map((b) =>
          b.blockId === blockId
            ? { ...b, dialogue: b.dialogue.filter((_, i) => i !== index) }
            : b
        ),
      });
    },
    [script, onScriptChange]
  );

  const moveTurn = React.useCallback(
    (blockId: string, index: number, direction: -1 | 1) => {
      if (!onScriptChange) return;
      onScriptChange({
        ...script,
        blocks: script.blocks.map((b) => {
          if (b.blockId !== blockId) return b;
          const target = index + direction;
          if (target < 0 || target >= b.dialogue.length) return b;
          const next = [...b.dialogue];
          [next[index], next[target]] = [next[target], next[index]];
          return { ...b, dialogue: next };
        }),
      });
    },
    [script, onScriptChange]
  );

  if (timeline.length === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center py-16", className)}>
        <div className="h-16 w-16 rounded-full bg-secondary/30 flex items-center justify-center mb-4">
          <AlertCircle className="h-8 w-8 text-muted-foreground/40" />
        </div>
        <p className="text-sm font-semibold text-foreground mb-1">
          No dialogue yet
        </p>
        <p className="text-xs text-muted-foreground text-center max-w-xs">
          Generate a script or add turns manually to start building your
          conversation.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-1", className)}>
      {timeline.map((item, i) => {
        const prevItem = i > 0 ? timeline[i - 1] : undefined;

        if (item.type === "break" && item.breakItem) {
          return (
            <div
              key={`break-${item.breakItem.breakId}`}
              className="flex items-center gap-3 py-3 px-4 my-2"
            >
              <div className="flex-1 h-px bg-border/30" />
              <span className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-wider">
                Break · {item.breakItem.durationSeconds}s
              </span>
              <div className="flex-1 h-px bg-border/30" />
            </div>
          );
        }

        if (item.type === "turn" && item.line) {
          const speaker = script.hosts.find(
            (h) => h.id === item.line!.speakerId
          );
          const turnId = `${item.blockId}-${item.index}`;
          const isGenerating = generatingTurns.has(turnId);
          const error = turnErrors.get(turnId);

          return (
            <TurnBlock
              key={turnId}
              line={item.line}
              speaker={speaker}
              blockId={item.blockId}
              index={item.index}
              totalTurns={item.totalTurns}
              isConsecutive={getIsConsecutive(item, prevItem)}
              isGenerating={isGenerating}
              hasError={!!error}
              errorMessage={error}
              editable={editable}
              hosts={script.hosts}
              sources={sources}
              onTextChange={(text) =>
                updateLine(item.blockId, item.index, { text })
              }
              onSpeakerChange={(speakerId) =>
                updateLine(item.blockId, item.index, { speakerId })
              }
              onRemove={() => removeTurn(item.blockId, item.index)}
              onMoveUp={() => moveTurn(item.blockId, item.index, -1)}
              onMoveDown={() => moveTurn(item.blockId, item.index, 1)}
              onInsertAfter={() => addTurn(item.blockId, item.index)}
              onRegenerate={() => onRegenerateTurn?.(item.blockId, item.index)}
            />
          );
        }

        return null;
      })}
    </div>
  );
}
