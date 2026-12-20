import { apiClient } from "@/services/api-client";
import type {
  BulkCollectionLinkPayload,
  BulkTagLinkPayload,
  Source,
  SourceCollectionIdsPayload,
  SourceDetail,
  SourceIdsPayload,
  SourceListParams,
  SourceListResult,
  SourceTagIdsPayload,
} from "@/types/sources";

/**
 * The backend wraps all responses in { success, message, data }.
 * This helper unwraps that envelope so service functions work with the actual
 * payload directly (mirrors `services/collections.ts`).
 */
interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

function unwrap<T>(raw: unknown): T {
  if (
    raw !== null &&
    typeof raw === "object" &&
    "data" in (raw as object) &&
    "success" in (raw as object)
  ) {
    return (raw as ApiEnvelope<T>).data;
  }
  return raw as T;
}

export async function getSources(params: SourceListParams = {}): Promise<SourceListResult> {
  const response = await apiClient.get<unknown>("/sources", {
    params: {
      q: params.search,
      favorite: params.favorite,
      archived: params.archived,
      author: params.author,
      tagId: params.tagId,
      collectionId: params.collectionId,
      page: params.page,
      cursor: params.cursor,
      limit: params.limit,
    },
  });
  return unwrap<SourceListResult>(response.data);
}

export async function getSource(id: string): Promise<SourceDetail> {
  const response = await apiClient.get<unknown>(`/sources/${id}`);
  return unwrap<{ source: SourceDetail }>(response.data).source;
}

export async function favoriteSource(id: string): Promise<Source> {
  const response = await apiClient.post<unknown>(`/sources/${id}/favorite`);
  return unwrap<{ source: Source }>(response.data).source;
}

export async function unfavoriteSource(id: string): Promise<Source> {
  const response = await apiClient.delete<unknown>(`/sources/${id}/favorite`);
  return unwrap<{ source: Source }>(response.data).source;
}

export async function archiveSource(id: string): Promise<Source> {
  const response = await apiClient.post<unknown>(`/sources/${id}/archive`);
  return unwrap<{ source: Source }>(response.data).source;
}

export async function restoreSource(id: string): Promise<Source> {
  const response = await apiClient.delete<unknown>(`/sources/${id}/archive`);
  return unwrap<{ source: Source }>(response.data).source;
}

export async function deleteSource(id: string): Promise<void> {
  await apiClient.delete(`/sources/${id}`);
}

export async function assignTags(sourceId: string, payload: SourceTagIdsPayload): Promise<unknown> {
  const response = await apiClient.post<unknown>(`/sources/${sourceId}/tags`, payload);
  return unwrap<unknown>(response.data);
}

export async function removeTags(sourceId: string, payload: SourceTagIdsPayload): Promise<unknown> {
  const response = await apiClient.delete<unknown>(`/sources/${sourceId}/tags`, {
    body: JSON.stringify(payload),
  });
  return unwrap<unknown>(response.data);
}

export async function removeTag(sourceId: string, tagId: string): Promise<unknown> {
  const response = await apiClient.delete<unknown>(`/sources/${sourceId}/tags/${tagId}`);
  return unwrap<unknown>(response.data);
}

export async function addCollections(
  sourceId: string,
  payload: SourceCollectionIdsPayload,
): Promise<unknown> {
  const response = await apiClient.post<unknown>(`/sources/${sourceId}/collections`, payload);
  return unwrap<unknown>(response.data);
}

export async function removeCollections(
  sourceId: string,
  payload: SourceCollectionIdsPayload,
): Promise<unknown> {
  const response = await apiClient.delete<unknown>(`/sources/${sourceId}/collections`, {
    body: JSON.stringify(payload),
  });
  return unwrap<unknown>(response.data);
}

export async function removeCollection(sourceId: string, collectionId: string): Promise<unknown> {
  const response = await apiClient.delete<unknown>(`/sources/${sourceId}/collections/${collectionId}`);
  return unwrap<unknown>(response.data);
}

// ─── Bulk operations ─────────────────────────────────────────────────────

export async function bulkArchive(ids: SourceIdsPayload): Promise<unknown> {
  const response = await apiClient.post<unknown>("/sources/bulk/archive", ids);
  return unwrap<unknown>(response.data);
}

export async function bulkRestore(ids: SourceIdsPayload): Promise<unknown> {
  const response = await apiClient.post<unknown>("/sources/bulk/restore", ids);
  return unwrap<unknown>(response.data);
}

export async function bulkFavorite(ids: SourceIdsPayload): Promise<unknown> {
  const response = await apiClient.post<unknown>("/sources/bulk/favorite", ids);
  return unwrap<unknown>(response.data);
}

export async function bulkUnfavorite(ids: SourceIdsPayload): Promise<unknown> {
  const response = await apiClient.post<unknown>("/sources/bulk/unfavorite", ids);
  return unwrap<unknown>(response.data);
}

export async function bulkDelete(ids: SourceIdsPayload): Promise<unknown> {
  const response = await apiClient.post<unknown>("/sources/bulk/delete", ids);
  return unwrap<unknown>(response.data);
}

export async function bulkAddCollections(payload: BulkCollectionLinkPayload): Promise<unknown> {
  const response = await apiClient.post<unknown>("/sources/bulk/collections", payload);
  return unwrap<unknown>(response.data);
}

export async function bulkRemoveCollections(payload: BulkCollectionLinkPayload): Promise<unknown> {
  const response = await apiClient.delete<unknown>("/sources/bulk/collections", {
    body: JSON.stringify(payload),
  });
  return unwrap<unknown>(response.data);
}

export async function bulkAssignTags(payload: BulkTagLinkPayload): Promise<unknown> {
  const response = await apiClient.post<unknown>("/sources/bulk/tags", payload);
  return unwrap<unknown>(response.data);
}

export async function bulkRemoveTags(payload: BulkTagLinkPayload): Promise<unknown> {
  const response = await apiClient.delete<unknown>("/sources/bulk/tags", {
    body: JSON.stringify(payload),
  });
  return unwrap<unknown>(response.data);
}
