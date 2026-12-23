"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { Project } from "@/types/projects";
import type { Collection } from "@/types/collections";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Sparkles, Database, HelpCircle, Edit2, Loader2, UserRound } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
  NEWSLETTER_CONFIG_VERSION,
  NEWSLETTER_MAX_SECTIONS,
} from "@/types/newsletter";
import type { NewsletterConfig, NewsletterTargetLength } from "@/types/newsletter";

const configSchema = z.object({
  tone: z.string().min(1, "Tone is required"),
  audience: z.string().min(1, "Audience is required"),
  targetLength: z.enum(["short", "medium", "long"]),
  sections: z.number().int().min(1).max(NEWSLETTER_MAX_SECTIONS),
  additionalInstructions: z.string().optional(),
});

export interface NewsletterGenerationConfigProps {
  project: Project;
  collection?: Collection;
  /** Current config snapshot (from a prior run) to pre-fill the form. */
  initialConfig?: NewsletterConfig | null;
  onGenerate: (config: NewsletterConfig) => void;
  onStartManual: () => void;
  isStartingManual?: boolean;
}

const TARGET_LENGTHS: { value: NewsletterTargetLength; label: string; desc: string }[] = [
  { value: "short", label: "Short", desc: "~350 - 600 words" },
  { value: "medium", label: "Medium", desc: "~700 - 1,100 words" },
  { value: "long", label: "Long", desc: "~1,200 - 1,800 words" },
];

