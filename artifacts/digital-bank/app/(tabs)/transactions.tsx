import { spacing } from "@/constants/colors";
import { Feather, FontAwesome, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient as SvgGradient, Rect, Stop } from "react-native-svg";

import { useBankData } from "@/context/BankContext";

const RANGES = ["1W", "1M", "3M", "6M", "1Y"] as const;
type Range = (typeof RANGES)[number];

const SPEND_DATA: Record<Range, { label: string; value: number }[]> = {
  "1W": [
    { label: "M", value: 42 },
    { label: "T", value: 86 },
    { label: "W", value: 28 },
    { label: "T", value: 124 },
    { label: "F", value: 64 },
    { label: "S", value: 168 },
    { label: "S", value: 92 },
  ],
  "1M": [
    { label: "W1", value: 320 },
    { label: "W2", value: 480 },
    { label: "W3", value: 265 },
    { label: "W4", value: 540 },
  ],
  "3M": [
    { label: "Feb", value: 1240 },
    { label: "Mar", value: 1680 },
    { label: "Apr", value: 1420 },
  ],
  "6M": [
    { label: "Nov", value: 1180 },
    { label: "Dec", value: 1640 },
    { label: "Jan", value: 1320 },
    { label: "Feb", value: 1240 },
    { label: "Mar", value: 1680 },
    { label: "Apr", value: 1420 },
  ],
  "1Y": [
    { label: "May", value: 1100 },
    { label: "Jun", value: 1420 },
    { label: "Jul", value: 1380 },
    { label: "Aug", value: 1260 },
    { label: "Sep", value: 1490 },
    { label: "Oct", value: 1370 },
    { label: "Nov", value: 1180 },
    { label: "Dec", value: 1640 },
    { label: "Jan", value: 1320 },
    { label: "Feb", value: 1240 },
    { label: "Mar", value: 1680 },
    { label: "Apr", value: 1420 },
  ],
};

const CATEGORIES = [
  { name: "Food & Drink", value: 482, color: "#a855f7", icon: "coffee" as const },
  { name: "Shopping",     value: 364, color: "#ec4899", icon: "shopping-bag" as const },
  { name: "Transport",    value: 218, color: "#22d3ee", icon: "navigation" as const },
  { name: "Bills",        value: 356, color: "#fbbf24", icon: "file-text" as const },
];

interface CardTx {
  id: string;
  brand: "paypal" | "spotify" | "netflix" | "deposit" | "amazon";
  title: string;
  subtitle: string;
  amount: number;
  type: "debit" | "credit";
}

const CARD_TXS: CardTx[] = [
  { id: "1", brand: "paypal",  title: "Paypal Deposit",          subtitle: "Debit",              amount: -39500, type: "debit"  },
  { id: "2", brand: "spotify", title: "Spotify Subscription",    subtitle: "Debit Card Payment", amount: -39500, type: "debit"  },
  { id: "3", brand: "netflix", title: "Netflix Inc Subscription",subtitle: "Debit Card Payment", amount: -39500, type: "debit"  },
  { id: "4", brand: "deposit", title: "Funds Deposited",         subtitle: "Deposit",            amount:  39500, type: "credit" },
  { id: "5", brand: "paypal",  title: "Paypal Deposit",          subtitle: "Debit",              amount: -39500, type: "debit"  },
  { id: "6", brand: "amazon",  title: "Amazon Purchase",         subtitle: "Debit Card Payment", amount:  -8900, type: "debit"  },
];

const BRAND_STYLES: Record<CardTx["brand"], { bg: string; render: () => React.ReactElement }> = {
  paypal:  { bg: "#ffffff", render: () => <FontAwesome name="paypal"  size={22} color="#0070ba" /> },
  spotify: { bg: "#ffffff", render: () => <FontAwesome name="spotify" size={22} color="#1db954" /> },
  netflix: { bg: "#ffffff", render: () => <Text style={{ color: "#e50914", fontFamily: "Raleway_700Bold", fontSize: 18 }}>N</Text> },
  amazon:  { bg: "#ffffff", render: () => <FontAwesome name="amazon"  size={20} color="#ff9900" /> },
  deposit: { bg: "rgba(168,85,247,0.18)", render: () => <Feather name="arrow-down-left" size={20} color="#a855f7" /> },
};

