"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Search, Grid, List, Check, ChevronDown, Tag, Trash2 } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspaceStore } from "@/components/providers/workspace-store";
import { useTags, useCreateTag, useDeleteTag } from "@/hooks/use-tags";
import type { Tag as TagItem } from "@/types/tags";
import { SourceCard } from "@/components/dashboard/library/source-card";
import { SourceListItem } from "@/components/dashboard/library/source-list-item";
import { SourceFilters, FilterState, defaultFilters } from "@/components/dashboard/library/source-filters";
import { BulkCommandBar } from "@/components/dashboard/library/bulk-command-bar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

export default function LibraryPage() {
  const { sources, isLoading } = useWorkspaceStore();
  const { data: tagsData } = useTags();
  const createTagMutation = useCreateTag();
  const deleteTagMutation = useDeleteTag();
  const tags = tagsData?.items ?? [];
  
  // Search and view states
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "likes" | "reposts">("newest");
  const [quickFilter, setQuickFilter] = useState<"all" | "unorganized" | "in-collection" | "favorites" | "archived">("all");
  
  // Advanced filters state
  const [advancedFilters, setAdvancedFilters] = useState<FilterState>(defaultFilters);
  
  // Selection states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isTagsModalOpen, setIsTagsModalOpen] = useState(false);
  const [newGlobalTagInput, setNewGlobalTagInput] = useState("");

  // Global tags are managed through the API (`/api/tags`) with live usage counts.
  const handleDeleteTagGlobally = (tag: TagItem) => {
    deleteTagMutation.mutate(tag.id);
  };

  const handleCreateGlobalTag = (e: React.FormEvent) => {
    e.preventDefault();
    const value = newGlobalTagInput.trim();
    if (!value) return;
    createTagMutation.mutate(
      { name: value },
      {
        onSuccess: () => setNewGlobalTagInput(""),
      }
    );
  };

  const getTagColorClass = (tag: string) => {
    const colors = [
      "bg-red-550/10 text-red-600 border-red-500/20 dark:bg-red-950/15 dark:text-red-400 dark:border-red-900/30",
      "bg-orange-550/10 text-orange-600 border-orange-500/20 dark:bg-orange-950/15 dark:text-orange-400 dark:border-orange-900/30",
      "bg-amber-550/10 text-amber-600 border-amber-500/20 dark:bg-amber-950/15 dark:text-amber-400 dark:border-amber-900/30",
      "bg-emerald-550/10 text-emerald-600 border-emerald-500/20 dark:bg-emerald-950/15 dark:text-emerald-405 dark:border-emerald-900/30",
      "bg-teal-550/10 text-teal-650 border-teal-500/20 dark:bg-teal-950/15 dark:text-teal-400 dark:border-teal-900/30",
      "bg-blue-550/10 text-blue-600 border-blue-500/20 dark:bg-blue-950/15 dark:text-blue-400 dark:border-blue-900/30",
      "bg-indigo-550/10 text-indigo-600 border-indigo-500/20 dark:bg-indigo-950/15 dark:text-indigo-400 dark:border-indigo-900/30",
      "bg-sky-550/10 text-sky-700 border-sky-500/20 dark:bg-sky-950/15 dark:text-sky-400 dark:border-sky-900/30",
      "bg-rose-550/10 text-rose-600 border-rose-500/20 dark:bg-rose-950/15 dark:text-rose-400 dark:border-rose-900/30",
    ];
    let hash = 0;
    for (let i = 0; i < tag.length; i++) {
      hash = tag.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  // Filter & Sort Logic
  const processedSources = useMemo(() => {
    let result = [...sources];

    // Exclude archived unless explicitly filtering by archived status
    if (advancedFilters.status !== "archived" && quickFilter !== "archived") {
      result = result.filter((t) => !t.isArchived);
    }

    // Apply quick filters (category pills)
    if (quickFilter === "unorganized") {
      result = result.filter((t) => !t.collectionId);
    } else if (quickFilter === "in-collection") {
      result = result.filter((t) => !!t.collectionId);
    } else if (quickFilter === "favorites") {
      result = result.filter((t) => t.isFavorite);
    } else if (quickFilter === "archived") {
      result = result.filter((t) => t.isArchived);
    }

    // Apply advanced filters
    if (advancedFilters.status === "unorganized") {
      result = result.filter((t) => !t.collectionId);
    } else if (advancedFilters.status === "in-collection") {
      result = result.filter((t) => !!t.collectionId);
    } else if (advancedFilters.status === "favorites") {
      result = result.filter((t) => t.isFavorite);
    } else if (advancedFilters.status === "archived") {
      result = result.filter((t) => t.isArchived);
    }

    if (advancedFilters.content === "media") {
      result = result.filter((t) => t.mediaType === "image" || t.mediaType === "video");
    } else if (advancedFilters.content === "text") {
      result = result.filter((t) => t.mediaType === "text");
    }

    if (advancedFilters.collectionId !== "all") {
      result = result.filter((t) => t.collectionId === advancedFilters.collectionId);
    }

    if (advancedFilters.author !== "all") {
      result = result.filter((t) => t.name === advancedFilters.author);
    }

    // Apply search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (t) =>
          t.content.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.handle.toLowerCase().includes(q) ||
          t.collection.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }

    // Apply sorting
    result.sort((a, b) => {
      if (sortOrder === "oldest") {
        return new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime();
      } else if (sortOrder === "likes") {
        return b.likesCount - a.likesCount;
      } else if (sortOrder === "reposts") {
        return b.repostsCount - a.repostsCount;
      } else {
        // default newest
        return new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime();
      }
    });

    return result;
  }, [sources, searchQuery, sortOrder, quickFilter, advancedFilters]);

  // Selection handlers
  const handleSelectToggle = (id: string) => {
    setSelectedIds((prev) => 
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllToggle = () => {
    if (selectedIds.length === processedSources.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(processedSources.map((t) => t.id));
    }
  };

  if (isLoading) {
    return (
      <PageContainer title="Source Library" description="Loading captured sources...">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 py-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="border border-border/15 dark:border-white/[0.02] rounded-xl p-6 space-y-4 animate-pulse bg-card">
              <div className="flex gap-3 items-center">
                <div className="h-8 w-8 rounded-full bg-muted/80 dark:bg-neutral-800" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 bg-muted/80 dark:bg-neutral-800 rounded w-2/5" />
                  <div className="h-2.5 bg-muted/65 dark:bg-neutral-800 rounded w-1/4" />
                </div>
              </div>
              <div className="space-y-2 py-2">
                <div className="h-3.5 bg-muted/65 dark:bg-neutral-800 rounded w-full" />
                <div className="h-3.5 bg-muted/65 dark:bg-neutral-800 rounded w-5/6" />
                <div className="h-3.5 bg-muted/40 dark:bg-neutral-800 rounded w-4/5" />
              </div>
              <div className="h-3.5 bg-muted/50 dark:bg-neutral-800 rounded w-1/3 pt-2" />
            </div>
          ))}
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title="Source Library"
      description="Manage your captured insights and raw research. Sync with the Sonara extension to harvest ideas."
      action={
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="h-9 text-xs rounded-lg border-border cursor-pointer">
            <Link href="/dashboard" className="gap-2 font-semibold">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
          </Button>
          
          <Button 
            variant="outline"
            onClick={() => setIsTagsModalOpen(true)}
            className="h-9 text-xs rounded-lg border-border cursor-pointer gap-1.5 font-semibold"
          >
            <Tag className="h-3.5 w-3.5 text-muted-foreground" />
            My Tags
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        
        {/* Search, Filter Drawer, Sort, and View Toggle Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-card p-4 rounded-xl border border-border/20 shadow-xs">
          
          {/* Search box */}
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search insights, authors, tags..."
              className="pl-10 pr-12 h-10 text-xs rounded-lg border-border/15 bg-background/30 focus-visible:ring-1 focus-visible:ring-primary/45 focus-visible:border-primary/50 transition-all font-sans"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-0.5 pointer-events-none text-[9.5px] font-bold text-muted-foreground bg-muted border border-border/40 px-1.5 py-0.5 rounded shadow-2xs font-sans">
              <span>⌘</span><span>K</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end md:self-auto shrink-0">
            {/* Advanced Filters Trigger */}
            <SourceFilters filters={advancedFilters} setFilters={setAdvancedFilters} />

            {/* Sort Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline" 
                  className="h-10 text-xs font-semibold px-3.5 border-border/25 bg-card hover:bg-accent/40 rounded-lg cursor-pointer flex items-center gap-1.5 focus-visible:ring-1 focus-visible:ring-primary/45"
                >
                  <span className="text-muted-foreground/80">Sort:</span>
                  <span className="text-foreground capitalize">{sortOrder === "likes" ? "Most Liked" : sortOrder === "reposts" ? "Most Reposted" : sortOrder}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onClick={() => setSortOrder("newest")} className="text-xs">
                  Newest First
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortOrder("oldest")} className="text-xs">
                  Oldest First
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortOrder("likes")} className="text-xs">
                  Most Liked
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortOrder("reposts")} className="text-xs">
                  Most Reposted
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* View Mode Toggle */}
            <div className="flex items-center border border-border/60 rounded-lg p-0.5 bg-secondary/50 shrink-0">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setViewMode("grid")}
                className="h-7 w-7 p-0 cursor-pointer rounded-md text-foreground"
                title="Grid View"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setViewMode("list")}
                className="h-7 w-7 p-0 cursor-pointer rounded-md text-foreground"
                title="List View"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Filter Category Pills */}
        <div className="flex flex-wrap gap-2 items-center">
          {[
            { id: "all", label: "All Insights" },
            { id: "unorganized", label: "Unorganized" },
            { id: "in-collection", label: "In Collection" },
            { id: "favorites", label: "Favorites" },
            { id: "archived", label: "Archived" },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setQuickFilter(pill.id as typeof quickFilter)}
              className={`text-xs font-semibold px-4.5 py-1.5 rounded-full border transition-all cursor-pointer ${
                quickFilter === pill.id
                  ? "bg-primary/10 text-primary border-primary/20"
                  : "bg-card border-border/40 hover:bg-secondary/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              {pill.label}
            </button>
          ))}
          
          {/* Select All shortcut */}
          {processedSources.length > 0 && (
            <button
              onClick={handleSelectAllToggle}
              className="text-[11px] font-bold text-primary hover:text-primary/80 transition-colors ml-auto flex items-center gap-1 cursor-pointer"
            >
              <Check className={`h-3.5 w-3.5 ${selectedIds.length === processedSources.length ? "text-success" : ""}`} />
              {selectedIds.length === processedSources.length ? "Deselect All" : "Select All Available"}
            </button>
          )}
        </div>

        {/* Source Grid or List layout */}
        {processedSources.length === 0 ? (
          <div className="flex flex-col items-center justify-center border border-dashed border-border/60 rounded-2xl p-16 text-center bg-card shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4 animate-bounce">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground">No Insights Found</h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-6">
              There are no captured sources matching your current query search or filter state. Try clearing your settings or sync feeds.
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {processedSources.map((source) => (
              <SourceCard
                key={source.id}
                source={source}
                isSelected={selectedIds.includes(source.id)}
                onSelectToggle={() => handleSelectToggle(source.id)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {processedSources.map((source) => (
              <SourceListItem
                key={source.id}
                source={source}
                isSelected={selectedIds.includes(source.id)}
                onSelectToggle={() => handleSelectToggle(source.id)}
              />
            ))}
          </div>
        )}

      </div>

      {/* Floating Bulk Command palette */}
      <BulkCommandBar 
        selectedIds={selectedIds} 
        clearSelection={() => setSelectedIds([])} 
      />

      {/* Global Tags Curation Modal */}
      <Dialog open={isTagsModalOpen} onOpenChange={setIsTagsModalOpen}>
        <DialogContent className="max-w-md bg-card border-border/80">
          <DialogHeader>
            <DialogTitle>Manage Global Library Tags</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              View active tags, add new global categories, or delete tag folders globally.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateGlobalTag} className="flex gap-2 py-2 border-b border-border/10">
            <Input
              value={newGlobalTagInput}
              onChange={(e) => setNewGlobalTagInput(e.target.value)}
              placeholder="Add global tag..."
              className="h-9.5 text-xs focus-visible:ring-primary/45"
            />
            <Button type="submit" size="sm" disabled={createTagMutation.isPending} className="h-9.5 text-xs bg-primary px-4">
              Add Tag
            </Button>
          </form>

          <div className="space-y-2.5 py-2 max-h-60 overflow-y-auto">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
              Active Tags ({tags.length})
            </span>
            {tags.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No active tags. Create one above to begin.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {tags.map((tag) => (
                  <div 
                    key={tag.id} 
                    className={`flex items-center justify-between border px-3 py-1.5 rounded-lg text-xs font-semibold group/tag transition-all hover:shadow-2xs ${getTagColorClass(tag.name)}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="opacity-55 font-bold">#</span>
                      <span className="truncate">{tag.name.toLowerCase()}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[9.5px] font-bold text-muted-foreground/70" title={`Used on ${tag.usageCount} ${tag.usageCount === 1 ? "source" : "sources"}`}>
                        {tag.usageCount}
                      </span>
                      <button
                        onClick={() => handleDeleteTagGlobally(tag)}
                        className="p-1 rounded hover:bg-destructive/10 text-current opacity-40 group-hover/tag:opacity-100 transition-opacity cursor-pointer shrink-0"
                        title="Delete globally"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button onClick={() => setIsTagsModalOpen(false)} className="h-9 text-xs bg-secondary text-foreground hover:bg-secondary/80">
              Close Workspace Manager
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
