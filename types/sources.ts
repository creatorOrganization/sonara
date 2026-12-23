export interface SourceTagRef {
  id: string;
  name: string;
}

/**
 * A saved source as returned by `GET /api/sources`. List responses carry the
 * user's tags and collection memberships so filters/pills render without extra
 * round-trips.
 */
export interface Source {
  id: string;
  publicId: string;
  userId: string;
  platform: string;
  externalId: string | null;
  text: string;
  authorHandle: string | null;
  authorName: string | null;
  authorAvatarUrl: string | null;
  sourceUrl: string | null;
  mediaUrls: string[];
  metricsLikes: number;
  metricsReposts: number;
  metricsReplies: number;
  isThread: boolean;
  isFavorite: boolean;
  isArchived: boolean;
  deletedAt: string | null;
  rawMetadata: Record<string, unknown> | null;
  createdAt: string;
  savedAt: string;
  tags: SourceTagRef[];
  collectionIds: string[];
}

/** `GET /api/sources/:id` nests tag names and collection refs. */
export interface SourceDetail extends Omit<Source, "tags" | "collectionIds"> {
  tags: string[];
  collections: { id: string; name: string }[];
}

export interface SourceListParams {
  search?: string;
  favorite?: boolean;
  archived?: boolean;
  author?: string;
  tagId?: string;
  collectionId?: string;
  page?: number;
  cursor?: string;
  limit?: number;
}

export interface SourceListResult {
  items: Source[];
  pagination: {
    page?: number;
    limit: number;
    total?: number;
    totalPages?: number;
    cursor?: string | null;
    hasMore?: boolean;
    nextCursor?: string | null;
  };
}

export interface SourceIdsPayload {
  sourceIds: string[];
}

export interface SourceTagIdsPayload {
  tagIds: string[];
}

export interface SourceCollectionIdsPayload {
  collectionIds: string[];
}

export interface BulkTagLinkPayload extends SourceIdsPayload {
  tagIds: string[];
}

export interface BulkCollectionLinkPayload extends SourceIdsPayload {
  collectionIds: string[];
}
