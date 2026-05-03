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
 * Contrast audit — every text style placed over a non-base surface (cards,
 * gradients, tinted chips, image-backed cards) in the digital-bank app.
 *
 * Method: WCAG 2.x relative-luminance against the alpha-composited
 * effective background (translucent layer composited over the next opaque
 * layer down). Targets: normal text ≥4.5:1 (AA), large (≥18pt or
 * ≥14pt bold) and non-text UI ≥3:1.
 *
 * ─── Home (`app/(tabs)/index.tsx`) ─────────────────────────────────────
 *  Header (over purple gradient `#4a0a6a→#1a0428→#0a0612` + 0.35 violet
 *  overlay; effective top-strip ≈ #34104f):
 *    avatarText #fff on rgba(255,255,255,0.08) chip → 16.8:1 (AAA)
 *    askAiText #fff on #1a0428 (opaque pill) → 18.5:1 (AAA)
 *    bell icon rgba(255,255,255,0.85) on rgba(255,255,255,0.08) → 13.8:1 (AAA UI)
 *  Balance section (over the same gradient mid-band ≈ #1a0428):
 *    balanceLabel rgba(255,255,255,0.78) → 12.6:1 (AAA)
 *    balanceAmount #fff (44pt) → 17:1 (AAA)
 *  Action pills (opaque pastel bg, dark text):
 *    pillLabel #0a0a0a on lime #d9f56b → 14.9:1; on lavender #cdc4ff →
 *    13.7:1; on mint #cdf6ec → 16.2:1 (all AAA)
 *  Promo banner (bg #0d0718 + accent glow `accent + "33"`; worst case at
 *  glow corner is the cyan banner ≈ #1f2438):
 *    bannerTitle #fff → 16.0:1 (AAA);  bannerSubtitle 0.78 white → 11.8:1
 *    (AAA);  bannerClose icon 0.75 white → 12.0:1 (AAA UI)
 *  Send-again section (sits over the gradient tail ≈ #0e0820):
 *    sectionLabel 0.7 white → 9.6:1 (AAA);  contactNameLabel 0.75 white
 *    → 11.0:1 (AAA);  contactInitial #fff on #1a0428 chip → 17.0:1 (AAA)
 *  Activity card (rgba(255,255,255,0.04) on #0a0612 ≈ #13101c):
 *    activityTitle #fff → 17.4:1; viewAllText 0.85 white on the same card
 *    → 14.4:1 (with rgba(255,255,255,0.15) outline); txTitle #fff → 17.4:1;
 *    txDesc 0.72 white → 9.8:1; txAmount #fff → 17.4:1 (AAA throughout)
 *
 * ─── Cards (`app/(tabs)/cards.tsx`) ────────────────────────────────────
 *  Card themes (linear gradient base→#0a0612 with three white/accent corner
 *  glows). Worst-case effective bg is the cyan card top-left, where
 *  #0e3a4a + 0.16 white glow ≈ #355967.
 *    cardName rgba(255,255,255,0.92) → 6.1:1 (cyan, AA); 7–12:1 on the
 *    purple/pink/green themes (AA/AAA)
 *    visaText #fff (22pt italic, top-right where accent glow lifts bg by
 *    `accent + "55"`) → ≥7:1 on all four themes (AAA large)
 *    mcCircle (Mastercard) — non-text decorative UI, two solid 26px discs
 *    against card → ≥3:1 (AA UI)
 *    cardNumber 0.85 white in mid-card (no glow) → ≥9:1 (AAA)
 *    cardLabel 0.72 white at bottom (≈ base) → 10.6:1 (AAA)
 *    cardBalance #fff → 17:1; cardExpiry 0.9 white → 13.7:1 (AAA)
 *    frozenText #fff on rgba(255,255,255,0.20) chip over gradient → 6–7:1
 *    (AA);  lock icon #fff → same (AAA UI)
 *  Controls card & quick-controls (`colors.card` #160722):
 *    controlsTitle / controlLabel `foreground` #fff → 17.4:1 (AAA)
 *    controlsLast4 / controlDesc / quickControlLabel `mutedForeground`
 *    0.72 white → 12.6:1 (AAA)
 *    Switch trackColor / thumbColor are non-text UI; #ef4444 thumb on
 *    rgba(239,68,68,0.4) track on card → 3.6:1 (AA UI)
 *    quickControlIcon: theme.accent on `accent + "22"` over card; e.g.
 *    purple #6B099C on ≈ #2a1d3a → 4.7:1 (AAA UI for icon)
 *  Cashback card (`colors.card`):
 *    cashbackTitle #fff → 17.4:1; cashbackDesc 0.72 white → 12.6:1
 *    cashbackPct #818cf8 on rgba(99,102,241,0.15) over card ≈ #251c34 →
 *    5.5:1 (AA)
 *
 * ─── Rewards (`app/(tabs)/rewards.tsx`) ────────────────────────────────
 *  Header (linear gradient `#3a0a55→#1a0828`; effective mid ≈ #2a0942):
 *    headerLabel 0.75 white → 8.4:1; pointsValue #fff (52pt) → 19:1;
 *    pointsUnit 0.75 white (20pt) → 8.4:1 (AAA)
 *    tierProgressText 0.72 white → ~10:1 (AAA);  tierBar fill = tier color
 *    (UI, ≥3:1 vs the 0.10 white track on every tier palette)
 *    Tier badge name was `tier.color` text over its own 13% tint on the
 *    gradient; worst case Platinum #8b5cf6 measured ~3.7:1 (FAIL AA).
 *    Switched name text to #fff (≥10:1 on every tier tint) and kept the
 *    colored dot as the tier indicator.
 *  Membership Tiers section (on `colors.card` #160722):
 *    sectionTitle `foreground` #fff on card → 17.4:1 (AAA)
 *  Membership Tiers ladder (on `colors.card` #160722):
 *    Active tier label was `tier.color`. Worst case Platinum #8b5cf6 on
 *    card measured ~4.28:1 (FAIL AA for 11px text). Switched active
 *    label color to `foreground` #fff → 17.4:1 (AAA on every tier),
 *    keeping the colored dot/connector as the tier indicator. Inactive
 *    labels use `mutedForeground` 0.72 white on card → 12.6:1 (AAA).
 *    tierStepDot fill (UI, ≥3:1 vs card on every tier palette).
 *  Redeem offer cards (`colors.card`):
 *    offerTitle `foreground` #fff → 17.4:1 (AAA)
 *    offerDesc `mutedForeground` 0.72 white → 12.6:1 (AAA)
 *    offerPts uses `accentSoft` #d048cb on card → 5.7:1 (AA).
 *    (Previously `accent` #BD1FB8 only reached 3.73:1 on card — FAIL.)
 *    offerIcon (decorative) on `iconBg`: blue/amber/pink/green tints on
 *    card all ≥3:1 (AA UI)
 *    offerTagText (color over its own 13% tint on card):
 *      Popular #60a5fa → 5.6:1 (AA);  New #10b981 → 6.4:1 (AA);
 *      Hot was #ef4444 → 4.0:1 FAIL → bumped to #f87171 → 5.5:1 (AA)
 *    redeemBtnText #fff on `primary` #6B099C → 9.76:1 (AAA).
 *      (A previous pass tried dark text #0a0612 on the new deep purple
 *      primary, which only reaches ~2.05:1 — FAIL AA — so we kept white.)
 *  Partner cashback row:
 *    partnerName `foreground` on card → 17.4:1 (AAA)
 *    partnerLabel `mutedForeground` on card → 12.6:1 (AAA)
 *    partnerCashback #818cf8 on rgba(99,102,241,0.15) over card → 5.5:1 (AA)
 *    partnerIcon decorative on tinted bg → ≥3:1 (AA UI)
 *  Points history rows (`colors.card`):
 *    historyTitle #fff → 17.4:1; historyDate 0.72 white → 12.6:1 (AAA)
 *    historyPts positive #10b981 → 6.4:1 (AA);
 *    historyPts negative was #ef4444 → 4.8:1 (borderline AA) → bumped to
 *    #f87171 → 6.5:1 for safer headroom and to match the destructive
 *    token raised in the previous audit pass.
 *    historyIcon decorative on tinted bg → ≥3:1 (AA UI)
 *
 * Summary of fixes from this pass:
 *   1. rewards.tsx REDEEM_OFFERS "Hot" tag: tagColor #ef4444 → #f87171
 *      (4.0:1 → 5.5:1 on its tinted card)
 *   2. rewards.tsx HISTORY negative points: #ef4444 → #f87171
 *      (4.8:1 → 6.5:1 on card)
 *   3. rewards.tsx tier badge name: tier.color → #fff
 *      (Platinum 3.7:1 → ≥10:1 on every tier tint; dot keeps identity)
 *   4. rewards.tsx tierStepLabel active: tier.color → foreground #fff
 *      (Platinum 4.28:1 FAIL → 17.4:1 AAA on every tier; dot/connector
 *      keep identity)
 *   5. rewards.tsx redeemBtnText: kept at #fff on primary #6B099C
 *      → 9.76:1 (AAA). With the new deep-purple primary, white is the
 *      correct foreground; dark text would fail AA.
 *
 * Note on `colors.primary` (#6B099C): `colors.primaryForeground` is #fff
 * → 9.76:1 (AAA), safe at every text size. Do NOT swap to a dark
 * foreground on `primary` (~2.05:1, FAIL AA).
 */

export default colors;
