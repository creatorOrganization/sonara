"use client";

import React, { useState } from "react";
import { useWorkspaceStore } from "@/components/providers/workspace-store";
import { useCollections } from "@/hooks/use-collections";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FolderPlus, 
  Tag, 
  Trash2, 
  Archive, 
  X
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { TagPickerContent } from "./tag-picker";

interface BulkCommandBarProps {
  selectedIds: string[];
  clearSelection: () => void;
}

export function BulkCommandBar({ selectedIds, clearSelection }: BulkCommandBarProps) {
  const { 
    bulkAddToCollection, 
    bulkApplyTags, 
    bulkDeleteSources,
    bulkArchiveSources 
  } = useWorkspaceStore();

  const { data: collectionsData } = useCollections({ limit: 100 });
  const collectionList = collectionsData?.items ?? [];

  const [isTagPopoverOpen, setIsTagPopoverOpen] = useState(false);

  if (selectedIds.length === 0) return null;

  const handleBulkAddToCollection = (col: { id: string; publicId?: string; name: string } | null) => {
    bulkAddToCollection(selectedIds, col?.publicId ?? col?.id ?? null, col?.name);
    clearSelection();
  };

  const handleBulkApplyTags = (names: string[]) => {
    if (names.length > 0) {
      bulkApplyTags(selectedIds, names);
      setIsTagPopoverOpen(false);
      clearSelection();
    }
  };

  const handleBulkArchive = () => {
    bulkArchiveSources(selectedIds);
    clearSelection();
  };

  const handleBulkDelete = () => {
    if (window.confirm(`Are you sure you want to delete these ${selectedIds.length} sources?`)) {
      bulkDeleteSources(selectedIds);
      clearSelection();
    }
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-neutral-900/90 dark:bg-neutral-950/80 backdrop-blur-xl border border-neutral-800 dark:border-neutral-850/80 rounded-full py-2 px-3 shadow-2xl z-50 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-[90%] sm:max-w-none">
      
      {/* Selected Indicator Pill */}
      <div className="flex items-center gap-2 pl-2">
        <Badge className="bg-primary/25 text-primary border border-primary/20 font-bold px-2 py-0.5 rounded text-xs select-none">
          {selectedIds.length}
        </Badge>
        <span className="text-[11px] font-semibold text-neutral-300 select-none hidden sm:inline whitespace-nowrap pr-2 border-r border-neutral-800">
          Selected Insights
        </span>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1.5">
        
        {/* Bulk Add to Collection */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 text-[11px] font-bold text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-full px-3 gap-1.5 cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Collection
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center" className="w-48 bg-neutral-900 border-neutral-800 text-white">
            <div className="px-2 py-1.5 text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
              Add Selection To:
            </div>
            <DropdownMenuSeparator className="bg-neutral-800" />
            {collectionList.length === 0 && (
              <div className="px-2 py-1.5 text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                No collections yet
              </div>
            )}
            {collectionList.map((col) => (
              <DropdownMenuItem 
                key={col.id} 
                onClick={() => handleBulkAddToCollection(col)}
                className="text-xs focus:bg-neutral-800 focus:text-white justify-between"
              >
                <span className="truncate">{col.name}</span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator className="bg-neutral-800" />
            <DropdownMenuItem 
              onClick={() => handleBulkAddToCollection(null)}
              className="text-xs text-destructive focus:bg-destructive/15 focus:text-destructive"
            >
              Remove from Collections
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Bulk Apply Tags */}
        <Popover open={isTagPopoverOpen} onOpenChange={setIsTagPopoverOpen}>
          <PopoverTrigger asChild>
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 text-[11px] font-bold text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-full px-3 gap-1.5 cursor-pointer"
            >
              <Tag className="h-3.5 w-3.5" />
              Tag
            </Button>
          </PopoverTrigger>
          <PopoverContent side="top" className="w-64 p-3 bg-neutral-900 border-neutral-800 text-white">
            <TagPickerContent
              appliedTags={[]}
              dark
              onApply={handleBulkApplyTags}
              onCancel={() => setIsTagPopoverOpen(false)}
            />
          </PopoverContent>
        </Popover>

        {/* Bulk Archive */}
        <Button 
          size="sm" 
          variant="ghost" 
          onClick={handleBulkArchive}
          className="h-8 text-[11px] font-bold text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-full px-3 gap-1.5 cursor-pointer"
        >
          <Archive className="h-3.5 w-3.5" />
          Archive
        </Button>

        {/* Bulk Delete */}
        <Button 
          size="sm" 
          variant="ghost" 
          onClick={handleBulkDelete}
          className="h-8 text-[11px] font-bold text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-full px-3 gap-1.5 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5 text-rose-500" />
          Delete
        </Button>

      </div>

      {/* Dismiss Button */}
      <button 
        onClick={clearSelection}
        className="p-1 rounded-full text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800 cursor-pointer transition-colors ml-1 border-l border-neutral-800 pl-3"
      >
        <X className="h-4 w-4" />
      </button>

    </div>
  );
}
