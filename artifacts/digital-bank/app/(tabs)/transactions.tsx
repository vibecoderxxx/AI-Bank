import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Transaction, useBankData } from "@/context/BankContext";
import { useColors } from "@/hooks/useColors";

const CATEGORIES = ["All", "Income", "Food", "Transport", "Entertainment", "Utilities"];

function groupByDate(transactions: Transaction[]) {
  const groups: { [key: string]: Transaction[] } = {};
  for (const tx of transactions) {
    const date = new Date(tx.date);
    const key = date.toLocaleDateString("en-MY", { month: "long", day: "numeric", year: "numeric" });
    if (!groups[key]) groups[key] = [];
    groups[key].push(tx);
  }
  return Object.entries(groups).map(([title, data]) => ({ title, data }));
}

export default function TransactionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data } = useBankData();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const filtered = data.transactions.filter((tx) => {
    const matchSearch =
      tx.title.toLowerCase().includes(search.toLowerCase()) ||
      tx.description.toLowerCase().includes(search.toLowerCase());
    const matchCat = activeCategory === "All" || tx.category === activeCategory;
    return matchSearch && matchCat;
  });

  const sections = groupByDate(filtered);

  const totalIn = data.transactions.filter((t) => t.type === "credit").reduce((s, t) => s + t.amount, 0);
  const totalOut = data.transactions.filter((t) => t.type === "debit").reduce((s, t) => s + t.amount, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Activity</Text>
        {/* Summary */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryBox, { backgroundColor: "rgba(16,185,129,0.12)", borderColor: "rgba(16,185,129,0.2)", borderWidth: 1 }]}>
            <Text style={[styles.summaryLabel, { color: "rgba(255,255,255,0.4)" }]}>Money In</Text>
            <Text style={[styles.summaryAmount, { color: "#10b981" }]}>+€{totalIn.toFixed(2)}</Text>
          </View>
          <View style={[styles.summaryBox, { backgroundColor: "rgba(239,68,68,0.12)", borderColor: "rgba(239,68,68,0.2)", borderWidth: 1 }]}>
            <Text style={[styles.summaryLabel, { color: "rgba(255,255,255,0.4)" }]}>Money Out</Text>
            <Text style={[styles.summaryAmount, { color: "#ef4444" }]}>€{Math.abs(totalOut).toFixed(2)}</Text>
          </View>
        </View>
        {/* Search */}
        <View style={[styles.searchBar, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search transactions..."
            placeholderTextColor={colors.mutedForeground}
            style={[styles.searchInput, { color: colors.foreground }]}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filterScroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.filterRow}
      >
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => setActiveCategory(cat)}
            style={[
              styles.filterChip,
              {
                backgroundColor: activeCategory === cat ? colors.primary : colors.secondary,
                borderColor: activeCategory === cat ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                { color: activeCategory === cat ? "#fff" : colors.mutedForeground },
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: bottomPadding + 90, paddingHorizontal: 16 }}
        renderSectionHeader={({ section }) => (
          <View style={[styles.sectionHeader, { backgroundColor: colors.background }]}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{section.title}</Text>
          </View>
        )}
        renderItem={({ item: tx }) => (
          <View style={[styles.txRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[
              styles.txIcon,
              { backgroundColor: tx.type === "credit" ? "rgba(16,185,129,0.15)" : "rgba(99,102,241,0.15)" },
            ]}>
              <Feather
                name={tx.icon as any}
                size={18}
                color={tx.type === "credit" ? "#10b981" : "#818cf8"}
              />
            </View>
            <View style={styles.txInfo}>
              <Text style={[styles.txTitle, { color: colors.foreground }]}>{tx.title}</Text>
              <Text style={[styles.txDesc, { color: colors.mutedForeground }]}>{tx.description}</Text>
              <Text style={[styles.txCategory, { color: colors.accent }]}>{tx.category}</Text>
            </View>
            <View style={styles.txRight}>
              <Text style={[styles.txAmount, { color: tx.type === "credit" ? "#10b981" : "#fff" }]}>
                {tx.type === "credit" ? "+" : "−"}€{Math.abs(tx.amount).toFixed(2)}
              </Text>
              <Text style={[styles.txTime, { color: colors.mutedForeground }]}>
                {new Date(tx.date).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="inbox" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No transactions found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 20, borderBottomWidth: 1 },
  title: { fontSize: 24, fontFamily: "Raleway_700Bold", marginBottom: 18 },
  summaryRow: { flexDirection: "row", gap: 12, marginBottom: 14 },
  summaryBox: { flex: 1, borderRadius: 14, padding: 14 },
  summaryLabel: { fontSize: 12, marginBottom: 4, fontFamily: "Raleway_400Regular" },
  summaryAmount: { fontSize: 16, fontFamily: "Raleway_700Bold" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Raleway_400Regular" },
  filterScroll: { flexGrow: 0 },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 24,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 13, fontFamily: "Raleway_500Medium" },
  sectionHeader: { paddingTop: 18, paddingBottom: 10 },
  sectionTitle: { fontSize: 13, fontFamily: "Raleway_500Medium", letterSpacing: 0.3 },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    gap: 12,
    borderWidth: 1,
  },
  txIcon: { width: 46, height: 46, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 15, fontFamily: "Raleway_500Medium" },
  txDesc: { fontSize: 12, marginTop: 3 },
  txCategory: { fontSize: 11, marginTop: 3, fontFamily: "Raleway_500Medium" },
  txRight: { alignItems: "flex-end" },
  txAmount: { fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  txTime: { fontSize: 11, marginTop: 3 },
  empty: { alignItems: "center", paddingTop: 64, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: "Raleway_400Regular" },
});
