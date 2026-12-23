export interface SourceItem {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  /** Platform the source was captured from ("twitter" | "linkedin" | "substack" …). */
  platform?: string;
  /** Canonical permalink of the original post, when the capture carried one. */
  sourceUrl?: string | null;
  content: string;
  collection: string; // for backward compatibility
  collectionId?: string | null; // link to CollectionItem
  timeAgo: string;
  capturedAt: string; // ISO date string
  tags: string[];
  isFavorite: boolean;
  isArchived: boolean;
  likesCount: number;
  repostsCount: number;
  mediaType: "image" | "video" | "thread" | "text";
  mediaUrls?: string[];
}

export interface CollectionItem {
  id: string;
  publicId?: string;
  name: string;
  description: string;
  coverType: "pattern" | "avatars" | "artwork" | "media";
  coverValue: string; // Presets or styling names e.g., "gradient-indigo", "pattern-dots"
  sourcesCount: number;
  updatedAt: string; // formatted time description
  updatedAtTime: string; // ISO date string
  createdAt: string; // ISO date string
  status: "planning" | "ready" | "generating" | "published" | "archived";
  tags: string[];
  authors: string[];
  notes?: string;
  aiSummary?: string;
  scriptOutline?: string;
  podcastSettings?: {
    voice: string;
    music: string;
    duration: string;
    language: string;
    style: string;
  };
  generationHistory?: {
    id: string;
    filename: string;
    duration: string;
    date: string;
    status: "completed" | "failed" | "generating";
    url?: string;
  }[];
}

export interface PipelineStage {
  name: string;
  status: "completed" | "active" | "pending";
  eta?: string;
}

export interface PipelineJob {
  id: string;
  projectTitle: string;
  status: "Running" | "Idle" | "Completed" | "Failed";
  progress: number;
  stages: PipelineStage[];
}

export interface ProjectItem {
  id: string;
  publicId?: string;
  tag: "IN REVIEW" | "READY" | "PLANNING";
  title: string;
  sourcesCount: number;
  durationEst: string;
  stageName: string;
  progress: number;
  relativeTime: string;
}

export interface CollectionProjectItem extends ProjectItem {
  collectionId: string | null;
  publicId?: string;
  outputType: "Podcast" | "Article" | "Newsletter" | "Thread" | "Research Brief";
  lastEditedAt: string; // ISO date string
}

export interface AnalyticsStats {
  sourcesCollected: {
    total: number;
    todayChange: number;
    trendPercentage: number;
    history: number[]; // Last 7 days values
  };
  collections: {
    total: number;
    largestName: string;
    largestCount: string;
    recentlyUpdated: string;
  };
  aiGenerations: {
    total: number;
    completed: number;
    failed: number;
    runningCount: number;
    progress: number;
  };
  /**
   * Capture counts per platform, leader first. Replaces the old podcast-project
   * counter — the dashboard now answers "where does my library come from?"
   * instead of "how many podcasts are mid-flight?".
   */
  sourceBreakdown: {
    total: number;
    platforms: { platform: string; count: number }[];
  };
}

export const mockAnalyticsStats: AnalyticsStats = {
  sourcesCollected: {
    total: 4289,
    todayChange: 42,
    trendPercentage: 12,
    history: [30, 45, 35, 60, 48, 85, 95], // Bar chart values
  },
  collections: {
    total: 14,
    largestName: "Startup Advice",
    largestCount: "1.2k",
    recentlyUpdated: "Naval Wisdom",
  },
  aiGenerations: {
    total: 1104,
    completed: 1102,
    failed: 2,
    runningCount: 1,
    progress: 70,
  },
  sourceBreakdown: {
    total: 4289,
    platforms: [
      { platform: "twitter", count: 2814 },
      { platform: "linkedin", count: 912 },
      { platform: "substack", count: 389 },
      { platform: "web", count: 174 },
    ],
  },
};

