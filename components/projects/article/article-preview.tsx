"use client";

import * as React from "react";
import type { Project } from "@/types/projects";
import type { Collection } from "@/types/collections";
import type { Source } from "@/types/sources";
import type { ArticleDraft } from "@/types/articles";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Globe, ExternalLink, Database } from "lucide-react";
import { draftToHtml } from "@/lib/article/convert";
import { useAuth } from "@/hooks/use-auth";
import { resolveCitations } from "@/lib/article/citations";
import { ArticleExportMenu } from "./article-export-menu";

export interface ArticlePreviewProps {
  project: Project;
  collection?: Collection;
  sources: Source[];
  /** The canonical draft — the preview renders the sanitized projection of it. */
  draft: ArticleDraft;
  onBackToEditor: () => void;
}

/** Word count across the whole draft (title + summary + all sections). */
function draftWordCount(draft: ArticleDraft): number {
  const text = [draft.title, draft.subtitle ?? "", draft.summary ?? ""]
    .concat(
      draft.sections.flatMap((section) => [
        section.heading,
        ...section.blocks.flatMap((block) => [
          block.text ?? "",
          ...(block.items ?? []),
        ]),
      ])
    )
    .join(" ")
    .trim();
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

/**
 * The editor renders inline source-reference nodes as badge chips (its
 * NodeView). Static HTML has no NodeView, so render the same badge markup so
 * the preview is pixel-identical to the editor. Matches both the structurally
 * rebuilt span (`<span data-type="source-reference" ...></span>`) and the
 * editor's rendered span (which carries a class + label text).
 */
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

export function ArticlePreview({
  project,
  sources,
  draft,
  onBackToEditor,
}: ArticlePreviewProps) {
  const previewHtml = React.useMemo(() => renderSourceBadges(draftToHtml(draft)), [draft]);
  const citations = React.useMemo(() => resolveCitations(draft, sources), [draft, sources]);

  const wordCount = draftWordCount(draft);
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  // The byline is the account that owns the project (the creator).
  const { user: currentUser } = useAuth();
  const byline = currentUser?.name?.trim() || "Sonara Editor";
  const initials = byline
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="dark w-full h-[calc(100vh-4rem)] bg-[#0d0d0e] text-[#f4f4f5] flex flex-col font-sans select-text">

      {/* Top Preview Control Header */}
      <header className="h-16 border-b border-border/10 flex items-center justify-between px-4 md:px-8 shrink-0 bg-[#0d0d0e]/80 backdrop-blur sticky top-0 z-15 font-sans select-none">

        {/* Back Button */}
        <Button
          onClick={onBackToEditor}
          variant="ghost"
          size="sm"
          className="h-9 text-xs font-semibold hover:bg-secondary/40 text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer rounded-lg border border-border/10"
        >
          <ArrowLeft className="h-4 w-4" />
          Edit Article
        </Button>

        {/* Preview Status Pill */}
        <div className="hidden md:flex flex-col items-center">
          <span className="text-[10px] font-bold bg-primary/15 text-primary border border-primary/25 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Preview Mode
          </span>
          <span className="text-[10px] text-muted-foreground mt-1.5 font-semibold">
            {readTime} min read &bull; {wordCount} Words &bull; {citations.length} Sources
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <ArticleExportMenu
            draft={draft}
            citations={citations}
            author={byline}
            projectName={project.name}
          />
          <Button
            size="sm"
            className="h-9 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg gap-1.5 cursor-pointer shadow-sm shadow-primary/20"
          >
            <Globe className="h-3.5 w-3.5" />
            Publish
          </Button>
        </div>
      </header>

      {/* Main Preview Container */}
      <main className="flex-1 overflow-y-auto py-16 px-6 flex flex-col items-center bg-[#0d0d0e]">
        <article className="max-w-2xl w-full space-y-8">

          {/* Header Info — title/summary live in the article body below so the
              preview shows exactly the same formatting as the editor. */}
          <div className="space-y-6 text-center select-none font-sans">
            <span className="text-[10px] font-extrabold text-primary uppercase tracking-widest block">Featured Editorial</span>

            {/* Author Block */}
            <div className="flex items-center justify-center gap-3">
              <Avatar className="h-9 w-9 border border-border/20 shrink-0">
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold font-sans">
                  {initials || "SE"}
                </AvatarFallback>
              </Avatar>
              <div className="text-left leading-none font-sans">
                <p className="font-bold text-xs text-foreground">{byline}</p>
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  Generated from {project.collection?.name ?? "source collection"}
                </span>
              </div>
            </div>
          </div>

          {/* Rendered content — the exact editor HTML, styled by .article-body */}
          <div
            className="article-body max-w-none pt-6 select-text"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />

          {/* Footnotes / Sources Citation */}
          <section className="border-t border-border/10 pt-10 mt-16 space-y-5 font-sans select-none">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-2 uppercase tracking-wider">
              <Database className="h-4 w-4 text-primary shrink-0" />
              Citations & Sources
            </h4>

            {citations.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No source sources are referenced in this article yet. Insert sources from the collection to build the citation list.
              </p>
            ) : (
              <div className="space-y-3">
                {citations.map((cite) => (
                  <div key={cite.id} className="text-xs text-muted-foreground flex items-baseline gap-2 pb-2.5 border-b border-border/5">
                    <span className="font-bold text-primary shrink-0">{cite.id}.</span>
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold text-foreground">{cite.title}</span>
                      <span className="block text-[11px] leading-relaxed mt-0.5 line-clamp-2">{cite.source}</span>
                    </div>
                    {cite.url ? (
                      <a
                        href={cite.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-primary hover:text-primary/80 font-bold flex items-center gap-0.5 cursor-pointer shrink-0"
                      >
                        View Source
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ) : (
                      <span className="text-[10px] font-bold text-muted-foreground/50 shrink-0">Saved Source</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

        </article>
      </main>

    </div>
  );
}
