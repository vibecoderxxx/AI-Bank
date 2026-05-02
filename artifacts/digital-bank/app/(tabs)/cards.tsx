import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData } from "@/context/BankContext";
import { useColors } from "@/hooks/useColors";

const CARD_ACCENTS = ["#a855f7", "#22d3ee", "#10b981"];

function BankCard({
  card,
  accentColor,
  balanceVisible,
}: {
  card: any;
  accentColor: string;
  balanceVisible: boolean;
}) {
  return (
    <View style={styles.card}>
      {/* Glass base — darker for readability */}
      <LinearGradient
        colors={["#1f1133", "#0a0612"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Top-left highlight (subtle) */}
      <LinearGradient
        colors={["rgba(255,255,255,0.12)", "rgba(255,255,255,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cornerGlowTL}
      />
      {/* Top-right accent glow */}
      <LinearGradient
        colors={[accentColor + "33", "rgba(255,255,255,0)"]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.cornerGlowTR}
      />
      {/* Bottom-right subtle highlight */}
      <LinearGradient
        colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.06)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cornerGlowBR}
      />

      <View style={styles.cardTop}>
        <View>
          <Text style={styles.cardName}>{card.name}</Text>
          {card.frozen && (
            <View style={styles.frozenBadge}>
              <Feather name="lock" size={10} color="#fff" />
              <Text style={styles.frozenText}>Frozen</Text>
            </View>
          )}
        </View>
        <View style={styles.cardBrand}>
          {card.type === "visa" ? (
            <Text style={styles.visaText}>VISA</Text>
          ) : (
            <View style={styles.mastercardCircles}>
              <View style={[styles.mcCircle, { backgroundColor: "#eb001b" }]} />
              <View style={[styles.mcCircle, { backgroundColor: "#f79e1b", marginLeft: -10 }]} />
            </View>
          )}
        </View>
      </View>
      <View style={styles.cardMiddle}>
        <Text style={styles.cardChip}>⬜</Text>
        <Text style={styles.cardNumber}>•••• •••• •••• {card.last4}</Text>
      </View>
      <View style={styles.cardBottom}>
        <View>
          <Text style={styles.cardLabel}>Balance</Text>
          <Text style={styles.cardBalance}>
            €{balanceVisible ? card.balance.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : "••••••"}
          </Text>
        </View>
        <View>
          <Text style={styles.cardLabel}>Expires</Text>
          <Text style={styles.cardExpiry}>{card.expiry}</Text>
        </View>
      </View>
    </View>
  );
}

export default function CardsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, balanceVisible } = useBankData();
  const [cards, setCards] = useState(data.cards);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const toggleFreeze = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, frozen: !c.frozen } : c))
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomPadding + 90 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Cards</Text>
        <TouchableOpacity style={[styles.addCardBtn, { backgroundColor: colors.primary }]}>
          <Feather name="plus" size={16} color="#fff" />
          <Text style={styles.addCardText}>Add Card</Text>
        </TouchableOpacity>
      </View>

      {cards.map((card, i) => (
        <View key={card.id} style={styles.cardWrapper}>
          <BankCard
            card={card}
            accentColor={CARD_ACCENTS[i % CARD_ACCENTS.length]}
            balanceVisible={balanceVisible}
          />

          {/* Card Controls */}
          <View style={[styles.controlsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.controlsTitle, { color: colors.foreground }]}>Card Controls</Text>
            <View style={styles.controlRow}>
              <View style={styles.controlLeft}>
                <View style={[
                  styles.controlIcon,
                  { backgroundColor: card.frozen ? "rgba(239,68,68,0.15)" : "rgba(16,185,129,0.15)" },
                ]}>
                  <Feather
                    name={card.frozen ? "lock" : "unlock"}
                    size={18}
                    color={card.frozen ? "#ef4444" : "#10b981"}
                  />
                </View>
                <View>
                  <Text style={[styles.controlLabel, { color: colors.foreground }]}>
                    {card.frozen ? "Card Frozen" : "Card Active"}
                  </Text>
                  <Text style={[styles.controlDesc, { color: colors.mutedForeground }]}>
                    {card.frozen ? "Tap to unfreeze" : "Tap to freeze"}
                  </Text>
                </View>
              </View>
              <Switch
                value={!card.frozen}
                onValueChange={() => toggleFreeze(card.id)}
                trackColor={{ false: "rgba(239,68,68,0.4)", true: "rgba(16,185,129,0.4)" }}
                thumbColor={card.frozen ? "#ef4444" : "#10b981"}
              />
            </View>

            <View style={styles.quickControls}>
              {[
                { icon: "eye-off", label: "View PIN" },
                { icon: "globe", label: "Online Pay" },
                { icon: "map-pin", label: "Overseas" },
                { icon: "settings", label: "Limits" },
              ].map((ctrl) => (
                <TouchableOpacity key={ctrl.label} style={styles.quickControlItem}>
                  <View style={[styles.quickControlIcon, { backgroundColor: colors.secondary }]}>
                    <Feather name={ctrl.icon as any} size={18} color={colors.accent} />
                  </View>
                  <Text style={[styles.quickControlLabel, { color: colors.mutedForeground }]}>{ctrl.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      ))}

      {/* Cashback Section */}
      <View style={styles.sectionPad}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Cashback</Text>
        <View style={[styles.cashbackCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cashbackRow}>
            <View>
              <Text style={[styles.cashbackTitle, { color: colors.foreground }]}>Overseas Cashback</Text>
              <Text style={[styles.cashbackDesc, { color: colors.mutedForeground }]}>Unlimited 1.2% on all overseas spend</Text>
            </View>
            <View style={[styles.cashbackBadge, { backgroundColor: "rgba(99,102,241,0.15)" }]}>
              <Text style={[styles.cashbackPct, { color: "#818cf8" }]}>1.2%</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  title: { fontSize: 24, fontFamily: "Raleway_700Bold" },
  addCardBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
    gap: 6,
  },
  addCardText: { color: "#fff", fontSize: 13, fontFamily: "Raleway_500Medium" },
  cardWrapper: { paddingHorizontal: 20, marginBottom: 4 },
  card: {
    borderRadius: 22,
    padding: 24,
    height: 196,
    justifyContent: "space-between",
    overflow: "hidden",
    backgroundColor: "#100620",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
  },
  cornerGlowTL: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 180,
    height: 120,
    borderTopLeftRadius: 22,
  },
  cornerGlowTR: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 200,
    height: 140,
    borderTopRightRadius: 22,
  },
  cornerGlowBR: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 160,
    height: 100,
    borderBottomRightRadius: 22,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardName: { color: "rgba(255,255,255,0.85)", fontSize: 14, fontFamily: "Raleway_500Medium" },
  frozenBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
    marginTop: 4,
  },
  frozenText: { color: "#fff", fontSize: 11, fontFamily: "Raleway_500Medium" },
  cardBrand: { alignItems: "flex-end" },
  visaText: { color: "#fff", fontSize: 22, fontFamily: "Raleway_700Bold", letterSpacing: 1 },
  mastercardCircles: { flexDirection: "row", alignItems: "center" },
  mcCircle: { width: 28, height: 28, borderRadius: 14, opacity: 0.9 },
  cardMiddle: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardChip: { fontSize: 20 },
  cardNumber: { color: "rgba(255,255,255,0.8)", fontSize: 15, fontFamily: "Raleway_400Regular", letterSpacing: 2 },
  cardBottom: { flexDirection: "row", justifyContent: "space-between" },
  cardLabel: { color: "rgba(255,255,255,0.6)", fontSize: 11, marginBottom: 2 },
  cardBalance: { color: "#fff", fontSize: 18, fontFamily: "Raleway_700Bold" },
  cardExpiry: { color: "rgba(255,255,255,0.9)", fontSize: 14 },
  controlsCard: {
    borderRadius: 18,
    padding: 18,
    marginTop: 14,
    marginBottom: 20,
    borderWidth: 1,
  },
  controlsTitle: { fontSize: 15, fontFamily: "Raleway_600SemiBold", marginBottom: 14 },
  controlRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  controlLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  controlIcon: { width: 42, height: 42, borderRadius: 11, justifyContent: "center", alignItems: "center" },
  controlLabel: { fontSize: 14, fontFamily: "Raleway_500Medium" },
  controlDesc: { fontSize: 12, marginTop: 3 },
  quickControls: { flexDirection: "row", justifyContent: "space-around" },
  quickControlItem: { alignItems: "center", gap: 7 },
  quickControlIcon: { width: 46, height: 46, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  quickControlLabel: { fontSize: 11 },
  sectionPad: { paddingHorizontal: 20, marginTop: 20 },
  sectionTitle: { fontSize: 18, fontFamily: "Raleway_600SemiBold", marginBottom: 14 },
  cashbackCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  cashbackRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cashbackTitle: { fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  cashbackDesc: { fontSize: 12, marginTop: 4, maxWidth: 220 },
  cashbackBadge: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  cashbackPct: { fontSize: 20, fontFamily: "Raleway_700Bold" },
});
