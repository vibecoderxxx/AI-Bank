import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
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
  tint?: "primary" | "accent" | "success" | "warning" | "neutral";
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

  // Subtle breathing glow behind the avatar.
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow]);
  const glowScale = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.6] });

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
          tint: "primary",
        },
        {
          icon: "user-check",
          label: "Verify Identity",
          desc: kycLabel,
          action: { kind: "route", path: "/kyc" },
          tint: data.kycStatus === "verified" ? "success" : "warning",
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
          tint: "primary",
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
          tint: "accent",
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
          tint: "primary",
        },
        {
          icon: "credit-card",
          label: "Account details",
          desc: "Share your IBAN",
          action: { kind: "route", path: "/account-details" },
          tint: "accent",
        },
        {
          icon: "percent",
          label: "Rewards & Cashback",
          desc: "View your earnings",
          action: { kind: "route", path: "/(tabs)/rewards" },
          tint: "success",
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
          tint: "accent",
        },
        {
          icon: "info",
          label: "About",
          desc: "App version 1.0.0",
          action: {
            kind: "alert",
            title: "About",
            body: "Lulu Bank\nVersion 1.0.0\n\nMade in Europe ♥",
          },
          tint: "neutral",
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

  const spendThisMonth = data.transactions
    .filter((tx) => {
      const d = new Date(tx.date);
      const now = new Date();
      return d.getMonth() === now.getMonth() && tx.type === "debit";
    })
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  const savingsPct = Math.min(100, Math.round((data.savingsProgress / data.savingsGoal) * 100));

  const tintBg = (t: MenuEntry["tint"]) => {
    switch (t) {
      case "accent":  return "rgba(189, 31, 184, 0.18)";
      case "success": return "rgba(52, 211, 153, 0.16)";
      case "warning": return "rgba(251, 191, 36, 0.18)";
      case "neutral": return "rgba(255, 255, 255, 0.08)";
      case "primary":
      default:        return "rgba(139, 27, 190, 0.20)";
    }
  };
  const tintFg = (t: MenuEntry["tint"]) => {
    switch (t) {
      case "accent":  return colors.accentSoft;
      case "success": return colors.success;
      case "warning": return colors.warning;
      case "neutral": return colors.foreground;
      case "primary":
      default:        return "#c084fc";
    }
  };

  const quickActions: { icon: string; label: string; onPress: () => void; tint: MenuEntry["tint"] }[] = [
    { icon: "copy",        label: ibanCopied ? "Copied" : "Copy IBAN", onPress: copyIban,             tint: "primary" },
    { icon: "share-2",     label: "Share",                              onPress: shareIban,            tint: "accent"  },
    { icon: "download",    label: "Statement",                          onPress: downloadStatement,    tint: "success" },
    { icon: "message-circle", label: "Help",                            onPress: () => { tap(); router.push("/chat" as never); }, tint: "warning" },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomPadding + 96 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <LinearGradient
        colors={["#4a0a6a", "#2a0640", colors.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: topPadding + spacing.md }]}
      >
        {/* Decorative orbs */}
        <View style={styles.orbA} pointerEvents="none" />
        <View style={styles.orbB} pointerEvents="none" />

        <View style={styles.heroTopRow}>
          <TouchableOpacity onPress={() => { tap(); router.back(); }} style={styles.heroIconBtn} activeOpacity={0.7}>
            <Feather name="arrow-left" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.heroTitle}>Profile</Text>
          <TouchableOpacity onPress={() => handleAction({ kind: "editProfile" })} style={styles.heroIconBtn} activeOpacity={0.7}>
            <Feather name="edit-2" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.avatarWrap}>
          <Animated.View
            style={[
              styles.avatarGlow,
              { transform: [{ scale: glowScale }], opacity: glowOpacity },
            ]}
          />
          <LinearGradient
            colors={[colors.primarySoft, colors.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatarRing}
          >
            <View style={[styles.avatar, { backgroundColor: "#1a0628" }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </LinearGradient>
        </View>

        <Text style={styles.headerName}>{displayName || "Your account"}</Text>
        {displayEmail ? <Text style={styles.headerEmail}>{displayEmail}</Text> : null}

        <View style={styles.heroBadges}>
          <TouchableOpacity
            style={[
              styles.badge,
              {
                backgroundColor: data.kycStatus === "verified"
                  ? "rgba(52, 211, 153, 0.16)"
                  : "rgba(251, 191, 36, 0.16)",
              },
            ]}
            onPress={() => data.kycStatus !== "verified" && router.push("/kyc" as never)}
            activeOpacity={data.kycStatus === "verified" ? 1 : 0.7}
          >
            <Feather
              name={data.kycStatus === "verified" ? "check-circle" : "alert-circle"}
              size={12}
              color={data.kycStatus === "verified" ? colors.success : colors.warning}
            />
            <Text
              style={[
                styles.badgeText,
                { color: data.kycStatus === "verified" ? colors.success : colors.warning },
              ]}
            >
              {data.kycStatus === "verified" ? "Verified" : "Verify identity"}
            </Text>
          </TouchableOpacity>

          <View style={[styles.badge, { backgroundColor: "rgba(255,255,255,0.10)" }]}>
            <Feather name="star" size={11} color="#fcd34d" />
            <Text style={[styles.badgeText, { color: "#e9d5ff" }]}>Lulu Member</Text>
          </View>
        </View>
      </LinearGradient>

      {/* IBAN tile */}
      {ibanDisplay ? (
        <Pressable
          onPress={copyIban}
          style={[styles.ibanCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.ibanLeft}>
            <Text style={[styles.ibanLabel, { color: colors.mutedForeground }]}>IBAN</Text>
            <Text style={[styles.ibanValue, { color: colors.foreground }]} numberOfLines={1}>
              {ibanDisplay}
            </Text>
          </View>
          <View
            style={[
              styles.ibanBtn,
              { backgroundColor: ibanCopied ? "rgba(52, 211, 153, 0.16)" : "rgba(139, 27, 190, 0.20)" },
            ]}
          >
            <Feather
              name={ibanCopied ? "check" : "copy"}
              size={16}
              color={ibanCopied ? colors.success : "#c084fc"}
            />
          </View>
        </Pressable>
      ) : null}

      {/* Quick actions */}
      <View style={styles.quickRow}>
        {quickActions.map((a) => (
          <TouchableOpacity
            key={a.label}
            style={styles.quickItem}
            activeOpacity={0.75}
            onPress={a.onPress}
          >
            <View style={[styles.quickIcon, { backgroundColor: tintBg(a.tint) }]}>
              <Feather name={a.icon as any} size={18} color={tintFg(a.tint)} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.foreground }]} numberOfLines={1}>
              {a.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stats */}
      <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Balance</Text>
          <Text style={[styles.statValue, { color: colors.foreground }]} numberOfLines={1}>
            {formatEuro(data.balance)}
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Transactions</Text>
          <Text style={[styles.statValue, { color: colors.foreground }]}>{data.transactions.length}</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Spent (mo)</Text>
          <Text style={[styles.statValue, { color: colors.accentSoft }]} numberOfLines={1}>
            {formatEuro(spendThisMonth)}
          </Text>
        </View>
      </View>

      {/* Savings goal */}
      <View style={styles.sectionPad}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Savings goal</Text>
          <Text style={[styles.sectionMeta, { color: colors.mutedForeground }]}>{savingsPct}% reached</Text>
        </View>
        <View style={[styles.savingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.savingsHeader}>
            <View style={styles.savingsIcon}>
              <Feather name="target" size={18} color={colors.accentSoft} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.savingsTitle, { color: colors.foreground }]}>Emergency Fund</Text>
              <Text style={[styles.savingsProgress, { color: colors.mutedForeground }]}>
                {formatEuro(data.savingsProgress)} of {formatEuro(data.savingsGoal)}
              </Text>
            </View>
            <Text style={[styles.savingsPct, { color: colors.foreground }]}>{savingsPct}%</Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: "rgba(255,255,255,0.06)" }]}>
            <LinearGradient
              colors={[colors.primarySoft, colors.accent]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[
                styles.progressBar,
                { width: `${Math.min(100, savingsPct)}%` as any },
              ]}
            />
          </View>
          <Text style={[styles.savingsHint, { color: colors.mutedForeground }]}>
            {formatEuro(Math.max(0, data.savingsGoal - data.savingsProgress))} to reach your goal
          </Text>
        </View>
      </View>

      {/* Menu */}
      {menuGroups.map((group) => (
        <View key={group.section} style={styles.sectionPad}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            {group.section.toUpperCase()}
          </Text>
          <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
                <View style={[styles.menuIcon, { backgroundColor: tintBg(item.tint) }]}>
                  <Feather name={item.icon as any} size={18} color={tintFg(item.tint)} />
                </View>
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

      {/* Log Out */}
      <View style={[styles.sectionPad, { paddingBottom: spacing.sm }]}>
        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: "rgba(248, 113, 113, 0.30)" }]}
          activeOpacity={0.8}
          onPress={() => handleAction({ kind: "logout" })}
        >
          <Feather name="log-out" size={18} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive }]}>Log out</Text>
        </TouchableOpacity>
        <Text style={[styles.footNote, { color: colors.mutedForeground }]}>
          Lulu Bank · v1.0.0 · Made in Europe ♥
        </Text>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Hero
  hero: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl + spacing.lg,
    alignItems: "center",
    overflow: "hidden",
  },
  // 220 / -60 / 200 / -40 are decorative orb sizes/offsets, not spacing tokens.
  orbA: {
    position: "absolute",
    width: 220, height: 220, borderRadius: 110,
    backgroundColor: "rgba(189, 31, 184, 0.18)",
    top: -60, right: -60,
  },
  orbB: {
    position: "absolute",
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: "rgba(107, 9, 156, 0.22)",
    top: 40, left: -40,
  },
  heroTopRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xl,
  },
  heroIconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.10)",
    alignItems: "center", justifyContent: "center",
  },
  heroTitle: {
    color: "#fff", fontSize: 16, fontFamily: "Raleway_600SemiBold", letterSpacing: 0.3,
  },

  avatarWrap: {
    width: 112, height: 112,
    alignItems: "center", justifyContent: "center",
    marginBottom: spacing.lg,
  },
  avatarGlow: {
    position: "absolute",
    width: 112, height: 112, borderRadius: 56,
    backgroundColor: "#BD1FB8",
  },
  avatarRing: {
    width: 100, height: 100, borderRadius: 50,
    alignItems: "center", justifyContent: "center",
    padding: 3,
  },
  avatar: {
    width: 94, height: 94, borderRadius: 47,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 32, fontFamily: "Raleway_700Bold", letterSpacing: 1 },

  headerName: { color: "#fff", fontSize: 22, fontFamily: "Raleway_700Bold", marginTop: spacing.xs },
  headerEmail: { color: "rgba(255,255,255,0.72)", fontSize: 13, marginTop: spacing.xs, fontFamily: "Raleway_400Regular" },

  heroBadges: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  badgeText: { fontSize: 12, fontFamily: "Raleway_600SemiBold", letterSpacing: 0.2 },

  // IBAN tile
  ibanCard: {
    marginHorizontal: spacing.xl,
    marginTop: -spacing.xxl,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  ibanLeft: { flex: 1, minWidth: 0 },
  ibanLabel: { fontSize: 11, fontFamily: "Raleway_600SemiBold", letterSpacing: 1.2, marginBottom: spacing.xs },
  ibanValue: { fontSize: 15, fontFamily: "Raleway_600SemiBold", letterSpacing: 0.6 },
  ibanBtn: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },

  // Quick actions
  quickRow: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  quickItem: { flex: 1, alignItems: "center", gap: spacing.sm },
  quickIcon: {
    width: 52, height: 52, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
  },
  quickLabel: { fontSize: 11, fontFamily: "Raleway_600SemiBold", textAlign: "center" },

  // Stats
  statsCard: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.xl,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "stretch",
  },
  statItem: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xs },
  statLabel: { fontSize: 11, fontFamily: "Raleway_500Medium", letterSpacing: 0.4, marginBottom: spacing.sm },
  statValue: { fontSize: 17, fontFamily: "Raleway_700Bold" },
  statDivider: { width: 1, marginVertical: spacing.xs },

  // Sections
  sectionPad: { paddingHorizontal: spacing.xl, marginTop: spacing.xxl },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sectionTitle: { fontSize: 16, fontFamily: "Raleway_700Bold" },
  sectionMeta: { fontSize: 12, fontFamily: "Raleway_500Medium" },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Raleway_600SemiBold",
    letterSpacing: 1.4,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },

  // Savings
  savingsCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: spacing.lg,
  },
  savingsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  savingsIcon: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: "rgba(189, 31, 184, 0.16)",
    alignItems: "center", justifyContent: "center",
  },
  savingsTitle: { fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  savingsProgress: { fontSize: 12, marginTop: 2, fontFamily: "Raleway_400Regular" },
  savingsPct: { fontSize: 22, fontFamily: "Raleway_700Bold" },
  progressTrack: { height: 8, borderRadius: 999, overflow: "hidden" },
  progressBar: { height: 8, borderRadius: 999 },
  savingsHint: {
    marginTop: spacing.md,
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
  },

  // Menu
  menuCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  menuItem: { flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: spacing.md },
  menuItemBorder: { borderBottomWidth: 1 },
  menuIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  menuInfo: { flex: 1, minWidth: 0 },
  menuLabel: { fontSize: 14.5, fontFamily: "Raleway_600SemiBold" },
  menuDesc: { fontSize: 12, marginTop: 2, fontFamily: "Raleway_400Regular" },

  // Logout & footer
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: 14,
    paddingVertical: spacing.md + 2,
    borderWidth: 1,
    backgroundColor: "transparent",
  },
  logoutText: { fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  footNote: {
    textAlign: "center",
    fontSize: 11,
    marginTop: spacing.lg,
    fontFamily: "Raleway_500Medium",
    letterSpacing: 0.3,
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
  fieldError: { color: "#f87171", fontSize: 12, marginTop: spacing.sm, fontFamily: "Raleway_500Medium" },
});
