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
import Svg, { Circle, G } from "react-native-svg";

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

const DONUT_COLORS = [
  "#BD1FB8",
  "#7c3aed",
  "#22c55e",
  "#f59e0b",
  "#06b6d4",
  "#ef4444",
];
const DONUT_OTHER_COLOR = "rgba(255,255,255,0.25)";

function ActivityChart({ items, range }: { items: Transaction[]; range: Range }) {
  const rangeLabel =
    range === "7d" ? "Last 7 days" :
    range === "30d" ? "Last 30 days" :
    range === "90d" ? "Last 90 days" : "All time";

  const { slices, total } = useMemo(() => {
    const byName = new Map<string, number>();
    let totalSent = 0;
    for (const tx of items) {
      if (tx.type !== "debit") continue;
      const v = Math.abs(tx.amount);
      const key = (tx.counterpartyName || "Other").trim() || "Other";
      byName.set(key, (byName.get(key) ?? 0) + v);
      totalSent += v;
    }
    const sorted = [...byName.entries()].sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 5);
    const rest = sorted.slice(5);
    const restSum = rest.reduce((s, [, v]) => s + v, 0);
    const out: { name: string; value: number; color: string }[] = top.map(
      ([name, value], i) => ({ name, value, color: DONUT_COLORS[i] }),
    );
    if (restSum > 0) {
      out.push({ name: "Other", value: restSum, color: DONUT_OTHER_COLOR });
    }
    return { slices: out, total: totalSent };
  }, [items]);

  // Geometry
  const size = 140;
  const stroke = 18;
  const radius = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;

  // Build cumulative offsets for each slice.
  let cumulative = 0;
  const arcs = slices.map((s) => {
    const fraction = total > 0 ? s.value / total : 0;
    const dash = fraction * circumference;
    const arc = {
      ...s,
      fraction,
      dash,
      offset: cumulative,
    };
    cumulative += dash;
    return arc;
  });

  return (
    <View style={chartStyles.card}>
      <View style={chartStyles.headerRow}>
        <View>
          <Text style={chartStyles.title}>Spending breakdown</Text>
          <Text style={chartStyles.sub}>{rangeLabel}</Text>
        </View>
      </View>

      {total === 0 ? (
        <View style={chartStyles.empty}>
          <Feather name="pie-chart" size={20} color="rgba(255,255,255,0.4)" />
          <Text style={chartStyles.emptyText}>No spending in this period</Text>
        </View>
      ) : (
        <View style={chartStyles.donutRow}>
          <View style={{ width: size, height: size }}>
            <Svg width={size} height={size}>
              {/* track */}
              <Circle
                cx={cx}
                cy={cy}
                r={radius}
                stroke="rgba(255,255,255,0.06)"
                strokeWidth={stroke}
                fill="none"
              />
              {/* slices, rotated -90° so they start at 12 o'clock */}
              <G rotation={-90} origin={`${cx}, ${cy}`}>
                {arcs.map((a, i) => (
                  <Circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    stroke={a.color}
                    strokeWidth={stroke}
                    fill="none"
                    strokeDasharray={`${a.dash} ${circumference - a.dash}`}
                    strokeDashoffset={-a.offset}
                    strokeLinecap="butt"
                  />
                ))}
              </G>
            </Svg>
            <View style={chartStyles.donutCenter} pointerEvents="none">
              <Text style={chartStyles.donutCenterLabel}>Spent</Text>
              <Text style={chartStyles.donutCenterValue}>€{formatAmount(total)}</Text>
            </View>
          </View>

          <View style={chartStyles.legendCol}>
            {arcs.map((a, i) => (
              <View key={i} style={chartStyles.legendRow}>
                <View style={[chartStyles.legendSwatch, { backgroundColor: a.color }]} />
                <Text style={chartStyles.legendName} numberOfLines={1}>
                  {a.name}
                </Text>
                <Text style={chartStyles.legendPct}>
                  {Math.round(a.fraction * 100)}%
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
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
  donutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  donutCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  donutCenterLabel: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 10,
    fontFamily: "Raleway_500Medium",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  donutCenterValue: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Raleway_700Bold",
    letterSpacing: -0.3,
    marginTop: 2,
  },
  legendCol: {
    flex: 1,
    gap: 8,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendName: {
    flex: 1,
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
  },
  legendPct: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Raleway_700Bold",
  },
  empty: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: spacing.xs,
  },
  emptyText: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
  },
});
