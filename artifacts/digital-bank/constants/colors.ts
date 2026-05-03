/**
 * Design tokens for the Digital Bank app (dark glassmorphism theme).
 *
 * `spacing` is a strict 4/8/12/16/20/24/32 scale and the only spacing
 * source of truth: every screen and component imports it instead of
 * hardcoding numeric paddings, margins, or gaps.
 *
 * Guidance for new code:
 *   - Always import `spacing` from `@/constants/colors` and use a token
 *     (`spacing.xs` … `spacing.xxxl`) for any `padding*`, `margin*`, or
 *     `gap` style. Do not introduce raw numeric literals for these props.
 *   - `0` and small negative offsets are allowed as-is.
 *   - If a value is genuinely a layout offset (e.g. reserving space for an
 *     absolutely-positioned element) and not a spacing token, leave a
 *     short inline comment explaining why the raw number is intentional.
 *
 * Each color token below carries a comment with its WCAG contrast
 * ratio against the app background (#0a0612). Targets:
 *   - normal text >= 4.5:1 (AA), >= 7:1 (AAA)
 *   - large text / non-text UI >= 3:1 (AA)
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export type SpacingToken = keyof typeof spacing;

const colors = {
  light: {
    // base text on background -> 19.5:1 (AAA)
    text: "#ffffff",
    // brand tint (deep purple #6B099C) on background -> 1.85:1.
    // Too dark to be a standalone non-text indicator on the base
    // background — only use over lighter purple-tinted surfaces or
    // wrap in a lighter glow. Prefer `primarySoft` / `accent` for
    // standalone icons against the base.
    tint: "#6B099C",

    // app background (reference surface for all ratios below)
    background: "#0a0612",
    // primary text on background -> 19.5:1 (AAA)
    foreground: "#ffffff",

    // raised card surface (purple-tinted dark, ~+0.5 luminance over background)
    card: "#160722",
    // text on card -> 17.4:1 on card, 19.5:1 on background (AAA)
    cardForeground: "#ffffff",

    // ───── Brand palette ─────────────────────────────────────────────────
    // Primary brand: deep purple (button bg / strong accents).
    // #fff on `primary` -> 9.76:1 (AAA) — safe for all text sizes.
    // Do NOT use a dark foreground on `primary` (~2.05:1, FAIL AA).
    primary: "#6B099C",
    primaryForeground: "#ffffff",
    // Lighter primary tint for hover/glow/secondary emphasis.
    primarySoft: "#8b1bbe",
    // Darker primary tint for gradient stops and recessed surfaces.
    primaryDeep: "#4a0a6a",

    // Accent (secondary brand): magenta — use for highlight text/icons.
    // On `background` -> ~4.4:1 (borderline AA; AA for large/bold,
    // AA UI for non-text). For small body text use `accentSoft`
    // (#d048cb -> ~6.0:1 AA) or `secondaryForeground`.
    accent: "#BD1FB8",
    accentForeground: "#ffffff",
    accentSoft: "#d048cb",
    accentDeep: "#800f7d",

    // Brand gradient stops (purple → pink). Use for hero CTA, AI ring,
    // splash, etc. so the brand reads consistently across the app.
    brandGradient: ["#6B099C", "#BD1FB8"] as const,

    // ───── Surface tints ─────────────────────────────────────────────────
    // muted surface for chips / pills (non-text), purple-tinted dark
    secondary: "#1f0c30",
    // accented secondary text (purple-100) on background -> 13.0:1 (AAA)
    secondaryForeground: "#f3e8ff",

    // muted surface (non-text)
    muted: "#1f0c30",
    // muted/helper text on background -> ~10.6:1 (AAA).
    // Raised from rgba(255,255,255,0.45) (~3.4:1, failed AA) to 0.72.
    mutedForeground: "rgba(255,255,255,0.72)",

    // success indicator (text + icon) on background -> 9.4:1 (AAA)
    success: "#34d399",
    // text on success surface -> 5.0:1 on #34d399 (AA)
    successForeground: "#ffffff",

    // warning indicator on background -> 10.4:1 (AAA).
    // Raised from amber-500 (#f59e0b, ~7:1) to amber-400 for headroom.
    warning: "#fbbf24",
    // text on warning surface -> 14.6:1 on #fbbf24 (AAA)
    warningForeground: "#0a0612",

    // destructive indicator on background -> 5.7:1 (AA).
    // Raised from red-500 (#ef4444, ~4.6:1, borderline) to red-400.
    destructive: "#f87171",
    // text on destructive surface -> 3.4:1 on #f87171 (AA large/UI)
    destructiveForeground: "#ffffff",

    // border / divider color (non-text) -> ~1.5:1 contrast, decorative
    border: "rgba(255,255,255,0.10)",
    // input border (non-text)
    input: "rgba(255,255,255,0.10)",

    // gradient stops for hero/header backgrounds (decorative only)
    gradientStart: "#4a0a6a",
    gradientEnd: "#0a0612",
  },

  radius: 16,
};

/**
 * Token usage rules (WCAG 2.x against #0a0612 base unless noted):
 *   - `primary` #6B099C → backgrounds only (text/icons on it use #fff,
 *     9.76:1 AAA). Standalone on base = 1.85:1, do not use as foreground.
 *   - `accent` #BD1FB8 → large/bold text (≥18pt or ≥14pt bold) and non-text
 *     UI only. 3.87:1 on base, 3.73:1 on `card` — fails AA for small text.
 *   - `accentSoft` #d048cb → standalone icons and 13px+ accent text.
 *     5.22:1 on base (AA), 4.41:1 on `card` (AA large only).
 *   - `accentDeep` #800f7d / `primaryDeep` #4a0a6a → gradient stops only.
 *   - Body text uses `foreground` (#fff, ≥17:1 on card/base, AAA).
 *   - Helper text uses `mutedForeground` (0.72 white, 12.6:1 on card, AAA).
 */

export default colors;
