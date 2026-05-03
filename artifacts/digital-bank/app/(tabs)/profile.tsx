import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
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

function formatEuro(n: number): string {
  return `€${Math.round(n).toLocaleString("en-US")}`;
}

const tap = () => {
  if (Platform.OS !== "web") {
    Haptics.selectionAsync().catch(() => {});
  }
};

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
  const [ibanCopied, setIbanCopied] = useState(false);

  const displayName = data.accountName || user?.name || "";
  const displayEmail = data.email || user?.email || "";
  const ibanRaw = (user?.iban ?? "").replace(/\s+/g, "");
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

  const copyIban = useCallback(async () => {
    if (!ibanRaw) return;
    tap();
    await Clipboard.setStringAsync(ibanRaw);
    setIbanCopied(true);
    setTimeout(() => setIbanCopied(false), 1600);
  }, [ibanRaw]);

  const shareIban = useCallback(async () => {
    if (!ibanRaw) return;
    tap();
    try {
      await Share.share({
        title: "My IBAN",
        message: `${displayName ? `${displayName}\n` : ""}IBAN: ${ibanDisplay}\nBIC: LULUNL2A`,
      });
    } catch {
      /* noop */
    }
  }, [ibanRaw, ibanDisplay, displayName]);

  const kycLabel =
    data.kycStatus === "verified" ? "Verified" :
    data.kycStatus === "pending" ? "Pending review" : "Not verified";

  const menuGroups: { section: string; items: MenuEntry[] }[] = [
    {
      section: "Account",
      items: [
        { icon: "user",       label: "Personal information", desc: "Name, phone, email, address", action: { kind: "editProfile" } },
        { icon: "user-check", label: "Identity verification", desc: kycLabel,                       action: { kind: "route", path: "/kyc" } },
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
      section: "Banking",
      items: [
        { icon: "file-text",   label: "Statements",       desc: "Export recent activity as CSV", action: { kind: "statement" } },
        { icon: "credit-card", label: "Account details",  desc: "IBAN, BIC and bank address",    action: { kind: "route", path: "/account-details" } },
        { icon: "percent",     label: "Rewards",          desc: "Cashback and partner offers",   action: { kind: "route", path: "/(tabs)/rewards" } },
      ],
    },
    {
      section: "Support",
      items: [
        { icon: "message-circle", label: "Help & support", desc: "Chat with our assistant", action: { kind: "route", path: "/chat" } },
        {
          icon: "info",
          label: "About",
          desc: "App version 1.0.0",
          action: {
            kind: "alert",
            title: "About",
            body: "LULU Bank\nVersion 1.0.0\n\nAuthorised credit institution under Dutch law.",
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
    const filename = `lulu-bank-statement-${new Date().toISOString().slice(0, 10)}.csv`;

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
          title: "LULU Bank statement",
          message: csv,
        });
      } catch {
        setInfoModal({ title: "Statement", body: "We couldn't share right now. Please try again." });
      }
    }
  }, [data.transactions]);

  const handleAction = useCallback((action: MenuAction) => {
    tap();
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
    } finally {
      setSigningOut(false);
    }
  }, [signOut]);

  // 67/34 are raw web fallbacks emulating iOS safe-area insets.
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const savingsPct = data.savingsGoal > 0
    ? Math.min(100, Math.round((data.savingsProgress / data.savingsGoal) * 100))
    : 0;

  const kycVerified = data.kycStatus === "verified";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: topPadding + spacing.sm, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => { tap(); router.back(); }} style={styles.topBtn} activeOpacity={0.7} hitSlop={8}>
          <Feather name="chevron-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.topTitle, { color: colors.foreground }]}>Profile</Text>
        <TouchableOpacity onPress={() => handleAction({ kind: "editProfile" })} style={styles.topBtn} activeOpacity={0.7} hitSlop={8}>
          <Feather name="edit-2" size={18} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomPadding + 96 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Identity */}
        <View style={styles.identity}>
          <View style={[styles.avatar, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
            <Text style={[styles.avatarText, { color: colors.foreground }]}>{initials}</Text>
          </View>
          <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
            {displayName || "Your account"}
          </Text>
          {displayEmail ? (
            <Text style={[styles.email, { color: colors.mutedForeground }]} numberOfLines={1}>
              {displayEmail}
            </Text>
          ) : null}

          <TouchableOpacity
            onPress={() => { if (!kycVerified) router.push("/kyc" as never); }}
            activeOpacity={kycVerified ? 1 : 0.7}
            style={[
              styles.kycPill,
              {
                backgroundColor: kycVerified ? "rgba(52, 211, 153, 0.10)" : "rgba(251, 191, 36, 0.10)",
                borderColor:    kycVerified ? "rgba(52, 211, 153, 0.30)" : "rgba(251, 191, 36, 0.30)",
              },
            ]}
          >
            <Feather
              name={kycVerified ? "check" : "alert-circle"}
              size={12}
              color={kycVerified ? colors.success : colors.warning}
            />
            <Text
              style={[
                styles.kycText,
                { color: kycVerified ? colors.success : colors.warning },
              ]}
            >
              {kycVerified ? "Identity verified" : "Verify your identity"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Account details */}
        {ibanDisplay ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.row}>
              <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Account holder</Text>
              <Text style={[styles.rowValue, { color: colors.foreground }]} numberOfLines={1}>
                {displayName || "—"}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.row}>
              <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>IBAN</Text>
              <Text style={[styles.rowValueMono, { color: colors.foreground }]} numberOfLines={1}>
                {ibanDisplay}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.row}>
              <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>BIC</Text>
              <Text style={[styles.rowValueMono, { color: colors.foreground }]}>LULUNL2A</Text>
            </View>

            <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
              <TouchableOpacity onPress={copyIban} style={styles.cardAction} activeOpacity={0.7}>
                <Feather
                  name={ibanCopied ? "check" : "copy"}
                  size={15}
                  color={ibanCopied ? colors.success : colors.foreground}
                />
                <Text
                  style={[
                    styles.cardActionText,
                    { color: ibanCopied ? colors.success : colors.foreground },
                  ]}
                >
                  {ibanCopied ? "Copied" : "Copy IBAN"}
                </Text>
              </TouchableOpacity>
              <View style={[styles.cardActionDivider, { backgroundColor: colors.border }]} />
              <TouchableOpacity onPress={shareIban} style={styles.cardAction} activeOpacity={0.7}>
                <Feather name="share" size={15} color={colors.foreground} />
                <Text style={[styles.cardActionText, { color: colors.foreground }]}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Balance summary */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Available balance</Text>
            <Text style={[styles.rowValueStrong, { color: colors.foreground }]}>
              {formatEuro(data.balance)}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Transactions</Text>
            <Text style={[styles.rowValue, { color: colors.foreground }]}>{data.transactions.length}</Text>
          </View>
          {data.savingsGoal > 0 ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.savings}>
                <View style={styles.savingsHead}>
                  <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Savings goal</Text>
                  <Text style={[styles.rowValue, { color: colors.foreground }]}>
                    {formatEuro(data.savingsProgress)} / {formatEuro(data.savingsGoal)}
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: "rgba(255,255,255,0.06)" }]}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        backgroundColor: colors.foreground,
                        width: `${savingsPct}%` as any,
                      },
                    ]}
                  />
                </View>
              </View>
            </>
          ) : null}
        </View>

        {/* Menu */}
        {menuGroups.map((group) => (
          <View key={group.section} style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              {group.section}
            </Text>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, padding: 0 }]}>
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
                  <Feather name={item.icon as any} size={18} color={colors.mutedForeground} style={styles.menuIcon} />
                  <View style={styles.menuInfo}>
                    <Text style={[styles.menuLabel, { color: colors.foreground }]}>{item.label}</Text>
                    <Text style={[styles.menuDesc, { color: colors.mutedForeground }]} numberOfLines={1}>
                      {item.desc}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Log out */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.logoutBtn, { borderColor: colors.border }]}
            activeOpacity={0.7}
            onPress={() => handleAction({ kind: "logout" })}
          >
            <Feather name="log-out" size={16} color={colors.destructive} />
            <Text style={[styles.logoutText, { color: colors.destructive }]}>Log out</Text>
          </TouchableOpacity>
          <Text style={[styles.footNote, { color: colors.mutedForeground }]}>
            LULU Bank · v1.0.0
          </Text>
        </View>
      </ScrollView>

      <Modal visible={!!infoModal} transparent animationType="fade" onRequestClose={() => setInfoModal(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setInfoModal(null)}>
          <Pressable style={[styles.modalCard, { backgroundColor: colors.card }]} onPress={(e) => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{infoModal?.title}</Text>
            <Text style={[styles.modalBody, { color: colors.mutedForeground }]}>{infoModal?.body}</Text>
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: colors.primary }]}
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
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>Personal information</Text>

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
                  style={[styles.modalBtn, { backgroundColor: colors.primary, flex: 1 }]}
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
                style={[styles.modalBtn, { backgroundColor: colors.destructive, flex: 1, opacity: signingOut ? 0.6 : 1 }]}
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
    </View>
  );
}

