"use client";

import * as React from "react";
import type { Collection } from "@/types/collections";
import type { Source } from "@/types/sources";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Database, Search, Plus, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SourceInsightDialog } from "@/components/projects/article/source-insight-dialog";
import { PlatformLogo } from "@/components/landing/source-icons";

export interface ArticleSourcesProps {
  collection?: Collection;
  sources: Source[];
  onInsertSource: (source: Source) => void;
}

export function ArticleSources({
  collection,
  sources,
  onInsertSource,
}: ArticleSourcesProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [inspectedSource, setInspectedSource] = React.useState<Source | null>(null);

  const filteredSources = React.useMemo(() => {
    if (!searchQuery.trim()) return sources;
    const q = searchQuery.toLowerCase();
    return sources.filter(
      (t) =>
        t.text.toLowerCase().includes(q) ||
        (t.authorName ?? "").toLowerCase().includes(q) ||
        (t.authorHandle ?? "").toLowerCase().includes(q)
    );
  }, [sources, searchQuery]);

  // Compute unique tag count
  const tagCount = React.useMemo(() => {
    const allTags = sources.flatMap((t) => t.tags.map((tag) => tag.name));
    return new Set(allTags).size;
  }, [sources]);

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <aside className="w-80 border-r border-border/40 bg-card/15 flex flex-col h-full shrink-0 select-none">
      
      {/* Active source collection section */}
      <div className="p-4 border-b border-border/10 space-y-4">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Source Collection</span>
          <h3 className="font-bold text-sm text-foreground leading-snug flex items-center gap-1.5 truncate">
            <Database className="h-4 w-4 text-primary shrink-0" />
            {collection?.name || "AI Agents Research"}
          </h3>
          <span className="text-[11px] text-muted-foreground block font-medium">
            {sources.length} Sources &bull; {tagCount} Tags
          </span>
        </div>
      </div>

      {/* Relevant Sources header + search box */}
      <div className="p-4 space-y-3 pb-2 shrink-0">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Relevant Sources</span>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sources in collection..."
            className="pl-9 pr-3 h-8.5 text-xs bg-background/40 border-border/15 focus-visible:ring-primary/45 rounded-lg"
          />
        </div>
      </div>

      {/* Sources scroll area */}
      <div className="flex-1 overflow-y-auto p-4 pt-1 space-y-3">
        {filteredSources.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">No matching sources found.</p>
        ) : (
          filteredSources.map((source) => {
            const initials = (source.authorName ?? "")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            
            const firstTag = source.tags?.[0]?.name;

            return (
              <Card
                key={source.id}
                className="border-border/15 bg-card hover:border-border/45 transition-all duration-200 shadow-2xs group/card"
              >
                <CardContent className="p-4 space-y-3">
                  {/* Top row: Author profile + optional tag tag */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar className="h-6 w-6 border border-border/20 shrink-0">
                        {source.authorAvatarUrl && (
                          <AvatarImage src={source.authorAvatarUrl} alt={source.authorName ?? ""} className="object-cover" />
                        )}
                        <AvatarFallback className="bg-secondary text-foreground text-[9px] font-bold">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 leading-none">
                        <p className="font-semibold text-xs text-foreground truncate">{source.authorName}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <PlatformLogo platform={source.platform} className="h-2.5 w-2.5 shrink-0" />
                          <p className="text-[10px] text-muted-foreground truncate">@{source.authorHandle ?? ""}</p>
                        </div>
                      </div>
                    </div>

                    {firstTag && (
                      <Badge variant="outline" className="text-[9.5px] font-semibold bg-secondary/35 text-muted-foreground px-1.5 py-0 border-0 rounded-sm shrink-0">
                        {firstTag}
                      </Badge>
                    )}
                  </div>

                  {/* Source content text */}
                  <p
                    onClick={() => setInspectedSource(source)}
                    className="text-xs text-muted-foreground leading-relaxed line-clamp-3 hover:text-foreground transition-colors cursor-pointer pr-1"
                  >
                    {source.text}
                  </p>

                  {/* Card bottom: date + Insert action button */}
                  <div className="flex items-center justify-between pt-1 border-t border-border/5">
                    <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(source.createdAt || source.savedAt)}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onInsertSource(source)}
                      className="h-6 text-[10px] px-2 font-bold text-primary group-hover/card:bg-primary/5 rounded border border-transparent hover:border-primary/20 gap-0.5 cursor-pointer transition-all"
                    >
                      <Plus className="h-3 w-3 stroke-[2.5]" />
                      Insert
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Source Details Dialog for inspecting */}
      <SourceInsightDialog
        source={inspectedSource}
        collectionName={collection?.name}
        onClose={() => setInspectedSource(null)}
        onInsert={onInsertSource}
      />
    </aside>
  );
}
