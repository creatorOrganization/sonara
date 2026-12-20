"use client";

import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SourceItem } from "@/lib/mock-dashboard-data";
import { SourceDetailDialog } from "@/components/dashboard/library/source-detail-dialog";
import { PlatformLogo } from "@/components/landing/source-icons";

export interface ContentItemProps {
  source: SourceItem;
}

export function ContentItem({ source }: ContentItemProps) {
  // Get initials for Avatar Fallback
  const initials = source.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const [isDetailOpen, setIsDetailOpen] = React.useState(false);

  const handleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a") || target.closest("input")) {
      return;
    }
    setIsDetailOpen(true);
  };

  return (
    <>
    <div
      onClick={handleClick}
      className="group flex gap-4 rounded-xl border border-border/20 bg-card p-4 transition-all duration-200 hover:border-border/60 hover:bg-secondary/10 cursor-pointer"
    >
      {/* User Avatar */}
      <Avatar className="h-10 w-10 shrink-0 border border-border/20">
        {source.avatarUrl && (
          <AvatarImage src={source.avatarUrl} alt={source.name} className="object-cover" />
        )}
        <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold text-sm">
          {initials}
        </AvatarFallback>
      </Avatar>

      {/* Source Details */}
      <div className="flex-1 min-w-0 space-y-1.5">
        
        {/* Top meta row */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-foreground truncate">
              {source.name}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              @{source.handle}
            </span>
            <Badge
              variant="secondary"
              className="text-[10px] bg-secondary/60 hover:bg-secondary/80 text-muted-foreground border-0 px-2 py-0.5 rounded-sm"
            >
              {source.collection}
            </Badge>
          </div>
          
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>{source.timeAgo}</span>
            <span>&bull;</span>
            {/* The mark of the platform this source came from. */}
            <PlatformLogo
              platform={source.platform}
              className="h-2.5 w-2.5 opacity-70 transition-opacity group-hover:opacity-100"
            />
          </div>
        </div>

        {/* Source content */}
        <p className="text-sm text-muted-foreground leading-relaxed font-normal break-words pr-2 line-clamp-3">
          {source.content}
        </p>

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