function formatMoney(value: number) {
  const abs = Math.abs(value);
  return abs.toLocaleString("en-EU", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function SpendingChart({ range, width: chartW }: { range: Range; width: number }) {
  const series = SPEND_DATA[range];
  const max = Math.max(...series.map((d) => d.value));
  const chartH = 160;
  const padX = 4;
  const innerW = chartW - padX * 2;
  const gap = series.length > 8 ? 4 : 8;
  const barW = (innerW - gap * (series.length - 1)) / series.length;
  const peakIdx = series.reduce((acc, d, i) => (d.value > series[acc].value ? i : acc), 0);

  return (
    <View>
      <Svg width={chartW} height={chartH}>
        <Defs>
          <SvgGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#c084fc" />
            <Stop offset="1" stopColor="#7c3aed" />
          </SvgGradient>
          <SvgGradient id="barPeak" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#f0abfc" />
            <Stop offset="1" stopColor="#ec4899" />
          </SvgGradient>
          <SvgGradient id="barDim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="rgba(168,85,247,0.18)" />
            <Stop offset="1" stopColor="rgba(168,85,247,0.05)" />
          </SvgGradient>
        </Defs>

        {series.map((d, i) => {
          const h = Math.max(6, (d.value / max) * (chartH - 8));
          const x = padX + i * (barW + gap);
          const y = chartH - h;
          const isPeak = i === peakIdx;
          return (
            <React.Fragment key={`${d.label}-${i}`}>
              <Rect
                x={x}
                y={4}
                width={barW}
                height={chartH - 8}
                rx={barW / 2}
                fill="url(#barDim)"
                opacity={0.35}
              />
              <Rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={Math.min(barW / 2, 10)}
                fill={isPeak ? "url(#barPeak)" : "url(#barFill)"}
              />
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={[styles.chartLabels, { paddingHorizontal: padX }]}>
        {series.map((d, i) => (
          <Text
            key={`l-${d.label}-${i}`}
            style={[styles.chartLabel, i === peakIdx && styles.chartLabelActive]}
          >
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data, balanceVisible, toggleBalanceVisibility } = useBankData();
  const [range, setRange] = useState<Range>("6M");

  const topPadding = Platform.OS === "web" ? 20 : insets.top + 4;
  const bottomPadding = Platform.OS === "web" ? 84 + 24 : insets.bottom + 84;

  const totalSpent = CATEGORIES.reduce((s, c) => s + c.value, 0);
  const chartCardW = Math.min(width, 440) - 32;
  const chartInnerW = chartCardW - 36;

  return (
    <View style={styles.root}>
      {/* Purple gradient backdrop */}
      <LinearGradient
        colors={["#3b1361", "#1a0a2e", "#0a0612"]}
        locations={[0, 0.45, 1]}
        style={[styles.gradient, { pointerEvents: "none" }]}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottomPadding, paddingTop: topPadding }}
        showsVerticalScrollIndicator={false}
      >
        {/* Spending chart card */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartLabelTop}>Spending this month</Text>
              <View style={styles.chartTotalRow}>
                <Text style={styles.chartTotal}>
                  {balanceVisible ? `€${totalSpent.toLocaleString("en-EU", { minimumFractionDigits: 0 })}` : "€••••"}
                </Text>
                <TouchableOpacity onPress={toggleBalanceVisibility} hitSlop={6}>
                  <Feather name={balanceVisible ? "eye" : "eye-off"} size={13} color="rgba(255,255,255,0.72)" />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.deltaPill}>
              <Feather name="trending-down" size={12} color="#4ade80" />
              <Text style={styles.deltaText}>12% vs Mar</Text>
            </View>
          </View>

          <View style={styles.rangeRow}>
            {RANGES.map((r) => (
              <Pressable
                key={r}
                onPress={() => {
                  Haptics.selectionAsync();
                  setRange(r);
                }}
                style={[styles.rangeBtn, range === r && styles.rangeBtnActive]}
              >
                <Text style={[styles.rangeBtnText, range === r && styles.rangeBtnTextActive]}>{r}</Text>
              </Pressable>
            ))}
          </View>

          <View style={{ marginTop: spacing.sm }}>
            <SpendingChart range={range} width={chartInnerW} />
          </View>
        </View>

        {/* Category breakdown */}
        <View style={styles.categoryCard}>
          <Text style={styles.categoryTitle}>By category</Text>
          {CATEGORIES.map((c) => {
            const pct = (c.value / totalSpent) * 100;
            return (
              <View key={c.name} style={styles.catRow}>
                <View style={[styles.catIcon, { backgroundColor: c.color + "22" }]}>
                  <Feather name={c.icon} size={15} color={c.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.catTopRow}>
                    <Text style={styles.catName}>{c.name}</Text>
                    <Text style={styles.catAmt}>€{c.value}</Text>
                  </View>
                  <View style={styles.catBarTrack}>
                    <View style={[styles.catBarFill, { width: `${pct}%`, backgroundColor: c.color }]} />
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Recent card transactions */}
        <View style={styles.recentCard}>
          <Text style={styles.recentTitle}>Recent Card Transactions</Text>
          {CARD_TXS.map((tx) => {
            const brand = BRAND_STYLES[tx.brand];
            return (
              <View key={tx.id} style={styles.txRow}>
                <View style={[styles.txLogo, { backgroundColor: brand.bg }]}>
                  {brand.render()}
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>{tx.title}</Text>
                  <Text style={styles.txSub}>{tx.subtitle}</Text>
                </View>
                <Text style={[styles.txAmount, tx.type === "credit" && styles.txAmountCredit]}>
                  {tx.type === "credit" ? "+ " : "- "}€{formatMoney(tx.amount)}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },
  gradient: { position: "absolute", top: 0, left: 0, right: 0, height: 360 },
  scroll: { flex: 1 },

  /* Header */
  header: {
    paddingHorizontal: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  avatarImg: { width: "100%", height: "100%" },
  welcomeBack: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontFamily: "Raleway_400Regular" },
  welcomeName: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold", marginTop: 0 },
  headerRight: { flexDirection: "row", gap: spacing.sm },
  iconCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.06)",
    justifyContent: "center", alignItems: "center",
  },

  /* Spending chart */
  chartCard: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    padding: spacing.lg,
  },
  chartHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  chartLabelTop: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontFamily: "Raleway_500Medium", letterSpacing: 0.5 },
  chartTotalRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xs },
  chartTotal: { color: "#fff", fontSize: 28, fontFamily: "Raleway_700Bold", letterSpacing: -0.5 },
  deltaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: "rgba(74,222,128,0.10)",
    borderWidth: 1,
    borderColor: "rgba(74,222,128,0.22)",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 10,
  },
  deltaText: { color: "#4ade80", fontSize: 11, fontFamily: "Raleway_600SemiBold" },
  rangeRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 12,
    padding: spacing.xs,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
    gap: 0,
  },
  rangeBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: "center", borderRadius: 9 },
  rangeBtnActive: { backgroundColor: "rgba(168,85,247,0.25)" },
  rangeBtnText: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontFamily: "Raleway_600SemiBold" },
  rangeBtnTextActive: { color: "#fff" },
  chartLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm },
  chartLabel: { flex: 1, textAlign: "center", color: "rgba(255,255,255,0.72)", fontSize: 10, fontFamily: "Raleway_500Medium" },
  chartLabelActive: { color: "#f0abfc", fontFamily: "Raleway_700Bold" },

  /* Category breakdown */
  categoryCard: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    padding: spacing.lg,
  },
  categoryTitle: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.md },
  catRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.md },
  catIcon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
  },
  catTopRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.xs },
  catName: { color: "#fff", fontSize: 13, fontFamily: "Raleway_500Medium" },
  catAmt: { color: "#fff", fontSize: 13, fontFamily: "Raleway_600SemiBold" },
  catBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.06)",
    overflow: "hidden",
  },
  catBarFill: { height: "100%", borderRadius: 3 },

  /* Credit card */
  creditCard: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    height: 195,
    justifyContent: "space-between",
  },
  creditCardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardBalRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  cardBalLabel: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontFamily: "Raleway_500Medium" },
  cardBalAmount: { color: "#fff", fontSize: 28, fontFamily: "Raleway_700Bold", marginTop: spacing.xs, letterSpacing: -0.5 },
  brandLogo: { alignItems: "flex-end" },
  mcWrap: { flexDirection: "row", alignItems: "center" },
  mcCircle: { width: 26, height: 26, borderRadius: 13 },
  visaText: { color: "#fff", fontSize: 18, fontFamily: "Raleway_700Bold", letterSpacing: 1, fontStyle: "italic" },
  creditCardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  cardholder: { color: "#fff", fontSize: 14, fontFamily: "Raleway_500Medium" },
  cardNumber: { color: "rgba(255,255,255,0.78)", fontSize: 13, fontFamily: "Raleway_400Regular", marginTop: spacing.xs, letterSpacing: 0.5 },

  /* Action pills */
  actionsRow: {
    flexDirection: "row",
    paddingHorizontal: spacing.xl,
    marginTop: spacing.lg,
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  actionPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingVertical: spacing.md,
    borderRadius: 24,
  },
  actionPillText: { color: "#fff", fontSize: 12, fontFamily: "Raleway_500Medium" },

  /* Recent transactions card */
  recentCard: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    borderRadius: 22,
    padding: spacing.lg,
  },
  recentTitle: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.md },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  txLogo: {
    width: 42, height: 42, borderRadius: 21,
    justifyContent: "center", alignItems: "center",
  },
  txInfo: { flex: 1 },
  txTitle: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  txSub: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontFamily: "Raleway_400Regular", marginTop: 0 },
  txAmount: { color: "#fff", fontSize: 13, fontFamily: "Raleway_500Medium" },
  txAmountCredit: { color: "#22c55e" },
});