export const mockProjectItems: ProjectItem[] = [
  {
    id: "proj-1",
    tag: "IN REVIEW",
    title: "The Naval Almanac Vol 2",
    sourcesCount: 124,
    durationEst: "45m audio est.",
    stageName: "Scripting",
    progress: 65,
    relativeTime: "2 hours ago",
  },
  {
    id: "proj-2",
    tag: "READY",
    title: "PG Essays on Startups",
    sourcesCount: 45,
    durationEst: "15m audio est.",
    stageName: "Review Audio",
    progress: 100,
    relativeTime: "5 hours ago",
  },
  {
    id: "proj-3",
    tag: "PLANNING",
    title: "AI Trends 2024",
    sourcesCount: 12,
    durationEst: "5m audio est.",
    stageName: "Gathering content",
    progress: 15,
    relativeTime: "1 day ago",
  },
];

export const mockCollectionProjects: CollectionProjectItem[] = [
  {
    id: "proj-1",
    tag: "IN REVIEW",
    title: "The Naval Almanac Vol 2",
    sourcesCount: 124,
    durationEst: "45m audio est.",
    stageName: "Scripting",
    progress: 65,
    relativeTime: "2 hours ago",
    collectionId: "col-1",
    outputType: "Podcast",
    lastEditedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "proj-2",
    tag: "READY",
    title: "Naval Wisdom Brief",
    sourcesCount: 45,
    durationEst: "15m read est.",
    stageName: "Review",
    progress: 100,
    relativeTime: "4 hours ago",
    collectionId: "col-1",
    outputType: "Research Brief",
    lastEditedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "proj-3",
    tag: "PLANNING",
    title: "AI Trends 2024",
    sourcesCount: 12,
    durationEst: "5m audio est.",
    stageName: "Gathering content",
    progress: 15,
    relativeTime: "1 day ago",
    collectionId: "col-3",
    outputType: "Article",
    lastEditedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
];

export const mockCollections: CollectionItem[] = [
  {
    id: "col-1",
    name: "The Naval Almanac Vol 2",
    description: "A comprehensive compilation of Naval Ravikant's thoughts on wealth, happiness, and leverage in the modern era.",
    coverType: "pattern",
    coverValue: "gradient-indigo",
    sourcesCount: 4,
    updatedAt: "Updated 2h ago",
    updatedAtTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    status: "planning",
    tags: ["LEVERAGE", "HAPPINESS", "WEALTH"],
    authors: ["Naval Ravikant"],
    notes: "Key themes to structure the podcast episode:\n1. Specific Knowledge & Leverage\n2. Productizing Yourself\n3. Accountability and Judgment\n4. Peace of Mind and Mental Models",
    aiSummary: "This collection compiles Naval Ravikant's philosophical framework on modern leverage. It emphasizes that building wealth is about understanding specific knowledge, finding leverage, and making sound judgment calls, rather than renting out your time. It maps these ideas onto personal freedom and ultimate happiness.",
    scriptOutline: "### Section 1: Intro\n- Hook: Why renting out your time won't make you rich.\n- Introduction to Naval's concept of leverage.\n\n### Section 2: Types of Leverage\n- Code and Media (permissionless leverage).\n- Labor and Capital (permissioned leverage).\n\n### Section 3: Productizing Yourself\n- Authenticity as your unique differentiator.\n- Finding your 'specific knowledge'.\n\n### Section 4: Outro & Takeaways\n- Summary: Live a life of compounding interest in all areas.",
    podcastSettings: {
      voice: "Serena - Natural & Warm",
      music: "Lo-Fi Beats (Subdued)",
      duration: "10-15 mins",
      language: "English",
      style: "Conversational & Philosophical",
    },
    generationHistory: [
      {
        id: "gen-1-1",
        filename: "Naval_Almanac_V2_Episode1.mp3",
        duration: "12:45",
        date: "2026-08-04T18:30:00Z",
        status: "completed",
        url: "/audio/naval-episode-1.mp3",
      },
      {
        id: "gen-1-2",
        filename: "Naval_Almanac_V2_Intro_Test.mp3",
        duration: "2:10",
        date: "2026-08-03T14:15:00Z",
        status: "completed",
        url: "/audio/naval-test.mp3",
      },
    ],
  },
  {
    id: "col-2",
    name: "AI in Healthcare",
    description: "Exploring recent breakthroughs in generative AI applied to diagnostics, surgery, drug discovery, and clinical paperwork.",
    coverType: "avatars",
    coverValue: "indigo-violet",
    sourcesCount: 3,
    updatedAt: "Updated 1d ago",
    updatedAtTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    status: "ready",
    tags: ["BIOTECH", "AI RESEARCH", "HEALTHCARE"],
    authors: ["Sarah Jenkins", "MarkAI", "Alex Chen"],
    notes: "Notes for AI in Healthcare:\n- Focus on actual FDA approvals.\n- Mention LLM integration in EHR (Electronic Health Records).\n- Talk about AlphaFold 3 and molecular structure generation.",
    aiSummary: "Generative AI is shifting from administrative tasks (like dictation summarization) to core medical research and diagnostics. This workspace gathers sources reflecting deep tech integrations in hospital operating rooms and predictive biology pipelines.",
    scriptOutline: "### Section 1: Administrative Revolution\n- Dictation, paperwork automation, reducing clinician burnout.\n\n### Section 2: Clinical Decision Support\n- AI in imaging diagnostics: oncology, radiology.\n- AI as an assistant to surgeons.\n\n### Section 3: Drug Discovery & AlphaFold\n- Accelerating molecular design from years to days.",
    podcastSettings: {
      voice: "Marcus - Corporate & Clear",
      music: "Ambient Electronic (Inspirational)",
      duration: "15-20 mins",
      language: "English",
      style: "Professional Narrative",
    },
    generationHistory: [],
  },
  {
    id: "col-3",
    name: "Bootstrapping SaaS",
    description: "Indie hacker perspectives on building profitable micro-SaaS projects with zero venture backing and extreme focus on capital efficiency.",
    coverType: "artwork",
    coverValue: "emerald-teal",
    sourcesCount: 3,
    updatedAt: "Updated 3d ago",
    updatedAtTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
    status: "generating",
    tags: ["INDIE HACKERS", "SAAS", "STARTUPS"],
    authors: ["Alex Chen", "Paul Graham"],
    notes: "Key bootstrapped SaaS rules:\n- Solve your own problem.\n- Charge from day one.\n- Don't spend money on ads until you have product-market fit.",
    aiSummary: "A collection highlighting the growing micro-SaaS philosophy. Prominent themes emphasize building single-utility tools, optimizing for cash flow, iterating rapidly in public, and bypassing the traditional VC seed-round funding tracks completely.",
    scriptOutline: "### Section 1: Ideation\n- Validating demand by pre-selling or launching MVPs on Product Hunt.\n\n### Section 2: Pricing\n- Why charging from Day 1 filter out bad users and validates true demand.\n\n### Section 3: Solopreneurship vs Agency\n- Keeping margins high (90%+) and overhead low.",
    podcastSettings: {
      voice: "Emma - Casual & Friendly",
      music: "Upbeat Acoustic",
      duration: "5-10 mins",
      language: "English",
      style: "Casual Interview/Dialogue",
    },
    generationHistory: [
      {
        id: "gen-3-1",
        filename: "Indie_SaaS_Episode_Active_Draft.mp3",
        duration: "8:20",
        date: "2026-08-04T20:10:00Z",
        status: "generating",
      },
    ],
  },
  {
    id: "col-4",
    name: "Design Systems 2024",
    description: "Trends in semantic tokens, dark mode implementation, and fluid typography, matching token names directly to CSS variables.",
    coverType: "media",
    coverValue: "rose-purple",
    sourcesCount: 2,
    updatedAt: "Updated 1w ago",
    updatedAtTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    status: "published",
    tags: ["DESIGN SYSTEMS", "CSS", "UIUX"],
    authors: ["Sarah Jenkins"],
    notes: "Focus on Tailwind CSS v4 variables, standard CSS custom properties, and design handoffs in Figma.",
    aiSummary: "Detailed discussions on creating highly maintainable design system architectures. Explains token structures (global, semantic, component), the role of component boundaries, and aligning design environments directly with code libraries.",
    scriptOutline: "### Section 1: Token Architecture\n- Global vs Semantic design tokens.\n- Handling theme variations (Light/Dark) natively.\n\n### Section 2: Code Alignment\n- Reusable component architectures.\n- Syncing Figma variables to Tailwind configuration.",
    podcastSettings: {
      voice: "Serena - Natural & Warm",
      music: "Chill Synthwave",
      duration: "10-15 mins",
      language: "English",
      style: "Educational & Detailed",
    },
    generationHistory: [
      {
        id: "gen-4-1",
        filename: "Design_Systems_Final.mp3",
        duration: "11:05",
        date: "2026-07-28T09:00:00Z",
        status: "completed",
        url: "/audio/design-final.mp3",
      },
    ],
  },
];

export const mockSources: SourceItem[] = [
  {
    id: "source-1",
    name: "Alex Chen",
    handle: "alexc_dev",
    avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
    content: "Stop building features nobody asked for. Talk to your users, build a minimal version, and iterate based on real feedback. The graveyard of startups is full of perfectly engineered products that solved zero problems.",
    collection: "Bootstrapping SaaS",
    collectionId: "col-3",
    timeAgo: "2h ago",
    capturedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    tags: ["STARTUP ADVICE", "product", "growth"],
    isFavorite: false,
    isArchived: false,
    likesCount: 156,
    repostsCount: 32,
    mediaType: "text",
  },
  {
    id: "source-2",
    name: "Sarah Jenkins",
    handle: "sarahjdesign",
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
    content: "The new grid system updates in Figma are absolute magic. Here's a quick breakdown of how I'm setting up my scalable design tokens now: 🧵👇",
    collection: "Design Systems 2024",
    collectionId: "col-4",
    timeAgo: "5h ago",
    capturedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    tags: ["UNORGANIZED", "design"],
    isFavorite: false,
    isArchived: false,
    likesCount: 342,
    repostsCount: 84,
    mediaType: "image",
    mediaUrls: [
      "https://images.unsplash.com/photo-1541462608143-67571c6738dd?w=600&auto=format&fit=crop&q=80",
    ],
  },
  {
    id: "source-3",
    name: "MarkAI",
    handle: "mark_ai_news",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    content: "LLMs aren't just calculators for text. They are reasoning engines if prompted correctly. Chain-of-thought isn't a hack, it's exposing the latent space traversal process.",
    collection: "AI in Healthcare",
    collectionId: "col-2",
    timeAgo: "1d ago",
    capturedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    tags: ["AI RESEARCH", "llms", "prompting"],
    isFavorite: true,
    isArchived: false,
    likesCount: 1205,
    repostsCount: 290,
    mediaType: "text",
  },
  {
    id: "source-4",
    name: "Paul Graham",
    handle: "paulg",
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80",
    content: "The way to get startup ideas is not to try to think of startup ideas. It's to look for problems, preferably problems you have yourself.",
    collection: "Bootstrapping SaaS",
    collectionId: "col-3",
    timeAgo: "2 days ago",
    capturedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    tags: ["STARTUP ADVICE", "ideation"],
    isFavorite: true,
    isArchived: false,
    likesCount: 5210,
    repostsCount: 1420,
    mediaType: "text",
  },
  {
    id: "source-5",
    name: "Naval Ravikant",
    handle: "naval",
    avatarUrl: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=100&auto=format&fit=crop&q=80",
    content: "If you cannot decide, the answer is no. If you have two paths and they are relatively equal, take the path that is more difficult and painful in the short term.",
    collection: "The Naval Almanac Vol 2",
    collectionId: "col-1",
    timeAgo: "3 days ago",
    capturedAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    tags: ["LEVERAGE", "wisdom"],
    isFavorite: true,
    isArchived: false,
    likesCount: 9840,
    repostsCount: 2310,
    mediaType: "text",
  },
  {
    id: "source-6",
    name: "Naval Ravikant",
    handle: "naval",
    avatarUrl: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=100&auto=format&fit=crop&q=80",
    content: "You want to find work that feels like play to you, but looks like work to others. That is where true compounding leverage occurs.",
    collection: "The Naval Almanac Vol 2",
    collectionId: "col-1",
    timeAgo: "4 days ago",
    capturedAt: new Date(Date.now() - 96 * 60 * 60 * 1000).toISOString(),
    tags: ["LEVERAGE", "career"],
    isFavorite: false,
    isArchived: false,
    likesCount: 4210,
    repostsCount: 940,
    mediaType: "text",
  },
  {
    id: "source-7",
    name: "Paul Graham",
    handle: "paulg",
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80",
    content: "It is better to make a few people really happy than to make many people semi-happy. In the early stages, depth of user engagement trumps breadth every single time.",
    collection: "Bootstrapping SaaS",
    collectionId: "col-3",
    timeAgo: "5 days ago",
    capturedAt: new Date(Date.now() - 120 * 60 * 60 * 1000).toISOString(),
    tags: ["STARTUP ADVICE", "growth"],
    isFavorite: false,
    isArchived: false,
    likesCount: 3105,
    repostsCount: 780,
    mediaType: "text",
  },
  {
    id: "source-8",
    name: "Naval Ravikant",
    handle: "naval",
    avatarUrl: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=100&auto=format&fit=crop&q=80",
    content: "Earn with your mind, not your time. Renting out your time means you are wage-dependent and cannot compound your outputs exponentially.",
    collection: "The Naval Almanac Vol 2",
    collectionId: "col-1",
    timeAgo: "1 week ago",
    capturedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ["WEALTH", "LEVERAGE"],
    isFavorite: false,
    isArchived: false,
    likesCount: 11200,
    repostsCount: 3200,
    mediaType: "text",
  },
  {
    id: "source-9",
    name: "Naval Ravikant",
    handle: "naval",
    avatarUrl: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=100&auto=format&fit=crop&q=80",
    content: "The ultimate leverage is permissionless: code and media. They scale infinitely for zero marginal cost, operating while you sleep.",
    collection: "The Naval Almanac Vol 2",
    collectionId: "col-1",
    timeAgo: "1 week ago",
    capturedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ["WEALTH", "LEVERAGE"],
    isFavorite: true,
    isArchived: false,
    likesCount: 8900,
    repostsCount: 2200,
    mediaType: "text",
  },
  {
    id: "source-10",
    name: "Sarah Jenkins",
    handle: "sarahjdesign",
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
    content: "CSS subgrid is now supported in all major browsers. It makes nesting layouts and keeping column alignments across independent card hierarchies extremely simple.",
    collection: "Design Systems 2024",
    collectionId: "col-4",
    timeAgo: "2 weeks ago",
    capturedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ["design", "CSS"],
    isFavorite: false,
    isArchived: false,
    likesCount: 875,
    repostsCount: 120,
    mediaType: "text",
  },
  {
    id: "source-11",
    name: "MarkAI",
    handle: "mark_ai_news",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    content: "New clinical trial uses CNN-based diagnostic systems to scan breast mammographies, demonstrating a 94.2% sensitivity rate, higher than average radiologist thresholds. Combined human-AI setups achieve 98.6%.",
    collection: "AI in Healthcare",
    collectionId: "col-2",
    timeAgo: "2 weeks ago",
    capturedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ["HEALTHCARE", "AI RESEARCH"],
    isFavorite: false,
    isArchived: false,
    likesCount: 654,
    repostsCount: 145,
    mediaType: "text",
  },
  {
    id: "source-12",
    name: "MarkAI",
    handle: "mark_ai_news",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    content: "FDA has approved a record number of medical AI algorithms in 2023, with over 78% focusing on radiology diagnostics, followed closely by cardiology predictive modeling.",
    collection: "AI in Healthcare",
    collectionId: "col-2",
    timeAgo: "3 weeks ago",
    capturedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    tags: ["HEALTHCARE", "BIOTECH"],
    isFavorite: false,
    isArchived: false,
    likesCount: 432,
    repostsCount: 88,
    mediaType: "text",
  },
];

export const mockPipelineJob: PipelineJob = {
  id: "job-1",
  projectTitle: "Naval Podcast Trans...",
  status: "Running",
  progress: 40,
  stages: [
    { name: "Organizing", status: "completed" },
    { name: "Scripting", status: "active", eta: "~2m left" },
    { name: "Generating Voice", status: "pending" },
    { name: "Finalizing Audio", status: "pending" },
  ],
};
