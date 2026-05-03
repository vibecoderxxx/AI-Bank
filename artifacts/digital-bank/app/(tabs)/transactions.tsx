import { spacing } from "@/constants/colors";
import { useBankData, type Transaction } from "@/context/BankContext";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Direction = "all" | "sent" | "received";
type Range = "all" | "7d" | "30d" | "90d";

const DIRECTION_OPTIONS: { id: Direction; label: string }[] = [
  { id: "all", label: "All" },
  { id: "received", label: "Received" },
  { id: "sent", label: "Sent" },
];

const RANGE_OPTIONS: { id: Range; label: string }[] = [
  { id: "all", label: "Any time" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
];

function maskIban(iban: string): string {
  const clean = (iban || "").replace(/\s+/g, "");
  if (clean.length <= 8) return clean;
  return `${clean.slice(0, 4)} •••• •••• ${clean.slice(-4)}`;
}

function formatAmount(value: number): string {
  return Math.abs(value).toLocaleString("en-EU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDateGroup(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) return "Yesterday";

  return d.toLocaleDateString("en-EU", {
    day: "numeric",
    month: "long",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

function formatFullTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-EU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function shortDate(d: Date): string {
  return d.toLocaleDateString("en-EU", { day: "numeric", month: "short" });
}

function ActivityChart({ items, range }: { items: Transaction[]; range: Range }) {
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;

  const { buckets, totalReceived, totalSent } = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    const arr: { date: Date; received: number; sent: number }[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      arr.push({ date: d, received: 0, sent: 0 });
    }
    let r = 0;
    let s = 0;
    for (const tx of items) {
      const t = new Date(tx.date).getTime();
      const idx = Math.floor((t - start.getTime()) / 86_400_000);
      if (idx < 0 || idx >= days) continue;
      if (tx.type === "credit") {
        arr[idx].received += tx.amount;
        r += tx.amount;
      } else {
        const v = Math.abs(tx.amount);
        arr[idx].sent += v;
        s += v;
      }
    }
    return { buckets: arr, totalReceived: r, totalSent: s };
  }, [items, days]);

  const max = Math.max(1, ...buckets.map((b) => Math.max(b.received, b.sent)));
  const halfH = 56;

  return (
    <View style={chartStyles.card}>
      <View style={chartStyles.headerRow}>
        <View>
          <Text style={chartStyles.title}>Income vs Spending</Text>
          <Text style={chartStyles.sub}>Last {days} days</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <View style={chartStyles.legendItem}>
            <View style={[chartStyles.legendDot, { backgroundColor: "#22c55e" }]} />
            <Text style={chartStyles.legendIncome}>+€{formatAmount(totalReceived)}</Text>
          </View>
          <View style={chartStyles.legendItem}>
            <View style={[chartStyles.legendDot, { backgroundColor: "#ef4444" }]} />
            <Text style={chartStyles.legendSpend}>−€{formatAmount(totalSent)}</Text>
          </View>
        </View>
      </View>

      <View style={chartStyles.plot}>
        {buckets.map((b, i) => {
          const upH = (b.received / max) * halfH;
          const dnH = (b.sent / max) * halfH;
          return (
            <View key={i} style={chartStyles.col}>
              <View style={[chartStyles.halfTop, { height: halfH }]}>
                {upH > 0 && <View style={[chartStyles.barUp, { height: Math.max(2, upH) }]} />}
              </View>
              <View style={chartStyles.axisLine} />
              <View style={[chartStyles.halfBot, { height: halfH }]}>
                {dnH > 0 && <View style={[chartStyles.barDn, { height: Math.max(2, dnH) }]} />}
              </View>
            </View>
          );
        })}
      </View>

      <View style={chartStyles.xAxisRow}>
        <Text style={chartStyles.xLabel}>{shortDate(buckets[0].date)}</Text>
        {days >= 14 && (
          <Text style={chartStyles.xLabel}>
            {shortDate(buckets[Math.floor(days / 2)].date)}
          </Text>
        )}
        <Text style={chartStyles.xLabel}>{shortDate(buckets[days - 1].date)}</Text>
      </View>
    </View>
  );
}

function rangeCutoff(range: Range): number | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

export default function TransactionsScreen() {
  const insets = useSafeAreaInsets();
  const { data } = useBankData();

  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState<Direction>("all");
  const [range, setRange] = useState<Range>("all");
  const [selected, setSelected] = useState<Transaction | null>(null);

  const topPadding = Platform.OS === "web" ? spacing.xl : insets.top + spacing.xs;
  const bottomPadding = Platform.OS === "web" ? 84 + spacing.xxl : insets.bottom + 84;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cutoff = rangeCutoff(range);
    return data.transactions.filter((tx) => {
      if (direction === "sent" && tx.type !== "debit") return false;
      if (direction === "received" && tx.type !== "credit") return false;
      if (cutoff !== null && new Date(tx.date).getTime() < cutoff) return false;
      if (q.length > 0) {
        const hay = [
          tx.counterpartyName,
          tx.counterpartyIban,
          tx.counterpartyIban.replace(/\s+/g, ""),
          tx.description,
          tx.title,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.transactions, query, direction, range]);

  const grouped = useMemo(() => {
    const groups: { label: string; items: Transaction[] }[] = [];
    for (const tx of filtered) {
      const label = formatDateGroup(tx.date);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(tx);
      } else {
        groups.push({ label, items: [tx] });
      }
    }
    return groups;
  }, [filtered]);

  const totals = useMemo(() => {
    let received = 0;
    let sent = 0;
    for (const tx of filtered) {
      if (tx.type === "credit") received += tx.amount;
      else sent += Math.abs(tx.amount);
    }
    return { received, sent, count: filtered.length };
  }, [filtered]);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#4a0a6a", "#1a0428", "#0a0612"]}
        locations={[0, 0.45, 1]}
        style={[styles.gradient, { pointerEvents: "none" }]}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottomPadding, paddingTop: topPadding }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerWrap}>
          <Text style={styles.headerTitle}>Activity</Text>
          <Text style={styles.headerSubtitle}>
            {totals.count} {totals.count === 1 ? "transaction" : "transactions"}
            {filtered.length > 0
              ? `  ·  +€${formatAmount(totals.received)}  ·  −€${formatAmount(totals.sent)}`
              : ""}
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Feather name="search" size={16} color="rgba(255,255,255,0.55)" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search name, IBAN or description"
            placeholderTextColor="rgba(255,255,255,0.45)"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
              <Feather name="x-circle" size={16} color="rgba(255,255,255,0.55)" />
            </TouchableOpacity>
          )}
        </View>

        {/* Direction chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {DIRECTION_OPTIONS.map((opt) => {
            const active = direction === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setDirection(opt.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Range chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[styles.chipSm, active && styles.chipSmActive]}
                onPress={() => setRange(opt.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipSmText, active && styles.chipSmTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Chart */}
        {data.transactions.length > 0 && (
          <ActivityChart items={filtered} range={range} />
        )}

        {/* List */}
        {grouped.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="inbox" size={28} color="rgba(255,255,255,0.4)" />
            <Text style={styles.emptyTitle}>No transactions</Text>
            <Text style={styles.emptySub}>
              {query || direction !== "all" || range !== "all"
                ? "Try clearing your filters or searching for something else."
                : "Your transfers will show up here."}
            </Text>
          </View>
        ) : (
          grouped.map((group) => (
            <View key={group.label} style={styles.groupWrap}>
              <Text style={styles.groupLabel}>{group.label}</Text>
              <View style={styles.groupCard}>
                {group.items.map((tx, idx) => {
                  const credit = tx.type === "credit";
                  return (
                    <TouchableOpacity
                      key={tx.id}
                      activeOpacity={0.7}
                      onPress={() => setSelected(tx)}
                      style={[
                        styles.txRow,
                        idx < group.items.length - 1 && styles.txRowBorder,
                      ]}
                    >
                      <View style={[styles.txIcon, credit && styles.txIconCredit]}>
                        <Feather
                          name={credit ? "arrow-down-left" : "arrow-up-right"}
                          size={16}
                          color="#ffffff"
                        />
                      </View>
                      <View style={styles.txInfo}>
                        <Text style={styles.txTitle} numberOfLines={1}>
                          {tx.counterpartyName || (credit ? "Incoming transfer" : "Outgoing transfer")}
                        </Text>
                        <Text style={styles.txSub} numberOfLines={1}>
                          {tx.description || maskIban(tx.counterpartyIban)}
                        </Text>
                      </View>
                      <Text style={[styles.txAmount, credit && styles.txAmountCredit]}>
                        {credit ? "+" : "−"}€{formatAmount(tx.amount)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Detail sheet */}
      <Modal
        visible={selected !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSelected(null)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            {selected && (
              <>
                <View style={styles.sheetHandle} />
                <View
                  style={[
                    styles.sheetBadge,
                    selected.type === "credit" && styles.sheetBadgeCredit,
                  ]}
                >
                  <Feather
                    name={selected.type === "credit" ? "arrow-down-left" : "arrow-up-right"}
                    size={22}
                    color="#ffffff"
                  />
                </View>
                <Text style={styles.sheetLabel}>
                  {selected.type === "credit" ? "Received from" : "Sent to"}
                </Text>
                <Text style={styles.sheetName}>
                  {selected.counterpartyName ||
                    (selected.type === "credit" ? "Incoming transfer" : "Outgoing transfer")}
                </Text>
                <Text
                  style={[
                    styles.sheetAmount,
                    selected.type === "credit" && styles.sheetAmountCredit,
                  ]}
                >
                  {selected.type === "credit" ? "+" : "−"}€{formatAmount(selected.amount)}
                </Text>

                <View style={styles.sheetDivider} />

                <View style={styles.sheetRow}>
                  <Text style={styles.sheetRowLabel}>IBAN</Text>
                  <Text style={styles.sheetRowValue} numberOfLines={1}>
                    {selected.counterpartyIban
                      ? maskIban(selected.counterpartyIban)
                      : "—"}
                  </Text>
                </View>

                <View style={styles.sheetRow}>
                  <Text style={styles.sheetRowLabel}>Description</Text>
                  <Text style={styles.sheetRowValue} numberOfLines={2}>
                    {selected.description || "—"}
                  </Text>
                </View>

                <View style={styles.sheetRow}>
                  <Text style={styles.sheetRowLabel}>Date</Text>
                  <Text style={styles.sheetRowValue}>
                    {formatFullTimestamp(selected.date)}
                  </Text>
                </View>

                <View style={styles.sheetRow}>
                  <Text style={styles.sheetRowLabel}>Reference</Text>
                  <Text style={styles.sheetRowValue}>#{selected.id}</Text>
                </View>

                <TouchableOpacity
                  style={styles.sheetClose}
                  onPress={() => setSelected(null)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.sheetCloseText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },
  gradient: { position: "absolute", top: 0, left: 0, right: 0, height: 360 },
  scroll: { flex: 1 },

  headerWrap: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 26,
    fontFamily: "Raleway_700Bold",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
    marginTop: spacing.xs,
  },

  searchWrap: {
    marginHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: "#fff",
    fontFamily: "Raleway_500Medium",
    fontSize: 14,
    padding: 0,
  },

  chipsRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  chipActive: {
    backgroundColor: "#ffffff",
    borderColor: "#ffffff",
  },
  chipText: {
    color: "rgba(255,255,255,0.85)",
    fontFamily: "Raleway_600SemiBold",
    fontSize: 12,
    letterSpacing: 0.3,
  },
  chipTextActive: { color: "#0a0612" },

  chipSm: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  chipSmActive: {
    backgroundColor: "rgba(189,31,184,0.25)",
    borderColor: "rgba(189,31,184,0.6)",
  },
  chipSmText: {
    color: "rgba(255,255,255,0.7)",
    fontFamily: "Raleway_500Medium",
    fontSize: 11,
  },
  chipSmTextActive: { color: "#fff" },

  empty: {
    marginTop: spacing.xxxl,
    alignItems: "center",
    paddingHorizontal: spacing.xxl,
    gap: spacing.sm,
  },
  emptyTitle: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Raleway_700Bold",
    marginTop: spacing.sm,
  },
  emptySub: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 13,
    fontFamily: "Raleway_400Regular",
    textAlign: "center",
    lineHeight: 18,
  },

  groupWrap: { marginTop: spacing.lg },
  groupLabel: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 11,
    fontFamily: "Raleway_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.sm,
  },
  groupCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 18,
    overflow: "hidden",
  },

  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  txRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(239,68,68,0.18)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.3)",
  },
  txIconCredit: {
    backgroundColor: "rgba(34,197,94,0.18)",
    borderColor: "rgba(34,197,94,0.3)",
  },
  txInfo: { flex: 1 },
  txTitle: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  txSub: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 11,
    fontFamily: "Raleway_400Regular",
    marginTop: 2,
  },
  txAmount: { color: "#fff", fontSize: 14, fontFamily: "Raleway_700Bold" },
  txAmountCredit: { color: "#22c55e" },

  /* Detail sheet */
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#16091f",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  sheetHandle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.18)",
    marginBottom: spacing.lg,
  },
  sheetBadge: {
    alignSelf: "center",
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(239,68,68,0.18)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.3)",
    marginBottom: spacing.md,
  },
  sheetBadgeCredit: {
    backgroundColor: "rgba(34,197,94,0.18)",
    borderColor: "rgba(34,197,94,0.3)",
  },
  sheetLabel: {
    textAlign: "center",
    color: "rgba(255,255,255,0.65)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
  },
  sheetName: {
    textAlign: "center",
    color: "#fff",
    fontSize: 18,
    fontFamily: "Raleway_700Bold",
    marginTop: spacing.xs,
  },
  sheetAmount: {
    textAlign: "center",
    color: "#fff",
    fontSize: 32,
    fontFamily: "Raleway_700Bold",
    letterSpacing: -0.8,
    marginTop: spacing.sm,
  },
  sheetAmountCredit: { color: "#22c55e" },
  sheetDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginVertical: spacing.lg,
  },
  sheetRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  sheetRowLabel: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
  },
  sheetRowValue: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Raleway_600SemiBold",
    flex: 1,
    textAlign: "right",
  },
  sheetClose: {
    marginTop: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  sheetCloseText: {
    color: "#fff",
    fontFamily: "Raleway_600SemiBold",
    fontSize: 14,
  },
});

const chartStyles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 18,
    padding: spacing.lg,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.lg,
  },
  title: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Raleway_700Bold",
  },
  sub: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 11,
    fontFamily: "Raleway_500Medium",
    marginTop: 2,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendIncome: {
    color: "#22c55e",
    fontSize: 12,
    fontFamily: "Raleway_700Bold",
  },
  legendSpend: {
    color: "#ef4444",
    fontSize: 12,
    fontFamily: "Raleway_700Bold",
  },
  plot: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 2,
    marginTop: spacing.xs,
  },
  col: { flex: 1, alignItems: "center" },
  halfTop: {
    width: "100%",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  halfBot: {
    width: "100%",
    justifyContent: "flex-start",
    alignItems: "center",
  },
  axisLine: {
    width: "100%",
    height: 1,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  barUp: {
    width: "70%",
    minWidth: 4,
    maxWidth: 12,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: "#22c55e",
  },
  barDn: {
    width: "70%",
    minWidth: 4,
    maxWidth: 12,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: "#ef4444",
  },
  xAxisRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  xLabel: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 10,
    fontFamily: "Raleway_500Medium",
  },
});
