import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData } from "@/context/BankContext";

const ACCOUNT = {
  bankName: "Lumen Bank",
  bankBranch: "Berlin · DE",
  iban: "DE89 3704 0044 0532 0130 00",
  bic: "LUMNDEFFXXX",
  accountNumber: "0532 0130 00",
  sortCode: "37040044",
  currency: "EUR",
  type: "Personal Current Account",
};

function Row({
  label,
  value,
  mono,
  onCopy,
  copied,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onCopy?: () => void;
  copied?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={[styles.rowValue, mono && styles.rowValueMono]} numberOfLines={1}>
          {value}
        </Text>
      </View>
      {onCopy ? (
        <TouchableOpacity onPress={onCopy} activeOpacity={0.7} style={styles.copyBtn} hitSlop={8}>
          <Feather name={copied ? "check" : "copy"} size={14} color={copied ? "#4ade80" : "#a78bfa"} />
          <Text style={[styles.copyText, copied && { color: "#4ade80" }]}>
            {copied ? "Copied" : "Copy"}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function AccountDetails() {
  const insets = useSafeAreaInsets();
  const { data } = useBankData();
  const [copied, setCopied] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 24 : insets.top + 8;
  const bottomPad = Platform.OS === "web" ? 24 : insets.bottom + 16;

  const handleCopy = async (key: string, value: string) => {
    await Clipboard.setStringAsync(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1600);
  };

  const handleShare = async () => {
    const text = [
      `${data.accountName}`,
      `${ACCOUNT.bankName}`,
      `IBAN: ${ACCOUNT.iban}`,
      `BIC: ${ACCOUNT.bic}`,
    ].join("\n");
    try {
      await Share.share({ message: text });
    } catch {
      /* noop */
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#3d1466", "#1a0a35", "#0a0612"]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { pointerEvents: "none" } as object]}
      />

      <View style={[styles.header, { paddingTop: topPad }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn} hitSlop={8}>
          <Feather name="x" size={18} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Account Details</Text>
        <TouchableOpacity onPress={handleShare} style={styles.headerBtn} hitSlop={8}>
          <Feather name="share-2" size={16} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottomPad + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Card */}
        <View style={styles.card}>
          <LinearGradient
            colors={["#a855f7", "#6d28d9", "#1e0a3c"]}
            locations={[0, 0.45, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={["rgba(236,72,153,0.35)", "rgba(236,72,153,0)"]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
          />
          <View style={styles.cardTopRow}>
            <View style={styles.bankBadge}>
              <Feather name="hexagon" size={14} color="#fff" />
              <Text style={styles.bankBadgeText}>{ACCOUNT.bankName}</Text>
            </View>
            <Text style={styles.cardChip}>{ACCOUNT.currency}</Text>
          </View>
          <Text style={styles.cardLabel}>Account Holder</Text>
          <Text style={styles.cardName}>{data.accountName}</Text>
          <Text style={styles.cardLabel}>IBAN</Text>
          <Text style={styles.cardIban}>{ACCOUNT.iban}</Text>
          <View style={styles.cardFootRow}>
            <Text style={styles.cardFoot}>{ACCOUNT.bankBranch}</Text>
            <Text style={styles.cardFoot}>{ACCOUNT.type}</Text>
          </View>
        </View>

        {/* Quick actions */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => handleCopy("iban", ACCOUNT.iban.replace(/\s/g, ""))}
            style={({ pressed }) => [styles.quickBtn, pressed && { opacity: 0.7 }]}
          >
            <Feather name="copy" size={15} color="#fff" />
            <Text style={styles.quickText}>Copy IBAN</Text>
          </Pressable>
          <Pressable
            onPress={handleShare}
            style={({ pressed }) => [styles.quickBtn, pressed && { opacity: 0.7 }]}
          >
            <Feather name="share-2" size={15} color="#fff" />
            <Text style={styles.quickText}>Share</Text>
          </Pressable>
        </View>

        {/* Details list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bank Details</Text>
          <View style={styles.list}>
            <Row label="Account Holder" value={data.accountName} />
            <Row label="Bank Name" value={ACCOUNT.bankName} />
            <Row
              label="IBAN"
              value={ACCOUNT.iban}
              mono
              copied={copied === "iban"}
              onCopy={() => handleCopy("iban", ACCOUNT.iban.replace(/\s/g, ""))}
            />
            <Row
              label="BIC / SWIFT"
              value={ACCOUNT.bic}
              mono
              copied={copied === "bic"}
              onCopy={() => handleCopy("bic", ACCOUNT.bic)}
            />
            <Row
              label="Account Number"
              value={ACCOUNT.accountNumber}
              mono
              copied={copied === "acct"}
              onCopy={() => handleCopy("acct", ACCOUNT.accountNumber.replace(/\s/g, ""))}
            />
            <Row
              label="Sort Code"
              value={ACCOUNT.sortCode}
              mono
              copied={copied === "sort"}
              onCopy={() => handleCopy("sort", ACCOUNT.sortCode)}
            />
            <Row label="Currency" value={ACCOUNT.currency} />
            <Row label="Account Type" value={ACCOUNT.type} />
          </View>
        </View>

        <View style={styles.notice}>
          <Feather name="shield" size={13} color="#a78bfa" />
          <Text style={styles.noticeText}>
            Share these details to receive incoming SEPA or international wire transfers.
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
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  headerTitle: { color: "#fff", fontSize: 16, fontFamily: "Raleway_600SemiBold" },

  card: {
    borderRadius: 24,
    overflow: "hidden",
    padding: 22,
    minHeight: 220,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 28,
  },
  bankBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  bankBadgeText: { color: "#fff", fontSize: 11, fontFamily: "Raleway_600SemiBold", letterSpacing: 0.4 },
  cardChip: {
    color: "#fff",
    fontSize: 11,
    fontFamily: "Raleway_700Bold",
    letterSpacing: 1,
    backgroundColor: "rgba(0,0,0,0.25)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  cardLabel: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 10,
    fontFamily: "Raleway_500Medium",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  cardName: { color: "#fff", fontSize: 18, fontFamily: "Raleway_600SemiBold", marginBottom: 14 },
  cardIban: {
    color: "#fff",
    fontSize: 17,
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }),
    letterSpacing: 1.4,
    marginBottom: 18,
  },
  cardFootRow: { flexDirection: "row", justifyContent: "space-between" },
  cardFoot: { color: "rgba(255,255,255,0.7)", fontSize: 11, fontFamily: "Raleway_500Medium" },

  quickRow: { flexDirection: "row", gap: 10, marginTop: 16, marginBottom: 22 },
  quickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "rgba(168,85,247,0.18)",
    borderWidth: 1,
    borderColor: "rgba(168,85,247,0.35)",
  },
  quickText: { color: "#fff", fontSize: 13, fontFamily: "Raleway_600SemiBold" },

  section: { marginBottom: 18 },
  sectionTitle: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 11,
    fontFamily: "Raleway_600SemiBold",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 10,
    marginLeft: 4,
  },
  list: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.06)",
    gap: 12,
  },
  rowLabel: { color: "rgba(255,255,255,0.55)", fontSize: 11, fontFamily: "Raleway_500Medium", marginBottom: 3 },
  rowValue: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  rowValueMono: {
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }),
    letterSpacing: 0.6,
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "rgba(167,139,250,0.12)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.25)",
  },
  copyText: { color: "#a78bfa", fontSize: 11, fontFamily: "Raleway_600SemiBold" },

  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "rgba(168,85,247,0.08)",
    borderWidth: 1,
    borderColor: "rgba(168,85,247,0.18)",
  },
  noticeText: { flex: 1, color: "rgba(255,255,255,0.7)", fontSize: 12, fontFamily: "Raleway_500Medium", lineHeight: 17 },
});
