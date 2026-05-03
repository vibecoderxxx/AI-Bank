import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BANKS = ["Revolut", "N26", "Wise", "Monzo", "BNP Paribas", "Santander", "ING", "HSBC"];
const COLORS = ["#6B099C", "#BD1FB8", "#22d3ee", "#f59e0b", "#10b981", "#f87171"];

export default function AddBeneficiaryScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [iban, setIban] = useState("");
  const [bank, setBank] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [colorIdx, setColorIdx] = useState(0);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const ibanValid = iban.replace(/\s/g, "").length >= 15;
  const canSave = name.trim().length >= 2 && ibanValid && !!bank;

  const handleSave = () => {
    if (!canSave) {
      Alert.alert("Missing info", "Please enter a name, valid IBAN, and pick a bank.");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Beneficiary added", `${name.trim()} has been saved.`, [
      { text: "Done", onPress: () => router.back() },
    ]);
  };

  const formatIban = (raw: string) =>
    raw
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .replace(/(.{4})/g, "$1 ")
      .trim();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#4a0a6a", "#1a0428", "#0a0612"]}
        locations={[0, 0.45, 1]}
        style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: (Platform.OS === "web" ? spacing.lg : insets.top + spacing.sm),
            // 120px reserves room for the absolute-positioned footer + bottom safe-area;
            // it is a layout offset, not a spacing-scale value.
            paddingBottom: insets.bottom + 120,
          }}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
              <Feather name="arrow-left" size={20} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Add Beneficiary</Text>
            <View style={{ width: 38 }} />
          </View>

          {/* Avatar preview */}
          <View style={styles.avatarSection}>
            <View style={[styles.avatarPreview, { backgroundColor: COLORS[colorIdx] }]}>
              <Text style={styles.avatarInitials}>{initials || "?"}</Text>
            </View>
            <View style={styles.colorRow}>
              {COLORS.map((c, i) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => { setColorIdx(i); Haptics.selectionAsync(); }}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    i === colorIdx && styles.colorDotActive,
                  ]}
                />
              ))}
            </View>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.label}>Full name</Text>
            <View style={styles.inputWrap}>
              <Feather name="user" size={16} color="rgba(255,255,255,0.72)" />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Anna Rossi"
                placeholderTextColor="rgba(255,255,255,0.55)"
                style={styles.input}
                autoCapitalize="words"
              />
            </View>

            <Text style={styles.label}>IBAN</Text>
            <View style={styles.inputWrap}>
              <Feather name="credit-card" size={16} color="rgba(255,255,255,0.72)" />
              <TextInput
                value={iban}
                onChangeText={(t) => setIban(formatIban(t))}
                placeholder="IT60 X054 2811 1010 0000…"
                placeholderTextColor="rgba(255,255,255,0.55)"
                style={styles.input}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              {ibanValid && <Feather name="check-circle" size={16} color="#10b981" />}
            </View>

            <Text style={styles.label}>Bank</Text>
            <View style={styles.bankGrid}>
              {BANKS.map((b) => {
                const active = bank === b;
                return (
                  <TouchableOpacity
                    key={b}
                    onPress={() => { setBank(b); Haptics.selectionAsync(); }}
                    style={[styles.bankChip, active && styles.bankChipActive]}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.bankChipText, active && styles.bankChipTextActive]}>{b}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Reference (optional)</Text>
            <View style={styles.inputWrap}>
              <Feather name="hash" size={16} color="rgba(255,255,255,0.72)" />
              <TextInput
                value={reference}
                onChangeText={setReference}
                placeholder="e.g. Rent, Salary"
                placeholderTextColor="rgba(255,255,255,0.55)"
                style={styles.input}
              />
            </View>

            <View style={styles.infoRow}>
              <Feather name="shield" size={14} color="rgba(255,255,255,0.72)" />
              <Text style={styles.infoText}>
                Beneficiary details are end-to-end encrypted. You can edit or remove them anytime.
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Save button */}
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
          <TouchableOpacity
            style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Text style={styles.saveBtnText}>Save Beneficiary</Text>
            <Feather name="arrow-right" size={18} color="#0a0612" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { color: "#fff", fontSize: 16, fontFamily: "Raleway_600SemiBold" },

  avatarSection: { alignItems: "center", marginTop: spacing.lg, marginBottom: spacing.xxl },
  avatarPreview: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.15)",
  },
  avatarInitials: { color: "#fff", fontSize: 30, fontFamily: "Raleway_700Bold" },
  colorRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  colorDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorDotActive: { borderColor: "#fff" },

  form: { paddingHorizontal: spacing.xl },
  label: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm,
  },
  input: {
    flex: 1,
    color: "#fff",
    fontSize: 14,
    fontFamily: "Raleway_500Medium",
  },

  bankGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  bankChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  bankChipActive: {
    backgroundColor: "#6B099C",
    borderColor: "#6B099C",
  },
  bankChipText: { color: "rgba(255,255,255,0.7)", fontSize: 13, fontFamily: "Raleway_500Medium" },
  bankChipTextActive: { color: "#fff", fontFamily: "Raleway_600SemiBold" },

  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xs,
  },
  infoText: {
    flex: 1,
    color: "rgba(255,255,255,0.72)",
    fontSize: 11,
    fontFamily: "Raleway_400Regular",
    lineHeight: 15,
  },

  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    backgroundColor: "rgba(10,6,18,0.92)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: "#fff",
    borderRadius: 28,
    paddingVertical: spacing.lg,
  },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { color: "#0a0612", fontSize: 15, fontFamily: "Raleway_700Bold" },
});
