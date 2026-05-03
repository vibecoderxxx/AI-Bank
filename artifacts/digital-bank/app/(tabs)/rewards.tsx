import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const TIERS = [
  { name: "Bronze",   min: 0,     max: 1000,  color: "#cd7f32" },
  { name: "Silver",   min: 1000,  max: 3000,  color: "#9ca3af" },
  { name: "Gold",     min: 3000,  max: 7000,  color: "#f59e0b" },
  { name: "Platinum", min: 7000,  max: 10000, color: "#8b5cf6" },
];

const NEUTRAL_ICON_BG = "rgba(255,255,255,0.06)";
const NEUTRAL_ICON_COLOR = "#ffffff";
const NEUTRAL_TAG_BG = "rgba(255,255,255,0.08)";
const NEUTRAL_TAG_COLOR = "rgba(255,255,255,0.85)";

const REDEEM_OFFERS = [
  {
    id: "r1",
    icon: "percent",
    iconBg: NEUTRAL_ICON_BG,
    iconColor: NEUTRAL_ICON_COLOR,
    title: "5% Cashback",
    desc: "On next transaction",
    points: 500,
    tag: "Popular",
    tagColor: NEUTRAL_TAG_COLOR,
  },
  {
    id: "r2",
    icon: "coffee",
    iconBg: NEUTRAL_ICON_BG,
    iconColor: NEUTRAL_ICON_COLOR,
    title: "Free Coffee",
    desc: "At any partner café",
    points: 300,
    tag: "New",
    tagColor: NEUTRAL_TAG_COLOR,
  },
  {
    id: "r3",
    icon: "shopping-bag",
    iconBg: NEUTRAL_ICON_BG,
    iconColor: NEUTRAL_ICON_COLOR,
    title: "€10 Voucher",
    desc: "Valid at 200+ stores",
    points: 1000,
    tag: "Hot",
    tagColor: NEUTRAL_TAG_COLOR,
  },
  {
    id: "r4",
    icon: "zap",
    iconBg: NEUTRAL_ICON_BG,
    iconColor: NEUTRAL_ICON_COLOR,
    title: "Double Points",
    desc: "For 7 days on all spend",
    points: 750,
    tag: "",
    tagColor: "",
  },
];

const PARTNERS = [
  { id: "p1", name: "Zalando",  icon: "shopping-bag", bg: NEUTRAL_ICON_BG, color: NEUTRAL_ICON_COLOR, cashback: "3%" },
  { id: "p2", name: "Booking",  icon: "map-pin",      bg: NEUTRAL_ICON_BG, color: NEUTRAL_ICON_COLOR, cashback: "5%" },
  { id: "p3", name: "Spotify",  icon: "music",        bg: NEUTRAL_ICON_BG, color: NEUTRAL_ICON_COLOR, cashback: "2%" },
  { id: "p4", name: "Uber",     icon: "navigation",   bg: NEUTRAL_ICON_BG, color: NEUTRAL_ICON_COLOR, cashback: "4%" },
];

const HISTORY = [
  { id: "h1", icon: "arrow-up-right", iconBg: NEUTRAL_ICON_BG, iconColor: NEUTRAL_ICON_COLOR, title: "Grocery Spend",      pts: "+120 pts", date: "Today" },
  { id: "h2", icon: "gift",           iconBg: NEUTRAL_ICON_BG, iconColor: NEUTRAL_ICON_COLOR, title: "Referral Bonus",     pts: "+500 pts", date: "Yesterday" },
  { id: "h3", icon: "minus-circle",   iconBg: NEUTRAL_ICON_BG, iconColor: NEUTRAL_ICON_COLOR, title: "Redeemed Cashback",  pts: "−300 pts", date: "3 days ago" },
  { id: "h4", icon: "arrow-up-right", iconBg: NEUTRAL_ICON_BG, iconColor: NEUTRAL_ICON_COLOR, title: "Online Purchase",    pts: "+85 pts",  date: "5 days ago" },
];

const CURRENT_POINTS = 2340;

function getCurrentTier() {
  return TIERS.find((t) => CURRENT_POINTS >= t.min && CURRENT_POINTS < t.max) ?? TIERS[TIERS.length - 1];
}

function getNextTier() {
  const idx = TIERS.findIndex((t) => CURRENT_POINTS >= t.min && CURRENT_POINTS < t.max);
  return idx >= 0 && idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
}

