/**
 * Canonical ArticleDraft ↔ editor-HTML conversion (Phase 5).
 *
 * The stored representation is ALWAYS the canonical ArticleDraft (no second
 * representation / no Markdown / no AI pass). Tiptap edits an HTML projection
 * of that draft; on save the projection is converted back to the canonical
 * block model deterministically:
 *   - `<h1>` -> draft.title, `<p class="summary">` -> draft.summary
 *   - `<h2>` -> a section (id derived from heading), `<h3>` -> heading block
 *   - `<p>` -> paragraph, `<blockquote>` -> quote, `<ul>/<ol>` -> list
 *   - `<pre><code>` -> code, `<hr>` -> divider, `<p class="callout">` -> callout
 *   - `span[data-type="source-reference"]` attaches its source ids to the
 *     PRECEDING block's `sourceIds` (provenance preserved).
 *
 * These functions are pure (DOMParser/global `document` only) so they are unit
 * testable under jsdom.
 */

import type { ArticleBlock, ArticleBlockKind, ArticleDraft, ArticleSection } from "@/types/articles";
import { ARTICLE_DRAFT_VERSION, ARTICLE_GENERATION_PROMPT_VERSION } from "@/types/articles";
import { escapeHtml, linkifyText, headingLevel } from "./format";

const SOURCE_REF_TAG = 'span[data-type="source-reference"]';

function hasDom(): boolean {
  return typeof document !== "undefined";
}

function parseHtml(html: string): HTMLDivElement {
  const container = document.createElement("div");
  container.innerHTML = html;
  return container;
}

/** Split a heading string into a stable-ish section id. */
export function headingToId(heading: string, index: number): string {
  const slug = heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug || `section-${index + 1}`;
}

