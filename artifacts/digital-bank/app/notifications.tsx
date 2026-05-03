import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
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
  title: string;
  desc: string;
  time: string;
  group: "Today" | "Earlier";
  unread: boolean;
}

const INITIAL_NOTIFICATIONS: Notification[] = [
  { id: "1", icon: "arrow-down-left", title: "Money received",   desc: "€250.00 from Sarah K.",                 time: "2 min ago", group: "Today",   unread: true },
  { id: "2", icon: "shield",          title: "Security alert",   desc: "New login from iPhone 15 Pro.",         time: "1 hour ago", group: "Today",  unread: true },
  { id: "3", icon: "percent",         title: "Interest credited",desc: "€25.80 added to your savings.",         time: "Yesterday", group: "Earlier", unread: false },
  { id: "4", icon: "credit-card",     title: "Card transaction", desc: "€45.00 spent at Starbucks.",            time: "Yesterday", group: "Earlier", unread: false },
  { id: "5", icon: "gift",            title: "Reward unlocked",  desc: "You've earned 500 reward points.",      time: "2 days ago", group: "Earlier", unread: false },
];

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Notification[]>(INITIAL_NOTIFICATIONS);
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const unreadCount = items.filter((n) => n.unread).length;
  const groups = useMemo(() => {
    const map = new Map<Notification["group"], Notification[]>();
    items.forEach((n) => {
      const arr = map.get(n.group) ?? [];
      arr.push(n);
      map.set(n.group, arr);
    });
    return (["Today", "Earlier"] as const)
      .map((g) => ({ name: g, items: map.get(g) ?? [] }))
      .filter((g) => g.items.length > 0);
  }, [items]);

  const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
  const toggleRead = (id: string) =>
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  const clearAll = () => setItems([]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + spacing.md, borderBottomColor: colors.border }]}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} hitSlop={8}>
            <Feather name="arrow-left" size={22} color={colors.foreground} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={markAllRead}
            disabled={unreadCount === 0}
            hitSlop={8}
            style={[
              styles.markAllBtn,
              { borderColor: colors.border, opacity: unreadCount === 0 ? 0.4 : 1 },
            ]}
          >
            <Feather name="check" size={13} color={colors.foreground} />
            <Text style={[styles.markAllText, { color: colors.foreground }]}>Mark all read</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.foreground }]}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={[styles.countPill, { backgroundColor: colors.foreground }]}>
              <Text style={[styles.countPillText, { color: colors.background }]}>{unreadCount} new</Text>
            </View>
          )}
        </View>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {items.length === 0
            ? "No new activity"
            : unreadCount === 0
              ? "You're all caught up"
              : `You have ${unreadCount} unread ${unreadCount === 1 ? "alert" : "alerts"}`}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: bottomPadding + 90 }}
        showsVerticalScrollIndicator={false}
      >
        {items.length === 0 ? (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}>
              <Feather name="bell-off" size={30} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>You're all caught up</Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>New activity will show up here.</Text>
          </View>
        ) : (
          <>
            {groups.map((group) => (
              <View key={group.name} style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
                  {group.name.toUpperCase()}
                </Text>
                <View style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {group.items.map((n, idx) => (
                    <TouchableOpacity
                      key={n.id}
                      activeOpacity={0.7}
                      onPress={() => toggleRead(n.id)}
                      style={[
                        styles.row,
                        idx < group.items.length - 1 && [styles.rowDivider, { borderBottomColor: colors.border }],
                      ]}
                    >
                      <View style={[styles.iconBox, { backgroundColor: colors.secondary }]}>
                        <Feather name={n.icon as never} size={18} color={colors.foreground} />
                      </View>
                      <View style={styles.info}>
                        <View style={styles.titleLine}>
                          <Text
                            style={[
                              styles.rowTitle,
                              { color: colors.foreground },
                              n.unread && styles.rowTitleUnread,
                            ]}
                            numberOfLines={1}
                          >
                            {n.title}
                          </Text>
                          {n.unread && <View style={[styles.dot, { backgroundColor: colors.foreground }]} />}
                        </View>
                        <Text style={[styles.rowDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
                          {n.desc}
                        </Text>
                        <Text style={[styles.rowTime, { color: colors.mutedForeground }]}>{n.time}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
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
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  iconBtn: { padding: spacing.xs, marginLeft: -spacing.xs },
  markAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  markAllText: { fontSize: 12, fontFamily: "Raleway_500Medium" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { fontSize: 28, fontFamily: "Raleway_700Bold" },
  countPill: {
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  countPillText: { fontSize: 11, fontFamily: "Raleway_600SemiBold" },
  subtitle: { fontSize: 13, marginTop: spacing.xs, fontFamily: "Raleway_400Regular" },

  section: { marginBottom: spacing.xl },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Raleway_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: spacing.lg,
    gap: spacing.md,
  },
  rowDivider: { borderBottomWidth: 1 },
  iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  info: { flex: 1 },
  titleLine: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowTitle: { fontSize: 14, fontFamily: "Raleway_500Medium", flexShrink: 1 },
  rowTitleUnread: { fontFamily: "Raleway_700Bold" },
  rowDesc: { fontSize: 13, marginTop: 2, lineHeight: 18, fontFamily: "Raleway_400Regular" },
  rowTime: { fontSize: 11, marginTop: spacing.xs, fontFamily: "Raleway_400Regular" },
  dot: { width: 7, height: 7, borderRadius: 4 },

  empty: { alignItems: "center", paddingVertical: spacing.xxxl * 2 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, justifyContent: "center", alignItems: "center", marginBottom: spacing.lg },
  emptyTitle: { fontSize: 16, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.xs },
  emptyDesc: { fontSize: 13, fontFamily: "Raleway_400Regular" },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.lg,
  },
  clearText: { fontSize: 13, fontFamily: "Raleway_500Medium" },
});
