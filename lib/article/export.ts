/**
 * Article export pipeline (Word / PDF / EPUB / Markdown / HTML / plain text / JSON).
 *
 * Every exporter consumes the SAME canonical `ArticleDraft`, so exports always
 * reflect the live document (including rich inline marks authored in the editor,
 * which live in each block's `html` projection).
 *
 * The heavy libraries (docx, jspdf, html2canvas, turndown, epub-gen-memory) are
 * loaded lazily at export time so they never inflate the initial app bundle.
 */
import type { ArticleDraft } from "@/types/articles";
import type { INumberingOptions } from "docx";
import { draftToHtml, hasDistinctSubtitle } from "./convert";
import { escapeHtml } from "./format";
import type { Citation } from "./citations";

export type ExportFormat = "docx" | "pdf" | "epub" | "markdown" | "html" | "text" | "json";

export interface ExportContext {
  /** Resolved source citations (rendered as a "Sources" appendix). */
  citations?: Citation[];
  author?: string;
  projectName?: string;
}

export const EXPORT_EXTENSIONS: Record<ExportFormat, string> = {
  docx: "docx",
  pdf: "pdf",
  epub: "epub",
  markdown: "md",
  html: "html",
  text: "txt",
  json: "json",
};

/** Sanitize the article title into a safe filename stem. */
export function articleSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "article";
}

/** Turn inline source-reference spans into the same badge the preview shows. */
function renderSourceBadges(html: string): string {
  return html.replace(
    /<span[^>]*data-type="source-reference"[^>]*>.*?<\/span>/gi,
    (span) => {
      const countMatch = span.match(/data-count="(\d+)"/);
      const n = countMatch ? Number(countMatch[1] || 1) : 1;
      return `<span class="source-badge" data-type="source-reference">[ ${n} source${n === 1 ? "" : "s"} ]</span>`;
    }
  );
}

// ── Standalone HTML ───────────────────────────────────────────────────────

/**
 * Self-contained light-theme stylesheet for exported HTML/PDF. Uses concrete
 * colors (no CSS variables / color-mix) so exports render everywhere.
 */
