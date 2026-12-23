"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ArrowUpDown, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SortOrder } from "@/lib/collection-detail-utils";

export type { SortOrder };

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: "recent", label: "Most Recent" },
  { value: "oldest", label: "Oldest First" },
  { value: "most-liked", label: "Most Liked" },
  { value: "most-reposted", label: "Most Reposted" },
];

interface CollectionItemFiltersProps {
  sortOrder: SortOrder;
  onSortChange: (sort: SortOrder) => void;
  activeTags: string[];
  allTags: string[];
  onTagToggle: (tag: string) => void;
  onClearFilters: () => void;
}

export function CollectionItemFilters({
  sortOrder,
  onSortChange,
  activeTags,
  allTags,
  onTagToggle,
  onClearFilters,
}: CollectionItemFiltersProps) {
  const currentLabel =
    SORT_OPTIONS.find((o) => o.value === sortOrder)?.label ?? "Most Recent";

  const hasActiveFilters = activeTags.length > 0 || sortOrder !== "recent";

  return (
    <div className="flex items-center gap-2 min-w-0">
      {/* Sort dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            aria-label={`Sort by: ${currentLabel}`}
            className="h-8 px-3 text-xs gap-1.5 border-border/30 bg-secondary/20 hover:bg-secondary/40 font-medium shrink-0"
          >
            <ArrowUpDown className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
            <span className="text-muted-foreground/80">Sort:</span>
            <span>{currentLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          {SORT_OPTIONS.map(({ value, label }) => (
            <DropdownMenuItem
              key={value}
              onClick={() => onSortChange(value)}
              className={cn(
                "text-xs cursor-pointer",
                sortOrder === value && "bg-primary/10 text-primary font-medium"
              )}
            >
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Tag filter chips — horizontally scrollable row */}
      {allTags.length > 0 && (
        <div
          className="flex items-center gap-1.5 overflow-x-auto scrollbar-none"
          role="group"
          aria-label="Filter by tag"
        >
          {allTags.map((tag) => {
            const isActive = activeTags.includes(tag);
            return (
              <Badge
                key={tag}
                variant="outline"
                role="button"
                tabIndex={0}
                onClick={() => onTagToggle(tag)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onTagToggle(tag);
                  }
                }}
                aria-pressed={isActive}
                aria-label={`Filter by ${tag}`}
                className={cn(
                  "cursor-pointer select-none whitespace-nowrap transition-colors duration-150 text-[10px] px-2 py-0.5 font-semibold rounded-full",
                  isActive
                    ? "bg-primary/10 text-primary border-primary/25 hover:bg-primary/15"
                    : "bg-secondary/20 text-muted-foreground border-border/30 hover:bg-secondary/40 hover:text-foreground"
                )}
              >
                #{tag.toLowerCase()}
              </Badge>
            );
          })}
        </div>
      )}

      {/* Clear filters button */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearFilters}
          className="h-8 px-2 text-xs text-muted-foreground/70 hover:text-foreground gap-1 shrink-0"
          aria-label="Clear all filters"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          Clear
        </Button>
      )}
    </div>
  );
}
