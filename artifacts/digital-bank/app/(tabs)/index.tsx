import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useRef } from "react";
import {
  Animated,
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

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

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
    >
      {/* Header */}
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPadding + 16 }]}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerGreeting}>Good morning</Text>
            <Text style={styles.headerName}>Welcome back</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => router.push("/chat")}
              style={styles.aiButton}
            >
              <Feather name="cpu" size={14} color="#fff" />
              <Text style={styles.aiButtonText}>Ask AI</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.notifButton}>
              <Feather name="bell" size={20} color="rgba(255,255,255,0.9)" />
            </TouchableOpacity>
          </View>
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
          <View style={styles.interestRow}>
            <Feather name="trending-up" size={14} color="#4ade80" />
            <Text style={styles.interestText}>Interest earned +€{data.interestEarned.toFixed(2)}</Text>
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
    paddingBottom: 32,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  headerGreeting: { color: "rgba(255,255,255,0.7)", fontSize: 13 },
  headerName: { color: "#fff", fontSize: 18, fontFamily: "Onest_600SemiBold" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  aiButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  aiButtonText: { color: "#fff", fontSize: 13, fontFamily: "Onest_500Medium" },
  notifButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  balanceSection: { alignItems: "center" },
  accountLabel: { color: "rgba(255,255,255,0.75)", fontSize: 14, marginBottom: 6 },
  balanceRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  balanceAmount: { color: "#fff", fontSize: 36, fontFamily: "Onest_700Bold" },
  eyeBtn: { padding: 4 },
  interestRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  interestText: { color: "#4ade80", fontSize: 13 },
  quickActionsCard: {
    marginHorizontal: 16,
    marginTop: -20,
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-around",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  quickActionContainer: { alignItems: "center" },
  quickActionCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  quickActionLabel: { fontSize: 12, textAlign: "center", fontFamily: "Onest_400Regular" },
  promoRow: { flexDirection: "row", marginHorizontal: 16, marginTop: 16, gap: 12 },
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
  promoSubtext: { fontSize: 12, marginBottom: 12 },
  promoButton: { borderWidth: 1.5, borderRadius: 20, paddingVertical: 6, alignItems: "center" },
  promoButtonText: { fontSize: 12, fontFamily: "Onest_500Medium" },
  servicesCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-around",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  serviceItem: { alignItems: "center", gap: 6 },
  serviceIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  serviceLabel: { fontSize: 11, fontFamily: "Onest_400Regular", textAlign: "center" },
  section: { marginHorizontal: 16, marginTop: 24 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontFamily: "Onest_600SemiBold", marginBottom: 12 },
  seeAll: { fontSize: 14, fontFamily: "Onest_500Medium" },
  forYouCard: {
    width: 160,
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
    position: "relative",
    overflow: "hidden",
    minHeight: 110,
  },
  forYouTitle: { fontSize: 11, fontFamily: "Onest_700Bold", letterSpacing: 1.2, marginBottom: 4 },
  forYouDesc: { fontSize: 13, fontFamily: "Onest_500Medium", lineHeight: 18 },
  forYouIcon: { position: "absolute", bottom: 12, right: 12, opacity: 0.6 },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  txIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 15, fontFamily: "Onest_500Medium" },
  txDesc: { fontSize: 13, marginTop: 2 },
  txAmount: { fontSize: 15, fontFamily: "Onest_600SemiBold" },
});