const EXPORT_CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 48px 56px;
    color: #18181b;
    font-family: var(--font-dm-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif);
    font-size: 16px;
    line-height: 1.75;
    background: #ffffff;
    -webkit-font-smoothing: antialiased;
  }
  @media print {
    body { padding: 0; }
  }
  .export-meta {
    color: #71717a;
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 32px;
    padding-bottom: 16px;
    border-bottom: 1px solid #e4e4e7;
  }
  .export-meta .export-kicker {
    display: block;
    color: #2563eb;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    margin-bottom: 8px;
  }
  .article-body { max-width: 720px; }
  .article-body :where(h1, h2, h3, h4, h5, h6) { color: #18181b; font-weight: 700; line-height: 1.25; margin: 0; }
  .article-body h1 { font-size: 2rem; letter-spacing: -0.02em; margin-bottom: 0.75rem; }
  .article-body h2 { font-size: 1.6rem; letter-spacing: -0.015em; margin-top: 2.25rem; margin-bottom: 0.75rem; }
  .article-body h3 { font-size: 1.3rem; margin-top: 1.75rem; margin-bottom: 0.625rem; }
  .article-body h4 { font-size: 1.125rem; margin-top: 1.5rem; margin-bottom: 0.5rem; }
  .article-body h5 { font-size: 1rem; margin-top: 1.25rem; margin-bottom: 0.5rem; }
  .article-body h6 { font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 1.25rem; margin-bottom: 0.5rem; }
  .article-body p { margin: 0.875rem 0; }
  .article-body a { color: #2563eb; text-decoration: underline; text-underline-offset: 2px; }
  .article-body strong { color: #18181b; font-weight: 700; }
  .article-body ul, .article-body ol { margin: 0.875rem 0; padding-left: 1.5rem; }
  .article-body ul { list-style: disc; }
  .article-body ol { list-style: decimal; }
  .article-body li { margin: 0.3rem 0; }
  .article-body blockquote {
    border-left: 3px solid #93c5fd;
    background: #f9fafb;
    padding: 0.75rem 1rem;
    margin: 1rem 0;
    border-radius: 0.375rem;
    color: #52525b;
  }
  .article-body pre {
    background: #f4f4f5;
    border: 1px solid #e4e4e7;
    border-radius: 0.5rem;
    padding: 1rem;
    overflow-x: auto;
    font-size: 0.85rem;
    line-height: 1.6;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .article-body code {
    background: #f4f4f5;
    border-radius: 0.25rem;
    padding: 0.125rem 0.375rem;
    font-size: 0.85em;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  .article-body pre code { background: transparent; padding: 0; color: inherit; }
  .article-body hr { border: none; border-top: 1px solid #e4e4e7; margin: 2rem 0; }
  .article-body .summary { font-size: 1.1em; color: #71717a; font-style: italic; }
  .article-body .callout {
    border-left: 3px solid #93c5fd;
    background: #eff6ff;
    padding: 0.75rem 1rem;
    border-radius: 0.375rem;
  }
  .article-body .source-badge {
    display: inline-block;
    margin: 0 0.25rem;
    padding: 0.125rem 0.375rem;
    font-size: 0.625rem;
    font-weight: 700;
    color: #2563eb;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    border-radius: 0.25rem;
    white-space: nowrap;
    vertical-align: middle;
  }
  .article-body .code-block {
    background: #f4f4f5;
    border: 1px solid #e4e4e7;
    border-radius: 0.5rem;
    padding: 1rem;
    overflow-x: auto;
  }
  .export-sources { margin-top: 48px; padding-top: 24px; border-top: 1px solid #e4e4e7; }
  .export-sources h2 {
    color: #18181b;
    font-size: 0.875rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    margin: 0 0 16px;
  }
  .export-sources ol { margin: 0; padding-left: 1.5rem; }
  .export-sources li { margin: 0.75rem 0; color: #52525b; font-size: 0.875rem; }
  .export-sources li strong { color: #18181b; }
  .export-sources a { color: #2563eb; }
`;

/** Inner content (meta + article body + sources) shared by HTML/PDF/EPUB. */
function renderExportContent(draft: ArticleDraft, ctx?: ExportContext): string {
  const author = ctx?.author?.trim() || "Sonara Editor";
  const date = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const parts: string[] = [];
  parts.push(
    `<header class="export-meta"><span class="export-kicker">Featured Editorial</span>` +
      `By <strong>${escapeHtml(author)}</strong> &bull; ${escapeHtml(date)}</header>`
  );
  parts.push(`<div class="article-body">${renderSourceBadges(draftToHtml(draft))}</div>`);

  const citations = ctx?.citations ?? [];
  if (citations.length > 0) {
    const items = citations
      .map(
        (c) =>
          `<li><strong>${escapeHtml(c.title)}</strong> — ${escapeHtml(c.source)}` +
          (c.url ? ` (<a href="${escapeHtml(c.url)}" rel="noopener noreferrer">${escapeHtml(c.url)}</a>)` : "") +
          `</li>`
      )
      .join("");
    parts.push(`<section class="export-sources"><h2>Citations &amp; Sources</h2><ol>${items}</ol></section>`);
  }

  return parts.join("\n");
}

/** Standalone, self-contained HTML document (the "HTML" export). */
export function buildArticleHtml(draft: ArticleDraft, ctx?: ExportContext): string {
  const title = draft.title || "Untitled";
  return (
    "<!doctype html>" +
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<title>${escapeHtml(title)}</title><style>${EXPORT_CSS}</style></head>` +
    `<body>${renderExportContent(draft, ctx)}</body></html>`
  );
}

// ── Markdown ──────────────────────────────────────────────────────────────

type TurndownCtor = typeof import("turndown");

let turndownInstance: import("turndown") | null = null;

async function getTurndown(): Promise<import("turndown")> {
  if (!turndownInstance) {
    // Webpack CJS interop exposes the constructor as the module's `default`.
    const mod = (await import("turndown")) as unknown as { default?: TurndownCtor };
    const Ctor = mod.default ?? (mod as unknown as TurndownCtor);
    const service = new Ctor({
      headingStyle: "atx",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
      emDelimiter: "*",
      strongDelimiter: "**",
    });
    service.addRule("sourceReference", {
      filter: (node: HTMLElement) =>
        node.nodeName === "SPAN" &&
        (node.getAttribute("data-type") === "source-reference" ||
          (node.getAttribute("class") ?? "").includes("source-badge")),
      replacement: () => "",
    });
    turndownInstance = service;
  }
  return turndownInstance;
}

export async function draftToMarkdown(draft: ArticleDraft, ctx?: ExportContext): Promise<string> {
  const turndown = await getTurndown();
  let md = turndown.turndown(draftToHtml(draft)).trim();
  if (!md) md = `# ${draft.title || "Untitled"}`;

  const citations = ctx?.citations ?? [];
  if (citations.length > 0) {
    md += "\n\n---\n\n## Sources\n";
    for (const c of citations) {
      md += `\n${c.id}. **${c.title}** — ${c.source}`;
      if (c.url) md += ` (${c.url})`;
    }
  }
  return md + "\n";
}

// ── Plain text ────────────────────────────────────────────────────────────

export function draftToPlainText(draft: ArticleDraft, ctx?: ExportContext): string {
  const html = draftToHtml(draft);
  let text: string;
  if (typeof document !== "undefined") {
    const container = document.createElement("div");
    container.innerHTML = html;
    text = container.textContent ?? "";
  } else {
    text = html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }
  text = text.replace(/\n{3,}/g, "\n\n").trim();

  const citations = ctx?.citations ?? [];
  let body = text || draft.title || "Untitled";
  if (citations.length > 0) {
    body += "\n\nSources\n";
    for (const c of citations) {
      body += `\n${c.id}. ${c.title} — ${c.source}${c.url ? ` (${c.url})` : ""}`;
    }
  }
  return body + "\n";
}

// ── Word (.docx) ──────────────────────────────────────────────────────────

type DocxModule = typeof import("docx");

let docxModule: DocxModule | null = null;

async function loadDocx(): Promise<DocxModule> {
  if (!docxModule) docxModule = await import("docx");
  return docxModule;
}

interface RunSpec {
  text?: string;
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  font?: string;
  color?: string;
  size?: number;
  isBreak?: boolean;
}

/** Map a CSS color to a hex string docx understands (best-effort). */
function toHexColor(color: string): string | undefined {
  const trimmed = color.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.slice(1).toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return trimmed.slice(1).split("").map((c) => c + c).join("").toUpperCase();
  }
  const rgb = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) {
    return [rgb[1], rgb[2], rgb[3]]
      .map((n) => Number(n).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
  }
  return undefined; // var()/hsl(var(...)) and friends can't be resolved offline
}

function makeRun(spec: RunSpec) {
  const { TextRun, UnderlineType } = docxModule!;
  return new TextRun({
    text: spec.text ?? "",
    bold: spec.bold || undefined,
    italics: spec.italics || undefined,
    underline: spec.underline ? { type: UnderlineType.SINGLE } : undefined,
    strike: spec.strike || undefined,
    font: spec.font,
    color: spec.color,
    size: spec.size,
    break: spec.isBreak ? 1 : undefined,
  });
}

function makeLink(href: string, children: ReturnType<typeof makeRun>[]) {
  const { ExternalHyperlink } = docxModule!;
  return new ExternalHyperlink({ link: href, children });
}

type DocxRun = ReturnType<typeof makeRun>;
type DocxInline = DocxRun | ReturnType<typeof makeLink>;

function htmlToRuns(html: string, base: RunSpec = {}): DocxInline[] {
  if (typeof DOMParser === "undefined") {
    // No DOM (e.g. Node smoke tests): treat input as plain text.
    const clean = html.replace(/<[^>]*>/g, "").trim();
    return clean ? [makeRun({ ...base, text: clean })] : [];
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out: DocxInline[] = [];
  walkRuns(doc.body, base, out);
  return out;
}

function walkRuns(node: Node, attrs: RunSpec, out: DocxInline[]): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ");
    if (text) out.push(makeRun({ ...attrs, text }));
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  switch (tag) {
    case "span": {
      const isSource =
        el.getAttribute("data-type") === "source-reference" ||
        (el.getAttribute("class") ?? "").includes("source-badge");
      if (isSource) return;
      const next: RunSpec = { ...attrs };
      const style = el.getAttribute("style") ?? "";
      const family = style.match(/font-family:\s*([^;]+)/i)?.[1]?.trim();
      const color = style.match(/color:\s*([^;]+)/i)?.[1]?.trim();
      if (family) {
        const name = family.split(",")[0].replace(/['"]/g, "").trim();
        if (name && !/^var\(/.test(name)) next.font = name;
      }
      if (color && !/^var\(/.test(color)) {
        const hex = toHexColor(color);
        if (hex) next.color = hex;
      }
      for (const child of Array.from(el.childNodes)) walkRuns(child, next, out);
      return;
    }
    case "strong":
    case "b":
      walkChildren(el, { ...attrs, bold: true }, out);
      return;
    case "em":
    case "i":
      walkChildren(el, { ...attrs, italics: true }, out);
      return;
    case "u":
      walkChildren(el, { ...attrs, underline: true }, out);
      return;
    case "s":
    case "strike":
    case "del":
      walkChildren(el, { ...attrs, strike: true }, out);
      return;
    case "code":
      walkChildren(el, { ...attrs, font: "Consolas", size: 18 }, out);
      return;
    case "a": {
      const href = (el as HTMLAnchorElement).href || "";
      if (!href) {
        walkChildren(el, attrs, out);
        return;
      }
      const inner: DocxRun[] = [];
      walkChildren(el, { ...attrs, color: attrs.color ?? "2563EB", underline: true }, inner);
      out.push(makeLink(href, inner));
      return;
    }
    case "br":
      out.push(makeRun({ ...attrs, text: "", isBreak: true }));
      return;
    default:
      walkChildren(el, attrs, out);
      return;
  }
}

function walkChildren(node: Node, attrs: RunSpec, out: DocxInline[]): void {
  for (const child of Array.from(node.childNodes)) walkRuns(child, attrs, out);
}

/** Renders a block's stored HTML (or its plain text) into docx inline items. */
function blockRuns(html: string | undefined, text: string | undefined): DocxInline[] {
  if (html && html.trim()) return htmlToRuns(html);
  const clean = (text ?? "").trim();
  return clean ? [makeRun({ text: clean })] : [];
}

/** Extract `<li>` inner HTML from a list block (falls back to plain items). */
function collectListItems(html: string | undefined, fallback: string[]): string[] {
  if (!html || !html.trim()) return fallback;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const items = Array.from(doc.querySelectorAll("li"));
  return items.length > 0 ? items.map((li) => li.innerHTML) : fallback;
}

export async function buildDocxBlob(draft: ArticleDraft, ctx?: ExportContext): Promise<Blob> {
  await loadDocx();
  const { Document, Packer, Paragraph, HeadingLevel, AlignmentType, BorderStyle, ShadingType, LevelFormat } =
    docxModule!;

  const children: InstanceType<typeof Paragraph>[] = [];

  // Title / subtitle / summary
  const titleRuns = blockRuns(draft.titleHtml, draft.title);
  children.push(
    new Paragraph({
      children: titleRuns.length ? titleRuns : [makeRun({ text: draft.title || "Untitled" })],
      heading: HeadingLevel.HEADING_1,
    })
  );
  if (hasDistinctSubtitle(draft)) {
    children.push(
      new Paragraph({ children: [makeRun({ text: draft.subtitle, italics: true })], spacing: { after: 120 } })
    );
  }
  if (draft.summary) {
    const summaryRuns = blockRuns(draft.summaryHtml, draft.summary);
    children.push(new Paragraph({ children: summaryRuns, spacing: { after: 240 } }));
  }

  for (const section of draft.sections) {
    const headingRuns = blockRuns(section.headingHtml, section.heading);
    children.push(
      new Paragraph({
        children: headingRuns.length ? headingRuns : [makeRun({ text: section.heading || "Section" })],
        heading: HeadingLevel.HEADING_2,
      })
    );

    for (const block of section.blocks) {
      switch (block.kind) {
        case "paragraph": {
          const runs = blockRuns(block.html, block.text);
          if (runs.length) children.push(new Paragraph({ children: runs, spacing: { after: 160 } }));
          break;
        }
        case "heading": {
          const offset = Math.min(4, Math.max(1, (block.level ?? 3) - 2));
          const heading =
            ((HeadingLevel as Record<string, unknown>)[`HEADING_${offset + 2}`] as
              | (typeof HeadingLevel)["HEADING_3"]
              | undefined) ?? HeadingLevel.HEADING_3;
          const runs = blockRuns(block.html, block.text);
          children.push(
            new Paragraph({ children: runs.length ? runs : [makeRun({ text: block.text ?? "" })], heading })
          );
          break;
        }
        case "quote": {
          const runs = blockRuns(block.html, block.text);
          if (runs.length) {
            children.push(
              new Paragraph({
                children: runs,
                indent: { left: 480 },
                spacing: { before: 120, after: 120 },
                border: { left: { color: "93C5FD", size: 12, style: BorderStyle.SINGLE, space: 8 } },
              })
            );
          }
          break;
        }
        case "list": {
          const isOrdered = (block.html ?? "").includes("<ol");
          const items = collectListItems(block.html, block.items ?? []);
          for (const itemHtml of items) {
            const runs = htmlToRuns(itemHtml);
            children.push(
              new Paragraph({
                children: runs.length ? runs : [makeRun({ text: "" })],
                ...(isOrdered
                  ? { numbering: { reference: "ordered-list", level: 0 } }
                  : { bullet: { level: 0 } }),
                spacing: { after: 60 },
              })
            );
          }
          break;
        }
        case "code": {
          children.push(
            new Paragraph({
              children: [makeRun({ text: block.text ?? "", font: "Consolas", size: 18 })],
              shading: { type: ShadingType.CLEAR, fill: "F4F4F5" },
              spacing: { before: 120, after: 120 },
            })
          );
          break;
        }
        case "divider": {
          children.push(
            new Paragraph({
              border: { bottom: { color: "E4E4E7", size: 6, style: BorderStyle.SINGLE, space: 1 } },
              spacing: { before: 160, after: 160 },
            })
          );
          break;
        }
        case "callout": {
          const runs = blockRuns(block.html, block.text);
          if (runs.length) {
            children.push(
              new Paragraph({
                children: runs,
                shading: { type: ShadingType.CLEAR, fill: "EFF6FF" },
                border: { left: { color: "93C5FD", size: 12, style: BorderStyle.SINGLE, space: 8 } },
                spacing: { before: 120, after: 120 },
              })
            );
          }
          break;
        }
      }
    }
  }

  // Sources appendix
  const citations = ctx?.citations ?? [];
  if (citations.length > 0) {
    children.push(
      new Paragraph({ children: [makeRun({ text: "Sources", bold: true })], heading: HeadingLevel.HEADING_2 })
    );
    for (const c of citations) {
      const runs: DocxInline[] = [makeRun({ text: `${c.id}. `, bold: true })];
      runs.push(makeRun({ text: `${c.title} — ${c.source}` }));
      if (c.url) runs.push(makeRun({ text: c.url, color: "2563EB", underline: true }));
      children.push(
        new Paragraph({
          children: runs,
          numbering: { reference: "ordered-list", level: 0 },
          spacing: { after: 60 },
        })
      );
    }
  }

  const numbering: INumberingOptions = {
    config: [
      {
        reference: "ordered-list",
        levels: [
          {
            level: 0,
            format: LevelFormat.DECIMAL,
            text: "%1.",
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
          },
        ],
      },
    ],
  };

  const doc = new Document({
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22 } },
      },
    },
    numbering,
    sections: [{ properties: {}, children }],
  });

  return Packer.toBlob(doc);
}

// ── PDF ───────────────────────────────────────────────────────────────────

const PDF_PAGE_WIDTH_PX = 794; // A4 @ 96dpi

/**
 * Rasterize the export content with html2canvas.
 *
 * The content renders inside an isolated same-origin iframe that carries ONLY
 * the export stylesheet. This is deliberate: the app's global Tailwind CSS v4
 * emits `oklch()` color functions, which html2canvas 1.4.x cannot parse and
 * throws on. Rendering in a sandboxed frame keeps every computed color a plain
 * hex/rgb value so the snapshot always succeeds.
 */
async function rasterizeExportContent(html: string): Promise<HTMLCanvasElement> {
  const html2canvasModule = await import("html2canvas");
  const html2canvas = (html2canvasModule.default ?? html2canvasModule) as (
    element: HTMLElement,
    options?: Record<string, unknown>,
  ) => Promise<HTMLCanvasElement>;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    `position:fixed;left:-10000px;top:0;width:${PDF_PAGE_WIDTH_PX}px;height:1px;border:0;background:#ffffff;`;
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error("Unable to create the render frame");
    doc.open();
    doc.write(
      "<!doctype html><html><head><meta charset=\"utf-8\">" +
        `<style>${EXPORT_CSS}</style></head><body>${html}</body></html>`
    );
    doc.close();

    await (doc.fonts?.ready ?? Promise.resolve());
    const body = doc.body;
    // Grow the frame to the full content height so layout matches the snapshot.
    iframe.style.height = `${Math.max(body.scrollHeight, 1)}px`;
    await new Promise((resolve) => setTimeout(resolve, 100));

    return await html2canvas(body, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      logging: false,
      width: PDF_PAGE_WIDTH_PX,
      height: body.scrollHeight,
      windowWidth: PDF_PAGE_WIDTH_PX,
    });
  } finally {
    iframe.remove();
  }
}

/** Last-resort PDF: flow the plain text through jsPDF (no rasterization). */
function buildTextPdf(jsPDFCtor: typeof import("jspdf").jsPDF, text: string): Blob {
  const pdf = new jsPDFCtor({ orientation: "portrait", unit: "pt", format: "a4" });
  const margin = 48;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const lineHeight = 16;
  pdf.setFontSize(11);
  const lines = pdf.splitTextToSize(text || "Untitled article", pageWidth - margin * 2) as string[];
  let y = margin;
  for (const line of lines) {
    if (y + lineHeight > pageHeight - margin) {
      pdf.addPage();
      y = margin;
    }
    pdf.text(line, margin, y);
    y += lineHeight;
  }
  return pdf.output("blob");
}

export async function buildPdfBlob(draft: ArticleDraft, ctx?: ExportContext): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  try {
    const canvas = await rasterizeExportContent(renderExportContent(draft, ctx));

    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 48;
    const contentWidth = pageWidth - margin * 2;
    const contentHeight = pageHeight - margin * 2;
    const scale = contentWidth / canvas.width;
    const sourcePageHeight = contentHeight / scale;

    let first = true;
    for (let y = 0; y < canvas.height; y += sourcePageHeight) {
      if (!first) pdf.addPage();
      first = false;

      const sliceHeight = Math.min(sourcePageHeight, canvas.height - y);
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = Math.ceil(sliceHeight);
      const ctx2d = slice.getContext("2d");
      if (ctx2d) {
        ctx2d.fillStyle = "#ffffff";
        ctx2d.fillRect(0, 0, slice.width, slice.height);
        ctx2d.drawImage(canvas, 0, y, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
      }
      pdf.addImage(slice.toDataURL("image/jpeg", 0.95), "JPEG", margin, margin, contentWidth, sliceHeight * scale);
    }

    return pdf.output("blob");
  } catch (err) {
    // Rasterization can still fail (exotic CSS, canvas quirks). Never leave the
    // user without a PDF — fall back to a plain-text-flowing document.
    console.error("PDF rasterization failed, falling back to a text PDF:", err);
    return buildTextPdf(jsPDF, draftToPlainText(draft, ctx));
  }
}

// ── EPUB ──────────────────────────────────────────────────────────────────

interface EpubChapter {
  title?: string;
  content: string;
}

type EpubFunction = (options: Record<string, unknown>, content: readonly EpubChapter[]) => Promise<Blob>;

export async function buildEpubBlob(draft: ArticleDraft, ctx?: ExportContext): Promise<Blob> {
  // The browser UMD bundle returns a Blob (vs Buffer on Node). Webpack's CJS
  // interop exposes the bundle's `module.exports` (the exports namespace) as
  // `default`, so unwrap one or two levels until we reach the function.
  const mod = (await import("epub-gen-memory/bundle")) as unknown as {
    default?: unknown;
  };
  const root = (mod.default ?? mod) as { default?: EpubFunction };
  const epub = typeof root === "function" ? (root as EpubFunction) : root.default;
  if (!epub) throw new Error("EPUB generator unavailable");

  const chapters: EpubChapter[] = [];

  // Front matter: title + subtitle + summary
  const front: string[] = [`<h1>${escapeHtml(draft.title)}</h1>`];
  if (hasDistinctSubtitle(draft)) front.push(`<p><em>${escapeHtml(draft.subtitle)}</em></p>`);
  if (draft.summary) front.push(`<p>${escapeHtml(draft.summary)}</p>`);
  chapters.push({ title: draft.title || "Untitled", content: front.join("\n") });

  // One chapter per section
  for (const section of draft.sections) {
    const blocks = section.blocks.map((block) => blockHtmlForEpub(block)).join("\n");
    chapters.push({ title: section.heading || "Section", content: blocks || "<p></p>" });
  }

  // Sources appendix
  const citations = ctx?.citations ?? [];
  if (citations.length > 0) {
    const items = citations
      .map(
        (c) =>
          `<li><strong>${escapeHtml(c.title)}</strong> — ${escapeHtml(c.source)}` +
          (c.url ? ` (<a href="${escapeHtml(c.url)}">${escapeHtml(c.url)}</a>)` : "") +
          `</li>`
      )
      .join("");
    chapters.push({ title: "Sources", content: `<h2>Sources</h2><ol>${items}</ol>` });
  }

  const options: Record<string, unknown> = {
    title: draft.title || "Untitled",
    author: ctx?.author?.trim() || "Sonara Editor",
    publisher: ctx?.projectName || "Sonara",
    description: draft.summary || "Exported article",
    lang: "en",
    version: 3,
    verbose: false,
    ignoreFailedDownloads: true,
  };

  return epub(options, chapters);
}

/** Render a single block as self-contained HTML for an EPUB chapter. */
function blockHtmlForEpub(block: {
  kind: string;
  text?: string;
  items?: string[];
  level?: number;
  language?: string;
  html?: string;
}): string {
  if (block.html && block.html.trim()) return block.html;
  switch (block.kind) {
    case "paragraph":
      return `<p>${escapeHtml(block.text ?? "")}</p>`;
    case "heading":
      return `<h3>${escapeHtml(block.text ?? "")}</h3>`;
    case "quote":
      return `<blockquote>${escapeHtml(block.text ?? "")}</blockquote>`;
    case "list": {
      const items = (block.items ?? []).map((i) => `<li>${escapeHtml(i)}</li>`).join("");
      return `<ul>${items}</ul>`;
    }
    case "code":
      return `<pre><code>${escapeHtml(block.text ?? "")}</code></pre>`;
    case "divider":
      return "<hr/>";
    case "callout":
      return `<blockquote>${escapeHtml(block.text ?? "")}</blockquote>`;
    default:
      return "";
  }
}

// ── Dispatch ──────────────────────────────────────────────────────────────

export async function exportArticle(
  draft: ArticleDraft,
  format: ExportFormat,
  ctx?: ExportContext,
): Promise<void> {
  let blob: Blob;
  switch (format) {
    case "docx":
      blob = await buildDocxBlob(draft, ctx);
      break;
    case "pdf":
      blob = await buildPdfBlob(draft, ctx);
      break;
    case "epub":
      blob = await buildEpubBlob(draft, ctx);
      break;
    case "markdown":
      blob = new Blob([await draftToMarkdown(draft, ctx)], { type: "text/markdown;charset=utf-8" });
      break;
    case "html":
      blob = new Blob([buildArticleHtml(draft, ctx)], { type: "text/html;charset=utf-8" });
      break;
    case "text":
      blob = new Blob([draftToPlainText(draft, ctx)], { type: "text/plain;charset=utf-8" });
      break;
    case "json":
      blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json;charset=utf-8" });
      break;
  }
  downloadBlob(blob, `${articleSlug(draft.title)}.${EXPORT_EXTENSIONS[format]}`);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