export default function RewardsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [redeeming, setRedeeming] = useState<string | null>(null);

  // 67/34 are raw web fallbacks emulating iOS safe-area insets, not spacing-scale tokens.
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const currentTier = getCurrentTier();
  const nextTier = getNextTier();
  const tierProgress = nextTier
    ? (CURRENT_POINTS - currentTier.min) / (nextTier.min - currentTier.min)
    : 1;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      // +100 reserves room for the floating tab bar above the bottom safe-area; layout offset.
      contentContainerStyle={{ paddingBottom: bottomPadding + 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <LinearGradient
        colors={["#3a0a55", "#1a0828"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPadding + spacing.xl }]}
      >
        <Text style={styles.headerLabel}>Your Rewards</Text>
        <View style={styles.pointsRow}>
          <Text style={styles.pointsValue}>{CURRENT_POINTS.toLocaleString()}</Text>
          <Text style={styles.pointsUnit}>pts</Text>
        </View>

        {/* Tier badge */}
        <View style={[styles.tierBadge, { backgroundColor: currentTier.color + "22", borderColor: currentTier.color + "44", borderWidth: 1 }]}>
          <View style={[styles.tierDot, { backgroundColor: currentTier.color }]} />
          <Text style={[styles.tierName, { color: "#fff" }]}>{currentTier.name} Member</Text>
        </View>

        {/* Tier progress */}
        {nextTier && (
          <View style={styles.tierProgress}>
            <View style={styles.tierProgressLabels}>
              <Text style={styles.tierProgressText}>{CURRENT_POINTS.toLocaleString()} pts</Text>
              <Text style={styles.tierProgressText}>
                {nextTier.min.toLocaleString()} pts to {nextTier.name}
              </Text>
            </View>
            <View style={styles.tierTrack}>
              <View
                style={[
                  styles.tierBar,
                  { width: `${Math.round(tierProgress * 100)}%` as any, backgroundColor: currentTier.color },
                ]}
              />
            </View>
          </View>
        )}
      </LinearGradient>

      {/* Tier ladder */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginTop: spacing.xl }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Membership Tiers</Text>
        <View style={styles.tierLadder}>
          {TIERS.map((tier, i) => {
            const active = tier.name === currentTier.name;
            const unlocked = CURRENT_POINTS >= tier.min;
            return (
              <View key={tier.name} style={styles.tierStep}>
                <View style={[
                  styles.tierStepDot,
                  {
                    backgroundColor: unlocked ? tier.color : "rgba(255,255,255,0.1)",
                    borderColor: active ? tier.color : "transparent",
                  },
                ]}>
                  {unlocked && <Feather name="check" size={12} color="#fff" />}
                </View>
                {i < TIERS.length - 1 && (
                  <View style={[
                    styles.tierConnector,
                    { backgroundColor: CURRENT_POINTS >= TIERS[i + 1].min ? tier.color : "rgba(255,255,255,0.1)" },
                  ]} />
                )}
                <Text style={[
                  styles.tierStepLabel,
                  {
                    color: active ? colors.foreground : colors.mutedForeground,
                    fontFamily: active ? "Raleway_600SemiBold" : "Raleway_400Regular",
                  },
                ]}>
                  {tier.name}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Redeem */}
      <View style={styles.sectionPad}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Redeem Points</Text>
        <View style={styles.redeemGrid}>
          {REDEEM_OFFERS.map((offer) => (
            <Pressable
              key={offer.id}
              style={({ pressed }) => [
                styles.redeemCard,
                { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => setRedeeming(redeeming === offer.id ? null : offer.id)}
            >
              {offer.tag ? (
                <View style={[styles.offerTag, { backgroundColor: NEUTRAL_TAG_BG }]}>
                  <Text style={[styles.offerTagText, { color: offer.tagColor }]}>{offer.tag}</Text>
                </View>
              ) : null}
              <View style={[styles.offerIcon, { backgroundColor: offer.iconBg }]}>
                <Feather name={offer.icon as any} size={22} color={offer.iconColor} />
              </View>
              <Text style={[styles.offerTitle, { color: colors.foreground }]}>{offer.title}</Text>
              <Text style={[styles.offerDesc, { color: colors.mutedForeground }]}>{offer.desc}</Text>
              <View style={[styles.offerPtsRow, { borderTopColor: colors.border }]}>
                <Feather name="star" size={12} color={colors.mutedForeground} />
                <Text style={[styles.offerPts, { color: colors.foreground }]}>{offer.points} pts</Text>
              </View>
              {redeeming === offer.id && (
                <TouchableOpacity
                  style={[styles.redeemBtn, { backgroundColor: colors.primary }]}
                  onPress={() => setRedeeming(null)}
                >
                  <Text style={styles.redeemBtnText}>Confirm Redeem</Text>
                </TouchableOpacity>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      {/* Partner cashback */}
      <View style={styles.sectionPad}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Partner Cashback</Text>
          <TouchableOpacity>
            <Text style={[styles.seeAll, { color: colors.mutedForeground }]}>See all</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
          {PARTNERS.map((p) => (
            <TouchableOpacity
              key={p.id}
              activeOpacity={0.8}
              style={[styles.partnerCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={[styles.partnerIcon, { backgroundColor: p.bg }]}>
                <Feather name={p.icon as any} size={22} color={p.color} />
              </View>
              <Text style={[styles.partnerName, { color: colors.foreground }]}>{p.name}</Text>
              <View style={[styles.partnerBadge, { backgroundColor: NEUTRAL_TAG_BG }]}>
                <Text style={[styles.partnerCashback, { color: "#ffffff" }]}>{p.cashback}</Text>
              </View>
              <Text style={[styles.partnerLabel, { color: colors.mutedForeground }]}>cashback</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Points history */}
      <View style={styles.sectionPad}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Points History</Text>
        <View style={[styles.historyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {HISTORY.map((h, idx) => (
            <View
              key={h.id}
              style={[
                styles.historyRow,
                idx < HISTORY.length - 1 && [styles.historyBorder, { borderBottomColor: colors.border }],
              ]}
            >
              <View style={[styles.historyIcon, { backgroundColor: h.iconBg }]}>
                <Feather name={h.icon as any} size={16} color={h.iconColor} />
              </View>
              <View style={styles.historyInfo}>
                <Text style={[styles.historyTitle, { color: colors.foreground }]}>{h.title}</Text>
                <Text style={[styles.historyDate, { color: colors.mutedForeground }]}>{h.date}</Text>
              </View>
              <Text style={[styles.historyPts, { color: h.pts.startsWith("+") ? "#10b981" : "#f87171" }]}>
                {h.pts}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xxxl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    alignItems: "center",
  },
  headerLabel: { color: "rgba(255,255,255,0.75)", fontSize: 14, fontFamily: "Raleway_400Regular", marginBottom: spacing.xs },
  pointsRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.xs, marginBottom: spacing.md },
  pointsValue: { color: "#fff", fontSize: 52, fontFamily: "Raleway_700Bold", lineHeight: 56 },
  pointsUnit: { color: "rgba(255,255,255,0.75)", fontSize: 20, fontFamily: "Raleway_500Medium", marginBottom: spacing.sm },
  tierBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.xl,
  },
  tierDot: { width: 8, height: 8, borderRadius: 4 },
  tierName: { fontSize: 13, fontFamily: "Raleway_600SemiBold" },
  tierProgress: { width: "100%" },
  tierProgressLabels: { flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.sm },
  tierProgressText: { color: "rgba(255,255,255,0.72)", fontSize: 12, fontFamily: "Raleway_400Regular" },
  tierTrack: { height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  tierBar: { height: 6, borderRadius: 3 },
  card: { marginHorizontal: spacing.xl, borderRadius: 18, padding: spacing.lg, borderWidth: 1 },
  sectionPad: { paddingHorizontal: spacing.xl, marginTop: spacing.xxxl },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  sectionTitle: { fontSize: 18, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.md },
  seeAll: { fontSize: 13, fontFamily: "Raleway_500Medium" },
  tierLadder: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  tierStep: { alignItems: "center", flex: 1 },
  tierStepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    marginBottom: spacing.sm,
  },
  tierConnector: {
    position: "absolute",
    top: 15,
    left: "50%",
    right: "-50%",
    height: 2,
  },
  tierStepLabel: { fontSize: 11, textAlign: "center" },
  redeemGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  redeemCard: {
    width: "47%",
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    position: "relative",
    overflow: "hidden",
  },
  offerTag: {
    alignSelf: "flex-start",
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  offerTagText: { fontSize: 10, fontFamily: "Raleway_600SemiBold" },
  offerIcon: { width: 46, height: 46, borderRadius: 13, justifyContent: "center", alignItems: "center", marginBottom: spacing.sm },
  offerTitle: { fontSize: 14, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.xs },
  offerDesc: { fontSize: 11, lineHeight: 16, marginBottom: spacing.md },
  offerPtsRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: 1 },
  offerPts: { fontSize: 13, fontFamily: "Raleway_600SemiBold" },
  redeemBtn: { marginTop: spacing.sm, borderRadius: 10, paddingVertical: spacing.sm, alignItems: "center" },
  redeemBtnText: { color: "#ffffff", fontSize: 12, fontFamily: "Raleway_600SemiBold" },
  partnerCard: {
    width: 110,
    borderRadius: 16,
    padding: spacing.md,
    alignItems: "center",
    borderWidth: 1,
  },
  partnerIcon: { width: 48, height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center", marginBottom: spacing.sm },
  partnerName: { fontSize: 13, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.sm },
  partnerBadge: { borderRadius: 10, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, marginBottom: spacing.xs },
  partnerCashback: { fontSize: 14, fontFamily: "Raleway_700Bold" },
  partnerLabel: { fontSize: 10, fontFamily: "Raleway_400Regular" },
  historyCard: { borderRadius: 16, overflow: "hidden", borderWidth: 1 },
  historyRow: { flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: spacing.md },
  historyBorder: { borderBottomWidth: 1 },
  historyIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  historyInfo: { flex: 1 },
  historyTitle: { fontSize: 14, fontFamily: "Raleway_500Medium" },
  historyDate: { fontSize: 12, marginTop: spacing.xs },
  historyPts: { fontSize: 14, fontFamily: "Raleway_600SemiBold" },
});
