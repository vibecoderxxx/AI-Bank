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
  { name: "Bronze", min: 0, max: 1000, color: "#cd7f32" },
  { name: "Silver", min: 1000, max: 3000, color: "#9ca3af" },
  { name: "Gold", min: 3000, max: 7000, color: "#f59e0b" },
  { name: "Platinum", min: 7000, max: 10000, color: "#8b5cf6" },
];

const REDEEM_OFFERS = [
  {
    id: "r1",
    icon: "percent",
    iconBg: "#dbeafe",
    iconColor: "#3b82f6",
    title: "5% Cashback",
    desc: "On next transaction",
    points: 500,
    tag: "Popular",
    tagColor: "#3b82f6",
  },
  {
    id: "r2",
    icon: "coffee",
    iconBg: "#fef3c7",
    iconColor: "#d97706",
    title: "Free Coffee",
    desc: "At any partner café",
    points: 300,
    tag: "New",
    tagColor: "#10b981",
  },
  {
    id: "r3",
    icon: "shopping-bag",
    iconBg: "#fce7f3",
    iconColor: "#db2777",
    title: "€10 Voucher",
    desc: "Valid at 200+ stores",
    points: 1000,
    tag: "Hot",
    tagColor: "#ef4444",
  },
  {
    id: "r4",
    icon: "zap",
    iconBg: "#d1fae5",
    iconColor: "#059669",
    title: "Double Points",
    desc: "For 7 days on all spend",
    points: 750,
    tag: "",
    tagColor: "",
  },
];

const PARTNERS = [
  { id: "p1", name: "Zalando", icon: "shopping-bag", bg: "#fce7f3", color: "#db2777", cashback: "3%" },
  { id: "p2", name: "Booking", icon: "map-pin", bg: "#dbeafe", color: "#2563eb", cashback: "5%" },
  { id: "p3", name: "Spotify", icon: "music", bg: "#d1fae5", color: "#059669", cashback: "2%" },
  { id: "p4", name: "Uber", icon: "navigation", bg: "#fef3c7", color: "#d97706", cashback: "4%" },
];

