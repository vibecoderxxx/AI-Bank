import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData } from "@/context/BankContext";

interface Beneficiary {
  id: string;
  name: string;
  initials: string;
  color: string;
}

const RECENT_BENEFICIARIES: Beneficiary[] = [
  { id: "1", name: "Marco Ricci",   initials: "MR", color: "#84cc16" },
  { id: "2", name: "Emma Larsson",  initials: "EL", color: "#f5d4c1" },
  { id: "3", name: "Sofia Andersen",initials: "SA", color: "#22c55e" },
  { id: "4", name: "James Müller",  initials: "JM", color: "#ef4444" },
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
  { label: ".", value: ".", type: "digit" },
  { label: "0", value: "0", type: "digit" },
  { label: "⌫", value: "del", type: "del" },
];

export default function TransferScreen() {
  const insets = useSafeAreaInsets();
  const { data, addTransaction } = useBankData();
  const [amount, setAmount] = useState("0");
  const [selectedId, setSelectedId] = useState<string | null>("1");
  const [isProcessing, setIsProcessing] = useState(false);

  const topPadding = Platform.OS === "web" ? 20 : insets.top + 8;
  const bottomPadding = Platform.OS === "web" ? 24 : insets.bottom + 8;

  const handleKey = (key: { value: string; type: string }) => {
    Haptics.selectionAsync();
    if (key.type === "del") {
      setAmount((prev) => {
        if (prev.length <= 1) return "0";
        return prev.slice(0, -1);
      });
      return;
    }
    setAmount((prev) => {
      // Don't allow more than one decimal point
      if (key.value === "." && prev.includes(".")) return prev;
      // Limit decimals to 2 places
      const decIdx = prev.indexOf(".");
      if (decIdx >= 0 && prev.length - decIdx > 2 && key.value !== ".") return prev;
      // Replace leading zero if user types a digit
      if (prev === "0" && key.value !== ".") return key.value;
      // Cap length
      if (prev.length >= 9) return prev;
      return prev + key.value;
    });
  };

  const formatDisplay = (raw: string) => {
    if (!raw) return "0";
    const [intPart, decPart] = raw.split(".");
    const grouped = parseInt(intPart || "0", 10).toLocaleString("en-EU");
    if (decPart === undefined) return grouped;
    return `${grouped}.${decPart}`;
  };

  const handleSend = () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }
    const beneficiary = RECENT_BENEFICIARIES.find((b) => b.id === selectedId);
    if (!beneficiary) {
      Alert.alert("No Recipient", "Please choose a beneficiary first.");
      return;
    }
    if (numAmount > data.balance) {
      Alert.alert("Insufficient Balance", "You don't have enough balance for this transfer.");
      return;
    }

    setIsProcessing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    setTimeout(() => {
      addTransaction({
        type: "debit",
        title: beneficiary.name,
        description: "Sent via Send Money",
        amount: -numAmount,
        category: "Transfer",
        icon: "send",
      });
      setIsProcessing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Sent successfully", `€${numAmount.toFixed(2)} sent to ${beneficiary.name}.`, [
        { text: "Done", onPress: () => router.back() },
      ]);
    }, 900);
  };

  return (
    <View style={[styles.root, { paddingTop: topPadding }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Feather name="arrow-left" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Send Money</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconCircle} onPress={() => router.push("/chat")}>
            <Feather name="maximize" size={15} color="rgba(255,255,255,0.85)" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconCircle} onPress={() => router.push("/notifications")}>
            <Feather name="bell" size={15} color="rgba(255,255,255,0.85)" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent beneficiaries */}
      <View style={styles.beneficiariesSection}>
        <Text style={styles.sectionLabel}>Recent Beneficiaries</Text>
        <View style={styles.beneficiariesRow}>
          {RECENT_BENEFICIARIES.map((b) => {
            const isSelected = selectedId === b.id;
            return (
              <TouchableOpacity
                key={b.id}
                onPress={() => { setSelectedId(b.id); Haptics.selectionAsync(); }}
                style={styles.beneficiaryCol}
                activeOpacity={0.8}
              >
                <View style={[
                  styles.beneficiaryAvatar,
                  { backgroundColor: b.color },
                  isSelected && styles.beneficiaryAvatarSelected,
                ]}>
                  <Text style={styles.beneficiaryInitial}>{b.initials[0]}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={styles.beneficiaryCol} activeOpacity={0.8} onPress={() => Haptics.selectionAsync()}>
            <View style={styles.beneficiaryPlus}>
              <Feather name="plus" size={20} color="rgba(255,255,255,0.8)" />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Amount card */}
      <View style={styles.amountCard}>
        <Text style={styles.amountLabel}>Enter the amount</Text>
        <View style={styles.amountRow}>
          <Text style={styles.amountText}>€{formatDisplay(amount)}</Text>
          <View style={styles.cursor} />
        </View>
      </View>

      {/* Keypad */}
      <View style={styles.keypad}>
        {KEYPAD.map((key, idx) => (
          <TouchableOpacity
            key={`${key.label}-${idx}`}
            style={styles.keyBtn}
            onPress={() => handleKey(key)}
            activeOpacity={0.6}
          >
            {key.type === "del" ? (
              <Feather name="delete" size={22} color="rgba(255,255,255,0.8)" />
            ) : (
              <Text style={styles.keyText}>{key.label}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Send button */}
      <View style={[styles.footer, { paddingBottom: bottomPadding }]}>
        <TouchableOpacity
          onPress={handleSend}
          disabled={isProcessing}
          style={[styles.sendBtn, isProcessing && { opacity: 0.6 }]}
          activeOpacity={0.85}
        >
          <Text style={styles.sendBtnText}>{isProcessing ? "Sending..." : "Send Money"}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.06)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { color: "#fff", fontSize: 19, fontFamily: "Raleway_700Bold", flex: 1 },
  headerRight: { flexDirection: "row", gap: 8 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    justifyContent: "center",
    alignItems: "center",
  },

  /* Beneficiaries */
  beneficiariesSection: { paddingHorizontal: 20, marginTop: 12, marginBottom: 24 },
  sectionLabel: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold", marginBottom: 14 },
  beneficiariesRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  beneficiaryCol: { padding: 2 },
  beneficiaryAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  beneficiaryAvatarSelected: {
    borderColor: "#a855f7",
  },
  beneficiaryInitial: { color: "#fff", fontSize: 22, fontFamily: "Raleway_700Bold" },
  beneficiaryPlus: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },

  /* Amount card */
  amountCard: {
    marginHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    paddingHorizontal: 22,
    paddingVertical: 26,
    marginBottom: 20,
  },
  amountLabel: { color: "rgba(255,255,255,0.55)", fontSize: 13, fontFamily: "Raleway_500Medium", marginBottom: 12 },
  amountRow: { flexDirection: "row", alignItems: "center" },
  amountText: { color: "#fff", fontSize: 44, fontFamily: "Raleway_700Bold", letterSpacing: -1 },
  cursor: {
    width: 2,
    height: 38,
    backgroundColor: "#fff",
    marginLeft: 4,
    opacity: 0.6,
  },

  /* Keypad */
  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    flex: 1,
  },
  keyBtn: {
    width: "33.33%",
    aspectRatio: 1.7,
    justifyContent: "center",
    alignItems: "center",
  },
  keyText: { color: "#fff", fontSize: 28, fontFamily: "Raleway_500Medium" },

  /* Footer */
  footer: { paddingHorizontal: 16, paddingTop: 6 },
  sendBtn: {
    backgroundColor: "#fff",
    borderRadius: 32,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnText: { color: "#0a0612", fontSize: 15, fontFamily: "Raleway_600SemiBold" },
});
