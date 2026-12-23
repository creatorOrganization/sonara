"use client";

import * as React from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { Project } from "@/types/projects";
import type { Collection } from "@/types/collections";
import type { Source } from "@/types/sources";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  ArrowLeft,
  Sparkles,
  Database,
  Mic2,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import {
  PODCAST_STUDIO_LINGUISTIC_STYLES,
  PODCAST_STUDIO_MAX_BREAKS,
  PODCAST_STUDIO_MAX_BREAK_SECONDS,
  PODCAST_STUDIO_MAX_HOSTS,
  PODCAST_STUDIO_MIN_BREAK_SECONDS,
  PODCAST_STUDIO_MAX_LINGUISTIC_INTENSITY,
  PODCAST_STUDIO_MIN_LINGUISTIC_INTENSITY,
  PODCAST_STUDIO_DEFAULT_BREAK_SECONDS,
} from "@/types/podcast-studio";
import type {
  PodcastStudioConfig,
  PodcastStudioSpeakerInput,
} from "@/types/podcast-studio";

const speakerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  occupation: z.string().optional(),
  gender: z.string().optional(),
  specialization: z.string().optional(),
  personality: z.string().min(1, "Personality is required"),
  speakingStyle: z.string().min(1, "Speaking style is required"),
});

const studioConfigSchema = z
  .object({
    title: z.string().optional(),
    episodeLengthMinutes: z.number().int().min(1).max(60),
    speakingRateWpm: z.number().int().min(50).max(400),
    breakCount: z.number().int().min(0).max(PODCAST_STUDIO_MAX_BREAKS),
    breakDurationSeconds: z.number().int().min(1).max(300),
    targetWordCount: z.number().int().positive().optional(),
    audience: z.string().min(1, "Audience is required"),
    audienceDescription: z.string().optional(),
    language: z.string().min(1, "Language is required"),
    linguisticStyle: z.enum(PODCAST_STUDIO_LINGUISTIC_STYLES),
    linguisticIntensity: z
      .number()
      .int()
      .min(PODCAST_STUDIO_MIN_LINGUISTIC_INTENSITY)
      .max(PODCAST_STUDIO_MAX_LINGUISTIC_INTENSITY),
    speakers: z.array(speakerSchema).min(1).max(PODCAST_STUDIO_MAX_HOSTS),
    tone: z.string().min(1, "Tone is required"),
    energy: z.number().int().min(0).max(100),
    conversationStyle: z.string().min(1, "Conversation style is required"),
    perspective: z.string().min(1, "Perspective is required"),
    introStyle: z.string().min(1, "Intro style is required"),
    outroStyle: z.string().min(1, "Outro style is required"),
    additionalInstructions: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.breakCount === 0) return true;
      return data.breakDurationSeconds >= PODCAST_STUDIO_MIN_BREAK_SECONDS;
    },
    {
      message: `Breaks must last at least ${PODCAST_STUDIO_MIN_BREAK_SECONDS} seconds`,
      path: ["breakDurationSeconds"],
    },
  );

type StudioConfigFormValues = z.infer<typeof studioConfigSchema>;

export interface PodcastStudioConfigProps {
  project: Project;
  collection?: Collection;
  sources: Source[];
  /** Current config snapshot (from a prior run) to pre-fill the form. */
  initialConfig?: PodcastStudioConfig | null;
  onGenerate: (config: PodcastStudioConfig, title?: string) => void;
}

const DEFAULT_SPEAKERS: Array<
  Pick<
    PodcastStudioSpeakerInput,
    "name" | "occupation" | "gender" | "specialization"
  > & {
    personality: string;
    speakingStyle: string;
  }
> = [
  {
    name: "Alex Morgan",
    occupation: "Lead host",
    gender: "They/them",
    specialization: "systems reliability",
    personality: "Curious, direct, and grounded.",
    speakingStyle: "Asks crisp questions and synthesizes for the listener.",
  },
  {
    name: "Priya Nair",
    occupation: "Co-host",
    gender: "She/her",
    specialization: "agent UX",
    personality: "Analytical, warm, occasionally playful.",
    speakingStyle: "Challenges ideas respectfully and brings the contrarian take.",
  },
];

