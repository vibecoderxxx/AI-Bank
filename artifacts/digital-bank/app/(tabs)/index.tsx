import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData } from "@/context/BankContext";
import { useColors } from "@/hooks/useColors";

const QUICK_ACTIONS = [
  { id: "scan", icon: "maximize", label: "Scan" },
  { id: "add", icon: "plus", label: "Add Money" },
  { id: "receive", icon: "arrow-down-left", label: "Receive" },
  { id: "transfer", icon: "arrow-up-right", label: "Transfer" },
];

const SERVICES = [
  { id: "earn", icon: "percent", label: "Earn 4%", subtitle: "p.a" },
  { id: "jompay", icon: "file-text", label: "JomPAY", subtitle: "Bills" },
  { id: "snap", icon: "camera", label: "Snap & Pay", subtitle: "QR" },
  { id: "gpay", icon: "grid", label: "GPay", subtitle: "Pay" },
  { id: "more", icon: "grid", label: "More", subtitle: "" },
];

function QuickActionButton({
  icon,
  label,
  onPress,
}: {
  icon: string;
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.9, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.9}
      style={styles.quickActionContainer}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <View style={[styles.quickActionCircle, { backgroundColor: colors.primary }]}>
          <Feather name={icon as any} size={22} color="#fff" />
        </View>
        <Text style={[styles.quickActionLabel, { color: colors.mutedForeground }]}>{label}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, balanceVisible, toggleBalanceVisibility } = useBankData();
  const isScrollingRef = useRef(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  // Animated gradient border for Ask AI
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

  const formatBalance = (val: number) => {
    return val.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const EUR = "€";

  const handleQuickAction = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (id === "transfer") {
      router.push("/transfer");
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomPadding + 90 }}
      showsVerticalScrollIndicator={false}
      bounces={false}
      overScrollMode="never"
      onScrollBeginDrag={() => { isScrollingRef.current = true; }}
      onScrollEndDrag={() => { setTimeout(() => { isScrollingRef.current = false; }, 150); }}
      onMomentumScrollEnd={() => { isScrollingRef.current = false; }}
    >
      {/* Header */}
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPadding + 16 }]}
      >
        {/* Top row: profile left, Ask AI center, bell right */}
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.profileButton} onPress={() => router.push("/profile")}>
            <Feather name="user" size={18} color="#fff" />
          </TouchableOpacity>
          {/* Ask AI — animated gradient border */}
          <TouchableOpacity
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
                  <Feather name="cpu" size={14} color="#fff" />
                  <Text style={styles.aiButtonText}>Ask AI</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.notifButton} onPress={() => router.push("/notifications")}>
            <Feather name="bell" size={20} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
        </View>

        {/* Balance */}
        <View style={styles.balanceSection}>
          <Text style={styles.accountLabel}>{data.accountName}</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceAmount}>
              €{balanceVisible ? formatBalance(data.balance) : "••••••"}
            </Text>
            <TouchableOpacity onPress={toggleBalanceVisibility} style={styles.eyeBtn}>
              <Feather name={balanceVisible ? "eye" : "eye-off"} size={20} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Quick Actions */}
      <View style={[styles.quickActionsCard, { backgroundColor: colors.card, shadowColor: colors.border }]}>
        {QUICK_ACTIONS.map((action) => (
          <QuickActionButton
            key={action.id}
            icon={action.icon}
            label={action.label}
            onPress={() => handleQuickAction(action.id)}
          />
        ))}
      </View>

      {/* Pay Later & Invest */}
      <View style={styles.promoRow}>
        <Pressable style={[styles.promoCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.promoTitle, { color: colors.foreground }]}>PayLater</Text>
          <Text style={[styles.promoSubtext, { color: colors.mutedForeground }]}>Credit up to €1,499</Text>
          <View style={[styles.promoButton, { borderColor: colors.primary }]}>
            <Text style={[styles.promoButtonText, { color: colors.primary }]}>Get instantly</Text>
          </View>
        </Pressable>
        <Pressable style={[styles.promoCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.promoTitle, { color: colors.accent }]}>Invest</Text>
          <Text style={[styles.promoSubtext, { color: colors.mutedForeground }]}>Grow your wealth</Text>
          <View style={[styles.promoButton, { borderColor: colors.accent }]}>
            <Text style={[styles.promoButtonText, { color: colors.accent }]}>Join waitlist</Text>
          </View>
        </Pressable>
      </View>

      {/* Services */}
      <View style={[styles.servicesCard, { backgroundColor: colors.card }]}>
        {SERVICES.map((svc) => (
          <TouchableOpacity key={svc.id} style={styles.serviceItem} activeOpacity={0.7}>
            <View style={[styles.serviceIcon, { backgroundColor: colors.secondary }]}>
              <Feather name={svc.icon as any} size={18} color={colors.primary} />
            </View>
            <Text style={[styles.serviceLabel, { color: colors.foreground }]}>{svc.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* For You */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>For you</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={[styles.forYouCard, { backgroundColor: "#d1fae5" }]}>
            <Text style={[styles.forYouTitle, { color: "#065f46" }]}>REFERRAL</Text>
            <Text style={[styles.forYouDesc, { color: "#047857" }]}>€99 for your friends!</Text>
            <Feather name="gift" size={32} color="#10b981" style={styles.forYouIcon} />
          </View>
          <View style={[styles.forYouCard, { backgroundColor: "#ede9fe" }]}>
            <Text style={[styles.forYouTitle, { color: "#5b21b6" }]}>CARD</Text>
            <Text style={[styles.forYouDesc, { color: "#6d28d9" }]}>1.2% cashback overseas, no cap</Text>
            <Feather name="credit-card" size={32} color="#8b5cf6" style={styles.forYouIcon} />
          </View>
          <View style={[styles.forYouCard, { backgroundColor: "#dbeafe" }]}>
            <Text style={[styles.forYouTitle, { color: "#1e40af" }]}>SAVINGS</Text>
            <Text style={[styles.forYouDesc, { color: "#1d4ed8" }]}>Earn 4% p.a. interest</Text>
            <Feather name="trending-up" size={32} color="#3b82f6" style={styles.forYouIcon} />
          </View>
        </ScrollView>
      </View>

      {/* Recent Transactions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent</Text>
          <TouchableOpacity onPress={() => router.push("/transactions")}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
          </TouchableOpacity>
        </View>
        {data.transactions.slice(0, 4).map((tx) => (
          <View key={tx.id} style={[styles.txRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.txIcon, { backgroundColor: tx.type === "credit" ? "#d1fae5" : "#fee2e2" }]}>
              <Feather
                name={tx.icon as any}
                size={18}
                color={tx.type === "credit" ? "#10b981" : "#ef4444"}
              />
            </View>
            <View style={styles.txInfo}>
              <Text style={[styles.txTitle, { color: colors.foreground }]}>{tx.title}</Text>
              <Text style={[styles.txDesc, { color: colors.mutedForeground }]}>{tx.description}</Text>
            </View>
            <Text style={[styles.txAmount, { color: tx.type === "credit" ? colors.success : colors.destructive }]}>
              {tx.type === "credit" ? "+" : ""}€{Math.abs(tx.amount).toFixed(2)}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 44,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
  },
  notifButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  aiGradientOuter: {
    borderRadius: 22,
    overflow: "hidden",
  },
  aiGradientCenter: {
    justifyContent: "center",
    alignItems: "center",
  },
  aiGradientRotator: {
    position: "absolute",
    width: 200,
    height: 200,
  },
  aiButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(30, 10, 90, 0.55)",
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 9,
    gap: 6,
    margin: 1.5,
  },
  aiButtonText: { color: "#fff", fontSize: 13, fontFamily: "Onest_500Medium" },
  balanceSection: { alignItems: "center" },
  accountLabel: { color: "rgba(255,255,255,0.75)", fontSize: 14, marginBottom: 8 },
  balanceRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  balanceAmount: { color: "#fff", fontSize: 38, fontFamily: "Onest_700Bold" },
  eyeBtn: { padding: 6 },
  quickActionsCard: {
    marginHorizontal: 20,
    marginTop: -24,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 24,
    flexDirection: "row",
    justifyContent: "space-evenly",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  quickActionContainer: { alignItems: "center", flex: 1 },
  quickActionCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  quickActionLabel: { fontSize: 12, textAlign: "center", fontFamily: "Onest_400Regular" },
  promoRow: { flexDirection: "row", marginHorizontal: 20, marginTop: 20, gap: 12 },
  promoCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  promoTitle: { fontSize: 15, fontFamily: "Onest_600SemiBold", marginBottom: 4 },
  promoSubtext: { fontSize: 12, marginBottom: 14 },
  promoButton: { borderWidth: 1.5, borderRadius: 20, paddingVertical: 7, alignItems: "center" },
  promoButtonText: { fontSize: 12, fontFamily: "Onest_500Medium" },
  servicesCard: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-around",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  serviceItem: { alignItems: "center", gap: 7 },
  serviceIcon: { width: 46, height: 46, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  serviceLabel: { fontSize: 11, fontFamily: "Onest_400Regular", textAlign: "center" },
  section: { marginHorizontal: 20, marginTop: 28 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontFamily: "Onest_600SemiBold", marginBottom: 14 },
  seeAll: { fontSize: 14, fontFamily: "Onest_500Medium" },
  forYouCard: {
    width: 164,
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
    position: "relative",
    overflow: "hidden",
    minHeight: 116,
  },
  forYouTitle: { fontSize: 11, fontFamily: "Onest_700Bold", letterSpacing: 1.2, marginBottom: 6 },
  forYouDesc: { fontSize: 13, fontFamily: "Onest_500Medium", lineHeight: 19 },
  forYouIcon: { position: "absolute", bottom: 12, right: 12, opacity: 0.6 },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  txIcon: { width: 46, height: 46, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 15, fontFamily: "Onest_500Medium" },
  txDesc: { fontSize: 13, marginTop: 3 },
  txAmount: { fontSize: 15, fontFamily: "Onest_600SemiBold" },
});
