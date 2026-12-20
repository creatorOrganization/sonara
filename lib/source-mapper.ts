import type { Source } from "@/types/sources";
import type { SourceItem } from "@/lib/mock-dashboard-data";

/**
 * Maps a backend `Source` onto the dashboard `SourceItem` shape. A source can live
 * in several collections; the UI models a single primary collection, so the
 * first membership wins. Tags map to their names for pill rendering.
 */
export function mapApiSourceToItem(
  source: Source,
  collectionNameFor: (id: string) => string | undefined = () => undefined,
): SourceItem {
  const primaryCollectionId = (source.collectionIds ?? [])[0] ?? null;
  const primaryCollectionName = primaryCollectionId
    ? collectionNameFor(primaryCollectionId)
    : undefined;

  return {
    id: source.id,
    name: source.authorName ?? source.authorHandle ?? "Unknown",
    handle: normalizeHandle(source.authorHandle ?? ""),
    avatarUrl: source.authorAvatarUrl ?? undefined,
    platform: source.platform,
    sourceUrl: source.sourceUrl,
    content: source.text,
    collection: primaryCollectionName ?? "Unorganized",
    collectionId: primaryCollectionId,
    timeAgo: formatRelativeTime(new Date(source.savedAt)),
    capturedAt: source.savedAt,
    tags: (source.tags ?? []).map((tag) => tag.name),
    isFavorite: source.isFavorite,
    isArchived: source.isArchived,
    likesCount: source.metricsLikes,
    repostsCount: source.metricsReposts,
    mediaType: inferMediaType(source),
    mediaUrls: source.mediaUrls,
  };
}

/**
 * Maps a dashboard `SourceItem` back onto the backend `Source` shape. Used by the
 * Source Library to open the same `SourceInsightDialog` the project page uses.
 * Fields the item doesn't carry (source URL, replies, raw timestamps, etc.)
 * fall back to safe defaults; the dialog renders gracefully without them.
 */
export function mapItemToSource(item: SourceItem): Source {
  return {
    id: item.id,
    publicId: item.id,
    userId: "",
    platform: item.platform ?? "twitter",
    externalId: item.id,
    text: item.content,
    authorHandle: item.handle,
    authorName: item.name,
    authorAvatarUrl: item.avatarUrl ?? null,
    sourceUrl: item.sourceUrl ?? "",
    mediaUrls: item.mediaUrls ?? [],
    metricsLikes: item.likesCount,
    metricsReposts: item.repostsCount,
    metricsReplies: 0,
    isThread:
      item.mediaType === "thread" ||
      item.tags.includes("thread") ||
      item.content.includes("🧵") ||
      item.content.includes("1/"),
    isFavorite: item.isFavorite,
    isArchived: item.isArchived,
    deletedAt: null,
    rawMetadata: null,
    createdAt: item.capturedAt,
    savedAt: item.capturedAt,
    tags: item.tags.map((name) => ({ id: name, name })),
    collectionIds: item.collectionId ? [item.collectionId] : [],
  };
}

/**
 * The API stores handles with a leading `@` (the extension and validation
 * require it), but the dashboard `SourceItem` convention omits it — components
 * render `@{handle}`. Strip any leading `@` at the boundary.
 */
function normalizeHandle(handle: string): string {
  return (handle ?? "").replace(/^@+/, "");
}

function inferMediaType(source: Source): SourceItem["mediaType"] {
  if (source.isThread) return "thread";
  if (source.mediaUrls.some((url) => /\.(mp4|mov|webm)(\?|$)/i.test(url))) return "video";
  if (source.mediaUrls.length > 0) return "image";
  return "text";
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
