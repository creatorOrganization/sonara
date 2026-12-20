"use client";

import React, { useState } from "react";
import { ExternalLink, Star, Archive, Tag, FolderMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { TagPickerContent } from "@/components/dashboard/library/tag-picker";
import { useWorkspaceStore } from "@/components/providers/workspace-store";
import { SourceItem } from "@/lib/mock-dashboard-data";
import { platformLabel } from "@/components/landing/source-icons";

export interface SourceHoverMenuProps {
  source: SourceItem;
}

/**
 * Floating glass action pill rendered on hover over a SourceRow or SourceCard
 * inside the Collection Detail Page. Mirrors the visual pattern used by
 * SourceCard's hover console (bg-background/90 backdrop-blur border
 * border-border/20 rounded-full).
 *
 * Five actions:
 *   1. View Original    — opens the CAPTURED permalink in a new tab (disabled
 *                         when the capture carried no URL)
 *   2. Favorite         — toggleFavorite
 *   3. Archive          — toggleArchive
 *   4. Manage Tags      — TagPickerContent popover
 *   5. Remove from Collection — moveSourceToCollection(id, null)
 */
export function SourceHoverMenu({ source }: SourceHoverMenuProps) {
  const { toggleFavorite, toggleArchive, moveSourceToCollection, addSourceTags } =
    useWorkspaceStore();

  const [isTagPopoverOpen, setIsTagPopoverOpen] = useState(false);

  // The real permalink of the capture. This used to be synthesised as
  // `twitter.com/i/web/status/<id>` for every source, so "View Original" on a
  // LinkedIn or Substack post opened a Twitter URL that never existed.
  const sourceUrl = source.sourceUrl || null;

  return (
    <div
      className="flex items-center gap-1 bg-background/90 backdrop-blur border border-border/20 rounded-full px-2 py-1 shadow-md"
      role="toolbar"
      aria-label="Source actions"
    >
      {/* View Original */}
      <Button
        size="icon"
        variant="ghost"
        asChild={Boolean(sourceUrl)}
        disabled={!sourceUrl}
        className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted p-0"
      >
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View on ${platformLabel(source.platform)}`}
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        ) : (
          <span aria-label="No original link was captured">
            <ExternalLink className="h-4 w-4" />
          </span>
        )}
      </Button>

      {/* Favorite */}
      <Button
        size="icon"
        variant="ghost"
        onClick={() => toggleFavorite(source.id)}
        aria-label={source.isFavorite ? "Remove from favorites" : "Add to favorites"}
        className={`h-8 w-8 rounded-full p-0 transition-colors ${
          source.isFavorite
            ? "text-warning hover:text-warning/80 hover:bg-warning/10"
            : "text-muted-foreground hover:text-foreground hover:bg-muted"
        }`}
      >
        <Star
          className={`h-4 w-4 ${source.isFavorite ? "fill-current" : ""}`}
        />
      </Button>

      {/* Archive */}
      <Button
        size="icon"
        variant="ghost"
        onClick={() => toggleArchive(source.id)}
        aria-label={source.isArchived ? "Unarchive source" : "Archive source"}
        className={`h-8 w-8 rounded-full p-0 transition-colors ${
          source.isArchived
            ? "text-primary bg-primary/10 hover:bg-primary/15"
            : "text-muted-foreground hover:text-foreground hover:bg-muted"
        }`}
      >
        <Archive className="h-4 w-4" />
      </Button>

      {/* Manage Tags */}
      <Popover open={isTagPopoverOpen} onOpenChange={setIsTagPopoverOpen}>
        <PopoverTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Manage tags"
            className="h-8 w-8 rounded-full p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <Tag className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" className="w-64 p-3">
          <TagPickerContent
            appliedTags={source.tags}
            onApply={(names) => {
              addSourceTags(source.id, names);
              setIsTagPopoverOpen(false);
            }}
            onCancel={() => setIsTagPopoverOpen(false)}
          />
        </PopoverContent>
      </Popover>

      {/* Remove from Collection */}
      <Button
        size="icon"
        variant="ghost"
        onClick={() => moveSourceToCollection(source.id, null)}
        aria-label="Remove from collection"
        className="h-8 w-8 rounded-full p-0 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
      >
        <FolderMinus className="h-4 w-4" />
      </Button>
    </div>
  );
}
