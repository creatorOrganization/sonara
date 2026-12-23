"use client";

import * as React from "react";
import type { NewsletterDraft, NewsletterResource } from "@/types/newsletter";
import type { Project } from "@/types/projects";
import { useNewsletterPreview } from "@/hooks/use-newsletter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileWarning, Loader2, Mail, Monitor, RefreshCw, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

type ViewMode = "desktop" | "mobile";

/** Simulated email-client viewport widths. Toggle only changes VIEWPORT width. */
const VIEWPORT_WIDTHS: Record<ViewMode, string> = {
  desktop: "max-w-[700px]",
  mobile: "max-w-[375px]",
};

interface NewsletterPreviewProps {
  project: Project;
  /** The live draft (drives the preview; falls back to the row's content). */
  draft: NewsletterDraft;
  /** The current newsletter row — supplies the sender name + live metadata. */
  newsletter?: NewsletterResource | null;
  onBackToEditor: () => void;
}

export function NewsletterPreview({
  project,
  draft,
  newsletter,
  onBackToEditor,
}: NewsletterPreviewProps) {
  const [viewMode, setViewMode] = React.useState<ViewMode>("desktop");

  const {
    data,
    mutate,
    isPending,
    isError,
    reset,
  } = useNewsletterPreview(project.publicId);
  const { user } = useAuth();

  // Server-render the LIVE draft through the shared newsletter email template.
  React.useEffect(() => {
    mutate(draft);
  }, [mutate, draft]);

  // Fresh render every time the preview reopens.
  React.useEffect(() => () => reset(), [reset]);

  const isEmpty = draft.sections.length === 0;
  const senderName =
    data?.senderName?.trim() ||
    user?.name?.trim() ||
    user?.email ||
    newsletter?.config?.senderName?.trim() ||
    project.name;
  const senderInitials = senderName
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const subjectLine = data?.subjectLine?.trim() || draft.subjectLine || newsletter?.subjectLine || "(No subject)";
  const previewText = data?.previewText?.trim() || draft.previewText || "";

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-[#f5f4f1] text-foreground">
      <header className="flex min-h-[72px] shrink-0 items-center justify-between border-b border-border/50 bg-background/90 px-4 backdrop-blur sm:px-7">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBackToEditor}
            className="gap-1.5 rounded-lg text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to editor</span>
          </Button>
          <div className="hidden h-8 w-px bg-border/50 sm:block" />
          <div className="hidden sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Newsletter studio</p>
            <p className="mt-0.5 text-sm font-semibold">Inbox preview</p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-border/50 bg-secondary/30 p-1">
          {(["desktop", "mobile"] as const).map((mode) => {
            const Icon = mode === "desktop" ? Monitor : Smartphone;
            return (
              <Button
                key={mode}
                size="sm"
                variant="ghost"
                onClick={() => setViewMode(mode)}
                aria-pressed={viewMode === mode}
                className={cn(
                  "h-8 rounded-lg px-3 text-xs transition-colors",
                  viewMode === mode
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="mr-1.5 h-3.5 w-3.5" />
                <span className="hidden sm:inline">{mode.charAt(0).toUpperCase() + mode.slice(1)}</span>
              </Button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 overflow-auto px-3 py-5 sm:px-6 sm:py-9">
        {isEmpty ? (
          <EmptyState onBackToEditor={onBackToEditor} />
        ) : (
          <div className="mx-auto flex justify-center">
            <section
              aria-label="Email message preview"
              className={cn(
                "flex min-h-[720px] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e7e4de] bg-white shadow-[0_24px_70px_-32px_rgba(28,32,40,0.28)] transition-all duration-300",
                VIEWPORT_WIDTHS[viewMode]
              )}
            >
              <div className="flex shrink-0 items-center gap-2 border-b border-[#eeece8] bg-white px-5 py-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f0e8] text-[#856a42]">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">Message preview</p>
                  <p className="text-[10px] text-muted-foreground">How your edition appears in an inbox</p>
                </div>
              </div>

              <div className="shrink-0 border-b border-[#eeece8] bg-white px-5 py-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eee8dc] text-xs font-bold tracking-wide text-[#705b3d]">
                    {senderInitials || "U"}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#202733]">{senderName}</p>
                    <p className="mt-0.5 text-xs text-[#818894]">From</p>
                  </div>
                </div>
                <div className="mt-5 pl-0 sm:pl-[52px]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9a7a4e]">Subject</p>
                  <p className="mt-1 text-base font-semibold leading-6 text-[#202733] sm:text-lg">{subjectLine}</p>
                  {previewText && (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-[#737b86]">{previewText}</p>
                  )}
                </div>
              </div>

              <div className="flex-1 min-h-[500px] bg-[#f8f7f4]">
              {isPending ? (
                <LoadingState />
              ) : isError ? (
                <ErrorState onRetry={() => mutate(draft)} onBackToEditor={onBackToEditor} />
              ) : data ? (
                <iframe
                  title="Newsletter email preview"
                  srcDoc={data.html}
                  sandbox=""
                  className="h-full min-h-[680px] w-full bg-[#f8f7f4]"
                />
              ) : null}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="h-full min-h-[480px] flex flex-col items-center justify-center gap-3">
      <Loader2 className="h-6 w-6 text-muted-foreground animate-spin" />
      <span className="text-sm text-muted-foreground font-semibold">
        Rendering the email preview…
      </span>
    </div>
  );
}

interface ErrorStateProps {
  onRetry: () => void;
  onBackToEditor: () => void;
}

function ErrorState({ onRetry, onBackToEditor }: ErrorStateProps) {
  return (
    <div className="h-full min-h-[480px] flex flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center">
        <FileWarning className="h-5 w-5 text-destructive" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">Could not render the preview</p>
        <p className="text-xs text-muted-foreground max-w-xs">
          The edition could not be rendered. Try again, or return to the editor.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={onRetry} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
        <Button size="sm" variant="ghost" onClick={onBackToEditor}>
          Back to editor
        </Button>
      </div>
    </div>
  );
}

function EmptyState({ onBackToEditor }: { onBackToEditor: () => void }) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-border/30 bg-background shadow-sm p-10 flex flex-col items-center gap-4 text-center">
      <div className="h-11 w-11 rounded-full bg-secondary/60 flex items-center justify-center">
        <FileWarning className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">Nothing to preview yet</p>
        <p className="text-xs text-muted-foreground">
          Write some content in the editor first — an email with no sections would have nothing
          to show.
        </p>
      </div>
      <Button size="sm" onClick={onBackToEditor} className="gap-1.5">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to editor
      </Button>
    </div>
  );
}