import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
  type ImageSourcePropType,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Beneficiary {
  id: string;
  name: string;
  photo: ImageSourcePropType;
}

const RECENT: Beneficiary[] = [
  { id: "1", name: "Marco Ricci",    photo: require("@/assets/beneficiaries/marco.png") },
  { id: "2", name: "Emma Larsson",   photo: require("@/assets/beneficiaries/emma.png") },
  { id: "3", name: "Sofia Andersen", photo: require("@/assets/beneficiaries/sofia.png") },
  { id: "4", name: "James Müller",   photo: require("@/assets/beneficiaries/james.png") },
];

const KEYPAD: Array<{ label: string; value: string; type: "digit" | "del" | "blank" }> = [
  { label: "1", value: "1", type: "digit" },
  { label: "2", value: "2", type: "digit" },
  { label: "3", value: "3", type: "digit" },
  { label: "4", value: "4", type: "digit" },
  { label: "5", value: "5", type: "digit" },
  { label: "6", value: "6", type: "digit" },
  { label: "7", value: "7", type: "digit" },
  { label: "8", value: "8", type: "digit" },
  { label: "9", value: "9", type: "digit" },
  { label: "",  value: "",  type: "blank" },
  { label: "0", value: "0", type: "digit" },
  { label: "⌫", value: "del", type: "del" },
];

export default function RequestMoneyScreen() {
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState("0");
  const [selectedId, setSelectedId] = useState<string | null>("1");
  const [note, setNote] = useState("");

  const topPadding = Platform.OS === "web" ? spacing.xl : insets.top + spacing.sm;
  const bottomPadding = Platform.OS === "web" ? spacing.xxl : insets.bottom + spacing.sm;

  const handleKey = (key: { value: string; type: string }) => {
    if (key.type === "blank") return;
    Haptics.selectionAsync();
    if (key.type === "del") {
      setAmount((prev) => (prev.length <= 1 ? "0" : prev.slice(0, -1)));
      return;
    }
    setAmount((prev) => {
      if (prev === "0") return key.value;
      if (prev.length >= 9) return prev;
      return prev + key.value;
    });
  };

  const formatDisplay = (raw: string) => {
    const n = parseInt(raw || "0", 10);
    return n.toLocaleString("en-EU");
  };

  const handleRequest = () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }
    const beneficiary = RECENT.find((b) => b.id === selectedId);
    if (!beneficiary) {
      Alert.alert("No Recipient", "Please choose someone to request from.");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "Request sent",
      `€${numAmount.toFixed(2)} requested from ${beneficiary.name}. They'll get a notification${note ? ` with the note: "${note}"` : ""}.`,
      [{ text: "Done", onPress: () => router.back() }],
    );
  };

  return (
    <View style={[styles.root, { paddingTop: topPadding }]}>
      <LinearGradient
        colors={["#1c1138", "#150b2a", "#0a0612"]}
        locations={[0, 0.5, 1]}
        style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Request money</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomPadding + spacing.xl }}
      >
        {/* Recipient picker */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Request from</Text>
          <View style={styles.beneRow}>
            {RECENT.map((b) => {
              const isSelected = selectedId === b.id;
              return (
                <TouchableOpacity
                  key={b.id}
                  onPress={() => { setSelectedId(b.id); Haptics.selectionAsync(); }}
                  style={styles.beneCol}
                  activeOpacity={0.8}
                >
                  <View style={[styles.beneAvatar, isSelected && styles.beneAvatarSelected]}>
                    <Image source={b.photo} style={styles.benePhoto} />
                  </View>
                  <Text style={styles.beneName} numberOfLines={1}>{b.name.split(" ")[0]}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={styles.beneCol}
              activeOpacity={0.8}
              onPress={() => { Haptics.selectionAsync(); router.push("/add-beneficiary"); }}
            >
              <View style={styles.benePlus}>
                <Feather name="plus" size={20} color="rgba(255,255,255,0.8)" />
              </View>
              <Text style={styles.beneName} numberOfLines={1}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Amount card */}
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>You're requesting</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currency}>€</Text>
            <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
              {formatDisplay(amount)}
            </Text>
          </View>

          <View style={styles.noteRow}>
            <Feather name="message-square" size={14} color="rgba(255,255,255,0.72)" />
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Add a note (optional) — e.g. Dinner, Rent share"
              placeholderTextColor="rgba(255,255,255,0.72)"
              style={styles.noteInput}
              maxLength={60}
            />
          </View>
        </View>

        {/* Keypad */}
        <View style={styles.keypad}>
          {KEYPAD.map((key, idx) => (
            <View key={`${key.label}-${idx}`} style={styles.keyCell}>
              {key.type === "blank" ? (
                <View style={styles.keyBtnBlank} />
              ) : (
                <TouchableOpacity
                  style={styles.keyBtn}
                  onPress={() => handleKey(key)}
                  activeOpacity={0.65}
                >
                  {key.type === "del" ? (
                    <Feather name="delete" size={22} color="rgba(255,255,255,0.85)" />
                  ) : (
                    <Text style={styles.keyText}>{key.label}</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>

        {/* Request button */}
        <TouchableOpacity
          style={styles.requestBtn}
          onPress={handleRequest}
          activeOpacity={0.85}
        >
          <Feather name="arrow-down-left" size={18} color="#0a0612" />
          <Text style={styles.requestBtnText}>Send request</Text>
        </TouchableOpacity>

        <View style={styles.helperRow}>
          <Feather name="info" size={12} color="rgba(255,255,255,0.72)" />
          <Text style={styles.helperText}>
            They'll receive a notification and can pay you in one tap. No money moves until they approve.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { color: "#fff", fontSize: 16, fontFamily: "Raleway_600SemiBold" },

  section: { paddingHorizontal: spacing.xl, marginTop: spacing.md, marginBottom: spacing.lg },
  sectionLabel: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.md },
  beneRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  beneCol: { padding: 0, alignItems: "center", gap: spacing.xs, width: 64 },
  beneName: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontFamily: "Raleway_500Medium", textAlign: "center" },
  beneAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  beneAvatarSelected: { borderColor: "#22d3ee" },
  benePhoto: { width: "100%", height: "100%" },
  benePlus: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    justifyContent: "center",
    alignItems: "center",
  },

  amountCard: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    padding: spacing.xl,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  amountLabel: { color: "rgba(255,255,255,0.75)", fontSize: 12, fontFamily: "Raleway_500Medium", marginBottom: spacing.sm },
  amountRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs },
  currency: { color: "#fff", fontSize: 32, fontFamily: "Raleway_500Medium", opacity: 0.8 },
  amount: { color: "#fff", fontSize: 56, fontFamily: "Raleway_700Bold", letterSpacing: -1 },
  noteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  noteInput: {
    flex: 1,
    color: "#fff",
    fontSize: 13,
    fontFamily: "Raleway_500Medium",
    paddingVertical: spacing.xs,
  },

  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  keyCell: {
    width: "33.33%",
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  keyBtn: {
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  keyBtnBlank: { height: 64 },
  keyText: { color: "#fff", fontSize: 26, fontFamily: "Raleway_500Medium" },

  requestBtn: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: "#fff",
    borderRadius: 28,
    paddingVertical: spacing.lg,
  },
  requestBtnText: { color: "#0a0612", fontSize: 15, fontFamily: "Raleway_700Bold" },

  helperRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingHorizontal: spacing.xxxl,
    marginTop: spacing.md,
  },
  helperText: {
    flex: 1,
    color: "rgba(255,255,255,0.72)",
    fontSize: 11,
    fontFamily: "Raleway_400Regular",
    lineHeight: 15,
  },
});