const HISTORY = [
  { id: "h1", icon: "arrow-up-right", iconBg: "#d1fae5", iconColor: "#10b981", title: "Grocery Spend", pts: "+120 pts", date: "Today" },
  { id: "h2", icon: "gift", iconBg: "#ede9fe", iconColor: "#7c3aed", title: "Referral Bonus", pts: "+500 pts", date: "Yesterday" },
  { id: "h3", icon: "minus-circle", iconBg: "#fee2e2", iconColor: "#ef4444", title: "Redeemed Cashback", pts: "−300 pts", date: "3 days ago" },
  { id: "h4", icon: "arrow-up-right", iconBg: "#d1fae5", iconColor: "#10b981", title: "Online Purchase", pts: "+85 pts", date: "5 days ago" },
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
      contentContainerStyle={{ paddingBottom: bottomPadding + 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPadding + 20 }]}
      >
        <Text style={styles.headerLabel}>Your Rewards</Text>
        <View style={styles.pointsRow}>
          <Text style={styles.pointsValue}>{CURRENT_POINTS.toLocaleString()}</Text>
          <Text style={styles.pointsUnit}>pts</Text>
        </View>

        {/* Tier badge */}
        <View style={[styles.tierBadge, { backgroundColor: currentTier.color + "33" }]}>
          <View style={[styles.tierDot, { backgroundColor: currentTier.color }]} />
          <Text style={[styles.tierName, { color: currentTier.color }]}>{currentTier.name} Member</Text>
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
      <View style={[styles.card, { backgroundColor: colors.card, marginTop: 20 }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Membership Tiers</Text>
        <View style={styles.tierLadder}>
          {TIERS.map((tier, i) => {
            const active = tier.name === currentTier.name;
            const unlocked = CURRENT_POINTS >= tier.min;
            return (
              <View key={tier.name} style={styles.tierStep}>
                <View style={[styles.tierStepDot, { backgroundColor: unlocked ? tier.color : colors.border, borderColor: active ? tier.color : "transparent" }]}>
                  {unlocked && <Feather name="check" size={12} color="#fff" />}
                </View>
                {i < TIERS.length - 1 && (
                  <View style={[styles.tierConnector, { backgroundColor: CURRENT_POINTS >= TIERS[i + 1].min ? tier.color : colors.border }]} />
                )}
                <Text style={[styles.tierStepLabel, { color: active ? tier.color : colors.mutedForeground, fontFamily: active ? "Onest_600SemiBold" : "Onest_400Regular" }]}>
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
                { backgroundColor: colors.card, opacity: pressed ? 0.88 : 1 },
              ]}
              onPress={() => setRedeeming(redeeming === offer.id ? null : offer.id)}
            >
              {offer.tag ? (
                <View style={[styles.offerTag, { backgroundColor: offer.tagColor + "20" }]}>
                  <Text style={[styles.offerTagText, { color: offer.tagColor }]}>{offer.tag}</Text>
                </View>
              ) : null}
              <View style={[styles.offerIcon, { backgroundColor: offer.iconBg }]}>
                <Feather name={offer.icon as any} size={22} color={offer.iconColor} />
              </View>
              <Text style={[styles.offerTitle, { color: colors.foreground }]}>{offer.title}</Text>
              <Text style={[styles.offerDesc, { color: colors.mutedForeground }]}>{offer.desc}</Text>
              <View style={[styles.offerPtsRow, { borderTopColor: colors.border }]}>
                <Feather name="star" size={12} color={colors.primary} />
                <Text style={[styles.offerPts, { color: colors.primary }]}>{offer.points} pts</Text>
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
            <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {PARTNERS.map((p) => (
            <TouchableOpacity
              key={p.id}
              activeOpacity={0.8}
              style={[styles.partnerCard, { backgroundColor: colors.card }]}
            >
              <View style={[styles.partnerIcon, { backgroundColor: p.bg }]}>
                <Feather name={p.icon as any} size={22} color={p.color} />
              </View>
              <Text style={[styles.partnerName, { color: colors.foreground }]}>{p.name}</Text>
              <View style={[styles.partnerBadge, { backgroundColor: colors.primary + "15" }]}>
                <Text style={[styles.partnerCashback, { color: colors.primary }]}>{p.cashback}</Text>
              </View>
              <Text style={[styles.partnerLabel, { color: colors.mutedForeground }]}>cashback</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Points history */}
      <View style={styles.sectionPad}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Points History</Text>
        <View style={[styles.historyCard, { backgroundColor: colors.card }]}>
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
              <Text
                style={[
                  styles.historyPts,
                  { color: h.pts.startsWith("+") ? "#10b981" : "#ef4444" },
                ]}
              >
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
    paddingHorizontal: 24,
    paddingBottom: 36,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    alignItems: "center",
  },
  headerLabel: { color: "rgba(255,255,255,0.75)", fontSize: 14, fontFamily: "Onest_400Regular", marginBottom: 6 },
  pointsRow: { flexDirection: "row", alignItems: "flex-end", gap: 6, marginBottom: 12 },
  pointsValue: { color: "#fff", fontSize: 52, fontFamily: "Onest_700Bold", lineHeight: 56 },
  pointsUnit: { color: "rgba(255,255,255,0.7)", fontSize: 20, fontFamily: "Onest_500Medium", marginBottom: 8 },
  tierBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 20,
  },
  tierDot: { width: 8, height: 8, borderRadius: 4 },
  tierName: { fontSize: 13, fontFamily: "Onest_600SemiBold" },
  tierProgress: { width: "100%" },
  tierProgressLabels: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  tierProgressText: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontFamily: "Onest_400Regular" },
  tierTrack: { height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.2)", overflow: "hidden" },
  tierBar: { height: 6, borderRadius: 3 },
  card: { marginHorizontal: 20, borderRadius: 18, padding: 18, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  sectionPad: { paddingHorizontal: 20, marginTop: 28 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontFamily: "Onest_600SemiBold", marginBottom: 14 },
  seeAll: { fontSize: 13, fontFamily: "Onest_500Medium" },
  tierLadder: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  tierStep: { alignItems: "center", flex: 1 },
  tierStepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    marginBottom: 8,
  },
  tierConnector: {
    position: "absolute",
    top: 15,
    left: "50%",
    right: "-50%",
    height: 2,
  },
  tierStepLabel: { fontSize: 11, textAlign: "center" },
  redeemGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  redeemCard: {
    width: "47%",
    borderRadius: 16,
    padding: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    position: "relative",
    overflow: "hidden",
  },
  offerTag: {
    alignSelf: "flex-start",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 10,
  },
  offerTagText: { fontSize: 10, fontFamily: "Onest_600SemiBold" },
  offerIcon: { width: 46, height: 46, borderRadius: 13, justifyContent: "center", alignItems: "center", marginBottom: 10 },
  offerTitle: { fontSize: 14, fontFamily: "Onest_600SemiBold", marginBottom: 3 },
  offerDesc: { fontSize: 11, lineHeight: 16, marginBottom: 12 },
  offerPtsRow: { flexDirection: "row", alignItems: "center", gap: 4, paddingTop: 10, borderTopWidth: 1 },
  offerPts: { fontSize: 13, fontFamily: "Onest_600SemiBold" },
  redeemBtn: { marginTop: 10, borderRadius: 10, paddingVertical: 8, alignItems: "center" },
  redeemBtnText: { color: "#fff", fontSize: 12, fontFamily: "Onest_600SemiBold" },
  partnerCard: {
    width: 110,
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  partnerIcon: { width: 48, height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center", marginBottom: 10 },
  partnerName: { fontSize: 13, fontFamily: "Onest_600SemiBold", marginBottom: 8 },
  partnerBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 4 },
  partnerCashback: { fontSize: 14, fontFamily: "Onest_700Bold" },
  partnerLabel: { fontSize: 10, fontFamily: "Onest_400Regular" },
  historyCard: { borderRadius: 16, overflow: "hidden", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  historyRow: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  historyBorder: { borderBottomWidth: 1 },
  historyIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  historyInfo: { flex: 1 },
  historyTitle: { fontSize: 14, fontFamily: "Onest_500Medium" },
  historyDate: { fontSize: 12, marginTop: 3 },
  historyPts: { fontSize: 14, fontFamily: "Onest_600SemiBold" },
});
