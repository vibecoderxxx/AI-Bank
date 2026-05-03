import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  type ImageSourcePropType,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import FaceIdModal from "@/components/FaceIdModal";
import { useBankData } from "@/context/BankContext";

interface Beneficiary {
  id: string;
  name: string;
  photo: ImageSourcePropType;
}

const RECENT_BENEFICIARIES: Beneficiary[] = [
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

export default function TransferScreen() {
  const insets = useSafeAreaInsets();
  const { data, addTransaction } = useBankData();
  const params = useLocalSearchParams<{ amount?: string; iban?: string; name?: string; bankName?: string }>();
  const [amount, setAmount] = useState(() => {
    const n = params.amount ? parseFloat(String(params.amount)) : 0;
    return n > 0 ? String(Math.round(n)) : "0";
  });
  const [selectedId, setSelectedId] = useState<string | null>("1");
  const [isProcessing, setIsProcessing] = useState(false);
  const [faceVisible, setFaceVisible] = useState(false);
  const [scannedRecipient, setScannedRecipient] = useState<{ name?: string; iban?: string; bankName?: string } | null>(
    params.iban ? { name: String(params.name || ""), iban: String(params.iban), bankName: String(params.bankName || "") } : null,
  );

  useEffect(() => {
    if (scannedRecipient?.iban) setSelectedId(null);
  }, [scannedRecipient?.iban]);

  const topPadding = Platform.OS === "web" ? spacing.xl : insets.top + spacing.sm;
  const bottomPadding = Platform.OS === "web" ? spacing.xxl : insets.bottom + spacing.sm;

  const handleKey = (key: { value: string; type: string }) => {
    if (key.type === "blank") return;
    Haptics.selectionAsync();
    if (key.type === "del") {
      setAmount((prev) => {
        if (prev.length <= 1) return "0";
        return prev.slice(0, -1);
      });
      return;
    }
    setAmount((prev) => {
      if (prev === "0") return key.value;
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
    if (!beneficiary && !scannedRecipient?.iban) {
      Alert.alert("No Recipient", "Please choose a beneficiary first.");
      return;
    }
    if (numAmount > data.balance) {
      Alert.alert("Insufficient Balance", "You don't have enough balance for this transfer.");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setFaceVisible(true);
  };

  const completeTransfer = () => {
    setFaceVisible(false);
    const numAmount = parseFloat(amount);
    if (!numAmount) return;
    const beneficiary = RECENT_BENEFICIARIES.find((b) => b.id === selectedId);
    const recipientName = scannedRecipient?.name || beneficiary?.name;
    if (!recipientName) return;

    setIsProcessing(true);
    setTimeout(() => {
      addTransaction({
        type: "debit",
        title: recipientName,
        description: scannedRecipient?.iban
          ? `IBAN ${scannedRecipient.iban.slice(0, 4)}…${scannedRecipient.iban.slice(-4)}`
          : "Sent via Send Money",
        amount: -numAmount,
        category: "Transfer",
        icon: "send",
      });
      setIsProcessing(false);
      Alert.alert("Sent successfully", `€${numAmount.toFixed(2)} sent to ${recipientName}.`, [
        { text: "Done", onPress: () => router.back() },
      ]);
    }, 250);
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

      {/* Scanned IBAN recipient */}
      {scannedRecipient?.iban && (
        <View style={styles.scannedCard}>
          <View style={styles.scannedIconWrap}>
            <Feather name="camera" size={14} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.scannedName}>{scannedRecipient.name || "Scanned recipient"}</Text>
            <Text style={styles.scannedIban} numberOfLines={1}>
              {scannedRecipient.iban}
              {scannedRecipient.bankName ? ` · ${scannedRecipient.bankName}` : ""}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setScannedRecipient(null)} hitSlop={8}>
            <Feather name="x" size={16} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </View>
      )}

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
                  isSelected && styles.beneficiaryAvatarSelected,
                ]}>
                  <Image source={b.photo} style={styles.beneficiaryPhoto} />
                </View>
                <Text style={styles.beneficiaryName} numberOfLines={1}>{b.name.split(" ")[0]}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={styles.beneficiaryCol}
            activeOpacity={0.8}
            onPress={() => { Haptics.selectionAsync(); router.push("/add-beneficiary"); }}
          >
            <View style={styles.beneficiaryPlus}>
              <Feather name="plus" size={20} color="rgba(255,255,255,0.8)" />
            </View>
            <Text style={styles.beneficiaryName} numberOfLines={1}>Add</Text>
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

      <FaceIdModal
        visible={faceVisible}
        amount={parseFloat(amount) || 0}
        recipientName={RECENT_BENEFICIARIES.find((b) => b.id === selectedId)?.name ?? ""}
        onSuccess={completeTransfer}
        onCancel={() => setFaceVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.md,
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
  headerRight: { flexDirection: "row", gap: spacing.sm },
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
  beneficiariesSection: { paddingHorizontal: spacing.xl, marginTop: spacing.md, marginBottom: spacing.xxl },
  sectionLabel: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.md },
  beneficiariesRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  beneficiaryCol: { padding: 0, alignItems: "center", gap: spacing.xs, width: 72 },
  beneficiaryName: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontFamily: "Raleway_500Medium", textAlign: "center" },
  beneficiaryAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  beneficiaryAvatarSelected: {
    borderColor: "#6B099C",
  },
  beneficiaryPhoto: { width: "100%", height: "100%" },
  beneficiaryPlus: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    justifyContent: "center",
    alignItems: "center",
  },

  /* Amount card */
  amountCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    marginBottom: spacing.xl,
  },
  amountLabel: { color: "rgba(255,255,255,0.72)", fontSize: 13, fontFamily: "Raleway_500Medium", marginBottom: spacing.md },
  amountRow: { flexDirection: "row", alignItems: "center" },
  amountText: { color: "#fff", fontSize: 44, fontFamily: "Raleway_700Bold", letterSpacing: -1 },
  cursor: {
    width: 2,
    height: 38,
    backgroundColor: "#fff",
    marginLeft: spacing.xs,
    opacity: 0.6,
  },

  /* Keypad */
  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: spacing.md,
    flex: 1,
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

  /* Footer */
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  sendBtn: {
    backgroundColor: "#fff",
    borderRadius: 32,
    paddingVertical: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnText: { color: "#0a0612", fontSize: 15, fontFamily: "Raleway_600SemiBold" },

  scannedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "rgba(189,31,184,0.12)",
    borderWidth: 1,
    borderColor: "rgba(189,31,184,0.35)",
  },
  scannedIconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "rgba(189,31,184,0.45)",
    alignItems: "center", justifyContent: "center",
  },
  scannedName: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  scannedIban: { color: "rgba(255,255,255,0.7)", fontSize: 11, fontFamily: "Raleway_500Medium", marginTop: 2 },
});
