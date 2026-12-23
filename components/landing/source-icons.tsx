import type { SVGProps } from "react";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";

type LogoProps = SVGProps<SVGSVGElement>;

export function XLogo({ className, ...props }: LogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-4 w-4 shrink-0", className)}
      fill="currentColor"
      role="img"
      aria-label="X"
      {...props}
    >
      <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
    </svg>
  );
}

export function LinkedInLogo({ className, ...props }: LogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-4 w-4 shrink-0", className)}
      fill="currentColor"
      role="img"
      aria-label="LinkedIn"
      {...props}
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

export function SubstackLogo({ className, ...props }: LogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-4 w-4 shrink-0", className)}
      fill="currentColor"
      role="img"
      aria-label="Substack"
      {...props}
    >
      <path d="M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z" />
    </svg>
  );
}

/** Human-readable name of a platform, for chrome text ("View on LinkedIn"). */
const PLATFORM_LABELS: Record<string, string> = {
  twitter: "X",
  x: "X",
  linkedin: "LinkedIn",
  substack: "Substack",
  threads: "Threads",
  instagram: "Instagram",
  facebook: "Facebook",
};

/** Brand colour per platform, so the mark stays recognisable at 10–14px. */
const PLATFORM_COLORS: Record<string, string> = {
  linkedin: "text-[#0a66c2]",
  substack: "text-[#ff6719]",
};

/**
 * Brand colour as a raw CSS value, for the places that can't take a class:
 * chart segments, legend swatches, inline bars. X resolves to the theme
 * foreground because its mark is black-on-light and white-on-dark.
 */
const PLATFORM_CHART_COLORS: Record<string, string> = {
  twitter: "var(--foreground)",
  linkedin: "#0a66c2",
  substack: "#ff6719",
  threads: "#000000",
  instagram: "#e1306c",
  facebook: "#1877f2",
};

function platformKey(platform?: string | null): string {
  // Mirrors the server's `sourcePlatformSchema.default('twitter')`: a source
  // with no platform id is a legacy Twitter capture.
  return (platform ?? "").trim().toLowerCase() || "twitter";
}

export function platformLabel(platform?: string | null): string {
  return PLATFORM_LABELS[platformKey(platform)] ?? "the web";
}

/** Brand colour of a platform as a CSS value (charts, bars, inline swatches). */
export function platformColor(platform?: string | null): string {
  return PLATFORM_CHART_COLORS[platformKey(platform)] ?? "var(--muted-foreground)";
}

export interface PlatformLogoProps extends LogoProps {
  /** Platform id as stored on the source ("twitter", "linkedin", "substack" …). */
  platform?: string | null;
}

/**
 * The mark of the platform a source came from.
 *
 * Every source used to be rendered with the X glyph regardless of where it was
 * captured, which made a LinkedIn post and a Substack post look identical. The
 * `className` is applied LAST so a caller can override size and colour (the
 * dashboard renders these small and muted inside metadata rows).
 */
export function PlatformLogo({ platform, className, ...props }: PlatformLogoProps) {
  const key = platformKey(platform);
  const classes = cn("h-4 w-4 shrink-0", PLATFORM_COLORS[key], className);

  if (key === "linkedin") return <LinkedInLogo className={classes} {...props} />;
  if (key === "substack") return <SubstackLogo className={classes} {...props} />;
  if (key === "twitter" || key === "x") return <XLogo className={classes} {...props} />;

  // Anything without a dedicated mark (threads, instagram, a plain web link …)
  // still gets a truthful glyph instead of borrowing X's.
  return <Globe className={cn("text-muted-foreground", classes)} aria-label={platformLabel(platform)} {...props} />;
}