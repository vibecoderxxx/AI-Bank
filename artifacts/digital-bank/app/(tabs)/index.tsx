import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData } from "@/context/BankContext";

const SEND_AGAIN = [
  { id: "1", name: "Emma",   color: "#f5d4c1" },
  { id: "2", name: "Marco",  color: "#f59e0b" },
  { id: "3", name: "Luca",   color: "#84cc16" },
  { id: "4", name: "Priya",  color: "#22c55e" },
  { id: "5", name: "James",  color: "#ef4444" },
  { id: "6", name: "Sofia",  color: "#0ea5e9" },
  { id: "7", name: "Amelia", color: "#ec4899" },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { data, balanceVisible, toggleBalanceVisibility } = useBankData();

  const topPadding = Platform.OS === "web" ? 56 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const formatBalance = (val: number) =>
    val.toLocaleString("en-EU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const firstName = data.accountName.split(" ")[0] || "there";

  const handleAction = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (id === "send" || id === "topup") router.push("/transfer");
  };

  return (
    <View style={styles.root}>
      {/* Purple radial-ish gradient backdrop */}
      <LinearGradient
        colors={["#3d1466", "#1a0a35", "#0a0612"]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.bgGradient, { height: 480 }]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={["rgba(168,85,247,0.35)", "rgba(168,85,247,0)"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.bgGradient, { height: 320 }]}
        pointerEvents="none"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottomPadding + 110 }}
        showsVerticalScrollIndicator={false}
        bounces
        overScrollMode="always"
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              if (Platform.OS !== "web") {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }
              router.push("/chat");
            }}
            tintColor="#a855f7"
            colors={["#a855f7"]}
            progressBackgroundColor="#1a0a35"
            title="Pull down to ask AI"
            titleColor="rgba(255,255,255,0.6)"
          />
        }
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
          <TouchableOpacity style={styles.avatar} onPress={() => router.push("/profile")} activeOpacity={0.7}>
            <Text style={styles.avatarText}>{firstName.slice(0, 2).toUpperCase()}</Text>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.85} onPress={() => router.push("/chat")} style={styles.askAiWrap}>
            <LinearGradient
              colors={["#67e8f9", "#a855f7", "#ec4899"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.askAiBorder}
            >
              <View style={styles.askAiInner}>
                <Ionicons name="sparkles" size={14} color="#fff" />
                <Text style={styles.askAiText}>Ask AI Assistant</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconCircle} onPress={() => router.push("/notifications")}>
            <Feather name="bell" size={16} color="rgba(255,255,255,0.85)" />
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>

        {/* Available balance */}
        <View style={styles.balanceSection}>
          <View style={styles.balanceLabelRow}>
            <Text style={styles.balanceLabel}>Available Balance</Text>
            <TouchableOpacity onPress={toggleBalanceVisibility} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name={balanceVisible ? "eye" : "eye-off"} size={14} color="rgba(255,255,255,0.55)" />
            </TouchableOpacity>
          </View>
          <Text style={styles.balanceAmount}>
            {balanceVisible ? `€${formatBalance(data.balance)}` : "€••••••"}
          </Text>

          {/* Action pills */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.pillBtn} onPress={() => handleAction("send")} activeOpacity={0.8}>
              <Feather name="send" size={14} color="#0a0612" />
              <Text style={styles.pillBtnText}>Transfer Funds</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pillBtn} onPress={() => handleAction("receive")} activeOpacity={0.8}>
              <Feather name="plus" size={14} color="#0a0612" />
              <Text style={styles.pillBtnText}>Receive Funds</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pillSmall} onPress={() => handleAction("topup")} activeOpacity={0.8}>
              <Feather name="plus" size={16} color="rgba(255,255,255,0.85)" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Send money globally banner */}
        <TouchableOpacity style={styles.globalCard} activeOpacity={0.85} onPress={() => router.push("/transfer")}>
          <View style={styles.globeBadge}>
            <Text style={{ fontSize: 26 }}>🌍</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.globalTitle}>Send money Globally</Text>
            <Text style={styles.globalSubtitle}>to friends and family</Text>
          </View>
          <View style={styles.globalArrow}>
            <Feather name="arrow-up-right" size={18} color="#0a0612" />
          </View>
        </TouchableOpacity>

        {/* Send again */}
        <View style={styles.sendAgainSection}>
          <Text style={styles.sectionLabel}>Send again</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.contactsRow}
          >
            {SEND_AGAIN.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={styles.contactBubble}
                activeOpacity={0.8}
                onPress={() => router.push("/transfer")}
              >
                <View style={[styles.contactAvatar, { backgroundColor: c.color }]}>
                  <Text style={styles.contactInitial}>{c.name[0]}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Recent activity */}
        <View style={styles.activityCard}>
          <View style={styles.activityHeader}>
            <Text style={styles.activityTitle}>Recent Activity</Text>
            <TouchableOpacity
              style={styles.viewAllPill}
              onPress={() => router.push("/transactions")}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {data.transactions.slice(0, 4).map((tx, idx, arr) => (
            <View
              key={tx.id}
              style={[styles.txRow, idx < arr.length - 1 && styles.txRowBorder]}
            >
              <View style={styles.txIcon}>
                <Feather
                  name={tx.type === "credit" ? "arrow-down-left" : "credit-card"}
                  size={16}
                  color="rgba(255,255,255,0.85)"
                />
              </View>
              <View style={styles.txInfo}>
                <Text style={styles.txTitle} numberOfLines={1}>
                  {tx.type === "credit"
                    ? `€${Math.abs(tx.amount).toFixed(2)} added to ${tx.category || "Account"}`
                    : `Sent €${Math.abs(tx.amount).toFixed(2)} to ${tx.title}`}
                </Text>
                <Text style={styles.txDesc} numberOfLines={1}>{tx.description || tx.category}</Text>
              </View>
              <Text style={styles.txAmount}>
                €{Math.abs(tx.amount).toFixed(2)}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },
  bgGradient: { position: "absolute", top: 0, left: 0, right: 0 },
  scroll: { flex: 1 },

  /* Header */
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: "#fff", fontSize: 12, fontFamily: "Raleway_700Bold" },
  askAiWrap: { borderRadius: 22 },
  askAiBorder: {
    borderRadius: 22,
    padding: 1.5,
  },
  askAiInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#1a0a35",
    borderRadius: 21,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  askAiText: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    justifyContent: "center",
    alignItems: "center",
  },
  notifDot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#ef4444",
    borderWidth: 1.5,
    borderColor: "#1a0a35",
  },

  /* Balance */
  balanceSection: { paddingHorizontal: 20, alignItems: "center", marginBottom: 30 },
  balanceLabelRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  balanceLabel: { color: "rgba(255,255,255,0.65)", fontSize: 13, fontFamily: "Raleway_500Medium" },
  balanceAmount: { color: "#fff", fontSize: 44, fontFamily: "Raleway_700Bold", letterSpacing: -1.2, marginBottom: 22 },

  actionRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
  },
  pillBtnText: { color: "#0a0612", fontSize: 13, fontFamily: "Raleway_600SemiBold" },
  pillSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },

  /* Global card */
  globalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 24,
  },
  globeBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(168,85,247,0.18)",
    borderWidth: 1,
    borderColor: "rgba(168,85,247,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  globalTitle: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  globalSubtitle: { color: "rgba(255,255,255,0.55)", fontSize: 12, fontFamily: "Raleway_400Regular", marginTop: 2 },
  globalArrow: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },

  /* Send again */
  sendAgainSection: { marginBottom: 24 },
  sectionLabel: { color: "rgba(255,255,255,0.7)", fontSize: 13, fontFamily: "Raleway_500Medium", paddingHorizontal: 22, marginBottom: 12 },
  contactsRow: { paddingHorizontal: 16, gap: 8, paddingVertical: 6 },
  contactBubble: { padding: 4 },
  contactAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.1)",
  },
  contactInitial: { color: "#fff", fontSize: 18, fontFamily: "Raleway_700Bold" },

  /* Activity card */
  activityCard: {
    marginHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    paddingTop: 18,
    paddingBottom: 4,
    paddingHorizontal: 6,
  },
  activityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  activityTitle: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  viewAllPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  viewAllText: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontFamily: "Raleway_500Medium" },

  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 12,
  },
  txRowBorder: { borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.06)",
    justifyContent: "center",
    alignItems: "center",
  },
  txInfo: { flex: 1 },
  txTitle: { color: "#fff", fontSize: 13, fontFamily: "Raleway_500Medium" },
  txDesc: { color: "rgba(255,255,255,0.45)", fontSize: 11, fontFamily: "Raleway_400Regular", marginTop: 2 },
  txAmount: { color: "#fff", fontSize: 13, fontFamily: "Raleway_600SemiBold" },
});
