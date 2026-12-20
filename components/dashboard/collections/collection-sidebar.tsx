"use client";

import React, { useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Users,
  Tag,
  History,
  FolderPlus,
  Pencil,
  Trash2,
  ArrowDownToLine,
  ArrowUpFromLine,
  type LucideIcon,
} from "lucide-react";
import type { SourceItem } from "@/lib/mock-dashboard-data";
import {
  getUniqueAuthors,
  getPopularTags,
  formatRelativeTime,
  describeCollectionActivity,
} from "@/lib/collection-detail-utils";
import { useCollectionActivity } from "@/hooks/use-collections";

interface CollectionSidebarProps {
  sources: SourceItem[];
  collectionId: string;
  activeTags?: string[];
  onTagClick?: (tag: string) => void;
}

const ACTIVITY_ICONS: Record<string, LucideIcon> = {
  "collection.created": FolderPlus,
  "collection.updated": Pencil,
  "collection.deleted": Trash2,
  "collection.source_added": ArrowDownToLine,
  "collection.source_removed": ArrowUpFromLine,
};

function initialsFor(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function CollectionSidebar({
  sources,
  collectionId,
  activeTags = [],
  onTagClick,
}: CollectionSidebarProps) {
  const contributors = useMemo(() => getUniqueAuthors(sources), [sources]);
  const popularTags = useMemo(() => getPopularTags(sources).slice(0, 8), [sources]);
  const { data: activity, isLoading: isActivityLoading } = useCollectionActivity(collectionId);
  const activityItems = activity?.items ?? [];

  return (
    <aside className="hidden lg:block sticky top-6 space-y-6 w-full" aria-label="Collection details">
      {/* Contributors — derived from the collection's sources */}
      <section className="space-y-2" aria-label="Contributors">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground uppercase tracking-wider">
          <Users className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          Contributors
        </h3>
        {contributors.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Contributors will appear once sources are added.
          </p>
        ) : (
          <div className="space-y-2">
            {contributors.map(({ name, handle, avatarUrl }) => (
              <div key={handle} className="flex items-center gap-2">
                <Avatar className="h-7 w-7 shrink-0 border border-border/20">
                  {avatarUrl && (
                    <AvatarImage src={avatarUrl} alt={name} className="object-cover" />
                  )}
                  <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px] font-semibold">
                    {initialsFor(name || handle)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">{name}</p>
                  <p className="truncate text-[10px] text-muted-foreground">@{handle}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Popular tags — derived from the collection's sources; click to filter */}
      <section className="space-y-2" aria-label="Popular tags">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground uppercase tracking-wider">
          <Tag className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          Popular Tags
        </h3>
        {popularTags.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Tags will appear once sources are added.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {popularTags.map(({ tag, count }) => {
              const isActive = activeTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick?.(tag)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                    isActive
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border/30 bg-secondary/20 text-muted-foreground hover:border-border/60 hover:text-foreground"
                  }`}
                >
                  #{tag.toLowerCase()}
                  <span className="text-[9px] opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent activity — audit trail from the backend */}
      <section className="space-y-2" aria-label="Recent activity">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground uppercase tracking-wider">
          <History className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          Recent Activity
        </h3>
        {isActivityLoading && activityItems.length === 0 ? (
          <div className="space-y-2">
            <div className="h-3 w-3/4 rounded bg-secondary/40" />
            <div className="h-3 w-2/3 rounded bg-secondary/40" />
            <div className="h-3 w-1/2 rounded bg-secondary/40" />
          </div>
        ) : activityItems.length === 0 ? (
          <p className="text-xs text-muted-foreground">No activity recorded yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {activityItems.map((event) => {
              const Icon = ACTIVITY_ICONS[event.action] ?? History;
              return (
                <li key={event.id} className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary/40 text-muted-foreground">
                    <Icon className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs leading-snug text-foreground">
                      {describeCollectionActivity(event.action, event.metadata)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatRelativeTime(event.createdAt)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </aside>
  );
}
