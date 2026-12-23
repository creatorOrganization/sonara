"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  useCollectionDetail,
  useCollectionProjects,
  useUpdateCollection,
} from "@/hooks/use-collections";
import { NewProjectDialog } from "@/components/projects/new-project-dialog";
import { mapApiCollectionToItem } from "@/lib/collection-mapper";
import { mapApiSourceToItem } from "@/lib/source-mapper";
import { mapApiProjectToItem } from "@/lib/project-mapper";
import { getUniqueTags } from "@/lib/collection-detail-utils";
import { ApiError } from "@/services/api-client";
import { queryKeys } from "@/services/query-factory";

import { CollectionHeader } from "@/components/dashboard/collections/collection-header";
import { useSetBreadcrumbLabel } from "@/components/layout/breadcrumb-context";
import { CollectionHero } from "@/components/dashboard/collections/collection-hero";
import { CollectionProjects } from "@/components/dashboard/collections/collection-projects";
import { CollectionItems } from "@/components/dashboard/collections/collection-items";
import { CollectionSidebar } from "@/components/dashboard/collections/collection-sidebar";

export default function CollectionDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const queryClient = useQueryClient();

  const {
    data: detail,
    isLoading: isDetailLoading,
    isError,
    error,
    refetch,
  } = useCollectionDetail(id);
  const { data: projectsData, isLoading: isProjectsLoading } = useCollectionProjects(id);
  const updateCollectionMutation = useUpdateCollection();

  // Derived data (mapped from the API detail payload)
  const collection = useMemo(
    () => (detail ? mapApiCollectionToItem(detail.collection) : undefined),
    [detail]
  );

  const collectionSources = useMemo(
    () =>
      (detail?.items ?? []).map((source) => {
        const item = mapApiSourceToItem(source);
        return collection ? { ...item, collectionId: id, collection: collection.name } : item;
      }),
    [detail, id, collection]
  );

  const setBreadcrumbLabel = useSetBreadcrumbLabel();
  React.useEffect(() => {
    if (collection?.name) {
      setBreadcrumbLabel(`/dashboard/collections/${id}`, collection.name);
    }
    // setBreadcrumbLabel is stable (useCallback), id is stable from params
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collection?.name, id]);

  const uniqueTags = useMemo(
    () => getUniqueTags(collectionSources),
    [collectionSources]
  );

  // Tag filter is owned here so the sidebar's "Popular Tags" and the source list
  // stay in sync when a tag is clicked in either place.
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const handleTagToggle = (tag: string) => {
    setActiveTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };
  const clearTags = () => setActiveTags([]);

  const collectionProjects = useMemo(
    () => (projectsData?.items ?? []).map(mapApiProjectToItem),
    [projectsData]
  );

  // Rename dialog state
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [descValue, setDescValue] = useState("");

  // Create-project dialog state
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  const openCreateProject = () => {
    setIsCreateProjectOpen(true);
  };

  const openRename = () => {
    setRenameValue(collection?.name ?? "");
    setDescValue(collection?.description ?? "");
    setIsRenameOpen(true);
  };

  const refreshDetail = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.collections.detail(id) });

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameValue.trim()) return;
    updateCollectionMutation.mutate(
      { id, payload: { name: renameValue.trim(), description: descValue.trim() } },
      {
        onSuccess: () => {
          refreshDetail();
          setIsRenameOpen(false);
        },
      }
    );
  };

  const handleArchive = () => {
    updateCollectionMutation.mutate(
      { id, payload: { status: "archived" } },
      { onSuccess: refreshDetail }
    );
  };

  // ── Loading state ──────────────────────────────────────────────────────────
  if (isDetailLoading || isProjectsLoading) {
    return (
      <div className="w-full px-6 md:px-10 py-8 space-y-6">
        {/* Hero skeleton */}
        <Skeleton className="w-full h-52 rounded-lg" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
        {/* Projects skeleton */}
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-32 rounded-lg" />
          <Skeleton className="h-32 rounded-lg" />
        </div>
        {/* Source list skeleton */}
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className={`h-10 rounded-lg ${i % 3 === 0 ? "w-full" : i % 3 === 1 ? "w-5/6" : "w-4/5"}`} />
          ))}
        </div>
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────────────────────
  const is404 = error instanceof ApiError && error.status === 404;

  if (isError && !is404) {
    return (
      <div className="w-full px-6 md:px-10 py-8 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <AlertTriangle className="h-12 w-12 text-destructive/60" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">Couldn&apos;t load this collection</h2>
            <p className="text-sm text-muted-foreground">
              {error instanceof ApiError ? error.message : "Something went wrong while fetching this collection."}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/collections">Back to Collections</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ── Not-found state ────────────────────────────────────────────────────────
  if (is404 || !collection) {
    return (
      <div className="w-full px-6 md:px-10 py-8 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <BookOpen className="h-12 w-12 text-muted-foreground/50" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">Collection not found</h2>
            <p className="text-sm text-muted-foreground">
              This collection may have been deleted or the link is incorrect.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/collections">Back to Collections</Link>
          </Button>
        </div>
      </div>
    );
  }

  // ── Main page ──────────────────────────────────────────────────────────────
  return (
    <div className="w-full px-6 md:px-10 py-6 space-y-6">
      {/* Header — breadcrumb + actions */}
      <CollectionHeader
        collection={collection}
        onRename={openRename}
        onArchive={handleArchive}
        onCreateProject={openCreateProject}
      />

      {/* Two-column layout: main content + sidebar */}
      <div className="flex gap-8 items-start">
        {/* Main content */}
        <main className="flex-1 min-w-0 space-y-8">
          <CollectionHero
            collection={collection}
            sourceCount={collectionSources.length}
            uniqueTagCount={uniqueTags.length}
          />

          <CollectionProjects
            projects={collectionProjects}
            onCreateProject={openCreateProject}
          />

          <CollectionItems
            sources={collectionSources}
            activeTags={activeTags}
            onTagToggle={handleTagToggle}
            onClearTags={clearTags}
          />
        </main>

        {/* Sidebar — hidden below lg */}
        <div className="hidden lg:block w-64 xl:w-72 shrink-0">
          <CollectionSidebar
            sources={collectionSources}
            collectionId={id}
            activeTags={activeTags}
            onTagClick={handleTagToggle}
          />
        </div>
      </div>

      {/* Create-project dialog */}
      <NewProjectDialog
        open={isCreateProjectOpen}
        onOpenChange={setIsCreateProjectOpen}
        collectionId={collection.publicId ?? id}
        initialCollectionId={collection.publicId ?? id}
      />

      {/* Rename dialog */}
      <Dialog open={isRenameOpen} onOpenChange={setIsRenameOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename Collection</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRenameSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label htmlFor="rename-name" className="text-sm font-medium text-foreground">
                Name
              </label>
              <Input
                id="rename-name"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                placeholder="Collection name"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rename-desc" className="text-sm font-medium text-foreground">
                Description
              </label>
              <Textarea
                id="rename-desc"
                value={descValue}
                onChange={(e) => setDescValue(e.target.value)}
                placeholder="A brief description of this collection..."
                rows={3}
                className="resize-none"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsRenameOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!renameValue.trim()}>
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
