"use client";

import * as React from "react";
import type { Source } from "@/types/sources";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { platformLabel, PlatformLogo } from "@/components/landing/source-icons";
import {
  Heart,
  MessageCircle,
  Repeat2,
  Share,
  ArrowUpRight,
  Plus,
  Bookmark,
  Link2,
  Tag,
  Newspaper,
} from "lucide-react";

export interface SourceInsightDialogProps {
  source: Source | null;
  collectionName?: string | null;
  onClose: () => void;
  onInsert: (source: Source) => void;
}

/** Twitter-style compact number formatting (1.2K / 3.4M). */
function formatCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(value);
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Polished source-insight modal for the article editor.
 *
 * Presents a captured source exactly like a readable card: author identity,
 * full text, tags, a threaded indicator, and engagement metrics (reposts,
 * likes, replies). PiP ("Picture-in-Picture") mode is intentionally deferred —
 * an in-page floating variant can be layered on without changing this surface.
 */
export function SourceInsightDialog({
  source,
  collectionName,
  onClose,
  onInsert,
}: SourceInsightDialogProps) {
  const open = Boolean(source);
  const initials = (source?.authorName ?? "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="flex max-w-lg flex-col gap-0 overflow-hidden border-border/80 bg-card p-0 font-sans">
        {source && (
          <>
            <DialogHeader className="p-6 pr-12 pb-4">
              <DialogTitle className="flex items-center gap-3 text-left">
                <Avatar className="h-11 w-11 border border-border/20 shrink-0">
                  {source.authorAvatarUrl && (
                    <AvatarImage src={source.authorAvatarUrl} alt={source.authorName ?? ""} className="object-cover" />
                  )}
                  <AvatarFallback className="bg-secondary text-foreground text-xs font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 leading-tight">
                  <h4 className="font-bold text-sm text-foreground truncate">{source.authorName}</h4>
                  <div className="flex items-center gap-1">
                    <PlatformLogo platform={source.platform} className="h-3 w-3 shrink-0" />
                    <span className="text-xs text-muted-foreground truncate">@{source.authorHandle ?? ""}</span>
                  </div>
                </div>
              </DialogTitle>
              <DialogDescription className="text-[11px] text-muted-foreground leading-relaxed">
                Captured from {platformLabel(source.platform)} into{" "}
                {collectionName ?? "your source collection"} on{" "}
                {formatFullDate(source.createdAt || source.savedAt)}.
              </DialogDescription>
            </DialogHeader>

            {/* Source body */}
            <div className="pl-6 pr-8">
              <p className="text-[13.5px] text-foreground leading-relaxed whitespace-pre-wrap break-words select-text">
                {source.text}
              </p>
            </div>

            {/* Threaded indicator */}
            {source.isThread && (
              <div className="pl-6 pr-8 pt-4 flex items-start gap-2 text-[11px] text-muted-foreground">
                <Newspaper className="h-3.5 w-3.5 mt-0.5 text-primary/70 shrink-0" />
                <p className="leading-relaxed">
                  Part of a larger thread — review the surrounding posts before citing it as a standalone source.
                </p>
              </div>
            )}

            {/* Tags */}
            {source.tags && source.tags.length > 0 && (
              <div className="pl-6 pr-8 pt-4 flex flex-wrap gap-1.5 items-center">
                <Tag className="h-3 w-3 text-muted-foreground/50 mr-0.5" />
                {source.tags.map((tag) => (
                  <Badge key={tag.id} variant="secondary" className="text-[10px] font-semibold">
                    #{tag.name.toLowerCase().replace(/\s+/g, "_")}
                  </Badge>
                ))}
              </div>
            )}

            {/* Engagement metrics */}
            <div className="ml-6 mr-8 mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 border-y border-border/10 text-xs font-semibold text-muted-foreground select-none">
              <span className="flex items-center gap-1.5 text-destructive/80">
                <Heart className="h-3.5 w-3.5" />
                {formatCount(source.metricsLikes)}
                <span className="text-muted-foreground font-medium hidden sm:inline">Likes</span>
              </span>
              <span className="flex items-center gap-1.5 text-success/80">
                <Repeat2 className="h-3.5 w-3.5" />
                {formatCount(source.metricsReposts)}
                <span className="text-muted-foreground font-medium hidden sm:inline">Reposts</span>
              </span>
              <span className="flex items-center gap-1.5 text-primary/80">
                <MessageCircle className="h-3.5 w-3.5" />
                {formatCount(source.metricsReplies)}
                <span className="text-muted-foreground font-medium hidden sm:inline">Replies</span>
              </span>
              <span className="ml-auto hidden sm:flex items-center gap-1.5 text-muted-foreground/70">
                <Share className="h-3.5 w-3.5" />
                Quote
              </span>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pl-6 pr-8 pt-4 pb-6">
              <div className="flex flex-wrap items-center gap-2">
                {source.sourceUrl && (
                  <Button asChild variant="outline" size="sm" className="h-9 font-semibold text-xs border-border/60">
                    <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer" className="gap-1">
                      View on {platformLabel(source.platform)}
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (navigator.clipboard) {
                      void navigator.clipboard.writeText(source.sourceUrl || source.text);
                    }
                    onClose();
                  }}
                  className="h-9 font-semibold text-xs text-muted-foreground hover:bg-secondary/40 rounded-lg gap-1 cursor-pointer"
                  title="Copy source link"
                >
                  <Link2 className="h-3 w-3" />
                  Copy
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onClose}
                  className="h-9 font-semibold text-xs text-muted-foreground hover:bg-secondary/40 rounded-lg gap-1 cursor-pointer"
                >
                  <Bookmark className="h-3 w-3" />
                  Keep Saved
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    onInsert(source);
                    onClose();
                  }}
                  className="h-9 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg gap-1.5 cursor-pointer shadow-sm shadow-primary/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Insert Reference
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}