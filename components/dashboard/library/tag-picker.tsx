"use client";

import React, { useMemo, useState } from "react";
import { useTags } from "@/hooks/use-tags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface TagPickerContentProps {
  /** Tag names already applied to the target (source or selection). */
  appliedTags: string[];
  /** Called with only the newly-selected tag names (never re-applies existing ones). */
  onApply: (tagNames: string[]) => void;
  onCancel?: () => void;
  /** Dark theme variant for the bulk command bar. */
  dark?: boolean;
}

/**
 * Pick from existing tags to apply to a source (or a bulk selection). Tags can
 * only be selected from ones that already exist — creating new tags happens in
 * the global "My Tags" manager, never here.
 */
export function TagPickerContent({ appliedTags, onApply, onCancel, dark = false }: TagPickerContentProps) {
  const { data } = useTags({ limit: 100 });
  const tags = useMemo(() => data?.items ?? [], [data]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>(appliedTags);

  const appliedSet = useMemo(
    () => new Set(appliedTags.map((name) => name.toLowerCase())),
    [appliedTags]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? tags.filter((tag) => tag.name.toLowerCase().includes(q)) : tags;
    return list.slice(0, 50);
  }, [tags, query]);

  const toggle = (name: string) => {
    setSelected((prev) =>
      prev.some((t) => t.toLowerCase() === name.toLowerCase())
        ? prev.filter((t) => t.toLowerCase() !== name.toLowerCase())
        : [...prev, name]
    );
  };

  // Only the tags that are not already applied can be added.
  const addable = selected.filter((name) => !appliedSet.has(name.toLowerCase()));

  const inputClass = dark
    ? "h-7 text-xs px-2 py-0 bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500"
    : "h-7 text-xs px-2 py-0";

  return (
    <div className="space-y-2">
      <h4 className={cn("text-xs font-semibold", dark ? "text-neutral-300" : "text-foreground")}>
        Add existing tags
      </h4>

      <div className="relative">
        <Search
          className={cn(
            "absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none",
            dark ? "text-neutral-500" : "text-muted-foreground/60"
          )}
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tags..."
          className={cn("pl-7", inputClass)}
        />
      </div>

      {tags.length === 0 ? (
        <p className={cn("text-xs py-2 text-center", dark ? "text-neutral-400" : "text-muted-foreground")}>
          No tags yet. Create tags in “My Tags” first.
        </p>
      ) : filtered.length === 0 ? (
        <p className={cn("text-xs py-2 text-center", dark ? "text-neutral-400" : "text-muted-foreground")}>
          No tags match “{query}”.
        </p>
      ) : (
        <div className="max-h-44 overflow-y-auto space-y-0.5 pr-1">
          {filtered.map((tag) => {
            const isApplied = appliedSet.has(tag.name.toLowerCase());
            const isSelected = selected.some((t) => t.toLowerCase() === tag.name.toLowerCase());
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggle(tag.name)}
                disabled={isApplied}
                className={cn(
                  "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left text-xs transition-colors cursor-pointer",
                  isApplied
                    ? dark
                      ? "text-neutral-600 bg-neutral-800/40 cursor-not-allowed"
                      : "text-muted-foreground/50 bg-secondary/30 cursor-not-allowed"
                    : isSelected
                      ? dark
                        ? "bg-primary/20 text-primary-300"
                        : "bg-primary/10 text-primary"
                      : dark
                        ? "hover:bg-neutral-800 text-neutral-300"
                        : "hover:bg-secondary/50 text-foreground"
                )}
              >
                <span className="truncate font-medium">
                  <span className="opacity-60">#</span>
                  {tag.name.toLowerCase()}
                </span>
                {isApplied ? (
                  <span className={cn("text-[9px] font-bold uppercase", dark ? "text-neutral-500" : "text-muted-foreground/50")}>
                    Added
                  </span>
                ) : (
                  <Check className={cn("h-3.5 w-3.5 shrink-0", isSelected ? "opacity-100" : "opacity-0")} />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className={cn("flex items-center justify-between gap-2 pt-2 border-t", dark ? "border-neutral-800" : "border-border/10")}>
        <span className={cn("text-[10px]", dark ? "text-neutral-500" : "text-muted-foreground/70")}>
          {addable.length} {addable.length === 1 ? "tag" : "tags"} to add
        </span>
        <div className="flex items-center gap-1.5">
          {onCancel && (
            <Button type="button" size="sm" variant="ghost" onClick={onCancel} className="h-7 text-xs">
              Cancel
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => onApply(addable)}
            disabled={addable.length === 0}
            className="h-7 text-xs bg-primary px-3"
          >
            Apply
          </Button>
        </div>
      </div>
    </div>
  );
}
