"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Layers, SearchX, LayoutList, LayoutGrid, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SourceItem } from "@/lib/mock-dashboard-data";
import {
  applySearch,
  applyTagFilter,
  sortSources,
  getUniqueTags,
} from "@/lib/collection-detail-utils";
import type { SortOrder } from "@/lib/collection-detail-utils";
import { CollectionSearch } from "@/components/dashboard/collections/collection-search";
import { CollectionItemFilters } from "@/components/dashboard/collections/collection-item-filters";
import { SourceRow } from "@/components/dashboard/collections/source-row";
import { SourceCard } from "@/components/dashboard/library/source-card";
import { BulkCommandBar } from "@/components/dashboard/library/bulk-command-bar";

type ViewMode = "list" | "grid";

const PAGE_SIZE = 10;

interface CollectionItemsProps {
  sources: SourceItem[];
  activeTags?: string[];
  onTagToggle?: (tag: string) => void;
  onClearTags?: () => void;
}

export function CollectionItems({
  sources,
  activeTags = [],
  onTagToggle,
  onClearTags,
}: CollectionItemsProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("recent");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [page, setPage] = useState(1);

  const activeTagFilters = activeTags;

  const allTags = useMemo(() => getUniqueTags(sources), [sources]);

  const filteredSources = useMemo(() => {
    let result = applySearch(sources, searchQuery);
    result = applyTagFilter(result, activeTagFilters);
    result = sortSources(result, sortOrder);
    return result;
  }, [sources, searchQuery, activeTagFilters, sortOrder]);

  // Reset to page 1 whenever filters / sort change
  const totalPages = Math.max(1, Math.ceil(filteredSources.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedSources = filteredSources.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Keep the page in range when a filter is toggled from the sidebar.
  useEffect(() => {
    setPage(1);
  }, [activeTags]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    activeTagFilters.length > 0 ||
    sortOrder !== "recent";

  const handleTagToggle = (tag: string) => {
    setPage(1);
    onTagToggle?.(tag);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    onClearTags?.();
    setSortOrder("recent");
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  const handleSortChange = (sort: SortOrder) => {
    setSortOrder(sort);
    setPage(1);
  };

  const handleSelectToggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const clearSelection = () => setSelectedIds([]);

  // ── Empty: no sources in collection at all ────────────────────────────────
  if (sources.length === 0) {
    return (
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-foreground">Saved Sources</h2>
        <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <Layers className="h-10 w-10 text-muted-foreground/50" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No sources in this collection</p>
            <p className="text-xs text-muted-foreground">
              Add sources from your library to start building this collection.
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/library">Go to Library</Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      {/* Section heading + view toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Saved Sources</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {filteredSources.length} of {sources.length}{" "}
            {sources.length === 1 ? "source" : "sources"}
          </p>
        </div>

        <div className="flex items-center gap-0.5 border border-border/30 rounded-lg p-0.5 bg-secondary/20 shrink-0">
          <Button
            size="icon"
            variant="ghost"
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={`h-7 w-7 rounded-md transition-colors ${
              viewMode === "list"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={`h-7 w-7 rounded-md transition-colors ${
              viewMode === "grid"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Controls row */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex-1 min-w-[180px]">
          <CollectionSearch value={searchQuery} onChange={handleSearchChange} />
        </div>
        <CollectionItemFilters
          sortOrder={sortOrder}
          onSortChange={handleSortChange}
          activeTags={activeTagFilters}
          allTags={allTags}
          onTagToggle={handleTagToggle}
          onClearFilters={handleClearFilters}
        />
      </div>

      {/* Filter-empty state */}
      {filteredSources.length === 0 && hasActiveFilters ? (
        <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <SearchX className="h-9 w-9 text-muted-foreground/50" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No sources match your filters</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your search or removing some filters.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={handleClearFilters}>
            Clear Filters
          </Button>
        </div>
      ) : viewMode === "list" ? (
        <div className="flex flex-col gap-1" role="rowgroup" aria-label="Source list">
          {pagedSources.map((source) => (
            <SourceRow
              key={source.id}
              source={source}
              isSelected={selectedIds.includes(source.id)}
              onSelectToggle={() => handleSelectToggle(source.id)}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pagedSources.map((source) => (
            <SourceCard
              key={source.id}
              source={source}
              isSelected={selectedIds.includes(source.id)}
              onSelectToggle={() => handleSelectToggle(source.id)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-border/10">
          <span className="text-xs text-muted-foreground">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Previous page"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            {/* Page number pills */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <Button
                key={n}
                size="icon"
                variant="ghost"
                aria-label={`Page ${n}`}
                aria-current={n === safePage ? "page" : undefined}
                onClick={() => setPage(n)}
                className={`h-7 w-7 rounded-md text-xs font-semibold transition-colors ${
                  n === safePage
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {n}
              </Button>
            ))}

            <Button
              size="icon"
              variant="ghost"
              aria-label="Next page"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Bulk command bar */}
      {selectedIds.length > 0 && (
        <BulkCommandBar selectedIds={selectedIds} clearSelection={clearSelection} />
      )}
    </section>
  );
}
