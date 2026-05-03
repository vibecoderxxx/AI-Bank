import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData, type Tikkie } from "@/context/BankContext";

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
  { label: "", value: "", type: "blank" },
  { label: "0", value: "0", type: "digit" },
  { label: "⌫", value: "del", type: "del" },
];

function formatAmount(raw: string) {
  const intPart = parseInt(raw || "0", 10).toLocaleString("en-EU");
  return intPart;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-EU", { day: "2-digit", month: "short" });
}

export default function TikkieScreen() {
  const insets = useSafeAreaInsets();
  const { tikkies, createTikkie, markTikkiePaid, deleteTikkie, addTransaction } = useBankData();
  const [amount, setAmount] = useState("0");
  const [note, setNote] = useState("");
  const [created, setCreated] = useState<Tikkie | null>(null);

  const topPadding = Platform.OS === "web" ? spacing.xl : insets.top + spacing.sm;
  const bottomPadding = Platform.OS === "web" ? spacing.xxl : insets.bottom + spacing.sm;

  const numAmount = useMemo(() => parseInt(amount || "0", 10), [amount]);
  const canCreate = numAmount > 0 && numAmount <= 5000;

  const handleKey = (k: { value: string; type: string }) => {
    if (k.type === "blank") return;
    Haptics.selectionAsync();
    if (k.type === "del") {
      setAmount((p) => (p.length <= 1 ? "0" : p.slice(0, -1)));
      return;
    }
    setAmount((p) => {
      if (p === "0") return k.value;
      if (p.length >= 5) return p;
      return p + k.value;
    });
  };

  const handleCreate = () => {
    if (!canCreate) return;
    const t = createTikkie({ amount: numAmount, note });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCreated(t);
    setAmount("0");
    setNote("");
  };

  const handleShare = async (t: Tikkie) => {
    try {
      await Share.share({
        message: `${t.note} — pay €${t.amount.toFixed(2)} via Tikkie: ${t.link}`,
        url: t.link,
        title: "Tikkie payment request",
      });
    } catch {}
  };

  const handleCopy = async (link: string) => {
    await Clipboard.setStringAsync(link);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const simulatePaid = (t: Tikkie) => {
    markTikkiePaid(t.id, "Test payer");
    addTransaction({
      type: "credit",
      title: "Tikkie payment",
      description: t.note,
      amount: t.amount,
      category: "Income",
      icon: "arrow-down-left",
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDelete = (t: Tikkie) => {
    Alert.alert("Delete Tikkie?", `Cancel the request for €${t.amount.toFixed(2)}?`, [
      { text: "Keep", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteTikkie(t.id) },
    ]);
  };

  return (
    <View style={[styles.root, { paddingTop: topPadding }]}>
      <LinearGradient
        colors={["#4a0a6a", "#1a0428", "#0a0612"]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFillObject, { pointerEvents: "none" }]}
      />

      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()} hitSlop={8}>
          <Feather name="chevron-left" size={22} color="rgba(255,255,255,0.85)" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tikkie</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomPadding + spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>Request amount</Text>
          <View style={styles.amountRow}>
            <Text style={styles.amountText}>€{formatAmount(amount)}</Text>
            <View style={styles.cursor} />
          </View>
          <TextInput
            style={styles.noteInput}
            value={note}
            onChangeText={setNote}
            placeholder="What's it for? (e.g. Dinner Friday)"
            placeholderTextColor="rgba(255,255,255,0.45)"
            maxLength={60}
          />
        </View>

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

        <View style={{ paddingHorizontal: spacing.lg }}>
          <TouchableOpacity
            style={[styles.createBtn, !canCreate && styles.createBtnDisabled]}
            onPress={handleCreate}
            disabled={!canCreate}
            activeOpacity={0.85}
          >
            <Feather name="link" size={16} color="#0a0612" />
            <Text style={styles.createBtnText}>Create payment link</Text>
          </TouchableOpacity>
          <Text style={styles.helperText}>
            Anyone with the link or QR can pay you. Expires in 14 days.
          </Text>
        </View>

        <View style={styles.listSection}>
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>Your Tikkies</Text>
            <Text style={styles.listCount}>{tikkies.length}</Text>
          </View>

          {tikkies.length === 0 ? (
            <View style={styles.emptyCard}>
              <Feather name="link" size={20} color="rgba(255,255,255,0.4)" />
              <Text style={styles.emptyText}>No payment requests yet.</Text>
            </View>
          ) : (
            <FlatList
              data={tikkies}
              scrollEnabled={false}
              keyExtractor={(t) => t.id}
              renderItem={({ item }) => (
                <View style={styles.tikkieCard}>
                  <View style={styles.tikkieRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.tikkieAmount}>€{item.amount.toFixed(2)}</Text>
                      <Text style={styles.tikkieNote} numberOfLines={1}>{item.note}</Text>
                      <Text style={styles.tikkieMeta}>
                        Created {formatDate(item.createdAt)} · Expires {formatDate(item.expiresAt)}
                      </Text>
                    </View>
                    <View style={[styles.statusPill, item.status === "paid" && styles.statusPillPaid]}>
                      <Text style={[styles.statusText, item.status === "paid" && styles.statusTextPaid]}>
                        {item.status === "paid" ? "Paid" : "Open"}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.tikkieActions}>
                    <TouchableOpacity style={styles.tikkieActionBtn} onPress={() => setCreated(item)}>
                      <Feather name="maximize-2" size={13} color="rgba(255,255,255,0.85)" />
                      <Text style={styles.tikkieActionText}>QR</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tikkieActionBtn} onPress={() => handleCopy(item.link)}>
                      <Feather name="copy" size={13} color="rgba(255,255,255,0.85)" />
                      <Text style={styles.tikkieActionText}>Copy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tikkieActionBtn} onPress={() => handleShare(item)}>
                      <Feather name="share-2" size={13} color="rgba(255,255,255,0.85)" />
                      <Text style={styles.tikkieActionText}>Share</Text>
                    </TouchableOpacity>
                    {item.status === "open" && (
                      <TouchableOpacity style={styles.tikkieActionBtn} onPress={() => simulatePaid(item)}>
                        <Feather name="check" size={13} color="#4ade80" />
                        <Text style={[styles.tikkieActionText, { color: "#4ade80" }]}>Mark paid</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity style={styles.tikkieActionBtn} onPress={() => handleDelete(item)}>
                      <Feather name="trash-2" size={13} color="rgba(255,150,150,0.85)" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />
          )}
        </View>
      </ScrollView>

      <Modal visible={!!created} transparent animationType="fade" onRequestClose={() => setCreated(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setCreated(null)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            {created && (
              <>
                <Text style={styles.modalTitle}>Payment request ready</Text>
                <Text style={styles.modalAmount}>€{created.amount.toFixed(2)}</Text>
                <Text style={styles.modalNote}>{created.note}</Text>
                <View style={styles.qrWrap}>
                  <QRCode value={created.link} size={180} backgroundColor="#ffffff" color="#0a0612" />
                </View>
                <View style={styles.linkBox}>
                  <Text style={styles.linkText} numberOfLines={1}>{created.link}</Text>
                </View>
                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.modalBtn} onPress={() => handleCopy(created.link)}>
                    <Feather name="copy" size={16} color="#fff" />
                    <Text style={styles.modalBtnText}>Copy link</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalBtn, styles.modalBtnPrimary]} onPress={() => handleShare(created)}>
                    <Feather name="share-2" size={16} color="#0a0612" />
                    <Text style={[styles.modalBtnText, { color: "#0a0612" }]}>Share</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={() => setCreated(null)} style={styles.modalClose}>
                  <Text style={styles.modalCloseText}>Done</Text>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center", justifyContent: "center",
  },
  headerTitle: { color: "#fff", fontSize: 17, fontFamily: "Raleway_700Bold" },

  amountCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.xl,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  amountLabel: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontFamily: "Raleway_500Medium", marginBottom: spacing.sm },
  amountRow: { flexDirection: "row", alignItems: "center" },
  amountText: { color: "#fff", fontSize: 44, fontFamily: "Raleway_700Bold", letterSpacing: -1 },
  cursor: { width: 2, height: 36, backgroundColor: "#BD1FB8", marginLeft: spacing.sm, borderRadius: 1 },
  noteInput: {
    marginTop: spacing.lg,
    color: "#fff",
    fontSize: 14,
    fontFamily: "Raleway_500Medium",
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },

  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  keyCell: { width: "33.33%", paddingHorizontal: spacing.xs, paddingVertical: spacing.xs },
  keyBtn: { height: 56, borderRadius: 28, backgroundColor: "rgba(255,255,255,0.05)", justifyContent: "center", alignItems: "center" },
  keyBtnBlank: { height: 56 },
  keyText: { color: "#fff", fontSize: 24, fontFamily: "Raleway_500Medium" },

  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: "#fff",
    borderRadius: 28,
    paddingVertical: spacing.lg,
    marginTop: spacing.sm,
  },
  createBtnDisabled: { opacity: 0.4 },
  createBtnText: { color: "#0a0612", fontSize: 15, fontFamily: "Raleway_700Bold" },
  helperText: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 11,
    fontFamily: "Raleway_400Regular",
    marginTop: spacing.sm,
    textAlign: "center",
  },

  listSection: { paddingHorizontal: spacing.lg, marginTop: spacing.xl },
  listHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  listTitle: { color: "#fff", fontSize: 16, fontFamily: "Raleway_700Bold" },
  listCount: { color: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "Raleway_500Medium" },

  emptyCard: {
    alignItems: "center", justifyContent: "center",
    padding: spacing.xl,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.06)",
    gap: spacing.sm,
  },
  emptyText: { color: "rgba(255,255,255,0.5)", fontSize: 13, fontFamily: "Raleway_500Medium" },

  tikkieCard: {
    padding: spacing.lg,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.08)",
    marginBottom: spacing.sm,
  },
  tikkieRow: { flexDirection: "row", alignItems: "flex-start" },
  tikkieAmount: { color: "#fff", fontSize: 18, fontFamily: "Raleway_700Bold" },
  tikkieNote: { color: "rgba(255,255,255,0.85)", fontSize: 13, fontFamily: "Raleway_500Medium", marginTop: 2 },
  tikkieMeta: { color: "rgba(255,255,255,0.5)", fontSize: 11, fontFamily: "Raleway_400Regular", marginTop: 4 },
  statusPill: {
    paddingHorizontal: spacing.sm, paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(189,31,184,0.18)",
    borderWidth: 1, borderColor: "rgba(189,31,184,0.4)",
  },
  statusPillPaid: { backgroundColor: "rgba(74,222,128,0.18)", borderColor: "rgba(74,222,128,0.4)" },
  statusText: { color: "#f0a8ed", fontSize: 11, fontFamily: "Raleway_600SemiBold" },
  statusTextPaid: { color: "#4ade80" },
  tikkieActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
  tikkieActionBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  tikkieActionText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: "Raleway_500Medium" },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  modalSheet: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    padding: spacing.xl,
    backgroundColor: "#15101f",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
  },
  modalTitle: { color: "rgba(255,255,255,0.7)", fontSize: 13, fontFamily: "Raleway_500Medium" },
  modalAmount: { color: "#fff", fontSize: 36, fontFamily: "Raleway_700Bold", marginTop: 4 },
  modalNote: { color: "rgba(255,255,255,0.85)", fontSize: 14, fontFamily: "Raleway_500Medium", marginBottom: spacing.lg },
  qrWrap: { padding: spacing.md, backgroundColor: "#fff", borderRadius: 16, marginBottom: spacing.lg },
  linkBox: {
    width: "100%",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  linkText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: "Raleway_500Medium", textAlign: "center" },
  modalActions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg, width: "100%" },
  modalBtn: {
    flex: 1,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  modalBtnPrimary: { backgroundColor: "#fff" },
  modalBtnText: { color: "#fff", fontSize: 13, fontFamily: "Raleway_600SemiBold" },
  modalClose: { marginTop: spacing.md, paddingVertical: spacing.sm },
  modalCloseText: { color: "rgba(255,255,255,0.6)", fontSize: 13, fontFamily: "Raleway_500Medium" },
});