export function countWords(text: string): number {
  const trimmed = (text ?? "").trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function countBlockWords(block: ArticleBlock): number {
  const textWords = block.text ? countWords(block.text) : 0;
  const itemWords = (block.items ?? []).reduce((sum, item) => sum + countWords(item), 0);
  return textWords + itemWords;
}

function computeWordCount(draft: Pick<ArticleDraft, "title" | "subtitle" | "summary" | "sections">): number {
  let total = countWords(draft.title);
  if (draft.subtitle) total += countWords(draft.subtitle);
  total += countWords(draft.summary);
  for (const section of draft.sections) {
    total += countWords(section.heading);
    for (const block of section.blocks) total += countBlockWords(block);
  }
  return total;
}

function sourceRefHtml(block: ArticleBlock): string {
  const ids = block.sourceIds?.length ? block.sourceIds : block.sourceId ? [block.sourceId] : [];
  if (ids.length === 0) return "";
  return `<span data-type="source-reference" data-source-ids="${ids.join(",")}" data-count="${ids.length}"></span>`;
}

/** Emit a block's stored rich HTML when authored, else rebuild plain text. */
function blockProjection(block: ArticleBlock): string {
  return block.html && block.html.trim() ? block.html : blockToHtml(block);
}

function blockToHtml(block: ArticleBlock): string {
  switch (block.kind) {
    case "paragraph":
      return `<p>${linkifyText(escapeHtml(block.text ?? ""))}</p>`;
    case "heading": {
      const level = headingLevel(block.level);
      return `<h${level}>${escapeHtml(block.text ?? "")}</h${level}>`;
    }
    case "quote":
      return `<blockquote>${linkifyText(escapeHtml(block.text ?? ""))}${sourceRefHtml(block)}</blockquote>`;
    case "list": {
      const items = (block.items ?? []).map((item) => `<li>${linkifyText(escapeHtml(item))}</li>`).join("");
      return `<ul>${items}</ul>`;
    }
    case "code": {
      const language = block.language ? ` class="language-${escapeHtml(block.language)}"` : "";
      return `<pre><code${language}>${escapeHtml(block.text ?? "")}</code></pre>`;
    }
    case "divider":
      return "<hr>";
    case "callout":
      return `<p class="callout">${linkifyText(escapeHtml(block.text ?? ""))}</p>`;
    default:
      return "";
  }
}

/**
 * Convert the canonical draft to an HTML projection for the Tiptap editor.
 * Inline source-reference spans carry provenance (source ids + count).
 */
export function draftToHtml(draft: ArticleDraft): string {
  const parts: string[] = [];
  parts.push(draft.titleHtml && draft.titleHtml.trim() ? draft.titleHtml : `<h1>${escapeHtml(draft.title)}</h1>`);
  if (hasDistinctSubtitle(draft)) parts.push(`<p><em>${escapeHtml(draft.subtitle)}</em></p>`);
  parts.push(
    draft.summaryHtml && draft.summaryHtml.trim()
      ? draft.summaryHtml
      : `<p class="summary">${linkifyText(escapeHtml(draft.summary))}</p>`
  );

  for (const section of draft.sections) {
    parts.push(
      section.headingHtml && section.headingHtml.trim()
        ? section.headingHtml
        : `<h2>${escapeHtml(section.heading)}</h2>`
    );
    for (const block of section.blocks) parts.push(blockProjection(block));
  }

  return parts.join("\n");
}

/**
 * Models frequently answer the optional `subtitle` with the same sentence as
 * the `summary` standing first. Rendering both stacks the identical lines under
 * the title, so treat an exact (case-insensitive) match as a subtitle
 * duplicate and skip it.
 */
export function hasDistinctSubtitle(
  draft: Pick<ArticleDraft, "subtitle" | "summary">
): draft is Pick<ArticleDraft, "subtitle" | "summary"> & { subtitle: string } {
  if (!draft.subtitle) return false;
  if (!draft.summary) return true;
  return draft.subtitle.trim().toLowerCase() !== draft.summary.trim().toLowerCase();
}

interface ParsedNode {
  kind: ArticleBlockKind;
  text?: string;
  items?: string[];
  level?: number;
  language?: string;
  sourceIds: string[];
  html?: string;
}

function elementToNode(el: Element): ParsedNode | null {
  const tag = el.tagName.toLowerCase();
  const html = el.outerHTML;
  const sourceIds: string[] = [];
  const sourceRef = el.querySelector(SOURCE_REF_TAG);
  if (sourceRef) {
    const ids = sourceRef.getAttribute("data-source-ids");
    if (ids) {
      for (const id of ids.split(",").map((s) => s.trim()).filter(Boolean)) {
        sourceIds.push(id);
      }
    }
  }

  switch (tag) {
    case "p": {
      if (el.classList.contains("summary")) {
        return null; // summary handled at document level
      }
      if (el.classList.contains("callout")) {
        return { kind: "callout", text: el.textContent ?? "", sourceIds, html };
      }
      return { kind: "paragraph", text: el.textContent ?? "", sourceIds, html };
    }
    case "blockquote":
      return { kind: "quote", text: el.textContent ?? "", sourceIds, html };
    case "h2":
      return null; // h2 opens a section, not a block
    case "h3":
    case "h4":
    case "h5":
    case "h6": {
      const sourceRefLocal = el.querySelector(SOURCE_REF_TAG);
      const ids = sourceRefLocal
        ? (sourceRefLocal.getAttribute("data-source-ids") ?? "").split(",").filter(Boolean)
        : [];
      return { kind: "heading", text: el.textContent ?? "", level: Number(tag.slice(1)), sourceIds: ids, html };
    }
    case "ul":
    case "ol": {
      const items: string[] = [];
      el.querySelectorAll("li").forEach((li) => items.push(li.textContent ?? ""));
      return { kind: "list", items, sourceIds, html };
    }
    case "pre": {
      const code = el.querySelector("code");
      const language = code?.className.match(/language-([\w-]+)/)?.[1];
      return { kind: "code", text: code?.textContent ?? el.textContent ?? "", language, sourceIds, html };
    }
    case "hr":
      return { kind: "divider", text: "", sourceIds, html };
    default:
      return null;
  }
}

/**
 * Convert editor HTML back to a canonical ArticleDraft.
 *
 * `previous` supplies the version/promptVersion and subtitle (which have no
 * HTML projection) so edits never corrupt those fields.
 */
export function htmlToDraft(html: string, previous?: Pick<ArticleDraft, "version" | "promptVersion" | "subtitle">): ArticleDraft {
  let root: Element | null = null;
  if (hasDom()) {
    root = parseHtml(html);
  } else {
    root = null;
  }

  let title = "";
  let titleHtml: string | undefined;
  let summary = "";
  let summaryHtml: string | undefined;
  const sections: ArticleSection[] = [];

  const walk = (container: Element) => {
    let currentSection: ArticleSection | null = null;
    let sectionIndex = 0;
    let lastBlock: ArticleBlock | null = null;

    const appendBlock = (block: ArticleBlock) => {
      if (!currentSection) return;
      currentSection.blocks.push(block);
      lastBlock = block;
    };

    for (const child of Array.from(container.children)) {
      const tag = child.tagName.toLowerCase();

      if (tag === "h1") {
        title = child.textContent ?? "";
        titleHtml = child.outerHTML;
        continue;
      }

      if (tag === "h2") {
        const heading = child.textContent ?? "";
        currentSection = {
          id: headingToId(heading, sectionIndex),
          heading: heading.trim(),
          blocks: [],
          headingHtml: child.outerHTML,
        };
        sections.push(currentSection);
        sectionIndex += 1;
        lastBlock = null;
        continue;
      }

      const node = elementToNode(child);
      if (!node) continue;

      if (node.kind === "heading") {
        // A heading without a section yet opens one.
        if (!currentSection) {
          const heading = (node.text ?? "").trim();
          currentSection = {
            id: headingToId(heading, sectionIndex),
            heading,
            blocks: [],
            headingHtml: node.html,
          };
          sections.push(currentSection);
          sectionIndex += 1;
          lastBlock = null;
        }
      }

      if (node.kind === "paragraph" && summary === "" && title !== "" && currentSection === null) {
        // First paragraph after the title before any h2 is the standfirst.
        summary = (node.text ?? "").trim();
        summaryHtml = node.html;
        continue;
      }

      const block: ArticleBlock = {
        kind: node.kind,
        text: node.text !== "" ? node.text : undefined,
        items: node.items,
        level: node.level,
        language: node.language,
        sourceIds: node.sourceIds.length > 0 ? node.sourceIds : undefined,
        html: node.html,
      };

      if (node.sourceIds.length > 0 && block.kind !== "quote") {
        block.sourceIds = node.sourceIds;
      }

      if (!currentSection) {
        // Orphan content before the first h2 → implicit intro section.
        currentSection = {
          id: headingToId("Introduction", sectionIndex),
          heading: "Introduction",
          blocks: [],
        };
        sections.push(currentSection);
        sectionIndex += 1;
        lastBlock = null;
      }

      appendBlock(block);
      void lastBlock;
    }
  };

  if (root) walk(root);

  if (sections.length === 0) {
    sections.push({
      id: headingToId("Introduction", 0),
      heading: "Introduction",
      blocks: [],
    });
  }

  if (title === "") title = previous?.subtitle ?? "Untitled";

  const draft: ArticleDraft = {
    version: previous?.version ?? ARTICLE_DRAFT_VERSION,
    promptVersion: previous?.promptVersion ?? ARTICLE_GENERATION_PROMPT_VERSION,
    title: title.trim() || "Untitled",
    subtitle: previous?.subtitle,
    summary: summary.trim() || "",
    sections,
    wordCount: 0,
    titleHtml,
    summaryHtml,
  };

  draft.wordCount = computeWordCount(draft);
  return draft;
}

/** A blank canonical draft for manual authoring. */
export function emptyDraft(title = "Untitled"): ArticleDraft {
  return {
    version: ARTICLE_DRAFT_VERSION,
    promptVersion: ARTICLE_GENERATION_PROMPT_VERSION,
    title,
    subtitle: undefined,
    summary: "",
    sections: [
      {
        id: headingToId("Introduction", 0),
        heading: "Introduction",
        blocks: [{ kind: "paragraph", text: "" }],
      },
    ],
    wordCount: 0,
  };
}
