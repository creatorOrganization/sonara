"use client";

import React from "react";
import { 
  Drawer, 
  DrawerClose, 
  DrawerContent, 
  DrawerHeader, 
  DrawerTitle, 
  DrawerTrigger,
  DrawerFooter
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { SlidersHorizontal, RotateCcw, X } from "lucide-react";
import { useWorkspaceStore } from "@/components/providers/workspace-store";
import { useCollections } from "@/hooks/use-collections";

export interface FilterState {
  status: "all" | "unorganized" | "in-collection" | "favorites" | "archived";
  content: "all" | "media" | "text";
  date: "all" | "today" | "week" | "month";
  collectionId: string | "all";
  author: string | "all";
}

export const defaultFilters: FilterState = {
  status: "all",
  content: "all",
  date: "all",
  collectionId: "all",
  author: "all",
};

interface SourceFiltersProps {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
}

export function SourceFilters({ filters, setFilters }: SourceFiltersProps) {
  const { sources } = useWorkspaceStore();
  const { data: collectionsData } = useCollections({ limit: 100 });
  const collections = collectionsData?.items ?? [];

  // Deduplicate authors in the library
  const authors = React.useMemo(() => {
    const unique = new Set<string>();
    sources.forEach((t) => {
      if (t.name) unique.add(t.name);
    });
    return Array.from(unique);
  }, [sources]);

  const handleReset = () => {
    setFilters(defaultFilters);
  };

  const handleUpdate = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // Check if any filters are active (not set to default)
  const isFiltered = 
    filters.status !== "all" ||
    filters.content !== "all" ||
    filters.date !== "all" ||
    filters.collectionId !== "all" ||
    filters.author !== "all";

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant="outline" className="gap-2 text-xs font-semibold h-9 rounded-lg border-border cursor-pointer hover:bg-accent/40">
          <SlidersHorizontal className="h-4 w-4" />
          Filter
          {isFiltered && (
            <span className="ml-1 h-2 w-2 rounded-full bg-primary" />
          )}
        </Button>
      </DrawerTrigger>
      
      <DrawerContent side="right" className="w-[360px] sm:w-[420px] h-full flex flex-col justify-between">
        <div className="space-y-6 flex-1 overflow-y-auto pr-2">
          
          <DrawerHeader className="border-b border-border/40 pb-4">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-lg font-bold text-foreground">Advanced Filters</DrawerTitle>
              {isFiltered && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleReset}
                  className="h-8 text-xs font-semibold text-primary hover:text-primary/90 flex items-center gap-1.5 px-2 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset All
                </Button>
              )}
            </div>
          </DrawerHeader>

          {/* Filter Categories */}
          <div className="space-y-6 py-2">
            
            {/* Status Filter */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-muted-foreground tracking-wider uppercase">Status</h4>
              <RadioGroup 
                value={filters.status} 
                onValueChange={(val) => handleUpdate("status", val as FilterState["status"])}
                className="grid grid-cols-2 gap-2"
              >
                {[
                  { value: "all", label: "All Sources" },
                  { value: "unorganized", label: "Unorganized" },
                  { value: "in-collection", label: "In Collection" },
                  { value: "favorites", label: "Favorites" },
                  { value: "archived", label: "Archived" },
                ].map((option) => (
                  <div key={option.value}>
                    <RadioGroupItem 
                      value={option.value} 
                      id={`status-${option.value}`} 
                      className="peer sr-only"
                    />
                    <Label 
                      htmlFor={`status-${option.value}`}
                      className="flex items-center justify-center rounded-lg border border-border/40 bg-card px-3 py-2 text-center text-xs font-medium cursor-pointer transition-all hover:bg-secondary/20 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/[0.04] peer-data-[state=checked]:text-primary"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Content Type Filter */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-muted-foreground tracking-wider uppercase">Content</h4>
              <RadioGroup 
                value={filters.content} 
                onValueChange={(val) => handleUpdate("content", val as FilterState["content"])}
                className="grid grid-cols-3 gap-2"
              >
                {[
                  { value: "all", label: "All" },
                  { value: "media", label: "Media" },
                  { value: "text", label: "Text Only" },
                ].map((option) => (
                  <div key={option.value}>
                    <RadioGroupItem 
                      value={option.value} 
                      id={`content-${option.value}`} 
                      className="peer sr-only"
                    />
                    <Label 
                      htmlFor={`content-${option.value}`}
                      className="flex items-center justify-center rounded-lg border border-border/40 bg-card px-3 py-2 text-center text-xs font-medium cursor-pointer transition-all hover:bg-secondary/20 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/[0.04] peer-data-[state=checked]:text-primary"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Date Filter */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-muted-foreground tracking-wider uppercase">Capture Date</h4>
              <RadioGroup 
                value={filters.date} 
                onValueChange={(val) => handleUpdate("date", val as FilterState["date"])}
                className="grid grid-cols-2 gap-2"
              >
                {[
                  { value: "all", label: "All Time" },
                  { value: "today", label: "Captured Today" },
                  { value: "week", label: "This Week" },
                  { value: "month", label: "This Month" },
                ].map((option) => (
                  <div key={option.value}>
                    <RadioGroupItem 
                      value={option.value} 
                      id={`date-${option.value}`} 
                      className="peer sr-only"
                    />
                    <Label 
                      htmlFor={`date-${option.value}`}
                      className="flex items-center justify-center rounded-lg border border-border/40 bg-card px-3 py-2 text-center text-xs font-medium cursor-pointer transition-all hover:bg-secondary/20 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/[0.04] peer-data-[state=checked]:text-primary"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Collections Filter Dropdown */}
            <div className="space-y-2">
              <Label className="text-xs font-bold text-muted-foreground tracking-wider uppercase">Collection</Label>
              <Select 
                value={filters.collectionId} 
                onValueChange={(val) => handleUpdate("collectionId", val)}
              >
                <SelectTrigger className="w-full h-10 border-border/50 text-xs">
                  <SelectValue placeholder="Filter by Collection" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">All Collections</SelectItem>
                  {collections.map((col) => (
                    <SelectItem key={col.id} value={col.publicId ?? col.id} className="text-xs">
                      {col.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Author Filter Dropdown */}
            <div className="space-y-2">
              <Label className="text-xs font-bold text-muted-foreground tracking-wider uppercase">Author</Label>
              <Select 
                value={filters.author} 
                onValueChange={(val) => handleUpdate("author", val)}
              >
                <SelectTrigger className="w-full h-10 border-border/50 text-xs">
                  <SelectValue placeholder="Filter by Creator" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">All Creators</SelectItem>
                  {authors.map((authorName) => (
                    <SelectItem key={authorName} value={authorName} className="text-xs">
                      {authorName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

          </div>
        </div>

        <DrawerFooter className="border-t border-border/40 pt-4 flex gap-2">
          <DrawerClose asChild>
            <Button className="w-full bg-primary text-primary-foreground font-semibold py-2.5 rounded-lg cursor-pointer">
              Apply Filters
            </Button>
          </DrawerClose>
        </DrawerFooter>

      </DrawerContent>
    </Drawer>
  );
}
