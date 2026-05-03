import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetMeQueryKey,
  getListTransactionsQueryKey,
  useCreateTransfer,
} from "@workspace/api-client-react";
import { haptics } from "@/lib/haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import FaceIdModal from "@/components/FaceIdModal";
import { useBankData } from "@/context/BankContext";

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

function normalizeIban(s: string): string {
  return s.replace(/\s+/g, "").toUpperCase();
}

function formatIban(s: string): string {
  const clean = normalizeIban(s);
  return clean.replace(/(.{4})/g, "$1 ").trim();
}

export default function TransferScreen() {
  const insets = useSafeAreaInsets();
  const { data, refreshData } = useBankData();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ amount?: string; iban?: string; name?: string; bankName?: string }>();
  const createTransfer = useCreateTransfer();

  const [amount, setAmount] = useState(() => {
    const n = params.amount ? parseFloat(String(params.amount)) : 0;
    return n > 0 ? String(Math.round(n)) : "0";
  });
  const [recipientIban, setRecipientIban] = useState(() =>
    params.iban ? formatIban(String(params.iban)) : "",
  );
  const [recipientName, setRecipientName] = useState(() =>
    params.name ? String(params.name) : "",
  );
  const [description, setDescription] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [faceVisible, setFaceVisible] = useState(false);
  const wasScanned = !!params.iban;

  const recentRecipients = useMemo(() => {
    const seen = new Map<string, { iban: string; name: string }>();
    for (const tx of data.transactions) {
      if (tx.type !== "debit") continue;
      const iban = normalizeIban(tx.counterpartyIban || "");
      if (!iban || seen.has(iban)) continue;
      seen.set(iban, { iban, name: tx.counterpartyName || "Recipient" });
      if (seen.size >= 8) break;
    }
    return Array.from(seen.values());
  }, [data.transactions]);

  const handleSelectRecent = (r: { iban: string; name: string }) => {
    haptics.tap();
    setRecipientIban(formatIban(r.iban));
    setRecipientName(r.name);
  };

  useEffect(() => {
    if (params.iban) {
      setRecipientIban(formatIban(String(params.iban)));
      if (params.name) setRecipientName(String(params.name));
    }
  }, [params.iban, params.name]);

  const topPadding = Platform.OS === "web" ? spacing.xl : insets.top + spacing.sm;
  const bottomPadding = Platform.OS === "web" ? spacing.xxl : insets.bottom + spacing.sm;

  const handleKey = (key: { value: string; type: string }) => {
    if (key.type === "blank") return;
    haptics.keypad();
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
    if (!raw) return "0";
    return parseInt(raw, 10).toLocaleString("en-EU");
  };

  const handleSend = () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }
    const iban = normalizeIban(recipientIban);
    if (!iban || iban.length < 8) {
      Alert.alert("No Recipient", "Please enter the recipient's IBAN.");
      return;
    }
    if (numAmount > data.balance) {
      haptics.error();
      Alert.alert("Insufficient Balance", "You don't have enough balance for this transfer.");
      return;
    }
    haptics.buttonPress();
    setFaceVisible(true);
  };

  const completeTransfer = async () => {
    setFaceVisible(false);
    const numAmount = parseFloat(amount);
    if (!numAmount) return;
    const iban = normalizeIban(recipientIban);
    if (!iban) return;

    setIsProcessing(true);
    try {
      await createTransfer.mutateAsync({
        data: {
          toIban: iban,
          amount: numAmount,
          description: description.trim(),
        },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() }),
      ]);
      await refreshData();
      haptics.moneySent();
      Alert.alert(
        "Sent successfully",
        `€${numAmount.toFixed(2)} sent to ${recipientName || "recipient"}.`,
        [{ text: "Done", onPress: () => router.back() }],
      );
    } catch (e) {
      haptics.error();
      const msg = e instanceof Error ? e.message : "Could not complete the transfer.";
      Alert.alert("Transfer failed", msg.replace(/^HTTP \d+[^:]*:\s*/, ""));
    } finally {
      setIsProcessing(false);
    }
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
          <TouchableOpacity style={styles.iconCircle} onPress={() => router.push("/notifications")}>
            <Feather name="bell" size={15} color="rgba(255,255,255,0.85)" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Recipient section */}
      {wasScanned && recipientIban ? (
        <View style={styles.scannedCard}>
          <View style={styles.scannedIconWrap}>
            <Feather name="camera" size={14} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.scannedName}>{recipientName || "Scanned recipient"}</Text>
            <Text style={styles.scannedIban} numberOfLines={1}>
              {recipientIban}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.recipientSection}>
          {recentRecipients.length > 0 && (
            <View style={styles.recentsWrap}>
              <Text style={styles.fieldLabel}>Recent</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.recentsRow}
              >
                {recentRecipients.map((r) => {
                  const last4 = r.iban.slice(-4);
                  const initial = (r.name || "?").trim().charAt(0).toUpperCase();
                  const active = normalizeIban(recipientIban) === r.iban;
                  return (
                    <TouchableOpacity
                      key={r.iban}
                      style={[styles.recentChip, active && styles.recentChipActive]}
                      onPress={() => handleSelectRecent(r)}
                      activeOpacity={0.75}
                    >
                      <View style={styles.recentAvatar}>
                        <Text style={styles.recentAvatarText}>{initial}</Text>
                      </View>
                      <Text style={styles.recentName} numberOfLines={1}>
                        {r.name}
                      </Text>
                      <Text style={styles.recentIban}>•••• {last4}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
          <Text style={styles.fieldLabel}>Recipient IBAN</Text>
          <TextInput
            value={recipientIban}
            onChangeText={(s) => setRecipientIban(formatIban(s))}
            placeholder="NL00 LUMN 0000 0000 00"
            placeholderTextColor="rgba(255,255,255,0.35)"
            autoCapitalize="characters"
            autoCorrect={false}
            style={styles.input}
          />
          <Text style={[styles.fieldLabel, { marginTop: spacing.sm }]}>Description (optional)</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. Dinner last night"
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={styles.input}
            maxLength={80}
          />
        </View>
      )}

      {/* Amount card */}
      <View style={styles.amountCard}>
        <Text style={styles.amountLabel}>Enter the amount</Text>
        <View style={styles.amountRow}>
          <Text style={styles.amountText}>€{formatDisplay(amount)}</Text>
          <View style={styles.cursor} />
        </View>
        <Text style={styles.balanceHint}>
          Available: €{data.balance.toLocaleString("en-EU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Text>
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
        recipientName={recipientName || normalizeIban(recipientIban).slice(0, 8)}
        onSuccess={completeTransfer}
        onCancel={() => setFaceVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.06)",
    justifyContent: "center", alignItems: "center",
  },
  headerTitle: { color: "#fff", fontSize: 19, fontFamily: "Raleway_700Bold", flex: 1 },
  headerRight: { flexDirection: "row", gap: spacing.sm },
  iconCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.06)",
    justifyContent: "center", alignItems: "center",
  },

  recipientSection: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  fieldLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm,
    color: "#fff",
    fontSize: 14,
    fontFamily: "Raleway_500Medium",
  },

  amountCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    marginBottom: spacing.lg,
  },
  amountLabel: { color: "rgba(255,255,255,0.72)", fontSize: 13, fontFamily: "Raleway_500Medium", marginBottom: spacing.sm },
  amountRow: { flexDirection: "row", alignItems: "center" },
  amountText: { color: "#fff", fontSize: 40, fontFamily: "Raleway_700Bold", letterSpacing: -1 },
  cursor: { width: 2, height: 34, backgroundColor: "#fff", marginLeft: spacing.xs, opacity: 0.6 },
  balanceHint: { color: "rgba(255,255,255,0.55)", fontSize: 12, fontFamily: "Raleway_500Medium", marginTop: spacing.sm },

  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: spacing.md,
    flex: 1,
  },
  keyCell: { width: "33.33%", paddingHorizontal: spacing.xs, paddingVertical: spacing.xs },
  keyBtn: {
    height: 60, borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.05)",
    justifyContent: "center", alignItems: "center",
  },
  keyBtnBlank: { height: 60 },
  keyText: { color: "#fff", fontSize: 24, fontFamily: "Raleway_500Medium" },

  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  sendBtn: {
    backgroundColor: "#fff",
    borderRadius: 32,
    paddingVertical: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnText: { color: "#0a0612", fontSize: 15, fontFamily: "Raleway_600SemiBold" },

  recentsWrap: {
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  recentsRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingRight: spacing.sm,
  },
  recentChip: {
    width: 96,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    gap: 6,
  },
  recentChipActive: {
    borderColor: "rgba(189,31,184,0.6)",
    backgroundColor: "rgba(189,31,184,0.12)",
  },
  recentAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(189,31,184,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  recentAvatarText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Raleway_700Bold",
  },
  recentName: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Raleway_600SemiBold",
    maxWidth: 84,
    textAlign: "center",
  },
  recentIban: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 10,
    fontFamily: "Raleway_500Medium",
  },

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
