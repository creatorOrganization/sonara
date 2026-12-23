"use client";

import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CollectionItem } from "@/lib/mock-dashboard-data";
import { useUpdateCollection, useDeleteCollection, useCreateCollection } from "@/hooks/use-collections";
import { CollectionCover } from "./collection-cover";
import { CollectionStatus } from "./collection-status";
import { 
  Play, 
  MoreVertical, 
  Copy, 
  Trash2, 
  Archive, 
  FolderEdit, 
  Calendar,
  Layers,
  ArrowUpRight
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CollectionCardProps {
  collection: CollectionItem;
}

export function CollectionCard({ collection }: CollectionCardProps) {
  const updateCollectionMutation = useUpdateCollection();
  const deleteCollectionMutation = useDeleteCollection();
  const createCollectionMutation = useCreateCollection();

  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(collection.name);
  const [descValue, setDescValue] = useState(collection.description || "");

  const apiId = collection.publicId ?? collection.id;

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameValue.trim()) return;
    updateCollectionMutation.mutate(
      {
        id: apiId,
        payload: {
          name: renameValue.trim(),
          description: descValue.trim() || null,
        },
      },
      {
        onSuccess: () => setIsRenameOpen(false),
      }
    );
  };

  const handleArchiveToggle = () => {
    const nextStatus = collection.status === "archived" ? "planning" : "archived";
    updateCollectionMutation.mutate(
      { id: apiId, payload: { status: nextStatus } },
      {
        onSuccess: () =>
          toast.info(nextStatus === "archived" ? "Collection archived" : "Collection restored"),
      }
    );
  };

  const handleGenerate = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toast.info("Starting podcast generation...");
    updateCollectionMutation.mutate(
      { id: apiId, payload: { status: "generating" } },
      {
        onSuccess: () => {
          setTimeout(() => {
            updateCollectionMutation.mutate(
              { id: apiId, payload: { status: "ready" } },
              { onSuccess: () => toast.success("Podcast generated") }
            );
          }, 3000);
        },
      }
    );
  };

  const handleDuplicate = () => {
    createCollectionMutation.mutate(
      {
        name: `${collection.name} Copy`,
        description: collection.description || undefined,
        status: collection.status,
        coverType: collection.coverType,
        coverValue: collection.coverValue,
      },
      {
        onSuccess: () => toast.success("Collection duplicated"),
      }
    );
  };

  const handleDelete = () => {
    toast(`Delete "${collection.name}"?`, {
      description: "This curation workspace will be permanently removed. Underlying sources stay in your library.",
      action: {
        label: "Delete",
        onClick: () => deleteCollectionMutation.mutate(apiId),
      },
      cancel: {
        label: "Cancel",
        onClick: () => toast.dismiss(),
      },
    });
  };

  const getCardThemeClasses = (value: string) => {
    switch (value) {
      case "gradient-indigo":
        return "hover:border-indigo-500/25 dark:hover:border-indigo-500/35 hover:shadow-indigo-500/[0.01] hover:bg-indigo-500/[0.01]";
      case "indigo-violet":
        return "hover:border-sky-500/25 dark:hover:border-sky-500/35 hover:shadow-sky-500/[0.01] hover:bg-sky-500/[0.01]";
      case "emerald-teal":
        return "hover:border-emerald-500/25 dark:hover:border-emerald-500/35 hover:shadow-emerald-500/[0.01] hover:bg-emerald-500/[0.01]";
      case "rose-purple":
        return "hover:border-rose-500/25 dark:hover:border-rose-500/35 hover:shadow-rose-500/[0.01] hover:bg-rose-500/[0.01]";
      default:
        return "hover:border-primary/25 dark:hover:border-primary/35";
    }
  };

  const themeBorderClasses = getCardThemeClasses(collection.coverValue);

  return (
    <>
      <Card className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border/15 dark:border-white/[0.02] bg-card dark:bg-neutral-900/[0.08] shadow-xs hover:shadow-md transition-all duration-300 ${themeBorderClasses}`}>
        
        {/* Cover Graphic Link */}
        <Link href={`/dashboard/collections/${collection.publicId ?? collection.id}`} className="block relative z-10">
          <CollectionCover 
            collectionId={collection.publicId ?? collection.id}
            coverType={collection.coverType}
            coverValue={collection.coverValue}
          />
          
          {/* Cover binder spine 3D shadow line */}
          <div className="absolute left-3.5 top-0 bottom-0 w-[4px] bg-gradient-to-r from-black/20 to-transparent pointer-events-none z-20" />
          <div className="absolute left-[13px] top-0 bottom-0 w-[1px] bg-black/10 dark:bg-white/10 z-20" />
          
          {/* Quick open action backdrop overlay */}
          <div className="absolute inset-0 bg-neutral-900/10 dark:bg-neutral-950/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300 pl-3.5">
            <div className="h-9 w-9 rounded-full bg-white/95 dark:bg-neutral-900/90 text-neutral-800 dark:text-neutral-100 flex items-center justify-center shadow-md hover:scale-105 transition-transform">
              <ArrowUpRight className="h-4.5 w-4.5" />
            </div>
          </div>
        </Link>

        {/* Collection details */}
        <CardContent className="p-5 flex-1 flex flex-col gap-5 pl-8 relative">
          
          {/* Left Spine shadow line to complete the notebook binding aesthetic */}
          <div className="absolute left-3.5 top-0 bottom-0 w-[1px] bg-black/5 dark:bg-white/5 z-20" />
          <div className="absolute left-3.5 top-0 bottom-0 w-[3px] bg-gradient-to-r from-black/[0.06] dark:from-black/25 to-transparent pointer-events-none z-20" />

          <div className="space-y-3">
            {/* Metadata (count and status) */}
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-semibold text-muted-foreground/80 flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 opacity-60" />
                {collection.sourcesCount} {collection.sourcesCount === 1 ? "Source" : "Sources"}
              </span>
              <CollectionStatus status={collection.status} />
            </div>

            {/* Title and description */}
            <div className="space-y-1.5">
              <Link href={`/dashboard/collections/${collection.publicId ?? collection.id}`} className="block">
                <h4 className="font-semibold text-base text-foreground leading-snug line-clamp-1 group-hover:text-primary transition-colors tracking-tight">
                  {collection.name}
                </h4>
              </Link>
              <p className="text-[12.5px] text-muted-foreground leading-relaxed line-clamp-2 font-normal">
                {collection.description}
              </p>
            </div>
          </div>

          {/* Footer Metadata (replaced border divider line with raw whitespace separator) */}
          <div className="flex items-center justify-between pt-2 mt-auto">
            <span className="text-[10px] font-semibold text-muted-foreground/60 flex items-center gap-1">
              <Calendar className="h-3 w-3 opacity-50" />
              {collection.updatedAt}
            </span>
            
            <div className="flex items-center gap-1.5">
              {collection.status !== "generating" && collection.status !== "archived" && (
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={handleGenerate}
                  className="h-6.5 w-6.5 rounded-full cursor-pointer hover:bg-primary/10 text-primary p-0"
                  title="Generate Podcast Audio"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                </Button>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    size="icon" 
                    variant="ghost" 
                    className="h-6.5 w-6.5 rounded-full cursor-pointer text-neutral-450 hover:text-foreground p-0"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => setIsRenameOpen(true)} className="gap-2 text-xs">
                    <FolderEdit className="h-3.5 w-3.5" />
                    Rename / Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleDuplicate} className="gap-2 text-xs">
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleArchiveToggle} className="gap-2 text-xs">
                    <Archive className="h-3.5 w-3.5" />
                    {collection.status === "archived" ? "Unarchive" : "Archive"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={handleDelete} 
                    className="gap-2 text-xs text-destructive focus:bg-destructive/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

        </CardContent>
      </Card>

      {/* Edit modal */}
      <Dialog open={isRenameOpen} onOpenChange={setIsRenameOpen}>
        <DialogContent className="max-w-md bg-card border-border/80">
          <DialogHeader>
            <DialogTitle>Edit Collection Curation Workspace</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRenameSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="col-name-input" className="text-xs font-semibold">Collection Name</Label>
              <Input 
                id="col-name-input"
                value={renameValue} 
                onChange={(e) => setRenameValue(e.target.value)} 
                placeholder="e.g. Naval Wisdom"
                className="text-sm h-10 border-border"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="col-desc-input" className="text-xs font-semibold">Short Description</Label>
              <Input 
                id="col-desc-input"
                value={descValue} 
                onChange={(e) => setDescValue(e.target.value)} 
                placeholder="Add theme focus or summary..."
                className="text-sm h-10 border-border"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsRenameOpen(false)} className="h-9 rounded-md text-xs cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" disabled={updateCollectionMutation.isPending} className="h-9 rounded-md text-xs bg-primary text-primary-foreground font-semibold cursor-pointer">
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
