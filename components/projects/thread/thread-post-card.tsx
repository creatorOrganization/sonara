"use client";

import * as React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Source } from "@/types/sources";
import type { ThreadPost } from "@/types/thread";
import { MAX_SOURCE_CHARS } from "@/types/thread";
import { Button } from "@/components/ui/button";
import { AutoGrowTextarea } from "@/components/ui/auto-grow-textarea";
import {
  GripVertical,
  Trash2,
  Copy,
  Plus,
  Link,
  Image,
  ChevronDown,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface ThreadPostCardProps {
  post: ThreadPost;
  index: number;
  totalPosts: number;
  isSelected: boolean;
  sources: Source[];
  onSelect: () => void;
  onChange: (content: string) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onInsertAfter: () => void;
  onInsertBefore: () => void;
  onLinkSource: (sourceId: string, postId: string) => void;
}

export function ThreadPostCard({
  post,
  index,
  isSelected,
  onChange,
  onDelete,
  onDuplicate,
  onInsertAfter,
  onInsertBefore,
  onSelect,
}: ThreadPostCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: post.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const charCount = post.content.length;
  const isOverLimit = charCount > MAX_SOURCE_CHARS;
  const isNearLimit = charCount > MAX_SOURCE_CHARS * 0.85 && !isOverLimit;
  const charPct = Math.min((charCount / MAX_SOURCE_CHARS) * 100, 100);

  const paddedIndex = String(index + 1).padStart(2, "0");

  // Circumference for the circular progress
  const r = 10;
  const circ = 2 * Math.PI * r;
  const strokeDash = circ - (charPct / 100) * circ;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative flex items-start gap-3",
        isDragging && "opacity-50"
      )}
    >
      {/* Index badge */}
      <div className="shrink-0 w-8 flex flex-col items-center gap-1.5 pt-4">
        <span className="text-[10px] font-bold text-muted-foreground/50 select-none">
          {paddedIndex}
        </span>
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-muted-foreground/30 hover:text-muted-foreground transition-colors p-0.5 rounded"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>

      {/* Card */}
      <div
        onClick={onSelect}
        className={cn(
          "flex-1 min-w-0 rounded-2xl border transition-all duration-150 bg-card cursor-text",
          isSelected
            ? "border-primary/40 ring-1 ring-primary/20 shadow-md"
            : "border-border/20 hover:border-border/50"
        )}
      >
        {/* Textarea */}
        <div className="p-4 pb-3">
          <AutoGrowTextarea
            value={post.content}
            onChange={(e) => onChange(e.target.value)}
            placeholder={
              index === 0
                ? "Write your hook here... Make it impossible to scroll past."
                : "Continue the thread..."
            }
            className={cn(
              "min-h-[100px] border-0 bg-transparent p-0 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/40 focus-visible:ring-0 shadow-none",
            )}
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {/* Footer toolbar */}
        <div className="flex items-center gap-2 px-3 pb-3 border-t border-border/10 pt-2">
          {/* Inline action buttons */}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-muted-foreground/50 hover:text-muted-foreground rounded-lg"
            title="Add image"
          >
            <Image className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-muted-foreground/50 hover:text-muted-foreground rounded-lg"
            title="Add link"
          >
            <Link className="h-3.5 w-3.5" />
          </Button>

          {/* Char counter */}
          <div className="ml-auto flex items-center gap-2">
            <span
              className={cn(
                "text-[10px] font-semibold tabular-nums",
                isOverLimit
                  ? "text-destructive"
                  : isNearLimit
                  ? "text-amber-500"
                  : "text-muted-foreground/50"
              )}
            >
              {charCount}/{MAX_SOURCE_CHARS}
            </span>

            {/* Circular progress */}
            <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90">
              <circle cx="12" cy="12" r={r} fill="none" stroke="currentColor" strokeWidth="2.5" className="text-border/30" />
              <circle
                cx="12" cy="12" r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeDasharray={circ}
                strokeDashoffset={strokeDash}
                strokeLinecap="round"
                className={cn(
                  "transition-all",
                  isOverLimit ? "text-destructive" : isNearLimit ? "text-amber-500" : "text-primary"
                )}
              />
            </svg>

            {/* Post actions dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-muted-foreground/50 hover:text-muted-foreground rounded-lg"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 font-sans">
                <DropdownMenuItem className="text-xs gap-2" onClick={onInsertBefore}>
                  <Plus className="h-3.5 w-3.5" /> Insert before
                </DropdownMenuItem>
                <DropdownMenuItem className="text-xs gap-2" onClick={onInsertAfter}>
                  <Plus className="h-3.5 w-3.5" /> Insert after
                </DropdownMenuItem>
                <DropdownMenuItem className="text-xs gap-2" onClick={onDuplicate}>
                  <Copy className="h-3.5 w-3.5" /> Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-xs gap-2 text-destructive focus:text-destructive focus:bg-destructive/10"
                  onClick={onDelete}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete post
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  );
}
