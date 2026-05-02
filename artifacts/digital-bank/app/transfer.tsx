import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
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

import { useBankData } from "@/context/BankContext";
import { useColors } from "@/hooks/useColors";

const RECENT_CONTACTS = [
  { id: "1", name: "Sarah Lim",   initials: "SL", bank: "Maybank" },
  { id: "2", name: "Rajan Kumar", initials: "RK", bank: "CIMB" },
  { id: "3", name: "Wei Chen",    initials: "WC", bank: "Public Bank" },
  { id: "4", name: "Aisha B.",    initials: "AB", bank: "RHB" },
];

const QUICK_AMOUNTS = [50, 100, 200, 500];

export default function TransferScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, addTransaction } = useBankData();
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState("");
  const [selectedContact, setSelectedContact] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const handleTransfer = () => {
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid transfer amount.");
      return;
    }
    if (!recipient && !selectedContact) {
      Alert.alert("No Recipient", "Please select or enter a recipient.");
      return;
    }
    if (numAmount > data.balance) {
      Alert.alert("Insufficient Balance", "You don't have enough balance for this transfer.");
      return;
    }

    setIsProcessing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    setTimeout(() => {
      const contact = RECENT_CONTACTS.find((c) => c.id === selectedContact);
      addTransaction({
        type: "debit",
        title: contact ? contact.name : recipient,
        description: note || "Transfer",
        amount: -numAmount,
        category: "Transfer",
        icon: "send",
      });
      setIsProcessing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Transfer Successful", `€${numAmount.toFixed(2)} sent successfully!`, [
        { text: "Done", onPress: () => router.back() },
      ]);
    }, 1500);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomPadding + 20 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Amount */}
      <View style={[styles.amountSection, { backgroundColor: "#1a0a3d" }]}>
        <Text style={styles.amountLabel}>Amount to Transfer</Text>
        <View style={styles.amountRow}>
          <Text style={styles.currency}>€</Text>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            placeholderTextColor="rgba(255,255,255,0.35)"
            keyboardType="decimal-pad"
            style={styles.amountInput}
          />
        </View>
        <Text style={styles.balanceHint}>
          Available: €{data.balance.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
        </Text>
        <View style={styles.quickAmounts}>
          {QUICK_AMOUNTS.map((a) => (
            <TouchableOpacity
              key={a}
              onPress={() => setAmount(a.toString())}
              style={[styles.quickAmount, { backgroundColor: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.15)", borderWidth: 1 }]}
            >
              <Text style={styles.quickAmountText}>+{a}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent Contacts */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent</Text>
        <View style={styles.contactsRow}>
          {RECENT_CONTACTS.map((contact) => (
            <TouchableOpacity
              key={contact.id}
              onPress={() => {
                setSelectedContact(contact.id);
                setRecipient(contact.name);
                Haptics.selectionAsync();
              }}
              style={styles.contactItem}
            >
              <View
                style={[
                  styles.contactAvatar,
                  {
                    backgroundColor:
                      selectedContact === contact.id ? colors.primary : colors.secondary,
                    borderWidth: selectedContact === contact.id ? 2 : 0,
                    borderColor: colors.primary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.contactInitials,
                    { color: selectedContact === contact.id ? "#fff" : colors.mutedForeground },
                  ]}
                >
                  {contact.initials}
                </Text>
              </View>
              <Text style={[styles.contactName, { color: colors.foreground }]}>{contact.name.split(" ")[0]}</Text>
              <Text style={[styles.contactBank, { color: colors.mutedForeground }]}>{contact.bank}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recipient */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recipient Details</Text>
        <View style={[styles.inputGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="user" size={18} color={colors.mutedForeground} />
          <TextInput
            value={recipient}
            onChangeText={(t) => { setRecipient(t); setSelectedContact(null); }}
            placeholder="Account number or name"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.textInput, { color: colors.foreground }]}
          />
        </View>
        <View style={[styles.inputGroup, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 10 }]}>
          <Feather name="file-text" size={18} color={colors.mutedForeground} />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Note (optional)"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.textInput, { color: colors.foreground }]}
          />
        </View>
      </View>

      {/* Transfer Button */}
      <View style={styles.section}>
        <TouchableOpacity
          onPress={handleTransfer}
          disabled={isProcessing}
          style={[styles.transferBtn, { backgroundColor: isProcessing ? colors.secondary : colors.primary }]}
        >
          {isProcessing ? (
            <Text style={[styles.transferBtnText, { color: colors.mutedForeground }]}>Processing...</Text>
          ) : (
            <>
              <Feather name="send" size={20} color="#fff" />
              <Text style={styles.transferBtnText}>Transfer Now</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  amountSection: { padding: 24, alignItems: "center" },
  amountLabel: { color: "rgba(255,255,255,0.6)", fontSize: 14, marginBottom: 12, fontFamily: "Raleway_400Regular" },
  amountRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  currency: { color: "#fff", fontSize: 28, fontFamily: "Raleway_600SemiBold" },
  amountInput: { color: "#fff", fontSize: 48, fontFamily: "Raleway_700Bold", minWidth: 120 },
  balanceHint: { color: "rgba(255,255,255,0.45)", fontSize: 13, marginTop: 8, fontFamily: "Raleway_400Regular" },
  quickAmounts: { flexDirection: "row", gap: 10, marginTop: 16 },
  quickAmount: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20 },
  quickAmountText: { color: "#fff", fontSize: 14, fontFamily: "Raleway_500Medium" },
  section: { paddingHorizontal: 20, marginTop: 24 },
  sectionTitle: { fontSize: 16, fontFamily: "Raleway_600SemiBold", marginBottom: 12 },
  contactsRow: { flexDirection: "row", justifyContent: "space-around" },
  contactItem: { alignItems: "center", gap: 6 },
  contactAvatar: { width: 54, height: 54, borderRadius: 27, justifyContent: "center", alignItems: "center" },
  contactInitials: { fontSize: 16, fontFamily: "Raleway_700Bold" },
  contactName: { fontSize: 12, fontFamily: "Raleway_500Medium" },
  contactBank: { fontSize: 11 },
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderWidth: 1,
  },
  textInput: { flex: 1, fontSize: 15, fontFamily: "Raleway_400Regular" },
  transferBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  transferBtnText: { color: "#fff", fontSize: 17, fontFamily: "Raleway_600SemiBold" },
});
