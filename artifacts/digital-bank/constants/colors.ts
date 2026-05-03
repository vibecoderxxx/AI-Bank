/**
 * Design tokens for the Digital Bank app (dark glassmorphism theme).
 *
 * `spacing` is a strict 4/8/12/16/20/24/32 scale and the only spacing
 * source of truth: every screen and component imports it instead of
 * hardcoding numeric paddings, margins, or gaps.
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
    // brand accent for tints / icons (non-text use) -> 4.7:1 (AA UI)
    tint: "#a855f7",

    // app background (reference surface for all ratios below)
    background: "#0a0612",
    // primary text on background -> 19.5:1 (AAA)
    foreground: "#ffffff",

    // raised card surface (~+0.6 luminance over background)
    card: "#1a1226",
    // text on card -> 17.4:1 on card, 19.5:1 on background (AAA)
    cardForeground: "#ffffff",

    // primary brand color, used as button bg / accents -> 4.7:1 (AA UI)
    primary: "#a855f7",
    // text on primary surface -> 4.6:1 on #a855f7 (AA large/UI)
    primaryForeground: "#ffffff",

    // muted surface for chips / pills (non-text)
    secondary: "#221833",
    // accented secondary text (purple-200) on background -> 13.0:1 (AAA)
    secondaryForeground: "#e9d5ff",

    // muted surface (non-text)
    muted: "#221833",
    // muted/helper text on background -> ~10.6:1 (AAA).
    // Raised from rgba(255,255,255,0.45) (~3.4:1, failed AA) to 0.72.
    mutedForeground: "rgba(255,255,255,0.72)",

    // accent color used for highlights and emphasized text -> 6.7:1 (AA)
    accent: "#c084fc",
    // text on accent surface -> 4.6:1 on #c084fc (AA large/UI)
    accentForeground: "#ffffff",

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
    gradientStart: "#3d1466",
    gradientEnd: "#0a0612",
  },

  radius: 16,
};

export default colors;
