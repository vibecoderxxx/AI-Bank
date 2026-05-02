import { Feather, FontAwesome, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData } from "@/context/BankContext";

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

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data, balanceVisible, toggleBalanceVisibility } = useBankData();
  const [activeCardIdx, setActiveCardIdx] = useState(0);

  const topPadding = Platform.OS === "web" ? 20 : insets.top + 4;
  const bottomPadding = Platform.OS === "web" ? 84 + 24 : insets.bottom + 84;

  const cardWidth = Math.min(width, 440) - 56;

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
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatar}>
              <Image source={require("@/assets/avatars/diana.png")} style={styles.avatarImg} />
            </View>
            <View>
              <Text style={styles.welcomeBack}>Welcome Back,</Text>
              <Text style={styles.welcomeName}>{data.accountName}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.iconCircle}>
              <Feather name="maximize" size={15} color="rgba(255,255,255,0.85)" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconCircle}>
              <Feather name="bell" size={15} color="rgba(255,255,255,0.85)" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Card carousel */}
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + 14}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: 20 }}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + 14));
            setActiveCardIdx(idx);
          }}
          style={{ marginTop: 22 }}
        >
          {data.cards.map((card, idx) => (
            <View key={card.id} style={[styles.creditCard, { width: cardWidth, marginRight: idx === data.cards.length - 1 ? 0 : 14 }]}>
              <View style={styles.creditCardRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.cardBalRow}>
                    <Text style={styles.cardBalLabel}>Available Balance</Text>
                    <TouchableOpacity onPress={toggleBalanceVisibility} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                      <Feather name={balanceVisible ? "eye" : "eye-off"} size={13} color="rgba(255,255,255,0.6)" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.cardBalAmount}>
                    {balanceVisible ? `€${card.balance.toLocaleString("en-EU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "€••••••"}
                  </Text>
                </View>
                <View style={styles.brandLogo}>
                  {card.type === "mastercard" ? (
                    <View style={styles.mcWrap}>
                      <View style={[styles.mcCircle, { backgroundColor: "#eb001b" }]} />
                      <View style={[styles.mcCircle, { backgroundColor: "#f79e1b", marginLeft: -10, opacity: 0.92 }]} />
                    </View>
                  ) : (
                    <Text style={styles.visaText}>VISA</Text>
                  )}
                </View>
              </View>

              <View style={styles.creditCardBottom}>
                <View>
                  <Text style={styles.cardholder}>{card.cardholder}</Text>
                  <Text style={styles.cardNumber}>{card.number}</Text>
                </View>
                <Ionicons name="hardware-chip-outline" size={22} color="rgba(255,255,255,0.4)" />
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Action pills */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionPill} activeOpacity={0.85} onPress={() => Haptics.selectionAsync()}>
            <Feather name="plus" size={14} color="#fff" />
            <Text style={styles.actionPillText}>Add Funds</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionPill} activeOpacity={0.85} onPress={() => Haptics.selectionAsync()}>
            <Ionicons name="snow-outline" size={14} color="#fff" />
            <Text style={styles.actionPillText}>Freeze Card</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionPill} activeOpacity={0.85} onPress={() => Haptics.selectionAsync()}>
            <Feather name="file-text" size={14} color="#fff" />
            <Text style={styles.actionPillText}>Card Details</Text>
          </TouchableOpacity>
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
    borderWidth: 1, borderColor: "rgba(255,255,255,0.32)",
    justifyContent: "center", alignItems: "center",
  },

  /* Credit card */
  creditCard: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.32)",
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
    borderColor: "rgba(255,255,255,0.32)",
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
    borderColor: "rgba(255,255,255,0.32)",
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
