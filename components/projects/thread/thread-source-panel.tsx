"use client";

import * as React from "react";
import type { Collection } from "@/types/collections";
import type { Source } from "@/types/sources";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Database, Search, Plus, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlatformLogo } from "@/components/landing/source-icons";

interface ThreadSourcePanelProps {
  collection?: Collection;
  sources: Source[];
  onInsertSource: (source: Source) => void;
  className?: string;
}

export function ThreadSourcePanel({
  collection,
  sources,
  onInsertSource,
  className,
}: ThreadSourcePanelProps) {
  const [search, setSearch] = React.useState("");

  const tagCount = React.useMemo(() => {
    return new Set(sources.flatMap((t) => t.tags.map((tg) => tg.name))).size;
  }, [sources]);

  const filtered = React.useMemo(() => {
    if (!search.trim()) return sources;
    const q = search.toLowerCase();
    return sources.filter(
      (t) =>
        t.text.toLowerCase().includes(q) ||
        (t.authorName ?? "").toLowerCase().includes(q) ||
        (t.authorHandle ?? "").toLowerCase().includes(q)
    );
  }, [sources, search]);

  return (
    <aside
      className={cn(
        "w-72 border-r border-border/40 bg-card/10 flex flex-col h-full shrink-0",
        className
      )}
    >
      {/* Collection header */}
      <div className="p-4 border-b border-border/10 space-y-2">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
          Source Collection
        </span>
        <div className="flex items-start gap-2">
          <Database className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="font-bold text-sm text-foreground leading-snug truncate">
              {collection?.name ?? "Collection"}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {sources.length} Sources &bull; {tagCount} Tags
            </p>
          </div>
          <Badge variant="outline" className="ml-auto text-[10px] px-1.5 py-0 shrink-0 border-border/30 text-muted-foreground">
            {sources.length}
          </Badge>
        </div>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-border/10 shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sources, tags..."
            className="pl-8 h-8 text-xs bg-secondary/20 border-border/20 rounded-lg"
          />
        </div>
      </div>

      {/* Source list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-10">No sources found.</p>
        ) : (
          filtered.map((source) => {
            const initials = (source.authorName ?? "").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
            return (
              <div
                key={source.id}
                className="group rounded-xl border border-border/15 bg-card p-3 space-y-2 hover:border-border/40 transition-all duration-150 cursor-default"
              >
                {/* Author */}
                <div className="flex items-center gap-2">
                  <Avatar className="h-5 w-5 shrink-0 border border-border/20">
                    {source.authorAvatarUrl && (
                      <AvatarImage src={source.authorAvatarUrl} alt={source.authorName ?? ""} />
                    )}
                    <AvatarFallback className="text-[8px] font-bold bg-secondary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <PlatformLogo platform={source.platform} className="h-3 w-3 shrink-0" />
                  <span className="text-[11px] font-semibold text-foreground truncate flex-1">
                    @{source.authorHandle ?? ""}
                  </span>
                  <a
                    href={source.sourceUrl ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                  >
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>

                {/* Source text */}
                <p className="text-[11.5px] text-muted-foreground leading-relaxed line-clamp-3">
                  {source.text}
                </p>

                {/* Insert */}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onInsertSource(source)}
                  className="w-full h-6 text-[10px] font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/10 rounded-lg gap-1 cursor-pointer"
                >
                  <Plus className="h-3 w-3 stroke-[2.5]" />
                  Use as source
                </Button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
