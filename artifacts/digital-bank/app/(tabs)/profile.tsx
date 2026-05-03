import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useBankData } from "@/context/BankContext";
import { useColors } from "@/hooks/useColors";

type MenuAction =
  | { kind: "route"; path: string }
  | { kind: "alert"; title: string; body: string }
  | { kind: "statement" }
  | { kind: "editProfile" }
  | { kind: "logout" };

type MenuEntry = {
  icon: string;
  label: string;
  desc: string;
  action: MenuAction;
};

function formatIbanForDisplay(iban: string): string {
  return iban.replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim();
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "··";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? "" : "";
  return (first + last).toUpperCase() || first.toUpperCase();
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, updateProfile } = useBankData();
  const { user, signOut } = useAuth();
  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const displayName = data.accountName || user?.name || "";
  const displayEmail = data.email || user?.email || "";
  const ibanDisplay = formatIbanForDisplay(user?.iban ?? "");
  const initials = initialsOf(displayName);

  const openEdit = useCallback(() => {
    setEditName(displayName);
    setEditEmail(displayEmail);
    setEditPhone(data.phone);
    setEditAddress(data.address);
    setEditError(null);
    setEditOpen(true);
  }, [displayName, displayEmail, data.phone, data.address]);

  const saveEdit = useCallback(() => {
    const name = editName.trim();
    const email = editEmail.trim();
    const phone = editPhone.trim();
    const address = editAddress.trim();
    if (!name) { setEditError("Name can't be empty."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEditError("Please enter a valid email address."); return; }
    if (phone.replace(/\D/g, "").length < 6) { setEditError("Please enter a valid phone number."); return; }
    if (!address) { setEditError("Address can't be empty."); return; }
    updateProfile({ accountName: name, email, phone, address });
    setEditOpen(false);
    setInfoModal({ title: "Profile updated", body: "Your personal information has been saved." });
  }, [editName, editEmail, editPhone, editAddress, updateProfile]);

  const kycLabel =
    data.kycStatus === "verified" ? "Verified" :
    data.kycStatus === "pending" ? "Pending review" : "Not verified — start now";

  const menuGroups: { section: string; items: MenuEntry[] }[] = [
    {
      section: "Account",
      items: [
        {
          icon: "user",
          label: "Personal Information",
          desc: "Name, phone, email, address",
          action: { kind: "editProfile" },
        },
        {
          icon: "user-check",
          label: "Verify Identity",
          desc: kycLabel,
          action: { kind: "route", path: "/kyc" },
        },
        {
          icon: "shield",
          label: "Security",
          desc: "PIN, biometrics, 2FA",
          action: {
            kind: "alert",
            title: "Security",
            body: "PIN: ••••\nFace ID: Enabled\n2FA via SMS: Enabled\nLast login: just now from this device",
          },
        },
        {
          icon: "bell",
          label: "Notifications",
          desc: "Alerts and reminders",
          action: {
            kind: "alert",
            title: "Notifications",
            body: "Transactions: On\nMonthly statement: On\nMarketing: Off\nSecurity alerts: On",
          },
        },
      ],
    },
    {
      section: "Finance",
      items: [
        {
          icon: "bar-chart-2",
          label: "Statements",
          desc: "Download CSV of recent activity",
          action: { kind: "statement" },
        },
        {
          icon: "credit-card",
          label: "Account details",
          desc: "Share your IBAN",
          action: { kind: "route", path: "/account-details" },
        },
        {
          icon: "percent",
          label: "Rewards & Cashback",
          desc: "View your earnings",
          action: { kind: "route", path: "/(tabs)/rewards" },
        },
      ],
    },
    {
      section: "Support",
      items: [
        {
          icon: "headphones",
          label: "Help & Support",
          desc: "Chat with our AI assistant",
          action: { kind: "route", path: "/chat" },
        },
        {
          icon: "info",
          label: "About",
          desc: "App version 1.0.0",
          action: {
            kind: "alert",
            title: "About",
            body: "Lumen Bank\nVersion 1.0.0\n\nMade in Europe ♥",
          },
        },
      ],
    },
  ];

  const downloadStatement = useCallback(async () => {
    const header = "Date,Type,Title,Description,Category,Amount (EUR)";
    const rows = data.transactions.map((t) =>
      [
        new Date(t.date).toISOString().slice(0, 10),
        t.type,
        `"${t.title.replace(/"/g, '""')}"`,
        `"${t.description.replace(/"/g, '""')}"`,
        t.category,
        t.amount.toFixed(2),
      ].join(","),
    );
    const csv = [header, ...rows].join("\n");
    const filename = `digital-bank-statement-${new Date().toISOString().slice(0, 10)}.csv`;

    if (Platform.OS === "web") {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      setInfoModal({ title: "Statement downloaded", body: `${data.transactions.length} transactions exported as ${filename}.` });
    } else {
      try {
        await Share.share({
          title: "Digital Bank Statement",
          message: csv,
        });
      } catch {
        setInfoModal({ title: "Statement", body: "We couldn't share right now. Please try again." });
      }
    }
  }, [data.transactions]);

  const handleAction = useCallback((action: MenuAction) => {
    if (action.kind === "route") {
      router.push(action.path as never);
    } else if (action.kind === "alert") {
      setInfoModal({ title: action.title, body: action.body });
    } else if (action.kind === "statement") {
      downloadStatement();
    } else if (action.kind === "editProfile") {
      openEdit();
    } else if (action.kind === "logout") {
      setLogoutOpen(true);
    }
  }, [downloadStatement, openEdit]);

  const confirmLogout = useCallback(async () => {
    setSigningOut(true);
    try {
      await signOut();
      setLogoutOpen(false);
      // AuthGate will swap to the auth screen automatically once token clears.
    } finally {
      setSigningOut(false);
    }
  }, [signOut]);

  // 67/34 are raw web fallbacks emulating iOS safe-area insets, not spacing-scale tokens.
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const spendThisMonth = data.transactions
    .filter((tx) => {
      const d = new Date(tx.date);
      const now = new Date();
      return d.getMonth() === now.getMonth() && tx.type === "debit";
    })
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomPadding + 90 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Header */}
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPadding + spacing.lg }]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color="rgba(255,255,255,0.9)" />
        </TouchableOpacity>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.headerName}>{displayName || "Your account"}</Text>
        <Text style={styles.headerEmail}>{displayEmail}</Text>
        <TouchableOpacity
          style={styles.verifiedBadge}
          onPress={() => data.kycStatus !== "verified" && router.push("/kyc" as never)}
          activeOpacity={data.kycStatus === "verified" ? 1 : 0.7}
        >
          <Feather
            name={data.kycStatus === "verified" ? "check-circle" : "alert-circle"}
            size={12}
            color={data.kycStatus === "verified" ? "#4ade80" : "#fbbf24"}
          />
          <Text style={styles.verifiedText}>
            {data.kycStatus === "verified" ? "Verified Account" : "Tap to verify identity"}
          </Text>
        </TouchableOpacity>
        {ibanDisplay ? (
          <View style={styles.verifiedBadge}>
            <Feather name="credit-card" size={12} color="#a78bfa" />
            <Text style={styles.verifiedText}>{ibanDisplay}</Text>
          </View>
        ) : null}
      </LinearGradient>

      {/* Stats */}
      <View style={[styles.statsCard, { backgroundColor: colors.card, shadowColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.foreground }]}>
            €{data.balance.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
          </Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Total Balance</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.foreground }]}>{data.transactions.length}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Transactions</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.destructive }]}>€{spendThisMonth.toFixed(0)}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Spent This Month</Text>
        </View>
      </View>

      {/* Savings Progress */}
      <View style={styles.sectionPad}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Savings Goal</Text>
        <View style={[styles.savingsCard, { backgroundColor: colors.card, shadowColor: colors.border }]}>
          <View style={styles.savingsHeader}>
            <View>
              <Text style={[styles.savingsTitle, { color: colors.foreground }]}>Emergency Fund</Text>
              <Text style={[styles.savingsProgress, { color: colors.mutedForeground }]}>
                €{data.savingsProgress.toLocaleString()} of €{data.savingsGoal.toLocaleString()}
              </Text>
            </View>
            <Text style={[styles.savingsPct, { color: colors.foreground }]}>
              {Math.round((data.savingsProgress / data.savingsGoal) * 100)}%
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.secondary }]}>
            <View
              style={[
                styles.progressBar,
                {
                  backgroundColor: colors.accentSoft,
                  width: `${Math.min(100, (data.savingsProgress / data.savingsGoal) * 100)}%` as any,
                },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Menu */}
      {menuGroups.map((group) => (
        <View key={group.section} style={styles.sectionPad}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{group.section}</Text>
          <View style={[styles.menuCard, { backgroundColor: colors.card, shadowColor: colors.border }]}>
            {group.items.map((item, idx) => (
              <TouchableOpacity
                key={item.label}
                style={[
                  styles.menuItem,
                  idx < group.items.length - 1 ? [styles.menuItemBorder, { borderBottomColor: colors.border }] : null,
                ]}
                activeOpacity={0.7}
                onPress={() => handleAction(item.action)}
              >
                <View style={[styles.menuIcon, { backgroundColor: colors.secondary }]}>
                  <Feather name={item.icon as any} size={18} color={colors.foreground} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={[styles.menuLabel, { color: colors.foreground }]}>{item.label}</Text>
                  <Text style={[styles.menuDesc, { color: colors.mutedForeground }]}>{item.desc}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}

      {/* Log Out */}
      <View style={[styles.sectionPad, { paddingBottom: spacing.sm }]}>
        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: "#fee2e2" }]}
          activeOpacity={0.8}
          onPress={() => handleAction({ kind: "logout" })}
        >
          <Feather name="log-out" size={18} color="#ef4444" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={!!infoModal} transparent animationType="fade" onRequestClose={() => setInfoModal(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setInfoModal(null)}>
          <Pressable style={[styles.modalCard, { backgroundColor: colors.card }]} onPress={(e) => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{infoModal?.title}</Text>
            <Text style={[styles.modalBody, { color: colors.mutedForeground }]}>{infoModal?.body}</Text>
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: colors.accentSoft }]}
              onPress={() => setInfoModal(null)}
              activeOpacity={0.85}
            >
              <Text style={styles.modalBtnText}>Close</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEditOpen(false)}>
            <Pressable style={[styles.modalCard, { backgroundColor: colors.card }]} onPress={(e) => e.stopPropagation()}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>Personal Information</Text>

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Full name</Text>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                placeholder="Your full name"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.fieldInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.secondary }]}
                autoCapitalize="words"
              />

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Email</Text>
              <TextInput
                value={editEmail}
                onChangeText={setEditEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.fieldInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.secondary }]}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Phone</Text>
              <TextInput
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="+31 6 1234 5678"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.fieldInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.secondary }]}
                keyboardType="phone-pad"
              />

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Address</Text>
              <TextInput
                value={editAddress}
                onChangeText={setEditAddress}
                placeholder="Street, postal code, city"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.fieldInput, styles.fieldInputMulti, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.secondary }]}
                multiline
              />

              {editError ? <Text style={styles.fieldError}>{editError}</Text> : null}

              <View style={styles.modalRow}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalBtnGhost, { borderColor: colors.border }]}
                  onPress={() => setEditOpen(false)}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.modalBtnText, { color: colors.foreground }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: colors.accentSoft, flex: 1 }]}
                  onPress={saveEdit}
                  activeOpacity={0.85}
                >
                  <Text style={styles.modalBtnText}>Save changes</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={logoutOpen} transparent animationType="fade" onRequestClose={() => setLogoutOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => !signingOut && setLogoutOpen(false)}>
          <Pressable style={[styles.modalCard, { backgroundColor: colors.card }]} onPress={(e) => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Log out</Text>
            <Text style={[styles.modalBody, { color: colors.mutedForeground }]}>Are you sure you want to log out?</Text>
            <View style={styles.modalRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnGhost, { borderColor: colors.border }]}
                onPress={() => setLogoutOpen(false)}
                activeOpacity={0.85}
                disabled={signingOut}
              >
                <Text style={[styles.modalBtnText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: "#ef4444", flex: 1, opacity: signingOut ? 0.6 : 1 }]}
                onPress={confirmLogout}
                activeOpacity={0.85}
                disabled={signingOut}
              >
                <Text style={styles.modalBtnText}>{signingOut ? "Logging out…" : "Log out"}</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    alignItems: "center",
  },
  backBtn: {
    alignSelf: "flex-start",
    marginBottom: spacing.lg,
    padding: spacing.xs,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  avatarText: { color: "#fff", fontSize: 28, fontFamily: "Raleway_700Bold" },
  headerName: { color: "#fff", fontSize: 20, fontFamily: "Raleway_700Bold" },
  headerEmail: { color: "rgba(255,255,255,0.7)", fontSize: 13, marginTop: spacing.xs },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  verifiedText: { color: "#e9d5ff", fontSize: 12, fontFamily: "Raleway_500Medium" },
  statsCard: {
    marginHorizontal: spacing.xl,
    marginTop: -spacing.xxl,
    borderRadius: 20,
    padding: spacing.xl,
    flexDirection: "row",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 16, fontFamily: "Raleway_700Bold" },
  statLabel: { fontSize: 11, marginTop: spacing.xs, textAlign: "center" },
  statDivider: { width: 1, marginHorizontal: spacing.xs },
  sectionPad: { paddingHorizontal: spacing.xl, marginTop: spacing.xxxl },
  sectionTitle: { fontSize: 18, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.md },
  savingsCard: {
    borderRadius: 16,
    padding: spacing.lg,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  savingsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: spacing.md },
  savingsTitle: { fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  savingsProgress: { fontSize: 12, marginTop: spacing.xs },
  savingsPct: { fontSize: 24, fontFamily: "Raleway_700Bold" },
  progressTrack: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressBar: { height: 8, borderRadius: 4 },
  menuCard: {
    borderRadius: 16,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  menuItem: { flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: spacing.md },
  menuItemBorder: { borderBottomWidth: 1 },
  menuIcon: { width: 42, height: 42, borderRadius: 11, justifyContent: "center", alignItems: "center" },
  menuInfo: { flex: 1 },
  menuLabel: { fontSize: 15, fontFamily: "Raleway_500Medium" },
  menuDesc: { fontSize: 12, marginTop: spacing.xs },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: 16,
    padding: spacing.lg,
  },
  logoutText: { color: "#ef4444", fontSize: 16, fontFamily: "Raleway_600SemiBold" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 20,
    padding: spacing.xl,
  },
  modalTitle: { fontSize: 18, fontFamily: "Raleway_700Bold", marginBottom: spacing.sm },
  modalBody: { fontSize: 14, lineHeight: 20, marginBottom: spacing.lg, fontFamily: "Raleway_400Regular" },
  modalRow: { flexDirection: "row", gap: spacing.sm },
  modalBtn: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnGhost: { borderWidth: 1, flex: 1, backgroundColor: "transparent" },
  modalBtnText: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  fieldLabel: { fontSize: 12, fontFamily: "Raleway_500Medium", marginBottom: spacing.xs, marginTop: spacing.sm },
  fieldInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 14,
    fontFamily: "Raleway_400Regular",
  },
  fieldInputMulti: { minHeight: 60, textAlignVertical: "top" },
  fieldError: { color: "#ef4444", fontSize: 12, marginTop: spacing.sm, fontFamily: "Raleway_500Medium" },
});
