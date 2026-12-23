/**
 * Shared citation resolution — the read-mode preview and the export pipeline
 * both list the sources referenced by a draft, so resolving them lives here.
 */
import type { ArticleDraft } from "@/types/articles";
import type { Source } from "@/types/sources";

export interface Citation {
  id: string;
  title: string;
  source: string;
  url: string | null;
}

/** Resolve every source reference in the draft against the collection's sources. */
export function resolveCitations(draft: ArticleDraft, sources: Source[]): Citation[] {
  const ids = new Set<string>();
  for (const section of draft.sections) {
    for (const block of section.blocks) {
      for (const id of block.sourceIds ?? []) ids.add(id);
      if (block.sourceId) ids.add(block.sourceId);
    }
  }

  const byId = new Map<string, Source>();
  const byPublicId = new Map<string, Source>();
  for (const source of sources) {
    byId.set(source.id, source);
    byPublicId.set(source.publicId, source);
  }

  const citations: Citation[] = [];
  let ordinal = 1;
  for (const id of ids) {
    const source = byId.get(id) ?? byPublicId.get(id);
    if (!source) continue;
    citations.push({
      id: String(ordinal++),
      title: source.authorName ?? source.authorHandle ?? "Source",
      source: `@${source.authorHandle ?? ""} — ${source.text}`,
      url: source.sourceUrl || null,
    });
  }
  return citations;
}
