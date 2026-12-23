"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { Source } from "@/types/sources";
import type {
  PodcastStudioBlock,
  PodcastStudioHost,
  PodcastStudioScript,
} from "@/types/podcast-studio";
import { resolvePodcastSources } from "@/lib/podcast/citations";
import { SpeakerBadge } from "./speaker-badge";
import {
  GripVertical,
  MoreHorizontal,
  RefreshCw,
  Trash2,
  Plus,
} from "lucide-react";

export interface TurnBlockProps {
  /** The dialogue line data */
  line: PodcastStudioBlock["dialogue"][number];
  /** The speaker host object */
  speaker?: PodcastStudioHost;
  /** Block ID this turn belongs to */
  blockId: string;
  /** Index of this turn within its block */
  index: number;
  /** Total turns in this block (for first/last detection) */
  totalTurns: number;
  /** Whether this turn is from the same speaker as the previous turn */
  isConsecutive?: boolean;
  /** Whether this turn is being generated/regenerated */
  isGenerating?: boolean;
  /** Whether this turn has an error */
  hasError?: boolean;
  /** Error message if hasError is true */
  errorMessage?: string;
  /** Whether editing is enabled */
  editable?: boolean;
  /** All hosts for speaker selection */
  hosts: PodcastStudioScript["hosts"];
  /** The collection's sources, used to resolve source references for display. */
  sources?: Source[];
  /** Callbacks */
  onTextChange?: (text: string) => void;
  onSpeakerChange?: (speakerId: string) => void;
  onRemove?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onInsertAfter?: () => void;
  onRegenerate?: () => void;
  className?: string;
}

/**
 * A single turn in the conversation timeline — renders like a chat/transcript UI.
 * Each turn shows the speaker's identity, the dialogue text, and per-turn actions.
 * The text area auto-grows with content (no internal scroll).
 */
export function TurnBlock({
  line,
  speaker,
  blockId,
  index,
  totalTurns,
  isConsecutive = false,
  isGenerating = false,
  hasError = false,
  errorMessage,
  editable = true,
  hosts,
  sources,
  onTextChange,
  onSpeakerChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  onInsertAfter,
  onRegenerate,
  className,
}: TurnBlockProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const [showActions, setShowActions] = React.useState(false);

  // Auto-resize textarea on content change
  React.useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [line.text]);

  // Calculate word count and estimated duration
  const wordCount = line.text
    ? line.text.split(/\s+/).filter(Boolean).length
    : 0;
  const estimatedSeconds = Math.round((wordCount / 150) * 60);

  const references = React.useMemo(
    () => resolvePodcastSources(line.sourceIds, sources ?? []),
    [line.sourceIds, sources]
  );

  return (
    <div
      className={cn(
        "group relative",
        !isConsecutive && "mt-4",
        isConsecutive && "mt-1",
        className
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Insert affordance (between turns) */}
      {editable && showActions && (
        <div className="absolute -top-2 left-0 right-0 flex justify-center z-10">
          <button
            type="button"
            onClick={onInsertAfter}
            className={cn(
              "h-5 px-2 rounded-full flex items-center gap-1",
              "bg-secondary/80 border border-border/30 text-muted-foreground",
              "hover:bg-primary/10 hover:text-primary hover:border-primary/20",
              "transition-all duration-200 cursor-pointer",
              "text-[9px] font-bold"
            )}
          >
            <Plus className="h-3 w-3" />
            Add turn
          </button>
        </div>
      )}

      <div
        className={cn(
          "grid gap-3 py-2 px-3 rounded-xl transition-colors duration-200",
          editable
            ? "grid-cols-[auto_auto_minmax(0,1fr)]"
            : "grid-cols-[auto_minmax(0,1fr)]",
          "items-start",
          "hover:bg-secondary/20",
          isGenerating && "animate-pulse bg-primary/5",
          hasError && "bg-destructive/5 border border-destructive/20"
        )}
      >
        {/* Drag handle (visible on hover) */}
        {editable && (
          <div className="pt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <GripVertical className="h-4 w-4 text-muted-foreground/40 cursor-grab" />
          </div>
        )}

        {/* Speaker identity */}
        <div className="pt-1">
          {editable && hosts.length > 0 ? (
            <select
              value={line.speakerId}
              onChange={(e) => onSpeakerChange?.(e.target.value)}
              className="sr-only"
              aria-label="Select speaker"
            >
              {hosts.map((host) => (
                <option key={host.id} value={host.id}>
                  {host.name}
                </option>
              ))}
            </select>
          ) : null}
          <SpeakerBadge
            speaker={speaker ?? { id: line.speakerId, name: line.speakerId, role: "", personality: "", speakingStyle: "" }}
            size="md"
            isActive={isGenerating}
          />
        </div>

        {/* Content */}
        <div className="min-w-0 space-y-1">
          {/* Speaker name + metadata */}
          <div className="flex items-center gap-2">
            {editable && hosts.length > 0 ? (
              <select
                value={line.speakerId}
                onChange={(e) => onSpeakerChange?.(e.target.value)}
                className="h-5 text-[11px] font-bold bg-transparent border-none text-primary outline-none cursor-pointer hover:text-primary/80 px-0 py-0"
              >
                {hosts.map((host) => (
                  <option key={host.id} value={host.id}>
                    {host.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-[11px] font-bold text-primary">
                {speaker?.name ?? line.speakerId}
              </span>
            )}

            {/* Per-turn metadata (visible on hover) */}
            <span className="text-[9px] text-muted-foreground/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              {wordCount} words · ~{estimatedSeconds}s
            </span>

            {/* Actions (visible on hover) */}
            {editable && (
              <div className="flex items-center gap-1 ml-auto opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="h-5 w-5 flex items-center justify-center text-muted-foreground hover:text-primary cursor-pointer"
                  title="Regenerate this turn"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={onMoveUp}
                  disabled={index === 0 && !isConsecutive}
                  className="h-5 w-5 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                  title="Move up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={onMoveDown}
                  disabled={index === totalTurns - 1}
                  className="h-5 w-5 flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                  title="Move down"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={onRemove}
                  className="h-5 w-5 flex items-center justify-center text-muted-foreground hover:text-destructive cursor-pointer"
                  title="Remove turn"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Dialogue text — auto-growing textarea */}
          {editable ? (
            <textarea
              ref={textareaRef}
              value={line.text}
              onChange={(e) => onTextChange?.(e.target.value)}
              className={cn(
                "w-full bg-transparent text-sm leading-relaxed text-foreground outline-none resize-none",
                "placeholder:text-muted-foreground/40 min-h-[24px]",
                hasError && "text-destructive/80"
              )}
              placeholder="What they say..."
              rows={1}
            />
          ) : (
            <p className="text-sm leading-relaxed text-foreground">
              {line.text || (
                <span className="italic text-muted-foreground/60">
                  Empty turn
                </span>
              )}
            </p>
          )}

          {/* Error message */}
          {hasError && errorMessage && (
            <p className="text-[10px] text-destructive mt-1">{errorMessage}</p>
          )}

          {/* Source references — author + excerpt, never raw ids */}
          {references.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {references.map((ref) => (
                <span
                  key={ref.id}
                  title={ref.excerpt}
                  className="inline-flex items-baseline gap-1 max-w-full px-1.5 py-0.5 text-[9px] text-muted-foreground bg-secondary/40 border border-border/20 rounded"
                >
                  <span className="font-bold text-primary shrink-0">
                    {ref.handle ? `@${ref.handle}` : ref.name}
                  </span>
                  <span className="truncate max-w-[16rem]">{ref.excerpt}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
