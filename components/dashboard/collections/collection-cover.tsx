"use client";

import React from "react";
import { useWorkspaceStore } from "@/components/providers/workspace-store";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Music, FolderOpen, Layers, Library } from "lucide-react";

interface CollectionCoverProps {
  collectionId: string;
  coverType: "pattern" | "avatars" | "artwork" | "media";
  coverValue: string;
  className?: string;
}

export function CollectionCover({ collectionId, coverType, coverValue, className = "" }: CollectionCoverProps) {
  const { sources } = useWorkspaceStore();

  const collectionSources = sources.filter((t) => t.collectionId === collectionId);
  const avatars = collectionSources
    .map((t) => t.avatarUrl)
    .filter((url): url is string => !!url)
    .slice(0, 4);

  const uniqueAvatars = Array.from(new Set(avatars));

  // Editorial pastel color mapping for book covers
  const getThemeClasses = (value: string) => {
    switch (value) {
      case "gradient-indigo":
        return "from-sky-900/30 via-sky-950/10 to-transparent text-sky-600 dark:text-sky-400 border-sky-500/10 bg-sky-50 dark:bg-sky-950/5";
      case "indigo-violet":
        return "from-sky-800/25 via-cyan-950/10 to-transparent text-sky-600 dark:text-sky-400 border-sky-500/10 bg-sky-50 dark:bg-sky-950/5";
      case "emerald-teal":
        return "from-emerald-950/40 via-teal-950/15 to-transparent text-emerald-450 border-emerald-500/10 bg-emerald-950/5";
      case "rose-purple":
        return "from-rose-900/40 via-pink-950/15 to-transparent text-rose-455 border-rose-500/10 bg-rose-950/5";
      default:
        return "from-neutral-800/40 via-neutral-900/15 to-transparent text-neutral-400 border-neutral-700/10 bg-neutral-900/5";
    }
  };

  const themeClass = getThemeClasses(coverValue);

  return (
    <div className={`relative w-full h-36 flex items-center justify-center overflow-hidden border-b border-border/10 bg-linear-to-b ${themeClass} ${className}`}>
      
      {/* 1. Binder Spine Overlay (creates the physical notebook binding effect) */}
      <div className="absolute left-0 top-0 bottom-0 w-3.5 bg-black/15 dark:bg-white/[0.03] border-r border-black/10 dark:border-white/5 z-20" />
      <div className="absolute left-3.5 top-0 bottom-0 w-[1px] bg-white/[0.06] dark:bg-white/[0.01] z-20" />

      {/* 2. Editorial Grid overlay (Drafting paper texture) */}
      <div 
        className="absolute inset-0 opacity-12 dark:opacity-[0.06] pointer-events-none" 
        style={{
          backgroundImage: "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "20px 20px"
        }}
      />

      {/* Render based on coverType */}
      {coverType === "avatars" && uniqueAvatars.length > 0 ? (
        <div className="flex -space-x-2.5 items-center z-10 pl-3.5 transition-transform group-hover:scale-103 duration-300">
          {uniqueAvatars.map((url, i) => (
            <Avatar key={i} className="h-9 w-9 border border-card shadow-sm shrink-0">
              <AvatarImage src={url} className="object-cover" />
              <AvatarFallback className="bg-secondary text-[8px]">AV</AvatarFallback>
            </Avatar>
          ))}
        </div>
      ) : coverType === "media" && collectionSources.some((t) => t.mediaUrls && t.mediaUrls.length > 0) ? (
        <div className="absolute inset-0 z-0 pl-3.5">
          <img 
            src={collectionSources.find((t) => t.mediaUrls && t.mediaUrls.length > 0)?.mediaUrls?.[0]} 
            alt="Media blur"
            className="w-full h-full object-cover blur-md scale-110 opacity-30 select-none"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/5 dark:bg-black/25">
            <div className="h-16 aspect-video rounded-md overflow-hidden border border-white/10 shadow-md">
              <img 
                src={collectionSources.find((t) => t.mediaUrls && t.mediaUrls.length > 0)?.mediaUrls?.[0]} 
                alt="Media thumbnail"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      ) : coverType === "artwork" ? (
        <div className="flex flex-col items-center gap-1 z-10 text-center pl-3.5 select-none">
          <div className="h-9 w-9 rounded-lg bg-accent-soft text-primary flex items-center justify-center border border-primary/20 shadow-2xs">
            <Library className="h-4.5 w-4.5" />
          </div>
          <span className="text-[9px] font-bold tracking-widest uppercase opacity-70 font-sans mt-1">
            Source Deck
          </span>
        </div>
      ) : (
        /* Pattern: Concentric architectural line details */
        <div className="relative w-full h-full flex items-center justify-center pl-3.5">
          <div className="absolute h-20 w-20 rounded-full border border-current opacity-[0.06] animate-pulse" />
          <div className="absolute h-12 w-12 rounded-full border border-current opacity-[0.12]" />
          <div className="absolute h-6 w-6 rounded-full border border-current opacity-[0.18]" />
          <FolderOpen className="h-5 w-5 z-10 opacity-60 text-foreground" />
        </div>
      )}
      
    </div>
  );
}
