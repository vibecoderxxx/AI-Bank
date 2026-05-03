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
  { name: "Food & Drinks",    value: 482, color: "#a855f7", icon: "coffee" as const },
  { name: "Shopping",         value: 364, color: "#ec4899", icon: "shopping-bag" as const },
  { name: "Transport",        value: 218, color: "#22d3ee", icon: "navigation" as const },
  { name: "Bills",            value: 256, color: "#fbbf24", icon: "file-text" as const },
  { name: "Entertainment",    value: 180, color: "#84cc16", icon: "film" as const },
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

function DonutChart({ size, data, total }: { size: number; data: typeof CATEGORIES; total: number }) {
  const stroke = 28;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const C = 2 * Math.PI * r;

  let acc = 0;
  return (
    <Svg width={size} height={size}>
      {/* track */}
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

  const topPadding = Platform.OS === "web" ? 20 : insets.top + 4;
  const bottomPadding = Platform.OS === "web" ? 84 + 24 : insets.bottom + 84;

  const totalSpent = CATEGORIES.reduce((s, c) => s + c.value, 0);
  const chartCardW = Math.min(width, 440) - 32;
  const donutSize = Math.min(chartCardW - 80, 240);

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
        {/* Expenses Structure card */}
        <View style={styles.chartCard}>
          <View style={styles.chartTopRow}>
            <Text style={styles.chartCardTitle}>Expenses Structure</Text>
            <TouchableOpacity hitSlop={8}>
              <Feather name="more-vertical" size={18} color="rgba(255,255,255,0.55)" />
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
              <Feather name={balanceVisible ? "eye" : "eye-off"} size={14} color="rgba(255,255,255,0.5)" />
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
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  avatarImg: { width: "100%", height: "100%" },
  welcomeBack: { color: "rgba(255,255,255,0.55)", fontSize: 11, fontFamily: "Raleway_400Regular" },
  welcomeName: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold", marginTop: 1 },
  headerRight: { flexDirection: "row", gap: 8 },
  iconCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.06)",
    justifyContent: "center", alignItems: "center",
  },

  /* Spending chart */
  chartCard: {
    marginTop: 22,
    marginHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    padding: 18,
  },
  chartTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chartCardTitle: { color: "#fff", fontSize: 17, fontFamily: "Raleway_700Bold", letterSpacing: -0.3 },
  chartDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginTop: 14,
    marginBottom: 14,
  },
  chartLabelTop: { color: "rgba(255,255,255,0.55)", fontSize: 12, fontFamily: "Raleway_500Medium" },
  chartTotalRow: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 4 },
  chartCurrency: { color: "rgba(255,255,255,0.85)", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  chartTotal: { color: "#fff", fontSize: 26, fontFamily: "Raleway_700Bold", letterSpacing: -0.5 },
  donutWrap: { alignItems: "center", justifyContent: "center", marginTop: 18, marginBottom: 18 },
  legendWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 14,
    rowGap: 10,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 7 },
  legendDot: { width: 12, height: 12, borderRadius: 3 },
  legendText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: "Raleway_500Medium" },

  /* Category breakdown */
  categoryCard: {
    marginTop: 16,
    marginHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    padding: 18,
  },
  categoryTitle: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold", marginBottom: 14 },
  catRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  catIcon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
  },
  catTopRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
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
    paddingHorizontal: 22,
    paddingVertical: 22,
    height: 195,
    justifyContent: "space-between",
  },
  creditCardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardBalRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardBalLabel: { color: "rgba(255,255,255,0.55)", fontSize: 11, fontFamily: "Raleway_500Medium" },
  cardBalAmount: { color: "#fff", fontSize: 28, fontFamily: "Raleway_700Bold", marginTop: 6, letterSpacing: -0.5 },
  brandLogo: { alignItems: "flex-end" },
  mcWrap: { flexDirection: "row", alignItems: "center" },
  mcCircle: { width: 26, height: 26, borderRadius: 13 },
  visaText: { color: "#fff", fontSize: 18, fontFamily: "Raleway_700Bold", letterSpacing: 1, fontStyle: "italic" },
  creditCardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  cardholder: { color: "#fff", fontSize: 14, fontFamily: "Raleway_500Medium" },
  cardNumber: { color: "rgba(255,255,255,0.65)", fontSize: 13, fontFamily: "Raleway_400Regular", marginTop: 4, letterSpacing: 0.5 },

  /* Action pills */
  actionsRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginTop: 18,
    gap: 10,
    justifyContent: "space-between",
  },
  actionPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingVertical: 12,
    borderRadius: 24,
  },
  actionPillText: { color: "#fff", fontSize: 12, fontFamily: "Raleway_500Medium" },

  /* Recent transactions card */
  recentCard: {
    marginTop: 20,
    marginHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    borderRadius: 22,
    padding: 18,
  },
  recentTitle: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold", marginBottom: 14 },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  txLogo: {
    width: 42, height: 42, borderRadius: 21,
    justifyContent: "center", alignItems: "center",
  },
  txInfo: { flex: 1 },
  txTitle: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  txSub: { color: "rgba(255,255,255,0.45)", fontSize: 11, fontFamily: "Raleway_400Regular", marginTop: 2 },
  txAmount: { color: "#fff", fontSize: 13, fontFamily: "Raleway_500Medium" },
  txAmountCredit: { color: "#22c55e" },
});
