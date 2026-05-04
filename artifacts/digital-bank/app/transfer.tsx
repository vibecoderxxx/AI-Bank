import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetMeQueryKey,
  getListTransactionsQueryKey,
  useCreateTransfer,
} from "@workspace/api-client-react";
import { haptics } from "@/lib/haptics";
import { LinearGradient } from "expo-linear-gradient";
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

function initialOf(name: string): string {
  return (name || "?").trim().charAt(0).toUpperCase();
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
  const [showIbanInput, setShowIbanInput] = useState(false);
  const wasScanned = !!params.iban;

  const recentRecipients = useMemo(() => {
    const seen = new Map<string, { iban: string; name: string }>();
    for (const tx of data.transactions) {
      if (tx.type !== "debit") continue;
      const iban = normalizeIban(tx.counterpartyIban || "");
      if (!iban || seen.has(iban)) continue;
      seen.set(iban, { iban, name: tx.counterpartyName || "Recipient" });
      if (seen.size >= 4) break;
    }
    return Array.from(seen.values());
  }, [data.transactions]);

  const selectedIbanNorm = normalizeIban(recipientIban);

  const handleSelectRecent = (r: { iban: string; name: string }) => {
    haptics.tap();
    setRecipientIban(formatIban(r.iban));
    setRecipientName(r.name);
    setShowIbanInput(false);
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
    const n = parseInt(raw || "0", 10);
    return n.toLocaleString("en-EU");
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
        <Text style={styles.headerTitle}>Send money</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: bottomPadding + spacing.xl }}
      >
        {/* Recipient picker */}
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
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Send to</Text>
            <View style={styles.beneRow}>
              {recentRecipients.map((r) => {
                const isSelected = selectedIbanNorm === r.iban;
                return (
                  <TouchableOpacity
                    key={r.iban}
                    onPress={() => handleSelectRecent(r)}
                    style={styles.beneCol}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.beneAvatar, isSelected && styles.beneAvatarSelected]}>
                      <Text style={styles.beneInitial}>{initialOf(r.name)}</Text>
                    </View>
                    <Text style={styles.beneName} numberOfLines={1}>
                      {r.name.split(" ")[0]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={styles.beneCol}
                activeOpacity={0.8}
                onPress={() => {
                  haptics.tap();
                  setShowIbanInput((s) => !s);
                  if (!showIbanInput) {
                    setRecipientIban("");
                    setRecipientName("");
                  }
                }}
              >
                <View style={styles.benePlus}>
                  <Feather name={showIbanInput ? "x" : "plus"} size={20} color="rgba(255,255,255,0.85)" />
                </View>
                <Text style={styles.beneName} numberOfLines={1}>
                  {showIbanInput ? "Cancel" : "New"}
                </Text>
              </TouchableOpacity>
            </View>

            {(showIbanInput || (recentRecipients.length === 0 && !selectedIbanNorm)) && (
              <View style={styles.ibanWrap}>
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
                <TextInput
                  value={recipientName}
                  onChangeText={setRecipientName}
                  placeholder="Recipient name (optional)"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={[styles.input, { marginTop: spacing.xs }]}
                  maxLength={40}
                />
              </View>
            )}
          </View>
        )}

        {/* Amount card */}
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>You're sending</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currency}>€</Text>
            <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
              {formatDisplay(amount)}
            </Text>
          </View>

          <View style={styles.noteRow}>
            <Feather name="message-square" size={14} color="rgba(255,255,255,0.72)" />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Add a note (optional) — e.g. Dinner, Rent share"
              placeholderTextColor="rgba(255,255,255,0.72)"
              style={styles.noteInput}
              maxLength={80}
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

        {/* Send button */}
        <TouchableOpacity
          style={[styles.sendBtn, isProcessing && { opacity: 0.6 }]}
          onPress={handleSend}
          disabled={isProcessing}
          activeOpacity={0.85}
        >
          <Feather name="arrow-up-right" size={18} color="#0a0612" />
          <Text style={styles.sendBtnText}>{isProcessing ? "Sending..." : "Send money"}</Text>
        </TouchableOpacity>

        <View style={styles.helperRow}>
          <Feather name="info" size={12} color="rgba(255,255,255,0.72)" />
          <Text style={styles.helperText}>
            Available €{data.balance.toLocaleString("en-EU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · Confirm with Face ID before anything moves.
          </Text>
        </View>
      </ScrollView>

      <FaceIdModal
        visible={faceVisible}
        amount={parseFloat(amount) || 0}
        recipientName={recipientName || normalizeIban(recipientIban).slice(0, 8)}
        recipientIban={normalizeIban(recipientIban) ? formatIban(recipientIban) : undefined}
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
  sectionLabel: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Raleway_600SemiBold",
    marginBottom: spacing.md,
  },
  beneRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  beneCol: { padding: 0, alignItems: "center", gap: spacing.xs, width: 64 },
  beneName: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 11,
    fontFamily: "Raleway_500Medium",
    textAlign: "center",
  },
  beneAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: "rgba(189,31,184,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  beneAvatarSelected: { borderColor: "#22d3ee" },
  beneInitial: { color: "#fff", fontSize: 20, fontFamily: "Raleway_700Bold" },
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

  ibanWrap: { marginTop: spacing.lg, gap: spacing.xs },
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
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    padding: spacing.xl,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  amountLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
    marginBottom: spacing.sm,
  },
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

  sendBtn: {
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
  sendBtnText: { color: "#0a0612", fontSize: 15, fontFamily: "Raleway_700Bold" },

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

  scannedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
    marginBottom: spacing.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "rgba(189,31,184,0.12)",
    borderWidth: 1,
    borderColor: "rgba(189,31,184,0.35)",
  },
  scannedIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(189,31,184,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  scannedName: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  scannedIban: { color: "rgba(255,255,255,0.7)", fontSize: 11, fontFamily: "Raleway_500Medium", marginTop: 2 },
});