const monoFont = Platform.select({ ios: "Menlo", android: "monospace", default: "Menlo" });

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Top bar
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  topTitle: { fontSize: 16, fontFamily: "Raleway_600SemiBold" },

  // Identity
  identity: {
    alignItems: "center",
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.md,
  },
  avatarText: { fontSize: 22, fontFamily: "Raleway_600SemiBold", letterSpacing: 0.5 },
  name: { fontSize: 18, fontFamily: "Raleway_600SemiBold", marginBottom: 2 },
  email: { fontSize: 13, fontFamily: "Raleway_400Regular" },
  kycPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 5, // matches Raleway_500Medium 11px metrics
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.md,
  },
  kycText: { fontSize: 11, fontFamily: "Raleway_500Medium", letterSpacing: 0.2 },

  // Cards
  card: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowLabel: { fontSize: 13, fontFamily: "Raleway_400Regular" },
  rowValue: { fontSize: 13, fontFamily: "Raleway_500Medium", flexShrink: 1, textAlign: "right" },
  rowValueStrong: { fontSize: 15, fontFamily: "Raleway_600SemiBold", flexShrink: 1, textAlign: "right" },
  rowValueMono: { fontSize: 13, fontFamily: monoFont, flexShrink: 1, textAlign: "right", letterSpacing: 0.4 },
  divider: { height: StyleSheet.hairlineWidth },

  cardActions: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    marginHorizontal: -spacing.lg,
    marginTop: 0,
  },
  cardAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  cardActionText: { fontSize: 13, fontFamily: "Raleway_500Medium" },
  cardActionDivider: { width: StyleSheet.hairlineWidth },

  // Savings inside balance card
  savings: { paddingVertical: spacing.md, gap: spacing.sm },
  savingsHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  progressTrack: { height: 4, borderRadius: 2, overflow: "hidden" },
  progressBar: { height: 4, borderRadius: 2 },

  // Sections / menu
  section: { paddingHorizontal: 0, marginTop: spacing.xxl },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Raleway_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
    paddingHorizontal: spacing.xl + spacing.lg,
    marginBottom: spacing.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  menuItemBorder: { borderBottomWidth: StyleSheet.hairlineWidth },
  menuIcon: { width: 22, textAlign: "center" },
  menuInfo: { flex: 1, minWidth: 0 },
  menuLabel: { fontSize: 14, fontFamily: "Raleway_500Medium" },
  menuDesc: { fontSize: 12, marginTop: 2, fontFamily: "Raleway_400Regular" },

  // Logout & footer
  logoutBtn: {
    marginHorizontal: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: 10,
    paddingVertical: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: "transparent",
  },
  logoutText: { fontSize: 13, fontFamily: "Raleway_600SemiBold" },
  footNote: {
    textAlign: "center",
    fontSize: 11,
    marginTop: spacing.lg,
    fontFamily: "Raleway_500Medium",
    letterSpacing: 0.4,
  },

  // Modals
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
    borderRadius: 16,
    padding: spacing.xl,
  },
  modalTitle: { fontSize: 16, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.sm },
  modalBody: { fontSize: 13, lineHeight: 19, marginBottom: spacing.lg, fontFamily: "Raleway_400Regular" },
  modalRow: { flexDirection: "row", gap: spacing.sm },
  modalBtn: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnGhost: { borderWidth: StyleSheet.hairlineWidth, flex: 1, backgroundColor: "transparent" },
  modalBtnText: { color: "#fff", fontSize: 13, fontFamily: "Raleway_600SemiBold" },
  fieldLabel: { fontSize: 12, fontFamily: "Raleway_500Medium", marginBottom: spacing.xs, marginTop: spacing.sm },
  fieldInput: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 14,
    fontFamily: "Raleway_400Regular",
  },
  fieldInputMulti: { minHeight: 60, textAlignVertical: "top" },
  fieldError: { color: "#f87171", fontSize: 12, marginTop: spacing.sm, fontFamily: "Raleway_500Medium" },
});
