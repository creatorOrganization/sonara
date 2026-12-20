"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Library, Plus, Search, X, RefreshCw } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CollectionCard } from "@/components/dashboard/collections/collection-card";
import { CollectionFilters, CollectionFilterState, defaultCollectionFilters } from "@/components/dashboard/collections/collection-filters";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useCollections, useCreateCollection } from "@/hooks/use-collections";
import { useDebounce } from "@/hooks/use-debounce";
import { mapApiCollectionToItem } from "@/lib/collection-mapper";

function CollectionsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") ?? "");
  const [filters, setFilters] = useState<CollectionFilterState>(defaultCollectionFilters);

  // 350ms debounce -> one server request per pause in typing.
  const debouncedSearch = useDebounce(searchQuery, 350);
  const effectiveSearch = debouncedSearch.trim();

  // Preserve the search term in the URL so it survives navigation away/back.
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (effectiveSearch) {
      params.set("q", effectiveSearch);
    } else {
      params.delete("q");
    }
    const qs = params.toString();
    const next = `/dashboard/collections${qs ? `?${qs}` : ""}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== next) {
      router.replace(next, { scroll: false });
    }
  }, [effectiveSearch, router, searchParams]);

  // Reflect back-navigation / manual URL edits back into the input.
  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    if (q !== searchQuery) {
      setSearchQuery(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Server-side search/sort/size/status filtering, all applied in the query.
  const { data, isLoading, isFetching } = useCollections({
    search: effectiveSearch || undefined,
    status: filters.status === "all" ? undefined : filters.status,
    sort: filters.sortBy,
    size: filters.size === "all" ? undefined : filters.size,
  });

  const collections = (data?.items ?? []).map(mapApiCollectionToItem);

  const createCollectionMutation = useCreateCollection();

  // Create Collection Form Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCoverType, setNewCoverType] = useState<"pattern" | "avatars" | "artwork" | "media">("pattern");
  const [newCoverColor, setNewCoverColor] = useState("gradient-indigo");

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createCollectionMutation.mutate(
      {
        name: newName.trim(),
        description: newDesc.trim() || undefined,
        coverType: newCoverType,
        coverValue: newCoverColor,
      },
      {
        onSuccess: () => {
          setNewName("");
          setNewDesc("");
          setNewCoverType("pattern");
          setNewCoverColor("gradient-indigo");
          setIsCreateOpen(false);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <PageContainer title="Collections" description="Loading curation workspaces...">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 py-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="border border-border/15 dark:border-white/[0.02] rounded-xl p-5 space-y-4 animate-pulse bg-card">
              <div className="h-36 bg-muted/60 dark:bg-neutral-850 rounded-lg" />
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="h-3 bg-muted/80 dark:bg-neutral-800 rounded w-1/4" />
                  <div className="h-4.5 bg-muted/80 dark:bg-neutral-800 rounded w-1/5" />
                </div>
                <div className="h-5 bg-muted/80 dark:bg-neutral-800 rounded w-2/3" />
                <div className="h-3.5 bg-muted/60 dark:bg-neutral-800 rounded w-full" />
                <div className="h-3 bg-muted/40 dark:bg-neutral-800 rounded w-5/6" />
              </div>
            </div>
          ))}
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title="Collections"
      description="Curated workspaces for your next podcast episodes. Organize themes, compile raw sources, and generate cohesive audio narratives."
      action={
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="h-9 text-xs rounded-lg border-border cursor-pointer">
            <Link href="/dashboard" className="gap-2 font-semibold">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
          </Button>
          <Button 
            onClick={() => setIsCreateOpen(true)}
            className="h-9 text-xs rounded-lg bg-primary text-primary-foreground font-semibold px-4 cursor-pointer gap-1.5 shadow-sm shadow-primary/20 hover:bg-primary/95 active:scale-98"
          >
            <Plus className="h-4 w-4" />
            Create Collection
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        
        {/* Search & Curation Filters Panel */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-card p-4 rounded-xl border border-border/20 shadow-xs">
          
          {/* Search bar */}
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search collections by name or description..."
              className="pl-10 pr-12 h-10 text-xs rounded-lg border-border/15 bg-background/30 focus-visible:ring-1 focus-visible:ring-primary/45 focus-visible:border-primary/50 transition-all font-sans"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
              {isFetching && !isLoading ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-muted-foreground/50" />
              ) : searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="p-1 rounded-md text-muted-foreground/60 hover:text-foreground hover:bg-accent/40 transition-colors cursor-pointer"
                  title="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <div className="hidden sm:flex items-center gap-0.5 pointer-events-none text-[9.5px] font-bold text-muted-foreground bg-muted border border-border/40 px-1.5 py-0.5 rounded shadow-2xs font-sans">
                  <span>⌘</span><span>K</span>
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0">
            {/* Filter and Sort options */}
            <CollectionFilters filters={filters} setFilters={setFilters} />
          </div>
        </div>

        {/* Collection Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* "+ New Collection" Dashed card trigger placeholder */}
          <button
            onClick={() => setIsCreateOpen(true)}
            className="group flex flex-col items-center justify-center border-2 border-dashed border-border/40 hover:border-primary/50 bg-secondary/[0.04] dark:bg-neutral-900/[0.02] hover:bg-primary/[0.01] rounded-xl p-8 min-h-[300px] text-center cursor-pointer transition-all duration-300"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary/80 group-hover:bg-primary/10 text-muted-foreground group-hover:text-primary mb-4 transition-all duration-300 group-hover:scale-105 border border-border/20">
              <Plus className="h-6 w-6 stroke-[2]" />
            </div>
            <h5 className="font-bold text-sm text-foreground transition-colors group-hover:text-primary">
              New Collection
            </h5>
            <p className="text-xs text-muted-foreground max-w-[210px] mt-1.5 leading-relaxed">
              Start curating content for a new custom podcast audio narrative.
            </p>
          </button>

          {/* Actual Active Collection Cards */}
          {collections.map((col) => (
            <CollectionCard key={col.id} collection={col} />
          ))}

        </div>

        {/* Empty list fallbacks */}
        {collections.length === 0 && (
          <div className="flex flex-col items-center justify-center border border-dashed border-border/50 rounded-2xl p-16 text-center bg-card mt-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
              <Library className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-foreground">No matching Collections</h3>
            <p className="text-xs text-muted-foreground max-w-sm mt-1">
              There are no collections matching your query. Clear your filters or create a new collection to begin curation.
            </p>
          </div>
        )}

      </div>

      {/* Creation Modal Form Dialogue */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md bg-card border-border/80 shadow-lg">
          <DialogHeader>
            <DialogTitle>Create Curation Workspace</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Define the workspace theme and select design accents for your notebook.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-5 py-2">
            
            {/* Title */}
            <div className="space-y-1.5">
              <Label htmlFor="create-name-input" className="text-xs font-semibold">Collection Name</Label>
              <Input 
                id="create-name-input"
                value={newName} 
                onChange={(e) => setNewName(e.target.value)} 
                placeholder="e.g. Naval Almanac Vol. 2"
                className="text-sm h-10 border-border focus-visible:ring-primary/45"
                required
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="create-desc-input" className="text-xs font-semibold">Description</Label>
              <Input 
                id="create-desc-input"
                value={newDesc} 
                onChange={(e) => setNewDesc(e.target.value)} 
                placeholder="Brief summary of compiled ideas or target topic..."
                className="text-sm h-10 border-border focus-visible:ring-primary/45"
              />
            </div>

            {/* Cover Configuration Cards */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Cover Style</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "pattern", label: "Abstract Pattern", desc: "Blueprint sketch lines" },
                  { id: "avatars", label: "Creator Avatars", desc: "Twitter profiles stack" },
                  { id: "artwork", label: "Topic Artwork", desc: "Editorial library graphics" },
                  { id: "media", label: "Media Thumbnail", desc: "Images extracted from sources" }
                ].map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setNewCoverType(style.id as "pattern" | "avatars" | "artwork" | "media")}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                      newCoverType === style.id 
                        ? "border-primary bg-primary/[0.02] ring-1 ring-primary/30" 
                        : "border-border/60 hover:bg-secondary/40 bg-card"
                    }`}
                  >
                    <span className="font-semibold text-xs text-foreground block">{style.label}</span>
                    <span className="text-[10px] text-muted-foreground mt-0.5 block leading-tight">{style.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Color Accent presets */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Color Identity Accent</Label>
              <div className="flex items-center gap-3 py-1">
                {[
                  { id: "gradient-indigo", label: "Indigo Velvet", color: "bg-indigo-600 dark:bg-indigo-500" },
                  { id: "emerald-teal", label: "Emerald Green", color: "bg-emerald-600 dark:bg-emerald-500" },
                  { id: "rose-purple", label: "Rose Pink", color: "bg-rose-500" },
                  { id: "grey-preset", label: "Subdued Gray", color: "bg-neutral-500" }
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setNewCoverColor(preset.id)}
                    className={`group relative h-8 w-8 rounded-full flex items-center justify-center cursor-pointer transition-all border ${
                      newCoverColor === preset.id 
                        ? "ring-2 ring-primary border-transparent scale-105" 
                        : "border-border/80 hover:scale-105"
                    }`}
                    title={preset.label}
                  >
                    <span className={`h-6 w-6 rounded-full ${preset.color} block shadow-2xs`} />
                  </button>
                ))}
                <span className="text-[11px] text-muted-foreground font-semibold ml-2 capitalize">
                  {newCoverColor.replace("gradient-", "").replace("-preset", "").replace("-", " ")}
                </span>
              </div>
            </div>

            <DialogFooter className="pt-3">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} className="h-9 rounded-md text-xs cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" disabled={createCollectionMutation.isPending} className="h-9 rounded-md text-xs bg-primary text-primary-foreground font-semibold cursor-pointer">
                Create Workspace
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}

export default function CollectionsPage() {
  return (
    <Suspense>
      <CollectionsPageContent />
    </Suspense>
  );
}
