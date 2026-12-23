/**
 * Podcast source-reference resolution.
 *
 * The canonical v2 script only stores source ids on dialogue lines; the studio
 * renders references the way a listener expects them — by the author who said
 * it plus a short excerpt of the source — never by an opaque id. Resolution
 * matches the collection's sources by either their internal or public id (the
 * backend tags prepared sources with `source.id`).
 */
import type { Source } from "@/types/sources";

export interface PodcastSourceRef {
  /** The raw id as it appears on the dialogue line (used as a stable key). */
  id: string;
  handle: string;
  name: string;
  excerpt: string;
  url: string | null;
}

const DEFAULT_EXCERPT_LENGTH = 120;

/** Collapse whitespace and clip a source body to a readable excerpt. */
export function excerptText(text: string, maxLength = DEFAULT_EXCERPT_LENGTH): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trimEnd()}…`;
}

/** Resolve source ids against the collection's sources, deduping by source. */
export function resolvePodcastSources(
  sourceIds: string[] | undefined,
  sources: Source[],
): PodcastSourceRef[] {
  if (!sourceIds || sourceIds.length === 0) return [];

  const byId = new Map<string, Source>();
  for (const source of sources) {
    byId.set(source.id, source);
    byId.set(source.publicId, source);
  }

  const refs: PodcastSourceRef[] = [];
  const seen = new Set<string>();
  for (const id of sourceIds) {
    const source = byId.get(id);
    if (!source || seen.has(source.id)) continue;
    seen.add(source.id);
    refs.push({
      id,
      handle: source.authorHandle ?? "",
      name: source.authorName ?? "",
      excerpt: excerptText(source.text),
      url: source.sourceUrl || null,
    });
  }
  return refs;
}

/** Collect every unique source id referenced anywhere in the script. */
export function collectScriptSourceIds(script: {
  blocks: Array<{ dialogue: Array<{ sourceIds?: string[] }> }>;
  transitions: Array<{ dialogue: Array<{ sourceIds?: string[] }> }>;
}): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  const collect = (sourceIds?: string[]) => {
    for (const id of sourceIds ?? []) {
      if (seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }
  };
  for (const block of script.blocks) {
    for (const line of block.dialogue) collect(line.sourceIds);
  }
  for (const transition of script.transitions) {
    for (const line of transition.dialogue) collect(line.sourceIds);
  }
  return ids;
}
