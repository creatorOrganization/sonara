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
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Sparkles, Edit2, Database, HelpCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import type { GenerationConfigValues } from "./article-project";

const configSchema = z.object({
  primaryGoal: z.string().min(1, "Primary goal is required"),
  targetAudience: z.string().min(1, "Target audience is required"),
  toneProfessional: z.number().min(0).max(100),
  toneConcise: z.number().min(0).max(100),
  targetLength: z.enum(["short", "medium", "long"]),
});

export interface ArticleGenerationConfigProps {
  project: Project;
  collection?: Collection;
  onStartManual: () => void;
  onGenerate: (values: GenerationConfigValues) => void;
  /** True while the blank draft is being created (manual path). */
  isStartingManual?: boolean;
}

export function ArticleGenerationConfig({
  project,
  collection,
  onStartManual,
  onGenerate,
  isStartingManual = false,
}: ArticleGenerationConfigProps) {
  const router = useRouter();
  const [method, setMethod] = React.useState<"collection" | "manual">("collection");

  const { control, handleSubmit, watch, setValue } = useForm<GenerationConfigValues>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      primaryGoal: "Explain & Educate",
      targetAudience: "Technical (Developers, Engineers)",
      toneProfessional: 20,
      toneConcise: 40,
      targetLength: "medium",
    },
  });

  const onSubmit = (data: GenerationConfigValues) => {
    if (isStartingManual) return;
    onGenerate(data);
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (method === "manual") {
      event.preventDefault();
      if (!isStartingManual) onStartManual();
      return;
    }
    void handleSubmit(onSubmit)(event);
  };

  const selectedGoal = watch("primaryGoal");
  const selectedLength = watch("targetLength");

  const goals = [
    "Explain & Educate",
    "Analyze & Compare",
    "Opinion & Thesis",
    "How-to Guide",
  ];

  const lengths = [
    { value: "short", label: "Short", desc: "~500 - 800 words" },
    { value: "medium", label: "Medium", desc: "~1,200 - 1,500 words" },
    { value: "long", label: "Long", desc: "~2,000 - 2,500 words" },
  ];

  const currentLengthDesc = lengths.find((l) => l.value === selectedLength)?.desc || "";

  return (
    <PageContainer
      title="Projects"
      description="Create dynamic article outputs leveraging your captured knowledge base."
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
        
        {/* Left Side: Interactive Selection Option Cards */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Planning something <span className="font-semibold text-primary">brilliant</span>?
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Choose how you want to begin. Leverage your curated knowledge base to generate your article, or start with a blank canvas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Generate from Collection Card */}
            <div
              onClick={() => setMethod("collection")}
              className={cn(
                "group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 flex flex-col justify-between gap-6",
                method === "collection"
                  ? "border-primary bg-primary/[0.03] shadow-md shadow-primary/5"
                  : "border-border/60 hover:border-border bg-card/40 hover:bg-card/85"
              )}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl transition-colors",
                    method === "collection" ? "bg-primary/20 text-primary" : "bg-secondary text-muted-foreground"
                  )}>
                    <Sparkles className="h-5 w-5" />
                  </div>
                  {/* Custom Radio Button */}
                  <div className={cn(
                    "h-5 w-5 rounded-full border flex items-center justify-center transition-all",
                    method === "collection" ? "border-primary" : "border-muted-foreground/35"
                  )}>
                    {method === "collection" && (
                      <div className="h-2.5 w-2.5 rounded-full bg-primary" />
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-bold text-base text-foreground">
                    Generate from Collection
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Use your saved research and insights to automatically structure and write an article.
                  </p>
                </div>
              </div>

              {/* Source collection pill card */}
              <div className="mt-4 p-3 rounded-lg border border-border/15 bg-secondary/30 flex items-center gap-2.5 min-w-0">
                <Database className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="min-w-0 leading-none">
                  <p className="font-semibold text-xs text-foreground truncate">
                    {collection?.name || "AI Agents Research"}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {collection?.sourceCount || 24} Sources
                  </p>
                </div>
              </div>
            </div>

            {/* Start Writing Manually Card */}
            <div
              onClick={() => setMethod("manual")}
              className={cn(
                "group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 flex flex-col justify-between gap-6",
                method === "manual"
                  ? "border-primary bg-primary/[0.03] shadow-md shadow-primary/5"
                  : "border-border/60 hover:border-border bg-card/40 hover:bg-card/85"
              )}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl transition-colors",
                    method === "manual" ? "bg-primary/20 text-primary" : "bg-secondary text-muted-foreground"
                  )}>
                    <Edit2 className="h-5 w-5" />
                  </div>
                  {/* Custom Radio Button */}
                  <div className={cn(
                    "h-5 w-5 rounded-full border flex items-center justify-center transition-all",
                    method === "manual" ? "border-primary" : "border-muted-foreground/35"
                  )}>
                    {method === "manual" && (
                      <div className="h-2.5 w-2.5 rounded-full bg-primary" />
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-bold text-base text-foreground">
                    Start Writing Manually
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Begin with a blank editor and pull in insights from your library as you go.
                  </p>
                </div>
              </div>

              {/* Just a filler to keep layout heights balanced */}
              <div className="h-12" />
            </div>
          </div>
        </div>

        {/* Right Side: Generation Configuration Panel */}
        <div className="lg:col-span-5">
          <Card className="border-border/15 bg-card/70 shadow-lg backdrop-blur-md">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-border/10 pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                    Generation Config
                  </span>
                </div>
                <HelpCircle className="h-4 w-4 text-muted-foreground" />
              </div>

              {/* Connected collection info card */}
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

              {/* Form Input fields */}
              <div className={cn("space-y-5", method === "manual" && "hidden")}>
                {/* Primary Goal */}
                <div className="space-y-2.5">
                  <span className="text-xs font-semibold text-foreground">Primary Goal</span>
                  <Controller
                    name="primaryGoal"
                    control={control}
                    render={({ field }) => (
                      <div className="grid grid-cols-2 gap-2.5">
                        {goals.map((g) => (
                          <button
                            type="button"
                            key={g}
                            onClick={() => field.onChange(g)}
                            className={cn(
                              "py-2.5 px-3 rounded-lg border text-xs font-semibold text-center transition-all cursor-pointer",
                              field.value === g
                                ? "bg-primary/10 text-primary border-primary/30"
                                : "bg-background hover:bg-secondary/40 text-muted-foreground border-border/60 hover:text-foreground"
                            )}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    )}
                  />
                </div>

                {/* Target Audience */}
                <div className="space-y-2">
                  <label htmlFor="targetAudience" className="text-xs font-semibold text-foreground">
                    Target Audience
                  </label>
                  <Controller
                    name="targetAudience"
                    control={control}
                    render={({ field }) => (
                      <Input
                        id="targetAudience"
                        {...field}
                        placeholder="e.g. Technical (Developers, Engineers)"
                        className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45"
                      />
                    )}
                  />
                </div>

                {/* Voice & Tone sliders */}
                <div className="space-y-4 pt-1">
                  <span className="text-xs font-semibold text-foreground">Voice & Tone</span>

                  {/* Slider 1: Professional vs Conversational */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      <span>Professional</span>
                      <span>Conversational</span>
                    </div>
                    <Controller
                      name="toneProfessional"
                      control={control}
                      render={({ field }) => (
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                        />
                      )}
                    />
                  </div>

                  {/* Slider 2: Concise vs Descriptive */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      <span>Concise</span>
                      <span>Descriptive</span>
                    </div>
                    <Controller
                      name="toneConcise"
                      control={control}
                      render={({ field }) => (
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                        />
                      )}
                    />
                  </div>
                </div>

                {/* Target Length */}
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-foreground">Target Length</span>
                    <span className="text-[10px] font-bold text-muted-foreground bg-secondary/80 border border-border/25 px-2 py-0.5 rounded-sm">
                      {currentLengthDesc}
                    </span>
                  </div>
                  <Controller
                    name="targetLength"
                    control={control}
                    render={({ field }) => (
                      <div className="flex border border-border/60 rounded-lg p-0.5 bg-secondary/40 w-full">
                        {lengths.map((l) => (
                          <button
                            type="button"
                            key={l.value}
                            onClick={() => field.onChange(l.value)}
                            className={cn(
                              "flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer",
                              field.value === l.value
                                ? "bg-card text-foreground shadow-2xs border border-border/20"
                                : "text-muted-foreground hover:text-foreground bg-transparent"
                            )}
                          >
                            {l.label}
                          </button>
                        ))}
                      </div>
                    )}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-4 border-t border-border/10">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.push("/dashboard/projects")}
                  className="flex-1 h-10 font-semibold text-xs border border-border/30 rounded-lg bg-transparent text-foreground hover:bg-secondary/40 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isStartingManual || (method === "collection" && !collection)}
                  className="flex-1 h-10 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-sm shadow-primary/20"
                >
                  {method === "collection" ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5 fill-current" />
                      Generate Article
                    </>
                  ) : isStartingManual ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Opening Editor…
                    </>
                  ) : (
                    "Open Blank Editor"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

      </form>
    </PageContainer>
  );
}
