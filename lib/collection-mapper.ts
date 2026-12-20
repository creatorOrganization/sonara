import type { Collection } from "@/types/collections";
import type { CollectionItem } from "@/lib/mock-dashboard-data";

/**
 * Maps a backend `Collection` onto the rich `CollectionItem` shape the
 * dashboard UI renders. Cover and status now come from the persisted API
 * values; tags and authors remain client-side placeholders.
 */
export function mapApiCollectionToItem(collection: Collection): CollectionItem {
  const updatedAt = new Date(collection.updatedAt);

  return {
    id: collection.id,
    publicId: collection.publicId,
    name: collection.name,
    description: collection.description ?? "",
    coverType: collection.coverType,
    coverValue: collection.coverValue,
    sourcesCount: collection.sourceCount,
    updatedAt: formatRelativeTime(updatedAt),
    updatedAtTime: collection.updatedAt,
    createdAt: collection.createdAt,
    status: collection.status,
    tags: [],
    authors: [],
  };
}

function formatRelativeTime(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString();
}
