import { spacing } from "@/constants/colors";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, G } from "react-native-svg";

import { useBankData } from "@/context/BankContext";

const CATEGORIES = [
  { name: "Food & Drink", value: 482, color: "#fb7185", icon: "coffee" as const },
  { name: "Shopping",     value: 364, color: "#22d3ee", icon: "shopping-bag" as const },
  { name: "Transport",    value: 218, color: "#fbbf24", icon: "navigation" as const },
  { name: "Bills",        value: 356, color: "#a78bfa", icon: "file-text" as const },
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
  deposit: { bg: "rgba(255,255,255,0.10)", render: () => <Feather name="arrow-down-left" size={20} color="#ffffff" /> },
};

function formatMoney(value: number) {
  const abs = Math.abs(value);
  return abs.toLocaleString("en-EU", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function DonutChart({ size, data, total }: { size: number; data: typeof CATEGORIES; total: number }) {
  const stroke = 28;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const C = 2 * Math.PI * r;

  let acc = 0;
  return (
    <Svg width={size} height={size}>
      <Circle cx={cx} cy={cy} r={r} stroke="rgba(255,255,255,0.05)" strokeWidth={stroke} fill="none" />
      <G rotation={-90} origin={`${cx}, ${cy}`}>
        {data.map((d) => {
          const len = (d.value / total) * C;
          const dash = `${len} ${C - len}`;
          const offset = -acc;
          acc += len;
          return (
            <Circle
              key={d.name}
              cx={cx}
              cy={cy}
              r={r}
              stroke={d.color}
              strokeWidth={stroke}
              strokeDasharray={dash}
              strokeDashoffset={offset}
              strokeLinecap="butt"
              fill="none"
            />
          );
        })}
      </G>
    </Svg>
  );
}

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { balanceVisible, toggleBalanceVisibility } = useBankData();

  // The +84 in bottomPadding reserves room for the floating tab bar above the safe-area; layout offset.
  const topPadding = Platform.OS === "web" ? spacing.xl : insets.top + spacing.xs;
  const bottomPadding = Platform.OS === "web" ? 84 + spacing.xxl : insets.bottom + 84;

  const totalSpent = CATEGORIES.reduce((s, c) => s + c.value, 0);
  const chartCardW = Math.min(width, 440) - 32;
  const donutSize = Math.min(chartCardW - 80, 240);

  return (
    <View style={styles.root}>
      {/* Purple gradient backdrop */}
      <LinearGradient
        colors={["#4a0a6a", "#1a0428", "#0a0612"]}
        locations={[0, 0.45, 1]}
        style={[styles.gradient, { pointerEvents: "none" }]}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottomPadding, paddingTop: topPadding }}
        showsVerticalScrollIndicator={false}
      >
        {/* Expenses Structure card */}
        <View style={styles.chartCard}>
          <View style={styles.chartTopRow}>
            <Text style={styles.chartCardTitle}>Expenses Structure</Text>
            <TouchableOpacity hitSlop={8}>
              <Feather name="more-vertical" size={18} color="rgba(255,255,255,0.72)" />
            </TouchableOpacity>
          </View>

          <View style={styles.chartDivider} />

          <Text style={styles.chartLabelTop}>This month</Text>
          <View style={styles.chartTotalRow}>
            <Text style={styles.chartCurrency}>EUR</Text>
            <Text style={styles.chartTotal}>
              {balanceVisible ? totalSpent.toLocaleString("en-EU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "••••.••"}
            </Text>
            <TouchableOpacity onPress={toggleBalanceVisibility} hitSlop={6}>
              <Feather name={balanceVisible ? "eye" : "eye-off"} size={14} color="rgba(255,255,255,0.72)" />
            </TouchableOpacity>
          </View>

          <View style={styles.donutWrap}>
            <DonutChart size={donutSize} data={CATEGORIES} total={totalSpent} />
          </View>

          <View style={styles.legendWrap}>
            {CATEGORIES.map((c) => (
              <View key={c.name} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: c.color }]} />
                <Text style={styles.legendText}>{c.name}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Category breakdown */}
        <View style={styles.categoryCard}>
          <Text style={styles.categoryTitle}>By category</Text>
          {CATEGORIES.map((c) => {
            const pct = (c.value / totalSpent) * 100;
            return (
              <View key={c.name} style={styles.catRow}>
                <View style={styles.catIcon}>
                  <Feather name={c.icon} size={15} color="#ffffff" />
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
  chartTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chartCardTitle: { color: "#fff", fontSize: 17, fontFamily: "Raleway_700Bold", letterSpacing: -0.3 },
  chartDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  chartLabelTop: { color: "rgba(255,255,255,0.72)", fontSize: 12, fontFamily: "Raleway_500Medium" },
  chartTotalRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm, marginTop: spacing.xs },
  chartCurrency: { color: "rgba(255,255,255,0.85)", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  chartTotal: { color: "#fff", fontSize: 26, fontFamily: "Raleway_700Bold", letterSpacing: -0.5 },
  donutWrap: { alignItems: "center", justifyContent: "center", marginTop: spacing.lg, marginBottom: spacing.lg },
  legendWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing.md,
    rowGap: spacing.sm,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 7 },
  legendDot: { width: 12, height: 12, borderRadius: 3 },
  legendText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: "Raleway_500Medium" },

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
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.06)",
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
