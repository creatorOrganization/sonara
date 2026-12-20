import type { PaginationMeta } from "@/types/common";
import type { Source } from "@/types/sources";

/** Collection lifecycle states, mirroring the server `CollectionStatus` enum. */
export type CollectionStatus = "planning" | "ready" | "generating" | "published" | "archived";

/** Cover rendering style, mirroring the server `CollectionCoverType` enum. */
export type CollectionCoverType = "pattern" | "avatars" | "artwork" | "media";

/** A collection as returned by `GET /api/collections`. */
export interface Collection {
  id: string;
  publicId: string;
  userId: string;
  name: string;
  description: string | null;
  status: CollectionStatus;
  coverType: CollectionCoverType;
  coverValue: string;
  sourceCount: number;
  createdAt: string;
  updatedAt: string;
}

export type CollectionSort = "updated" | "created" | "alpha" | "size";
export type CollectionSize = "large" | "small";

export interface CollectionListParams {
  search?: string;
  status?: CollectionStatus;
  page?: number;
  limit?: number;
  sort?: CollectionSort;
  size?: CollectionSize;
}

export interface CollectionListResult {
  items: Collection[];
  pagination: PaginationMeta;
}

export interface CollectionCreatePayload {
  name: string;
  description?: string;
  status?: CollectionStatus;
  coverType?: CollectionCoverType;
  coverValue?: string;
}

export interface CollectionUpdatePayload {
  name?: string;
  description?: string | null;
  status?: CollectionStatus;
  coverType?: CollectionCoverType;
  coverValue?: string;
}

/** `GET /api/collections/:id` — the collection plus its sources (cursor-paginated). */
export interface CollectionDetailResult {
  collection: Collection;
  items: Source[];
  pagination: {
    cursor: string | null;
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
  };
}

export interface CollectionDetailParams {
  cursor?: string;
  limit?: number;
}

/** `GET /api/collections/:id/activity` — audit-trail events for a collection. */
export interface CollectionActivityEvent {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface CollectionActivityResult {
  collectionId: string;
  items: CollectionActivityEvent[];
}

export interface CollectionActivityParams {
  limit?: number;
}
