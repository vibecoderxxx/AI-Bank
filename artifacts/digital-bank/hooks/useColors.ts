import { useColorScheme } from "react-native";

import colors, { spacing } from "@/constants/colors";

/**
 * Returns the design tokens for the current color scheme.
 *
 * The returned object contains all color tokens for the active palette
 * plus scheme-independent values (`radius`, `spacing`).
 *
 * `spacing` is the shared 4/8/12/16/20/24/32 scale exported from
 * constants/colors.ts. Consumers should use these tokens (xs/sm/md/lg/
 * xl/xxl/xxxl) for paddings, margins, and gaps instead of hardcoding
 * numbers, so visual rhythm stays consistent across screens.
 *
 * Falls back to the light palette when no dark key is defined in
 * constants/colors.ts (the scaffold ships light-only by default).
 */
export function useColors() {
  const scheme = useColorScheme();
  const palette =
    scheme === "dark" && "dark" in colors
      ? (colors as Record<string, typeof colors.light>).dark
      : colors.light;
  return { ...palette, radius: colors.radius, spacing };
}
