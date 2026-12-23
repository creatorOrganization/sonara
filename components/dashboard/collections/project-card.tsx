"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { CollectionStatus } from "@/components/dashboard/collections/collection-status";
import { formatRelativeTime } from "@/lib/collection-detail-utils";
import type { CollectionProjectItem, CollectionItem } from "@/lib/mock-dashboard-data";
import { cn } from "@/lib/utils";

// Map ProjectItem["tag"] to CollectionItem["status"]
function tagToStatus(tag: CollectionProjectItem["tag"]): CollectionItem["status"] {
  switch (tag) {
    case "READY":
      return "ready";
    case "IN REVIEW":
      return "generating";
    case "PLANNING":
      return "planning";
    default:
      return "planning";
  }
}

export interface ProjectCardProps {
  project: CollectionProjectItem;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const router = useRouter();

  const handleNavigate = () => {
    router.push(`/dashboard/projects/${project.publicId ?? project.id}`);
  };

  return (
    <Card
      onClick={handleNavigate}
      className="group flex flex-col border-border/15 bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-border/30 hover:shadow-sm shadow-none cursor-pointer select-none"
    >
      <CardContent className="flex flex-col gap-4 p-5">
        {/* Header: title + status badge */}
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-sm text-foreground leading-snug line-clamp-2 flex-1 group-hover:text-primary transition-colors">
              {project.title}
            </h3>
            <CollectionStatus status={tagToStatus(project.tag)} className="shrink-0 mt-0.5" />
          </div>
        </div>

        {/* Output type label */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {project.outputType}
          </span>
        </div>

        {/* Footer: last edited + open indicator */}
        <div className="flex items-center justify-between border-t border-border/10 pt-3 mt-auto">
          <span className="text-[11px] text-muted-foreground">
            Edited {formatRelativeTime(project.lastEditedAt)}
          </span>
          <span className="text-[11px] font-semibold text-primary group-hover:text-primary/80 transition-colors">
            Open
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
