import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData } from "@/context/BankContext";

const ACCOUNT_TABS = ["Cards", "Savings", "Wallet", "Loans"];

const QUICK_ACTIONS = [
  { id: "transfer", icon: "arrow-up-right", label: "Send" },
  { id: "receive",  icon: "arrow-down-left", label: "Receive" },
  { id: "scan",     icon: "maximize",        label: "Scan" },
  { id: "add",      icon: "plus",            label: "Top Up" },
];

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning,";
  if (h < 17) return "Good afternoon,";
  return "Good evening,";
}

function CardSlide({ card, balanceVisible }: { card: any; balanceVisible: boolean }) {
  const GRADIENTS: [string, string][] = [
    ["#4f46e5", "#7c3aed"],
    ["#0ea5e9", "#2563eb"],
    ["#10b981", "#0d9488"],
  ];
  const idx = parseInt(card.id.replace("c", ""), 10) % GRADIENTS.length;
  const [from, to] = GRADIENTS[idx] ?? ["#4f46e5", "#7c3aed"];

  return (
    <LinearGradient
      colors={[from, to]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.cardSlide}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardName}>{card.name}</Text>
        <View style={styles.cardTypeBadge}>
          <Text style={styles.cardTypeText}>{card.type.toUpperCase()}</Text>
        </View>
      </View>
      <Text style={styles.cardNumber}>•••• •••• •••• {card.last4}</Text>
      <View style={styles.cardBottom}>
        <View>
          <Text style={styles.cardBalLabel}>Balance</Text>
          <Text style={styles.cardBal}>
            {balanceVisible ? `€${card.balance.toLocaleString("en-EU", { minimumFractionDigits: 2 })}` : "••••••"}
          </Text>
        </View>
        <Text style={styles.cardExpiry}>Exp {card.expiry}</Text>
      </View>
      {card.frozen && (
        <View style={styles.frozenOverlay}>
          <Feather name="lock" size={20} color="#fff" />
          <Text style={styles.frozenText}>Frozen</Text>
        </View>
      )}
    </LinearGradient>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { data, balanceVisible, toggleBalanceVisibility } = useBankData();
  const isScrollingRef = useRef(false);
  const [activeTab, setActiveTab] = useState(0);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const borderSpin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(borderSpin, {
        toValue: 1,
        duration: 2800,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      })
    ).start();
  }, []);
  const rotateDeg = borderSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const formatBalance = (val: number) =>
    val.toLocaleString("en-EU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleQuickAction = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (id === "transfer") router.push("/transfer");
  };

  const firstName = data.accountName.split(" ")[0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: bottomPadding + 100 }}
      showsVerticalScrollIndicator={false}
      bounces={false}
      overScrollMode="never"
      onScrollBeginDrag={() => { isScrollingRef.current = true; }}
      onScrollEndDrag={() => { setTimeout(() => { isScrollingRef.current = false; }, 150); }}
      onMomentumScrollEnd={() => { isScrollingRef.current = false; }}
    >
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        {/* Left: avatar + greeting */}
        <TouchableOpacity style={styles.greetingRow} onPress={() => router.push("/profile")} activeOpacity={0.7}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{firstName.slice(0, 2).toUpperCase()}</Text>
          </View>
          <View>
            <Text style={styles.greeting}>{getTimeGreeting()}</Text>
            <Text style={styles.userName}>{firstName}</Text>
          </View>
        </TouchableOpacity>

        {/* Right: send + notifications */}
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconCircle} onPress={() => router.push("/transfer")}>
            <Feather name="send" size={17} color="rgba(255,255,255,0.85)" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconCircle} onPress={() => router.push("/notifications")}>
            <Feather name="bell" size={17} color="rgba(255,255,255,0.85)" />
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Balance ── */}
      <View style={styles.balanceSection}>
        <Text style={styles.balanceLabel}>Total balance</Text>
        <View style={styles.balanceRow}>
          <Text style={styles.balanceAmount}>
            €{balanceVisible ? formatBalance(data.balance) : "••••••"}
          </Text>
          <TouchableOpacity onPress={toggleBalanceVisibility} style={styles.eyeBtn}>
            <Feather name={balanceVisible ? "eye" : "eye-off"} size={20} color="rgba(255,255,255,0.5)" />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Account type tabs ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabStrip}
      >
        {ACCOUNT_TABS.map((tab, i) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabPill, i === activeTab && styles.tabPillActive]}
            onPress={() => setActiveTab(i)}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, i === activeTab && styles.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── Ask AI ── */}
      <TouchableOpacity
        style={styles.askAiWrap}
        onPress={() => { if (!isScrollingRef.current) router.push("/chat"); }}
        activeOpacity={0.82}
        delayPressIn={80}
      >
        <View style={styles.aiGradientOuter}>
          <View style={styles.aiGradientCenter}>
            <Animated.View style={[styles.aiGradientRotator, { transform: [{ rotate: rotateDeg }] }]}>
              <LinearGradient
                colors={["#c084fc", "#60a5fa", "#34d399", "#fb7185", "#c084fc"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            <View style={styles.aiButtonInner}>
              <Feather name="cpu" size={15} color="#fff" />
              <Text style={styles.aiButtonText}>Ask AI Assistant</Text>
              <Feather name="chevron-right" size={14} color="rgba(255,255,255,0.6)" style={{ marginLeft: "auto" }} />
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* ── Card Carousel ── */}
      <View style={styles.carouselSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Cards</Text>
          <TouchableOpacity onPress={() => router.push("/cards" as any)} activeOpacity={0.7}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
          decelerationRate="fast"
          snapToInterval={280}
          snapToAlignment="start"
        >
          {data.cards.map((card) => (
            <CardSlide key={card.id} card={card} balanceVisible={balanceVisible} />
          ))}
          {/* Add card button */}
          <TouchableOpacity style={styles.addCardSlide} activeOpacity={0.7}>
            <View style={styles.addCardIcon}>
              <Feather name="plus" size={24} color="rgba(255,255,255,0.5)" />
            </View>
            <Text style={styles.addCardText}>Add card</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* ── Quick Actions ── */}
      <View style={styles.quickActions}>
        {QUICK_ACTIONS.map((action) => (
          <TouchableOpacity
            key={action.id}
            style={styles.quickAction}
            onPress={() => handleQuickAction(action.id)}
            activeOpacity={0.7}
          >
            <View style={styles.quickActionCircle}>
              <Feather name={action.icon as any} size={20} color="#fff" />
            </View>
            <Text style={styles.quickActionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Promo Banner ── */}
      <TouchableOpacity style={styles.promoBanner} activeOpacity={0.85}>
        <LinearGradient
          colors={["#1e1040", "#2d1b69"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.promoBannerGrad}
        >
          <View style={styles.promoLeft}>
            <View style={styles.promoBadge}>
              <Text style={styles.promoBadgeText}>NEW</Text>
            </View>
            <Text style={styles.promoTitle}>Stable Capital{"\n"}for your savings</Text>
            <View style={styles.promoBtn}>
              <Text style={styles.promoBtnText}>Learn more  →</Text>
            </View>
          </View>
          <View style={styles.promoRight}>
            <View style={styles.promoCircle}>
              <Text style={styles.promoPercent}>4%</Text>
              <Text style={styles.promoPerYear}>p.a.</Text>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>

      {/* ── Recent Transactions ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent operations</Text>
          <TouchableOpacity onPress={() => router.push("/transactions" as any)} activeOpacity={0.7}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.txCard}>
          {data.transactions.slice(0, 5).map((tx, idx) => (
            <View
              key={tx.id}
              style={[
                styles.txRow,
                idx < Math.min(data.transactions.length, 5) - 1 && styles.txRowBorder,
              ]}
            >
              <View style={[
                styles.txIcon,
                { backgroundColor: tx.type === "credit" ? "rgba(16,185,129,0.15)" : "rgba(99,102,241,0.15)" },
              ]}>
                <Feather
                  name={tx.icon as any}
                  size={17}
                  color={tx.type === "credit" ? "#10b981" : "#818cf8"}
                />
              </View>
              <View style={styles.txInfo}>
                <Text style={styles.txTitle}>{tx.title}</Text>
                <Text style={styles.txDesc}>{tx.description}</Text>
              </View>
              <View style={styles.txRight}>
                <Text style={[styles.txAmount, { color: tx.type === "credit" ? "#10b981" : "#fff" }]}>
                  {tx.type === "credit" ? "+" : "−"}€{Math.abs(tx.amount).toFixed(2)}
                </Text>
                <Text style={styles.txTime}>
                  {new Date(tx.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0d0d0d" },

  /* Header */
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  greetingRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#4f46e5",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: "#fff", fontSize: 14, fontFamily: "Onest_700Bold" },
  greeting: { color: "rgba(255,255,255,0.45)", fontSize: 12, fontFamily: "Onest_400Regular" },
  userName: { color: "#fff", fontSize: 17, fontFamily: "Onest_700Bold", marginTop: 1 },
  headerIcons: { flexDirection: "row", gap: 10 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  notifDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#ef4444",
    borderWidth: 1.5,
    borderColor: "#0d0d0d",
  },

  /* Balance */
  balanceSection: { paddingHorizontal: 20, marginBottom: 18 },
  balanceLabel: { color: "rgba(255,255,255,0.4)", fontSize: 13, fontFamily: "Onest_400Regular", marginBottom: 6 },
  balanceRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  balanceAmount: { color: "#fff", fontSize: 40, fontFamily: "Onest_700Bold", letterSpacing: -1 },
  eyeBtn: { padding: 6 },

  /* Account tabs */
  tabStrip: { paddingHorizontal: 20, gap: 8, paddingBottom: 20 },
  tabPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  tabPillActive: { backgroundColor: "#4f46e5", borderColor: "#4f46e5" },
  tabText: { color: "rgba(255,255,255,0.5)", fontSize: 13, fontFamily: "Onest_500Medium" },
  tabTextActive: { color: "#fff" },

  /* Ask AI */
  askAiWrap: { marginHorizontal: 20, marginBottom: 24 },
  aiGradientOuter: { borderRadius: 18, overflow: "hidden" },
  aiGradientCenter: { justifyContent: "center", alignItems: "stretch" },
  aiGradientRotator: {
    position: "absolute",
    width: 600,
    height: 600,
    top: -270,
    left: -200,
  },
  aiButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(13,13,13,0.88)",
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 10,
    margin: 1.5,
  },
  aiButtonText: { color: "#fff", fontSize: 14, fontFamily: "Onest_500Medium", flex: 1 },

  /* Card carousel */
  carouselSection: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  sectionTitle: { color: "#fff", fontSize: 17, fontFamily: "Onest_600SemiBold" },
  seeAll: { color: "#818cf8", fontSize: 13, fontFamily: "Onest_500Medium" },
  carousel: { paddingHorizontal: 20, gap: 12 },
  cardSlide: {
    width: 264,
    height: 148,
    borderRadius: 20,
    padding: 18,
    justifyContent: "space-between",
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardName: { color: "rgba(255,255,255,0.9)", fontSize: 13, fontFamily: "Onest_500Medium" },
  cardTypeBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  cardTypeText: { color: "#fff", fontSize: 10, fontFamily: "Onest_700Bold", letterSpacing: 0.5 },
  cardNumber: { color: "rgba(255,255,255,0.7)", fontSize: 14, fontFamily: "Onest_400Regular", letterSpacing: 2 },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  cardBalLabel: { color: "rgba(255,255,255,0.6)", fontSize: 10, fontFamily: "Onest_400Regular", marginBottom: 2 },
  cardBal: { color: "#fff", fontSize: 16, fontFamily: "Onest_700Bold" },
  cardExpiry: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Onest_400Regular" },
  frozenOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    flexDirection: "row",
  },
  frozenText: { color: "#fff", fontFamily: "Onest_600SemiBold", fontSize: 14 },
  addCardSlide: {
    width: 120,
    height: 148,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.1)",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  addCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.06)",
    justifyContent: "center",
    alignItems: "center",
  },
  addCardText: { color: "rgba(255,255,255,0.4)", fontSize: 12, fontFamily: "Onest_400Regular" },

  /* Quick actions */
  quickActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginHorizontal: 20,
    marginBottom: 24,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    paddingVertical: 20,
    paddingHorizontal: 8,
  },
  quickAction: { alignItems: "center", gap: 8 },
  quickActionCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#4f46e5",
    justifyContent: "center",
    alignItems: "center",
  },
  quickActionLabel: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Onest_400Regular" },

  /* Promo banner */
  promoBanner: { marginHorizontal: 20, borderRadius: 20, overflow: "hidden", marginBottom: 28 },
  promoBannerGrad: {
    flexDirection: "row",
    padding: 22,
    alignItems: "center",
    minHeight: 130,
  },
  promoLeft: { flex: 1, gap: 10 },
  promoBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(139,92,246,0.4)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  promoBadgeText: { color: "#c4b5fd", fontSize: 10, fontFamily: "Onest_700Bold", letterSpacing: 1 },
  promoTitle: { color: "#fff", fontSize: 16, fontFamily: "Onest_600SemiBold", lineHeight: 22 },
  promoBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  promoBtnText: { color: "#1e1040", fontSize: 12, fontFamily: "Onest_600SemiBold" },
  promoRight: { justifyContent: "center", alignItems: "center", paddingLeft: 16 },
  promoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(139,92,246,0.35)",
    borderWidth: 2,
    borderColor: "rgba(196,181,253,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  promoPercent: { color: "#fff", fontSize: 22, fontFamily: "Onest_700Bold" },
  promoPerYear: { color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "Onest_400Regular" },

  /* Recent transactions */
  section: { marginHorizontal: 20 },
  txCard: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    overflow: "hidden",
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  txRowBorder: { borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" },
  txIcon: { width: 42, height: 42, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  txInfo: { flex: 1 },
  txTitle: { color: "#fff", fontSize: 14, fontFamily: "Onest_500Medium" },
  txDesc: { color: "rgba(255,255,255,0.4)", fontSize: 12, fontFamily: "Onest_400Regular", marginTop: 2 },
  txRight: { alignItems: "flex-end", gap: 3 },
  txAmount: { fontSize: 14, fontFamily: "Onest_600SemiBold" },
  txTime: { color: "rgba(255,255,255,0.35)", fontSize: 11, fontFamily: "Onest_400Regular" },
});
