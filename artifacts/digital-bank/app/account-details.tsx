import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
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
import Svg, { Circle, G, Path } from "react-native-svg";

import { useBankData } from "@/context/BankContext";

const ACCOUNT = {
  bankName: "Lumen Bank UAB",
  bankAddress: "Karl-Liebknecht-Str. 32, 10178 Berlin, Germany",
  iban: "DE89 3704 0044 0532 0130 00",
  bic: "LUMNDEFFXXX",
  correspondentBic: "CHASDEFX",
};

function EuFlag({ size = 18 }: { size?: number }) {
  const stars = Array.from({ length: 12 }).map((_, i) => {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r = size * 0.32;
    const cx = size / 2 + Math.cos(angle) * r;
    const cy = size / 2 + Math.sin(angle) * r;
    return <Circle key={i} cx={cx} cy={cy} r={size * 0.04} fill="#FFCC00" />;
  });
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="#003399" />
      <G>{stars}</G>
    </Svg>
  );
}

function CopyRow({
  label,
  value,
  copyValue,
  copied,
  onCopy,
  multiline,
}: {
  label: string;
  value: string;
  copyValue?: string;
  copied: boolean;
  onCopy: (val: string) => void;
  multiline?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, paddingRight: spacing.md }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text
          style={styles.rowValue}
          numberOfLines={multiline ? 4 : 1}
          ellipsizeMode="tail"
        >
          {value}
        </Text>
      </View>
      <Pressable
        onPress={() => onCopy(copyValue ?? value)}
        hitSlop={10}
        style={({ pressed }) => [styles.copyIconBtn, pressed && { opacity: 0.6 }]}
      >
        <Feather name={copied ? "check" : "copy"} size={18} color={copied ? "#4ade80" : "rgba(255,255,255,0.7)"} />
      </Pressable>
    </View>
  );
}

export default function AccountDetails() {
  const insets = useSafeAreaInsets();
  const { data } = useBankData();
  const [copied, setCopied] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? spacing.xxl : insets.top + spacing.sm;
  const bottomPad = Platform.OS === "web" ? spacing.xxl : insets.bottom + spacing.lg;

  const handleCopy = async (key: string, value: string) => {
    await Clipboard.setStringAsync(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1600);
  };

  const handleShare = async () => {
    const text = [
      `Beneficiary: ${data.accountName}`,
      `IBAN: ${ACCOUNT.iban}`,
      `BIC / SWIFT: ${ACCOUNT.bic}`,
      `Bank: ${ACCOUNT.bankName}`,
      `${ACCOUNT.bankAddress}`,
      `Correspondent BIC: ${ACCOUNT.correspondentBic}`,
    ].join("\n");
    try {
      await Share.share({ message: text });
    } catch {
      /* noop */
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          paddingTop: topPad,
          paddingBottom: bottomPad + spacing.xxl,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Back button */}
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={20} color="#fff" />
        </TouchableOpacity>

        {/* Title */}
        <Text style={styles.title}>Account details</Text>

        {/* Currency chip */}
        <View style={styles.currencyChip}>
          <EuFlag size={20} />
          <Text style={styles.currencyText}>Euro</Text>
          <Feather name="chevron-down" size={14} color="rgba(255,255,255,0.7)" />
        </View>

        {/* Details card */}
        <View style={styles.card}>
          <Text style={styles.cardHeading}>For local and international transfers</Text>

          <CopyRow
            label="Beneficiary"
            value={data.accountName}
            copied={copied === "ben"}
            onCopy={(v) => handleCopy("ben", v)}
          />
          <CopyRow
            label="IBAN"
            value={ACCOUNT.iban}
            copyValue={ACCOUNT.iban.replace(/\s/g, "")}
            copied={copied === "iban"}
            onCopy={(v) => handleCopy("iban", v)}
          />
          <CopyRow
            label="BIC / SWIFT code"
            value={ACCOUNT.bic}
            copied={copied === "bic"}
            onCopy={(v) => handleCopy("bic", v)}
          />
          <CopyRow
            label="Bank Name and Address"
            value={`${ACCOUNT.bankName}\n${ACCOUNT.bankAddress}`}
            copyValue={`${ACCOUNT.bankName}, ${ACCOUNT.bankAddress}`}
            copied={copied === "bank"}
            onCopy={(v) => handleCopy("bank", v)}
            multiline
          />
          <CopyRow
            label="Correspondent BIC"
            value={ACCOUNT.correspondentBic}
            copied={copied === "corr"}
            onCopy={(v) => handleCopy("corr", v)}
          />

          {/* Share details button */}
          <Pressable
            onPress={handleShare}
            style={({ pressed }) => [styles.shareBtn, pressed && { opacity: 0.85 }]}
          >
            <Feather name="share" size={15} color="#fff" />
            <Text style={styles.shareBtnText}>Share details</Text>
          </Pressable>
        </View>

        {/* Notices */}
        <View style={styles.noticeCard}>
          <View style={styles.noticeRow}>
            <View style={styles.noticeIcon}>
              <Feather name="shield" size={16} color="rgba(255,255,255,0.7)" />
            </View>
            <Text style={styles.noticeText}>
              Eligible deposits are protected up to a value of €100,000, or more in exceptions.{" "}
              <Text style={styles.noticeLink}>Learn more</Text>
            </Text>
          </View>

          <View style={[styles.noticeRow, { marginTop: spacing.lg }]}>
            <View style={styles.noticeIcon}>
              <Feather name="clock" size={16} color="rgba(255,255,255,0.7)" />
            </View>
            <Text style={styles.noticeText}>
              Local transfers can be instant or take up to 2 working days, depending on the sender's bank.
            </Text>
          </View>

          <View style={[styles.noticeRow, { marginTop: spacing.lg }]}>
            <View style={styles.noticeIcon}>
              <Feather name="globe" size={16} color="rgba(255,255,255,0.7)" />
            </View>
            <Text style={styles.noticeText}>
              International SEPA transfers usually arrive within 1 business day at no extra cost.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },

  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#1a1326",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },

  title: {
    color: "#fff",
    fontSize: 32,
    fontFamily: "Raleway_700Bold",
    letterSpacing: -0.8,
    marginBottom: spacing.md,
  },

  currencyChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.sm,
    backgroundColor: "#1a1326",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    marginBottom: spacing.xl,
  },
  currencyText: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },

  card: {
    backgroundColor: "#15101f",
    borderRadius: 22,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  cardHeading: {
    color: "rgba(255,255,255,0.92)",
    fontSize: 14,
    fontFamily: "Raleway_500Medium",
    marginBottom: spacing.lg,
  },

  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  rowLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    fontFamily: "Raleway_500Medium",
    marginBottom: spacing.xs,
  },
  rowValue: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Raleway_600SemiBold",
    lineHeight: 21,
  },
  copyIconBtn: {
    paddingTop: spacing.lg,
    paddingLeft: spacing.sm,
  },

  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: "#2a2238",
    paddingVertical: spacing.md,
    borderRadius: 999,
    marginTop: spacing.xs,
  },
  shareBtnText: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },

  noticeCard: {
    backgroundColor: "#15101f",
    borderRadius: 22,
    padding: spacing.xl,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  noticeRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  noticeIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(168,85,247,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 0,
  },
  noticeText: {
    flex: 1,
    color: "rgba(255,255,255,0.78)",
    fontSize: 13,
    fontFamily: "Raleway_500Medium",
    lineHeight: 19,
  },
  noticeLink: { color: "#a78bfa", fontFamily: "Raleway_600SemiBold" },
});
