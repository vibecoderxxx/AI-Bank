import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

interface Notification {
  id: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
}

const INITIAL_NOTIFICATIONS: Notification[] = [
  { id: "1", icon: "arrow-down-left", iconBg: "rgba(16,185,129,0.15)", iconColor: "#10b981", title: "Money Received", desc: "You received €250.00 from Sarah K.", time: "2 min ago", unread: true },
  { id: "2", icon: "shield", iconBg: "rgba(59,130,246,0.15)", iconColor: "#60a5fa", title: "Security Alert", desc: "New login detected from iPhone 15 Pro.", time: "1 hour ago", unread: true },
  { id: "3", icon: "percent", iconBg: "rgba(139,92,246,0.15)", iconColor: "#a78bfa", title: "Interest Credited", desc: "€25.80 interest added to your savings.", time: "Yesterday", unread: false },
  { id: "4", icon: "credit-card", iconBg: "rgba(239,68,68,0.15)", iconColor: "#f87171", title: "Card Transaction", desc: "€45.00 spent at Starbucks.", time: "Yesterday", unread: false },
  { id: "5", icon: "gift", iconBg: "rgba(245,158,11,0.15)", iconColor: "#fbbf24", title: "Reward Unlocked", desc: "You've earned 500 reward points this month!", time: "2 days ago", unread: false },
];

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Notification[]>(INITIAL_NOTIFICATIONS);
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
  const toggleRead = (id: string) =>
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  const clearAll = () => setItems([]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + spacing.md, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Notifications</Text>
        <TouchableOpacity onPress={markAllRead} hitSlop={6}>
          <Text style={[styles.markAll, { color: colors.foreground }]}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: bottomPadding + 90 }}
        showsVerticalScrollIndicator={false}
      >
        {items.length === 0 ? (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.card }]}>
              <Feather name="bell-off" size={32} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>You're all caught up</Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>New activity will show up here.</Text>
          </View>
        ) : (
          <>
            {items.map((n) => (
              <TouchableOpacity
                key={n.id}
                activeOpacity={0.75}
                onPress={() => toggleRead(n.id)}
                style={[
                  styles.row,
                  {
                    backgroundColor: colors.card,
                    borderColor: n.unread ? colors.accentSoft + "44" : colors.border,
                  },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: n.iconBg }]}>
                  <Feather name={n.icon as never} size={20} color={n.iconColor} />
                </View>
                <View style={styles.info}>
                  <Text style={[styles.rowTitle, { color: colors.foreground }]}>{n.title}</Text>
                  <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>{n.desc}</Text>
                  <Text style={[styles.rowTime, { color: colors.mutedForeground }]}>{n.time}</Text>
                </View>
                {n.unread && <View style={[styles.dot, { backgroundColor: colors.accentSoft }]} />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={clearAll} style={styles.clearBtn} activeOpacity={0.8}>
              <Feather name="trash-2" size={14} color={colors.mutedForeground} />
              <Text style={[styles.clearText, { color: colors.mutedForeground }]}>Clear all</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
  },
  backBtn: { padding: spacing.xs },
  title: { fontSize: 18, fontFamily: "Raleway_600SemiBold" },
  markAll: { fontSize: 13, fontFamily: "Raleway_500Medium" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    gap: spacing.md,
    borderWidth: 1,
  },
  iconBox: { width: 46, height: 46, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  info: { flex: 1 },
  rowTitle: { fontSize: 15, fontFamily: "Raleway_500Medium" },
  rowDesc: { fontSize: 13, marginTop: spacing.xs, lineHeight: 18 },
  rowTime: { fontSize: 11, marginTop: spacing.xs, fontFamily: "Raleway_400Regular" },
  dot: { width: 8, height: 8, borderRadius: 4 },
  empty: { alignItems: "center", paddingVertical: spacing.xxxl * 2 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, justifyContent: "center", alignItems: "center", marginBottom: spacing.lg },
  emptyTitle: { fontSize: 16, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.xs },
  emptyDesc: { fontSize: 13 },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.lg,
  },
  clearText: { fontSize: 13, fontFamily: "Raleway_500Medium" },
});
