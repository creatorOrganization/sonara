"use client";

import React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SourceItem } from "@/lib/mock-dashboard-data";
import { PlatformLogo, platformLabel } from "@/components/landing/source-icons";
import { useWorkspaceStore } from "@/components/providers/workspace-store";
import { useCollections } from "@/hooks/use-collections";
import { FolderOpen, Layers, Star, Archive, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface SourceDetailDialogProps {
  source: SourceItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SourceDetailDialog({ source, open, onOpenChange }: SourceDetailDialogProps) {
  const { toggleFavorite, toggleArchive, deleteSource } = useWorkspaceStore();
  const { data: collectionsData } = useCollections({ limit: 100 });
  const collection = (collectionsData?.items ?? []).find(
    (c) => (c.publicId ?? c.id) === source.collectionId
  );

  const initials = source.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isVerified = ["alexc_dev", "naval", "paulg"].includes(source.handle);
  const isThread =
    source.content.includes("🧵") ||
    source.content.includes("1/") ||
    source.tags.includes("thread") ||
    source.mediaType === "thread";

  const handleDelete = () => {
    toast(`Delete this source?`, {
      description: "The source will be removed from your library.",
      action: {
        label: "Delete",
        onClick: () => {
          deleteSource(source.id);
          onOpenChange(false);
        },
      },
      cancel: {
        label: "Cancel",
        onClick: () => toast.dismiss(),
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-card border-border/80 p-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Source by {source.name}</DialogTitle>
          <DialogDescription>View the full source content.</DialogDescription>
        </DialogHeader>

        <div className="max-h-[72vh] overflow-y-auto p-6 space-y-4">
          {/* Creator header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-11 w-11 shrink-0 border border-border/20">
                {source.avatarUrl && (
                  <AvatarImage src={source.avatarUrl} alt={source.name} className="object-cover" />
                )}
                <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold text-sm">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="font-bold text-sm text-foreground truncate">{source.name}</span>
                  {isVerified && (
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-primary fill-current shrink-0">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                    </svg>
                  )}
                </div>
                <span className="text-xs text-muted-foreground block mt-0.5">@{source.handle}</span>
                <span className="text-[11px] text-muted-foreground/70 flex items-center gap-1 mt-0.5">
                  <PlatformLogo platform={source.platform} className="h-3 w-3" />
                  Captured from {platformLabel(source.platform)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => toggleFavorite(source.id)}
                    className={`h-8 w-8 rounded-full ${
                      source.isFavorite ? "text-warning" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Star className="h-4 w-4 fill-current" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {source.isFavorite ? "Remove favorite" : "Add to favorites"}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => toggleArchive(source.id)}
                    className={`h-8 w-8 rounded-full ${
                      source.isArchived ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {source.isArchived ? "Unarchive" : "Archive"}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleDelete}
                    className="h-8 w-8 rounded-full text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Delete</TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Full source content */}
          <p className="text-[15px] text-foreground/95 leading-relaxed font-normal whitespace-pre-wrap break-words">
            {source.content}
          </p>

          {/* Media previews */}
          {source.mediaType === "image" && source.mediaUrls && source.mediaUrls.length > 0 && (
            <div className="rounded-xl overflow-hidden border border-border/20 bg-muted/10">
              {source.mediaUrls.length === 1 ? (
                <img src={source.mediaUrls[0]} alt="Source Media" className="w-full object-cover max-h-80" />
              ) : (
                <div className="grid grid-cols-2 gap-1">
                  {source.mediaUrls.map((url, i) => (
                    <img key={i} src={url} alt={`Source media ${i + 1}`} className="w-full object-cover aspect-square" />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Meta badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground">{source.timeAgo}</span>
            <span className="text-xs text-muted-foreground/60">·</span>
            <span className="text-xs text-muted-foreground">
              {source.likesCount.toLocaleString()} likes
            </span>
            <span className="text-xs text-muted-foreground/60">·</span>
            <span className="text-xs text-muted-foreground">
              {source.repostsCount.toLocaleString()} reposts
            </span>

            {source.collectionId && collection ? (
              <Link href={`/dashboard/collections/${source.collectionId}`}>
                <Badge
                  variant="outline"
                  className="text-[10.5px] bg-primary/10 text-primary border-primary/25 px-2 py-0.5 font-semibold flex items-center gap-1 rounded-full max-w-[200px] hover:bg-primary/15 hover:border-primary/40 transition-colors cursor-pointer"
                >
                  <FolderOpen className="h-3 w-3 shrink-0 opacity-90" />
                  <span className="truncate">{collection.name}</span>
                </Badge>
              </Link>
            ) : (
              <Badge
                variant="outline"
                className="text-[10.5px] bg-secondary/15 text-muted-foreground/60 border-border/20 px-2 py-0.5 font-medium flex items-center gap-1 rounded-full"
              >
                <span className="h-1 w-1 rounded-full bg-muted-foreground/40 shrink-0" />
                Inbox
              </Badge>
            )}

            {isThread && (
              <Badge
                variant="outline"
                className="text-[9.5px] font-bold px-1.5 py-0.5 uppercase border-primary/20 bg-primary/5 text-primary rounded-full flex items-center gap-0.5 tracking-wider shrink-0"
              >
                <Layers className="h-2.5 w-2.5" />
                Thread
              </Badge>
            )}
          </div>

          {/* Tags */}
          {source.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {source.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="text-[10px] font-medium px-2 py-0.5 bg-secondary/35 text-muted-foreground/80 border-0 rounded-full lowercase tracking-normal"
                >
                  #{tag.toLowerCase()}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
