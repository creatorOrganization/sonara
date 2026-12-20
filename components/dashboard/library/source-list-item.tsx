"use client";

import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SourceItem } from "@/lib/mock-dashboard-data";
import { useWorkspaceStore } from "@/components/providers/workspace-store";
import { useCollections } from "@/hooks/use-collections";
import { TagPickerContent } from "./tag-picker";
import { SourceDetailDialog } from "./source-detail-dialog";
import { PlatformLogo } from "@/components/landing/source-icons";
import { 
  Star, 
  FolderPlus, 
  Tag, 
  Trash2, 
  Archive, 
  FolderOpen,
  CheckCircle2,
  Eye,
  ArrowRight
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface SourceListItemProps {
  source: SourceItem;
  isSelected: boolean;
  onSelectToggle: () => void;
}

export function SourceListItem({ source, isSelected, onSelectToggle }: SourceListItemProps) {
  const { 
    toggleFavorite, 
    toggleArchive, 
    deleteSource, 
    moveSourceToCollection,
    addSourceTags
  } = useWorkspaceStore();

  const { data: collectionsData } = useCollections({ limit: 100 });
  const collectionList = collectionsData?.items ?? [];
  const collection = collectionList.find((c) => (c.publicId ?? c.id) === source.collectionId);

  const [isTagPopoverOpen, setIsTagPopoverOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const handleDelete = () => {
    toast(`Delete this source?`, {
      description: "The source will be removed from your library.",
      action: {
        label: "Delete",
        onClick: () => deleteSource(source.id),
      },
      cancel: {
        label: "Cancel",
        onClick: () => toast.dismiss(),
      },
    });
  };

  const initials = source.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleRowClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.closest("button") || 
      target.closest("a") || 
      target.closest("input") || 
      target.closest("[role='menuitem']") || 
      target.closest("[role='combobox']")
    ) {
      return;
    }
    setIsDetailOpen(true);
  };

  return (
    <>
    <div 
      onClick={handleRowClick}
      className={`group flex items-center justify-between gap-4 p-4 border border-border/10 dark:border-white/[0.02] rounded-xl bg-card transition-all duration-150 hover:bg-secondary/[0.03] dark:hover:bg-white/[0.01] hover:border-border/30 cursor-pointer ${
        isSelected ? "ring-2 ring-primary/40 border-primary/30 bg-primary/[0.01]" : ""
      }`}
    >
      
      {/* Checkbox and Star Favorites */}
      <div className="flex items-center gap-3 shrink-0">
        <Checkbox 
          id={`list-check-${source.id}`}
          checked={isSelected} 
          onCheckedChange={onSelectToggle}
          className={`h-4.5 w-4.5 rounded-md cursor-pointer transition-opacity border-border/50 data-[state=checked]:bg-primary data-[state=checked]:border-primary ${
            isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        />
        <button
          onClick={() => toggleFavorite(source.id)}
          className={`p-1 rounded-lg hover:bg-secondary transition-all cursor-pointer ${
            source.isFavorite ? "text-warning opacity-100" : "text-muted-foreground/35 hover:text-foreground opacity-0 group-hover:opacity-100"
          }`}
        >
          <Star className="h-4 w-4 fill-current" />
        </button>
      </div>

      {/* Avatar and Creator Details */}
      <div className="flex items-center gap-3 shrink-0 w-[150px] min-w-0">
        <Avatar className="h-8 w-8 border border-border/15">
          {source.avatarUrl && (
            <AvatarImage src={source.avatarUrl} alt={source.name} className="object-cover" />
          )}
          <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold text-[10px]">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 leading-tight">
          <div className="font-semibold text-xs text-foreground truncate">
            {source.name}
          </div>
          <div className="text-[10px] text-muted-foreground truncate">
            @{source.handle}
          </div>
        </div>
      </div>

      {/* Source Body Content Text (static truncation, no hover shifts) */}
      <div className="flex-1 min-w-0">
        <p className="text-[13px] text-foreground/80 font-normal leading-relaxed truncate pr-4">
          {source.content}
        </p>
      </div>

      {/* Horizontal Tag Pills */}
      <div className="hidden md:flex items-center gap-1 shrink-0 w-[180px] flex-wrap justify-end">
        {source.tags && source.tags.slice(0, 2).map((tag) => (
          <Badge 
            key={tag} 
            variant="outline" 
            className="text-[9px] font-medium px-2 py-0.2 bg-secondary/35 text-muted-foreground/80 border-0 rounded-full lowercase tracking-normal flex items-center gap-0.5 shrink-0"
          >
            #{tag.toLowerCase()}
          </Badge>
        ))}
        {source.tags && source.tags.length > 2 && (
          <Badge variant="outline" className="text-[9px] font-bold text-muted-foreground/60 border-0 bg-secondary/20 px-1.5 py-0.2 rounded-full shrink-0">
            +{source.tags.length - 2}
          </Badge>
        )}
      </div>

      {/* Collection State Badge */}
      <div className="hidden lg:flex items-center shrink-0 w-[140px] justify-end">
        {source.collectionId ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Link href={`/dashboard/collections/${source.collectionId}`}>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-primary/10 text-primary border-primary/25 px-2 py-0.5 font-semibold flex items-center gap-1 rounded-full truncate max-w-[130px] hover:bg-primary/15 hover:border-primary/40 transition-colors cursor-pointer"
                >
                  <FolderOpen className="h-3 w-3 shrink-0 opacity-90" />
                  <span className="truncate">{collection?.name ?? source.collection}</span>
                </Badge>
              </Link>
            </TooltipTrigger>
            <TooltipContent
              side="top"
              align="end"
              className="w-64 bg-card text-foreground border border-border/40 shadow-lg p-3 rounded-xl"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-sm">
                  <FolderOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="truncate">{collection?.name ?? source.collection}</span>
                </div>
                {collection?.description ? (
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{collection.description}</p>
                ) : null}
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground/80">
                  <span>{collection?.sourceCount ?? 0} {collection?.sourceCount === 1 ? "source" : "sources"}</span>
                  {collection?.status ? (
                    <>
                      <span>·</span>
                      <span className="capitalize">{collection.status}</span>
                    </>
                  ) : null}
                </div>
                <Link
                  href={`/dashboard/collections/${source.collectionId}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline pt-1"
                >
                  See more
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </TooltipContent>
          </Tooltip>
        ) : (
          <Badge 
            variant="outline" 
            className="text-[9.5px] bg-secondary/15 text-muted-foreground/50 border-border/20 px-2 py-0.5 font-medium rounded-full"
          >
            Inbox
          </Badge>
        )}
      </div>

      {/* Elapsed Capture Time + platform mark */}
      <div className="flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground/60 shrink-0 w-[76px] text-right font-medium">
        <PlatformLogo platform={source.platform} className="h-3 w-3 opacity-70" />
        <span>{source.timeAgo}</span>
      </div>

      {/* Hover action items (aligned to match source card sizing) */}
      <div className="flex items-center gap-0.5 shrink-0 w-[110px] justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-150">
        
        {/* Add to Collection */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full cursor-pointer hover:bg-neutral-800/10 text-neutral-450 hover:text-foreground p-0">
              <FolderPlus className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="text-xs">Add to Collection</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {collectionList.length === 0 && (
                <div className="px-2 py-1.5 text-xs text-muted-foreground">No collections yet</div>
              )}
              {collectionList.map((col) => (
                <DropdownMenuItem 
                  key={col.id} 
                  onClick={() => moveSourceToCollection(source.id, col.publicId ?? col.id, col.name)}
                  className="text-xs justify-between gap-2"
                >
                  <span className="truncate">{col.name}</span>
                  {source.collectionId === (col.publicId ?? col.id) && <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />}
                </DropdownMenuItem>
              ))}
              {source.collectionId && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => moveSourceToCollection(source.id, null)}
                    className="text-xs text-destructive hover:bg-destructive/10"
                  >
                    Remove from Collection
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
        </DropdownMenu>

        {/* Manage Tags */}
        <Popover open={isTagPopoverOpen} onOpenChange={setIsTagPopoverOpen}>
          <PopoverTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full cursor-pointer hover:bg-neutral-800/10 text-neutral-450 hover:text-foreground p-0">
              <Tag className="h-3.5 w-3.5" />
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

        {/* Archive Toggle */}
        <Button 
          size="icon" 
          variant="ghost" 
          onClick={() => toggleArchive(source.id)}
          className={`h-7 w-7 rounded-full cursor-pointer hover:bg-neutral-800/10 text-neutral-455 hover:text-foreground ${source.isArchived ? "text-primary bg-primary/5" : ""}`}
          title={source.isArchived ? "Unarchive" : "Archive"}
        >
          <Archive className="h-3.5 w-3.5" />
        </Button>

        {/* Details */}
        <Button 
          size="icon" 
          variant="ghost" 
          onClick={() => setIsDetailOpen(true)}
          className="h-7 w-7 rounded-full cursor-pointer hover:bg-neutral-800/10 text-neutral-455 hover:text-foreground"
          title="View details"
        >
          <Eye className="h-3.5 w-3.5" />
        </Button>

        {/* Delete */}
        <Button 
          size="icon" 
          variant="ghost" 
          onClick={handleDelete}
          className="h-7 w-7 rounded-full cursor-pointer hover:bg-rose-500/10 text-neutral-455 hover:text-rose-500"
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

    </div>

    <SourceDetailDialog
      source={source}
      open={isDetailOpen}
      onOpenChange={setIsDetailOpen}
    />
    </>
  );
}
