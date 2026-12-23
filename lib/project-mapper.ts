import type { Project, ProjectStatus, ProjectType } from "@/types/projects";
import type { CollectionProjectItem } from "@/lib/mock-dashboard-data";

/**
 * Maps a backend `Project` onto the rich `CollectionProjectItem` shape the
 * collection detail page renders. Status maps to the UI tag; type maps to the
 * output-type label; outputCount stands in for the source count.
 */
export function mapApiProjectToItem(project: Project): CollectionProjectItem {
  return {
    id: project.id,
    publicId: project.publicId,
    tag: statusToTag(project.status),
    title: project.name,
    sourcesCount: project.outputCount,
    durationEst: "",
    stageName: project.status,
    progress: statusToProgress(project.status),
    relativeTime: "",
    collectionId: project.collectionId,
    outputType: typeToLabel(project.type),
    lastEditedAt: project.updatedAt,
  };
}

function statusToTag(status: ProjectStatus): CollectionProjectItem["tag"] {
  switch (status) {
    case "completed":
      return "READY";
    case "in_review":
      return "IN REVIEW";
    default:
      return "PLANNING";
  }
}

function statusToProgress(status: ProjectStatus): number {
  switch (status) {
    case "completed":
      return 100;
    case "in_review":
      return 80;
    default:
      return 15;
  }
}

function typeToLabel(type: ProjectType): CollectionProjectItem["outputType"] {
  switch (type) {
    case "podcast":
      return "Podcast";
    case "article":
      return "Article";
    case "newsletter":
      return "Newsletter";
    case "twitter_thread":
      return "Thread";
    case "research_brief":
      return "Research Brief";
    default:
      return "Podcast";
  }
}
