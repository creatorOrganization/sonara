"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ProjectItem } from "@/lib/mock-dashboard-data";
import { cn } from "@/lib/utils";

export interface ProjectCardProps {
  project: ProjectItem;
  onAction?: (project: ProjectItem) => void;
}

export function ProjectCard({ project, onAction }: ProjectCardProps) {
  const isReady = project.tag === "READY";

  // Compute colors for the badge based on status
  const badgeClasses = cn(
    "text-[9px] font-bold px-2 py-0.5 rounded tracking-wider uppercase border-0 bg-primary text-white hover:bg-primary/90"
  );

  // Compute color for the progress bar based on status
  const progressIndicatorClass = cn(
    isReady ? "bg-success" : "bg-primary"
  );

  return (
    <Card
      onClick={() => onAction?.(project)}
      className="group flex flex-col justify-between overflow-hidden border-border/40 bg-card p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-border/80 hover:shadow-md cursor-pointer select-none"
    >
      <CardContent className="p-0 flex flex-col h-full gap-5">
        <div className="flex flex-1 flex-col items-center justify-center">
          {/* Top Tag & Info */}
          <div className="w-full space-y-4">
            <div className="flex items-center justify-between">
              <Badge className={badgeClasses}>
                {project.tag}
              </Badge>
            </div>

            <div className="space-y-1">
              <h4 className="font-semibold text-base text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                {project.title}
              </h4>
              <p className="text-xs text-muted-foreground font-medium">
                {project.sourcesCount} Sources &bull; {project.durationEst}
              </p>
            </div>
          </div>

          {/* Progress block */}
          <div className="w-full space-y-2 mt-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-muted-foreground">{project.stageName}</span>
              <span className="text-foreground">{project.progress}%</span>
            </div>
            <Progress
              value={project.progress}
              className="h-1 bg-secondary/50"
              indicatorClassName={progressIndicatorClass}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border/10 pt-4 mt-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            {project.relativeTime}
          </span>
          <span className="text-[11px] font-bold text-primary group-hover:text-primary/80 transition-colors">
            {isReady ? "Review" : "Continue"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
