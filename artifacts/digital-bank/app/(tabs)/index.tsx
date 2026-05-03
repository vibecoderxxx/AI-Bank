import { spacing } from "@/constants/colors";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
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

const BANNERS = [
  {
    id: "invite",
    title: "Invite friends, get paid",
    subtitle: "Earn up to €200 for each referral, until 12 May. T&Cs apply",
    accent: "#6B099C",
    emoji: "💳",
  },
  {
    id: "cashback",
    title: "1.2% cashback abroad",
    subtitle: "Unlimited cashback on overseas spend with your Cashback Card",
    accent: "#22d3ee",
    emoji: "✈️",
  },
];

function AskAiPill() {
  const rotate = useRef(new Animated.Value(0)).current;
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotate, {
        toValue: 1,
        duration: 3500,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [rotate]);

  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const ringSize = Math.max(size.w, size.h) * 1.6 || 260;

  const twinkle = useRef(new Animated.Value(0)).current;
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const mkPulse = (v: Animated.Value, dur: number, delay = 0) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        ]),
      );
    const a = mkPulse(twinkle, 900);
    const b = mkPulse(dot1, 700, 200);
    const c = mkPulse(dot2, 850, 500);
    a.start(); b.start(); c.start();
    return () => { a.stop(); b.stop(); c.stop(); };
  }, [twinkle, dot1, dot2]);

  const sparkScale = twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.25] });
  const sparkRot = twinkle.interpolate({ inputRange: [0, 1], outputRange: ["-12deg", "12deg"] });
  const sparkOp = twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  const dot1Scale = dot1.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] });
  const dot1Op = dot1.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const dot2Scale = dot2.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.9] });
  const dot2Op = dot2.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9] });

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => router.push("/chat")} style={styles.askAiWrap}>
      <View
        style={styles.askAiBorder}
        onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      >
        {size.w > 0 && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: (size.w - ringSize) / 2,
              top: (size.h - ringSize) / 2,
              width: ringSize,
              height: ringSize,
              transform: [{ rotate: spin }],
            }}
          >
            <LinearGradient
              colors={["#6B099C", "#BD1FB8", "#ec4899", "#f472b6", "#ec4899", "#BD1FB8", "#6B099C"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        )}
        <View style={styles.askAiInner}>
          <View style={styles.sparkWrap}>
            <Animated.View style={{ transform: [{ scale: sparkScale }, { rotate: sparkRot }], opacity: sparkOp }}>
              <Ionicons name="sparkles" size={14} color="#fff" />
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              style={[styles.sparkDot, { top: -3, right: -5, opacity: dot1Op, transform: [{ scale: dot1Scale }] }]}
            >
              <Ionicons name="sparkles" size={7} color="rgba(255,255,255,0.85)" />
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              style={[styles.sparkDot, { bottom: -2, left: -4, opacity: dot2Op, transform: [{ scale: dot2Scale }] }]}
            >
              <Ionicons name="sparkles" size={6} color="rgba(255,255,255,0.7)" />
            </Animated.View>
          </View>
          <Text style={styles.askAiText}>Ask AI Assistant</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function PromoBanners() {
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const visible = BANNERS.filter((b) => !dismissed.includes(b.id));
  const screenW = Dimensions.get("window").width;

  if (visible.length === 0) return null;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / screenW);
    if (idx !== active) setActive(idx);
  };

  return (
    <View style={styles.bannerSection}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        onMomentumScrollEnd={onScroll}
      >
        {visible.map((b) => (
          <View key={b.id} style={[styles.bannerSlide, { width: screenW }]}>
          <View style={styles.bannerCard}>
            <LinearGradient
              colors={["#1a1028", "#0d0718"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={[b.accent + "33", "rgba(255,255,255,0)"]}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={styles.bannerGlow}
            />
            <View style={styles.bannerTextWrap}>
              <Text style={styles.bannerTitle}>{b.title}</Text>
              <Text style={styles.bannerSubtitle}>{b.subtitle}</Text>
            </View>
            <View style={styles.bannerEmojiWrap}>
              <Text style={styles.bannerEmoji}>{b.emoji}</Text>
            </View>
            <TouchableOpacity
              style={styles.bannerClose}
              onPress={() => setDismissed((d) => [...d, b.id])}
              hitSlop={8}
            >
              <Feather name="x" size={14} color="rgba(255,255,255,0.75)" />
            </TouchableOpacity>
          </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const SEND_AGAIN = [
  { id: "1", name: "Emma",   color: "#f5d4c1", img: "https://i.pravatar.cc/150?img=47" },
  { id: "2", name: "Marco",  color: "#f59e0b", img: "https://i.pravatar.cc/150?img=12" },
  { id: "3", name: "Luca",   color: "#84cc16", img: "https://i.pravatar.cc/150?img=15" },
  { id: "4", name: "Priya",  color: "#22c55e", img: "https://i.pravatar.cc/150?img=49" },
  { id: "5", name: "James",  color: "#ef4444", img: "https://i.pravatar.cc/150?img=33" },
  { id: "6", name: "Sofia",  color: "#0ea5e9", img: "https://i.pravatar.cc/150?img=45" },
  { id: "7", name: "Amelia", color: "#ec4899", img: "https://i.pravatar.cc/150?img=44" },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { data, balanceVisible, toggleBalanceVisibility } = useBankData();

  // 56/34 are raw web fallbacks emulating iOS safe-area insets, not spacing-scale tokens.
  const topPadding = Platform.OS === "web" ? 56 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const formatBalance = (val: number) =>
    val.toLocaleString("en-EU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const firstName = data.accountName.split(" ")[0] || "there";

  const handleAction = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (id === "send" || id === "topup") router.push("/transfer");
    else if (id === "receive") router.push("/request-money");
    else if (id === "tikkie") router.push("/tikkie");
  };

  return (
    <View style={styles.root}>
      {/* Purple radial-ish gradient backdrop */}
      <LinearGradient
        colors={["#4a0a6a", "#1a0428", "#0a0612"]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.bgGradient, { height: 480, pointerEvents: "none" }]}
      />
      <LinearGradient
        colors={["rgba(168,85,247,0.35)", "rgba(168,85,247,0)"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.bgGradient, { height: 320, pointerEvents: "none" }]}
      />

      <ScrollView
        style={styles.scroll}
        // +110 reserves room for the floating tab bar above the bottom safe-area; layout offset.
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
            tintColor="#ffffff"
            colors={["#ffffff"]}
            progressBackgroundColor="#1a0428"
            title="Pull down to ask AI"
            titleColor="rgba(255,255,255,0.75)"
          />
        }
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPadding + spacing.md }]}>
          <TouchableOpacity style={styles.avatar} onPress={() => router.push("/profile")} activeOpacity={0.7}>
            <Text style={styles.avatarText}>{firstName.slice(0, 2).toUpperCase()}</Text>
          </TouchableOpacity>

          <AskAiPill />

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
              <Feather name={balanceVisible ? "eye" : "eye-off"} size={14} color="rgba(255,255,255,0.72)" />
            </TouchableOpacity>
          </View>
          <Text style={styles.balanceAmount}>
            {balanceVisible ? `€${formatBalance(data.balance)}` : "€••••••"}
          </Text>

          {/* Action pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillRow}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleAction("send")}
              style={[styles.pillBtn, styles.pillBtnNeutral]}
            >
              <View style={styles.pillIcon}>
                <Feather name="arrow-up-right" size={16} color="#ffffff" />
              </View>
              <Text style={[styles.pillLabel, styles.pillLabelNeutral]}>SEND</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleAction("receive")}
              style={[styles.pillBtn, styles.pillBtnNeutral]}
            >
              <View style={styles.pillIcon}>
                <Feather name="arrow-down" size={16} color="#ffffff" />
              </View>
              <Text style={[styles.pillLabel, styles.pillLabelNeutral]}>REQUEST</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleAction("tikkie")}
              style={[styles.pillBtn, styles.pillBtnNeutral]}
            >
              <View style={styles.pillIcon}>
                <Feather name="link" size={14} color="#ffffff" />
              </View>
              <Text style={[styles.pillLabel, styles.pillLabelNeutral]}>TIKKIE</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push("/account-details")}
              style={[styles.pillBtn, styles.pillBtnNeutral]}
            >
              <View style={styles.pillIcon}>
                <Feather name="credit-card" size={14} color="#ffffff" />
              </View>
              <Text style={[styles.pillLabel, styles.pillLabelNeutral]}>DETAILS</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Promo banner carousel */}
        <PromoBanners />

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
                <View style={styles.contactAvatar}>
                  <Image source={{ uri: c.img }} style={styles.contactAvatarImg} />
                </View>
                <Text style={styles.contactNameLabel} numberOfLines={1}>{c.name}</Text>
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
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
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
    overflow: "hidden",
    backgroundColor: "#1a0428",
  },
  askAiInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "#1a0428",
    borderRadius: 20.5,
    paddingHorizontal: spacing.lg - 1.5,
    paddingVertical: spacing.sm - 1.5,
  },
  askAiText: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  sparkWrap: { width: 16, height: 16, alignItems: "center", justifyContent: "center" },
  sparkDot: { position: "absolute" },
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
    borderColor: "#1a0428",
  },

  /* Balance */
  balanceSection: { paddingHorizontal: spacing.xl, alignItems: "center", marginBottom: spacing.xxxl },
  balanceLabelRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.sm },
  balanceLabel: { color: "rgba(255,255,255,0.78)", fontSize: 13, fontFamily: "Raleway_500Medium" },
  balanceAmount: { color: "#fff", fontSize: 44, fontFamily: "Raleway_700Bold", letterSpacing: -1.2, marginBottom: spacing.xl },

  pillRow: { flexDirection: "row", gap: spacing.sm, paddingRight: spacing.lg, marginTop: spacing.sm },
  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.sm,
    paddingRight: spacing.lg,
    borderRadius: 999,
  },
  pillIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  pillLabel: {
    color: "#0a0a0a",
    fontSize: 12,
    fontFamily: "Raleway_700Bold",
    letterSpacing: 0.8,
  },
  pillBtnNeutral: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  pillLabelNeutral: {
    color: "#ffffff",
  },
  actionRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "flex-start", gap: spacing.xxl, marginTop: spacing.xs },
  actionBtn: { alignItems: "center", gap: spacing.sm },
  actionIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  actionIconGlass: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  actionBtnText: { color: "rgba(255,255,255,0.88)", fontSize: 12, fontFamily: "Raleway_600SemiBold" },

  /* Promo banner */
  bannerSection: { marginBottom: spacing.xxl },
  bannerSlide: { paddingHorizontal: spacing.lg },
  bannerCard: {
    width: "100%",
    height: 110,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0d0718",
  },
  bannerGlow: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 180,
    height: 110,
  },
  // paddingRight is a layout offset reserving room for the absolutely-positioned banner emoji,
  // not a spacing-scale value. Keep as a raw literal.
  bannerTextWrap: { flex: 1, paddingRight: 80 },
  bannerTitle: { color: "#fff", fontSize: 16, fontFamily: "Raleway_700Bold", marginBottom: spacing.xs },
  bannerSubtitle: { color: "rgba(255,255,255,0.78)", fontSize: 12, fontFamily: "Raleway_400Regular", lineHeight: 16 },
  bannerEmojiWrap: {
    position: "absolute",
    right: 18,
    top: 0,
    bottom: 0,
    width: 70,
    justifyContent: "center",
    alignItems: "center",
  },
  bannerEmoji: { fontSize: 42 },
  bannerClose: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  bannerDots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  bannerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  bannerDotActive: { backgroundColor: "rgba(255,255,255,0.7)", width: 18 },

  /* Send again */
  sendAgainSection: { marginBottom: spacing.xxl },
  sectionLabel: { color: "rgba(255,255,255,0.7)", fontSize: 13, fontFamily: "Raleway_500Medium", paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  contactsRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: spacing.xs },
  contactBubble: { padding: spacing.xs, alignItems: "center", gap: spacing.xs, width: 64 },
  contactNameLabel: { color: "rgba(255,255,255,0.75)", fontSize: 11, fontFamily: "Raleway_500Medium", textAlign: "center" },
  contactAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    backgroundColor: "#1a0428",
  },
  contactAvatarImg: { width: "100%", height: "100%", borderRadius: 26 },
  contactInitial: { color: "#fff", fontSize: 18, fontFamily: "Raleway_700Bold" },

  /* Activity card */
  activityCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  activityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  activityTitle: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  viewAllPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  viewAllText: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontFamily: "Raleway_500Medium" },

  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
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
  txDesc: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontFamily: "Raleway_400Regular", marginTop: 0 },
  txAmount: { color: "#fff", fontSize: 13, fontFamily: "Raleway_600SemiBold" },
});
