"use client";

import React, { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { SourceItem } from "@/lib/mock-dashboard-data";
import { SourceHoverMenu } from "@/components/dashboard/collections/source-hover-menu";
import { SourceDetailDialog } from "@/components/dashboard/library/source-detail-dialog";
import { PlatformLogo } from "@/components/landing/source-icons";

export interface SourceRowProps {
  source: SourceItem;
  isSelected: boolean;
  onSelectToggle: () => void;
}

export function SourceRow({ source, isSelected, onSelectToggle }: SourceRowProps) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const allRows = Array.from(
        document.querySelectorAll<HTMLElement>("[data-source-row]")
      );
      const currentIndex = allRows.indexOf(e.currentTarget);
      if (currentIndex === -1) return;
      const target = allRows[e.key === "ArrowDown" ? currentIndex + 1 : currentIndex - 1];
      target?.focus();
    }
  };

  return (
    <>
    <div
      data-source-row
      tabIndex={0}
      role="row"
      aria-selected={isSelected}
      onClick={handleRowClick}
      onKeyDown={handleKeyDown}
      className={`group relative flex gap-4 px-4 py-4 rounded-xl cursor-pointer transition-all duration-150
        hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1
        border border-transparent hover:border-border/20
        ${isSelected ? "bg-primary/[0.04] border-primary/20 ring-1 ring-primary/20" : ""}`}
    >
      {/* Checkbox */}
      <div className="shrink-0 pt-0.5">
        <Checkbox
          id={`row-check-${source.id}`}
          checked={isSelected}
          onCheckedChange={onSelectToggle}
          aria-label={`Select source by ${source.name}`}
          className={`h-4 w-4 rounded cursor-pointer border-border/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary transition-opacity ${
            isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        />
      </div>

      {/* Avatar */}
      <div className="shrink-0 pt-0.5">
        <Avatar className="h-9 w-9 border border-border/20 shadow-xs">
          {source.avatarUrl && (
            <AvatarImage src={source.avatarUrl} alt={source.name} className="object-cover" />
          )}
          <AvatarFallback className="bg-secondary text-secondary-foreground font-bold text-xs">
            {initials}
          </AvatarFallback>
        </Avatar>
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0 space-y-1.5">
        {/* Author row */}
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm text-foreground leading-none">
            {source.name}
          </span>
          <span className="text-xs text-muted-foreground leading-none">
            @{source.handle}
          </span>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground/60 font-medium shrink-0">
            <span>{source.timeAgo}</span>
            {/* The mark of the platform this source came from. */}
            <PlatformLogo platform={source.platform} className="h-3 w-3 opacity-70" />
          </span>
        </div>

        {/* Source body */}
        <p className="text-sm text-foreground/85 leading-relaxed line-clamp-2">
          {source.content}
        </p>

        {/* Tags */}
        {source.tags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            {source.tags.slice(0, 3).map((tag) => (
              <Badge
                key={tag}
                variant="outline"
                className="text-[10px] font-medium px-2 py-0.5 bg-secondary/30 text-muted-foreground border-border/25 rounded-full lowercase"
              >
                #{tag.toLowerCase()}
              </Badge>
            ))}
            {source.tags.length > 3 && (
              <span className="text-[10px] text-muted-foreground/60 font-medium">
                +{source.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Hover menu */}
      <div
        className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none group-hover:pointer-events-auto z-10"
        aria-hidden="true"
      >
        <SourceHoverMenu source={source} />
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
