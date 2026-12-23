"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal, RotateCcw, ChevronDown } from "lucide-react";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface CollectionFilterState {
  status: "all" | "planning" | "ready" | "generating" | "published" | "archived";
  size: "all" | "large" | "small";
  sortBy: "updated" | "created" | "alpha" | "size";
}

export const defaultCollectionFilters: CollectionFilterState = {
  status: "all",
  size: "all",
  sortBy: "updated",
};

interface CollectionFiltersProps {
  filters: CollectionFilterState;
  setFilters: React.Dispatch<React.SetStateAction<CollectionFilterState>>;
}

export function CollectionFilters({ filters, setFilters }: CollectionFiltersProps) {
  
  const handleUpdate = <K extends keyof CollectionFilterState>(key: K, value: CollectionFilterState[K]) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleReset = () => {
    setFilters(defaultCollectionFilters);
  };

  const isFiltered = 
    filters.status !== "all" ||
    filters.size !== "all" ||
    filters.sortBy !== "updated";

  const getSortLabel = (sortBy: typeof filters.sortBy) => {
    switch (sortBy) {
      case "created": return "Recently Created";
      case "alpha": return "Alphabetical";
      case "size": return "Largest First";
      default: return "Recently Updated";
    }
  };

  return (
    <div className="flex items-center gap-2.5">
      
      {/* Popover Filter panel */}
      <Popover>
        <PopoverTrigger asChild>
          <Button 
            variant="outline" 
            className="gap-2 text-xs font-semibold h-10 rounded-lg border-border/25 cursor-pointer hover:bg-accent/40 focus-visible:ring-1 focus-visible:ring-primary/45"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filter
            {isFiltered && (
              <span className="ml-1 h-2 w-2 rounded-full bg-primary" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-border/10 pb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Curation Filter</h4>
            {isFiltered && (
              <button 
                onClick={handleReset} 
                className="text-[10px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Reset
              </button>
            )}
          </div>

          {/* Status Selection */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase text-muted-foreground/80">Status</Label>
            <Select 
              value={filters.status} 
              onValueChange={(val) => handleUpdate("status", val as CollectionFilterState["status"])}
            >
              <SelectTrigger className="w-full h-8 text-xs border-border">
                <SelectValue placeholder="All States" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All Statuses</SelectItem>
                <SelectItem value="planning" className="text-xs">Planning</SelectItem>
                <SelectItem value="ready" className="text-xs">Ready</SelectItem>
                <SelectItem value="generating" className="text-xs">Generating</SelectItem>
                <SelectItem value="published" className="text-xs">Published</SelectItem>
                <SelectItem value="archived" className="text-xs">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Size Category */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase text-muted-foreground/80">Collection Size</Label>
            <Select 
              value={filters.size} 
              onValueChange={(val) => handleUpdate("size", val as CollectionFilterState["size"])}
            >
              <SelectTrigger className="w-full h-8 text-xs border-border">
                <SelectValue placeholder="All Sizes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All Sizes</SelectItem>
                <SelectItem value="large" className="text-xs">Large (10+ sources)</SelectItem>
                <SelectItem value="small" className="text-xs">Small (&lt; 10 sources)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </PopoverContent>
      </Popover>

      {/* Quick Sort DropdownMenu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            className="h-10 text-xs font-semibold px-3.5 border-border/25 bg-card hover:bg-accent/40 rounded-lg cursor-pointer flex items-center gap-1.5 focus-visible:ring-1 focus-visible:ring-primary/45"
          >
            <span className="text-muted-foreground/80">Sort:</span>
            <span className="text-foreground">{getSortLabel(filters.sortBy)}</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => handleUpdate("sortBy", "updated")} className="text-xs">
            Recently Updated
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleUpdate("sortBy", "created")} className="text-xs">
            Recently Created
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleUpdate("sortBy", "alpha")} className="text-xs">
            Alphabetical
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleUpdate("sortBy", "size")} className="text-xs">
            Largest First
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

    </div>
  );
}