export function NewsletterGenerationConfig({
  collection,
  initialConfig,
  onGenerate,
  onStartManual,
  isStartingManual = false,
}: NewsletterGenerationConfigProps) {
  const [method, setMethod] = React.useState<"collection" | "manual">("collection");
  const { user } = useAuth();
  const senderName = user?.name?.trim() || user?.email || "Your account";
  const { control, handleSubmit, watch } = useForm<z.infer<typeof configSchema>>({
    resolver: zodResolver(configSchema),
    defaultValues: initialConfig
      ? {
          tone: initialConfig.tone,
          audience: initialConfig.audience,
          targetLength: initialConfig.targetLength,
          sections: initialConfig.sections,
          additionalInstructions: initialConfig.additionalInstructions,
        }
      : {
          tone: "Informative and approachable",
          audience: "Readers curious about the topic",
          targetLength: "medium",
          sections: 3,
          additionalInstructions: "",
        },
  });

  const onSubmit = (data: z.infer<typeof configSchema>) => {
    onGenerate({
      version: NEWSLETTER_CONFIG_VERSION,
      senderName: user?.name?.trim() || user?.email || "Creator",
      tone: data.tone,
      audience: data.audience,
      targetLength: data.targetLength,
      sections: data.sections,
      ...(data.additionalInstructions?.trim()
        ? { additionalInstructions: data.additionalInstructions.trim() }
        : {}),
    });
  };

  const selectedLength = watch("targetLength");
  const sections = watch("sections");
  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (method === "manual") {
      event.preventDefault();
      if (!isStartingManual) onStartManual();
      return;
    }
    void handleSubmit(onSubmit)(event);
  };

  return (
    <PageContainer
      title="Projects"
      description="Create dynamic email editions from your captured knowledge base."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard/projects" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Projects
          </Link>
        </Button>
      }
    >
      <form onSubmit={handleFormSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-16">
        {/* Left: intro + edition notes */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Plan an <span className="font-semibold text-primary">email edition</span>?
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Generate an edition from your collection or start with a blank
              newsletter and write it yourself.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={method === "collection"}
              onClick={() => setMethod("collection")}
              className={[
                "rounded-xl border p-4 text-left transition-colors",
                method === "collection"
                  ? "border-primary bg-primary/5"
                  : "border-border/30 hover:border-border",
              ].join(" ")}
            >
              <span className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                Generate from Collection
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                Plan and write an edition from saved sources.
              </span>
            </button>
            <button
              type="button"
              aria-pressed={method === "manual"}
              onClick={() => setMethod("manual")}
              className={[
                "rounded-xl border p-4 text-left transition-colors",
                method === "manual"
                  ? "border-primary bg-primary/5"
                  : "border-border/30 hover:border-border",
              ].join(" ")}
            >
              <span className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Edit2 className="h-4 w-4 text-primary" />
                Write Manually
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                Open a blank newsletter editor.
              </span>
            </button>
          </div>

          {/* Edition config */}
          <Card className={`border-border/15 bg-card/70 shadow-lg backdrop-blur-md ${method === "manual" ? "hidden" : ""}`}>
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-border/10 pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                    Edition Config
                  </span>
                </div>
                <span className="text-[10px] font-bold text-muted-foreground">
                  {sections} section{sections === 1 ? "" : "s"}
                </span>
              </div>

              <div className="space-y-5">
                <div className="flex items-center gap-3 rounded-xl border border-border/20 bg-secondary/15 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <UserRound className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">From</p>
                    <p className="truncate text-sm font-semibold text-foreground">{senderName}</p>
                    <p className="text-[11px] text-muted-foreground">Your account is the sender.</p>
                  </div>
                </div>

                {/* Tone */}
                <div className="space-y-2">
                  <label htmlFor="tone" className="text-xs font-semibold text-foreground">Tone</label>
                  <Controller
                    name="tone"
                    control={control}
                    render={({ field }) => (
                      <Input id="tone" {...field} placeholder="e.g. Informative and approachable" className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                    )}
                  />
                </div>

                {/* Audience */}
                <div className="space-y-2">
                  <label htmlFor="audience" className="text-xs font-semibold text-foreground">Target Audience</label>
                  <Controller
                    name="audience"
                    control={control}
                    render={({ field }) => (
                      <Input id="audience" {...field} placeholder="e.g. Readers curious about the topic" className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                    )}
                  />
                </div>

                {/* Additional instructions */}
                <div className="space-y-2">
                  <label htmlFor="additionalInstructions" className="text-xs font-semibold text-foreground">Additional Instructions</label>
                  <Controller
                    name="additionalInstructions"
                    control={control}
                    render={({ field }) => (
                      <Textarea id="additionalInstructions" {...field} rows={2} placeholder="Optional — extra direction for the writer" className="text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                    )}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: length + sections */}
        <div className="lg:col-span-5">
          <Card className={`border-border/15 bg-card/70 shadow-lg backdrop-blur-md ${method === "manual" ? "hidden" : ""}`}>
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-border/10 pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                    Structure
                  </span>
                </div>
                <HelpCircle className="h-4 w-4 text-muted-foreground" />
              </div>

              <div className="p-3.5 rounded-xl border border-border/15 bg-secondary/20 flex gap-3.5 items-center">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Database className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[9.5px] font-bold text-muted-foreground uppercase tracking-wider">Active Source Collection</span>
                  <p className="font-bold text-sm text-foreground truncate mt-0.5">
                    {collection?.name || "AI Agents Research"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {collection?.sourceCount || 24} items &bull; Last updated 2h ago
                  </p>
                </div>
              </div>

              {/* Target length */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-foreground">Target Length</span>
                <Controller
                  name="targetLength"
                  control={control}
                  render={({ field }) => (
                    <div className="grid grid-cols-3 gap-2">
                      {TARGET_LENGTHS.map((len) => (
                        <button
                          key={len.value}
                          type="button"
                          onClick={() => field.onChange(len.value)}
                          className={[
                            "flex flex-col items-start gap-0.5 p-3 rounded-xl border text-left transition-all cursor-pointer",
                            field.value === len.value
                              ? "border-primary/40 bg-primary/5 text-foreground"
                              : "border-border/20 hover:border-border/40 text-muted-foreground",
                          ].join(" ")}
                        >
                          <span className="text-xs font-bold">{len.label}</span>
                          <span className="text-[10px] opacity-70">{len.desc}</span>
                        </button>
                      ))}
                    </div>
                  )}
                />
              </div>

              {/* Sections count */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  <span>Sections</span>
                  <span>{sections} / {NEWSLETTER_MAX_SECTIONS}</span>
                </div>
                <Controller
                  name="sections"
                  control={control}
                  render={({ field }) => (
                    <input
                      type="range"
                      min="1"
                      max={NEWSLETTER_MAX_SECTIONS}
                      value={field.value}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                      className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                    />
                  )}
                />
                <p className="text-[11px] text-muted-foreground">
                  {selectedLength === "short"
                    ? "Keep it tight — 1-3 sections reads best."
                    : selectedLength === "long"
                      ? "Plenty of room — 4-8 sections."
                      : "A balanced 3-4 sections works well."}
                </p>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-border/10">
                <Button
                  type="submit"
                  disabled={!collection}
                  className="flex-1 h-10 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-sm shadow-primary/20"
                >
                  <Sparkles className="h-3.5 w-3.5 fill-current" />
                  Generate Edition
                </Button>
              </div>
            </CardContent>
          </Card>
          {method === "manual" && (
            <Card className="border-border/15 bg-card/70 shadow-lg backdrop-blur-md">
              <CardContent className="p-6 space-y-5">
                <div className="space-y-2">
                  <h2 className="text-sm font-bold text-foreground">Start with a blank edition</h2>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Your newsletter draft will be saved to this project. You can add a subject,
                    preview text and sections in the editor.
                  </p>
                </div>
                <Button
                  type="submit"
                  disabled={isStartingManual}
                  className="w-full h-10 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg"
                >
                  {isStartingManual ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Opening Editor…
                    </>
                  ) : (
                    <>
                      <Edit2 className="h-3.5 w-3.5" />
                      Open Blank Editor
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </form>
    </PageContainer>
  );
}