function labelForStep(index: number, total: number): string {
  const first = index === 0;
  const last = index === total - 1;
  if (first) return "Host";
  if (last) return "Co-host";
  return `Speaker ${index + 1}`;
}

export function PodcastStudioConfig({
  project,
  collection,
  sources,
  initialConfig,
  onGenerate,
}: PodcastStudioConfigProps) {
  const { control, handleSubmit, watch, setValue } = useForm<StudioConfigFormValues>({
    resolver: zodResolver(studioConfigSchema),
    defaultValues: initialConfig
      ? {
          episodeLengthMinutes: initialConfig.durationMinutes || initialConfig.episodeLengthMinutes,
          speakingRateWpm: initialConfig.speakingRateWpm,
          breakCount: initialConfig.breakCount,
          breakDurationSeconds:
            initialConfig.breakDurationSeconds || PODCAST_STUDIO_DEFAULT_BREAK_SECONDS,
          targetWordCount: initialConfig.targetWordCount,
          audience: initialConfig.audience,
          audienceDescription: initialConfig.audienceDescription,
          language: initialConfig.language,
          linguisticStyle: (initialConfig.linguisticStyle as StudioConfigFormValues["linguisticStyle"]) || "conversational",
          linguisticIntensity: initialConfig.linguisticIntensity,
          speakers: initialConfig.hosts.map((host) => ({
            name: host.name,
            occupation: host.occupation ?? host.role,
            gender: host.gender ?? "",
            specialization: host.specialization ?? "",
            personality: host.personality,
            speakingStyle: host.speakingStyle,
          })),
          tone: initialConfig.tone,
          energy: initialConfig.energy,
          conversationStyle: initialConfig.conversationStyle,
          perspective: initialConfig.perspective,
          introStyle: initialConfig.introStyle,
          outroStyle: initialConfig.outroStyle,
          additionalInstructions: initialConfig.additionalInstructions,
          title: "",
        }
      : {
          episodeLengthMinutes: 15,
          speakingRateWpm: 150,
          breakCount: 1,
          breakDurationSeconds: PODCAST_STUDIO_DEFAULT_BREAK_SECONDS,
          audience: "Professionals curious about the topic",
          audienceDescription: "",
          language: "English",
          linguisticStyle: "conversational",
          linguisticIntensity: 3,
          speakers: DEFAULT_SPEAKERS,
          tone: "Informative and conversational",
          energy: 65,
          conversationStyle: "Natural back-and-forth with balanced airtime",
          perspective: "Balanced, evidence-led, no cheerleading",
          introStyle: "Cold open with a hook, then a one-line premise",
          outroStyle: "Key takeaway recap and a soft call-to-action",
          additionalInstructions: "",
          title: "",
        },
  });

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "speakers",
  });

  const episodeLength = watch("episodeLengthMinutes");
  const wpm = watch("speakingRateWpm");
  const estimatedWords = Math.round(episodeLength * wpm);
  const breakCount = watch("breakCount");
  const breakSeconds = watch("breakDurationSeconds");
  const breakTime = breakCount * breakSeconds;

  const onSubmit = (data: StudioConfigFormValues) => {
    const config: PodcastStudioConfig = {
      version: "v1",
      hosts: data.speakers.map((speaker, index) => ({
        id: `host-${index + 1}`,
        name: speaker.name,
        role: speaker.occupation?.trim() || `Speaker ${index + 1}`,
        personality: speaker.personality,
        speakingStyle: speaker.speakingStyle,
        gender: speaker.gender?.trim() || undefined,
        occupation: speaker.occupation?.trim() || undefined,
        specialization: speaker.specialization?.trim() || undefined,
      })),
      tone: data.tone,
      audience: data.audience,
      episodeLengthMinutes: data.episodeLengthMinutes,
      language: data.language,
      conversationStyle: data.conversationStyle,
      energy: data.energy,
      perspective: data.perspective,
      introStyle: data.introStyle,
      outroStyle: data.outroStyle,
      additionalInstructions: data.additionalInstructions?.trim() || undefined,
      speakingRateWpm: data.speakingRateWpm,
      durationMinutes: data.episodeLengthMinutes,
      breakCount: data.breakCount,
      breakDurationSeconds: data.breakDurationSeconds,
      targetWordCount: data.targetWordCount || undefined,
      audienceDescription: data.audienceDescription?.trim() || undefined,
      linguisticStyle: data.linguisticStyle,
      linguisticIntensity: data.linguisticIntensity,
      durationToleranceFraction: 0.1,
    };
    onGenerate(config, data.title?.trim() || undefined);
  };

  const swapSpeakers = (from: number, to: number) => {
    if (to < 0 || to >= fields.length) return;
    move(from, to);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-background">
      <div className="w-full px-6 md:px-10 py-8 space-y-8 mx-auto">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-6 border-border/40">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-widest text-primary uppercase">
                Podcast Scripting Studio
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Shape the <span className="font-semibold text-primary">episode</span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
              Who talks, who they talk to, how they talk, and what the material is — Sonara plans
              the structure, writes the dialogue, and tunes the runtime from your collection.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Button asChild variant="outline">
              <Link href="/dashboard/projects" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Projects
              </Link>
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-20">
          {/* Left column: people + language + flow */}
          <div className="lg:col-span-7 space-y-6">
            {/* Speakers */}
            <Card className="border-border/15 bg-card/70 shadow-lg backdrop-blur-md">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-border/10 pb-4">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                      Speakers
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground">
                    {fields.length}/{PODCAST_STUDIO_MAX_HOSTS}
                  </span>
                </div>

                <div className="space-y-4">
                  {fields.map((field, index) => (
                    <div key={field.id} className="rounded-xl border border-border/15 bg-secondary/20 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                          <Mic2 className="h-3.5 w-3.5 text-primary" />
                          {labelForStep(index, fields.length)}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => swapSpeakers(index, index - 1)}
                            disabled={index === 0}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Move up"
                          >
                            <span className="text-sm font-extrabold leading-none">↑</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => swapSpeakers(index, index + 1)}
                            disabled={index === fields.length - 1}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Move down"
                          >
                            <span className="text-sm font-extrabold leading-none">↓</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            disabled={fields.length <= 1}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Remove speaker"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <Controller
                          name={`speakers.${index}.name`}
                          control={control}
                          render={({ field: f }) => (
                            <Input {...f} placeholder="Name" className="h-9 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                          )}
                        />
                        <Controller
                          name={`speakers.${index}.occupation`}
                          control={control}
                          render={({ field: f }) => (
                            <Input {...f} placeholder="Occupation / role (e.g. Lead host)" className="h-9 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                          )}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <Controller
                          name={`speakers.${index}.gender`}
                          control={control}
                          render={({ field: f }) => (
                            <Input {...f} placeholder="Pronouns (e.g. she/her)" className="h-9 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                          )}
                        />
                        <Controller
                          name={`speakers.${index}.specialization`}
                          control={control}
                          render={({ field: f }) => (
                            <Input {...f} placeholder="Specialization (e.g. systems reliability)" className="h-9 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                          )}
                        />
                      </div>
                      <Controller
                        name={`speakers.${index}.personality`}
                        control={control}
                        render={({ field: f }) => (
                          <Textarea {...f} placeholder="Personality" rows={2} className="text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                        )}
                      />
                      <Controller
                        name={`speakers.${index}.speakingStyle`}
                        control={control}
                        render={({ field: f }) => (
                          <Textarea {...f} placeholder="Speaking style" rows={2} className="text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                        )}
                      />
                    </div>
                  ))}
                </div>

                {fields.length < PODCAST_STUDIO_MAX_HOSTS && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      append({
                        name: "",
                        occupation: "",
                        gender: "",
                        specialization: "",
                        personality: "",
                        speakingStyle: "",
                      })
                    }
                    className="h-9 font-semibold text-xs border-border/40 text-foreground hover:bg-secondary/40 rounded-lg gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Speaker
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* How they talk */}
            <Card className="border-border/15 bg-card/70 shadow-lg backdrop-blur-md">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center gap-2 border-b border-border/10 pb-4">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                    How They Talk
                  </span>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="studio-tone" className="text-xs font-semibold text-foreground">Tone</label>
                    <Controller
                      name="tone"
                      control={control}
                      render={({ field }) => (
                        <Input id="studio-tone" {...field} placeholder="e.g. Informative and conversational" className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="studio-conversationStyle" className="text-xs font-semibold text-foreground">Conversation Style</label>
                    <Controller
                      name="conversationStyle"
                      control={control}
                      render={({ field }) => (
                        <Textarea id="studio-conversationStyle" {...field} rows={2} placeholder="Natural back-and-forth with balanced airtime" className="text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="studio-perspective" className="text-xs font-semibold text-foreground">Perspective</label>
                    <Controller
                      name="perspective"
                      control={control}
                      render={({ field }) => (
                        <Textarea id="studio-perspective" {...field} rows={2} placeholder="Balanced, evidence-led, no cheerleading" className="text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                      )}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      <span>Energy</span>
                      <span>{watch("energy")}%</span>
                    </div>
                    <Controller
                      name="energy"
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

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label htmlFor="studio-introStyle" className="text-xs font-semibold text-foreground">Intro Style</label>
                      <Controller
                        name="introStyle"
                        control={control}
                        render={({ field }) => (
                          <Input id="studio-introStyle" {...field} placeholder="Cold open with a hook" className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                        )}
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="studio-outroStyle" className="text-xs font-semibold text-foreground">Outro Style</label>
                      <Controller
                        name="outroStyle"
                        control={control}
                        render={({ field }) => (
                          <Input id="studio-outroStyle" {...field} placeholder="Takeaway recap + CTA" className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="studio-additionalInstructions" className="text-xs font-semibold text-foreground">Additional Instructions</label>
                    <Controller
                      name="additionalInstructions"
                      control={control}
                      render={({ field }) => (
                        <Textarea id="studio-additionalInstructions" {...field} rows={2} placeholder="Optional — extra direction for the writer" className="text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column: audience, language, length, breaks, sources */}
          <div className="lg:col-span-5 space-y-6">
            {/* Who they talk to */}
            <Card className="border-border/15 bg-card/70 shadow-lg backdrop-blur-md">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center gap-2 border-b border-border/10 pb-4">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                    Who They Talk To
                  </span>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="studio-audience" className="text-xs font-semibold text-foreground">Target Audience</label>
                    <Controller
                      name="audience"
                      control={control}
                      render={({ field }) => (
                        <Input id="studio-audience" {...field} placeholder="e.g. Professionals curious about the topic" className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="studio-audienceDescription" className="text-xs font-semibold text-foreground">Audience Detail <span className="text-muted-foreground font-normal">(optional)</span></label>
                    <Controller
                      name="audienceDescription"
                      control={control}
                      render={({ field }) => (
                        <Textarea id="studio-audienceDescription" {...field} rows={2} placeholder="e.g. Engineers building AI agents in production" className="text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Language */}
            <Card className="border-border/15 bg-card/70 shadow-lg backdrop-blur-md">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center gap-2 border-b border-border/10 pb-4">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                    Language
                  </span>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="studio-language" className="text-xs font-semibold text-foreground">Spoken Language</label>
                    <Controller
                      name="language"
                      control={control}
                      render={({ field }) => (
                        <Input id="studio-language" {...field} placeholder="English" className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="studio-linguisticStyle" className="text-xs font-semibold text-foreground">Register</label>
                    <Controller
                      name="linguisticStyle"
                      control={control}
                      render={({ field }) => (
                        <select
                          id="studio-linguisticStyle"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.value)}
                          className="w-full h-10 text-xs bg-background/50 border border-border/15 rounded-md px-3 focus-visible:ring-primary/45 focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer capitalize"
                        >
                          {PODCAST_STUDIO_LINGUISTIC_STYLES.map((style) => (
                            <option key={style} value={style}>{style}</option>
                          ))}
                        </select>
                      )}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      <span>Register Intensity</span>
                      <span>{watch("linguisticIntensity")}/5</span>
                    </div>
                    <Controller
                      name="linguisticIntensity"
                      control={control}
                      render={({ field }) => (
                        <input
                          type="range"
                          min={PODCAST_STUDIO_MIN_LINGUISTIC_INTENSITY}
                          max={PODCAST_STUDIO_MAX_LINGUISTIC_INTENSITY}
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                        />
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Length + breaks */}
            <Card className="border-border/15 bg-card/70 shadow-lg backdrop-blur-md">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center gap-2 border-b border-border/10 pb-4">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                    Length &amp; Breaks
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-foreground">Episode Length</span>
                      <span className="text-[10px] font-bold text-muted-foreground bg-secondary/80 border border-border/25 px-2 py-0.5 rounded-sm">
                        {episodeLength} min &bull; ~{estimatedWords.toLocaleString()} words
                      </span>
                    </div>
                    <Controller
                      name="episodeLengthMinutes"
                      control={control}
                      render={({ field }) => (
                        <input
                          type="range"
                          min="1"
                          max="60"
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                        />
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label htmlFor="studio-targetWordCount" className="text-xs font-semibold text-foreground">Target Words <span className="text-muted-foreground font-normal">(optional)</span></label>
                      <Controller
                        name="targetWordCount"
                        control={control}
                        render={({ field }) => (
                          <Input
                            id="studio-targetWordCount"
                            type="number"
                            min={0}
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                            placeholder="Auto from length"
                            className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45"
                          />
                        )}
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="studio-speakingRate" className="text-xs font-semibold text-foreground">Speaking Rate</label>
                      <Controller
                        name="speakingRateWpm"
                        control={control}
                        render={({ field }) => (
                          <Input
                            id="studio-speakingRate"
                            type="number"
                            min={50}
                            max={400}
                            value={field.value}
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45"
                          />
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-foreground">Breaks</span>
                      <span className="text-[10px] font-bold text-muted-foreground bg-secondary/80 border border-border/25 px-2 py-0.5 rounded-sm">
                        {breakCount} &times; {breakSeconds}s = {breakTime}s
                      </span>
                    </div>
                    <Controller
                      name="breakCount"
                      control={control}
                      render={({ field }) => (
                        <input
                          type="range"
                          min="0"
                          max={PODCAST_STUDIO_MAX_BREAKS}
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                        />
                      )}
                    />
                    <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      <span>No breaks</span>
                      <span>Seconds each</span>
                    </div>
                    <Controller
                      name="breakDurationSeconds"
                      control={control}
                      render={({ field }) => (
                        <input
                          type="range"
                          min={1}
                          max={PODCAST_STUDIO_MAX_BREAK_SECONDS}
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                        />
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Source collection */}
            <Card className="border-border/15 bg-card/70 shadow-lg backdrop-blur-md">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-border/10 pb-4">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-foreground uppercase">
                    The Material
                  </span>
                </div>
                <div className="p-3.5 rounded-xl border border-border/15 bg-secondary/20 flex gap-3.5 items-center">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <Database className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9.5px] font-bold text-muted-foreground uppercase tracking-wider">Active Source Collection</span>
                    <p className="font-bold text-sm text-foreground truncate mt-0.5">
                      {collection?.name || project.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {sources.length} items &bull; all sources feed the episode
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="studio-title" className="text-xs font-semibold text-foreground">Episode Title <span className="text-muted-foreground font-normal">(optional)</span></label>
                  <Controller
                    name="title"
                    control={control}
                    render={({ field }) => (
                      <Input id="studio-title" {...field} placeholder="Leave blank to derive from the material" className="h-10 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45" />
                    )}
                  />
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-border/10">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setValue("speakers", DEFAULT_SPEAKERS)}
                    className="flex-1 h-10 font-semibold text-xs border border-border/30 rounded-lg bg-transparent text-foreground hover:bg-secondary/40 cursor-pointer"
                  >
                    Reset
                  </Button>
                  <Button
                    type="submit"
                    disabled={!collection || sources.length === 0}
                    className="flex-1 h-10 font-semibold text-xs bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-sm shadow-primary/20"
                  >
                    <Sparkles className="h-3.5 w-3.5 fill-current" />
                    Write Episode
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </form>
      </div>
    </div>
  );
}
