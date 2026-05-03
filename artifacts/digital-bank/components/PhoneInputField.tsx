import { spacing } from "@/constants/colors";
import { haptics } from "@/lib/haptics";
import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type Country = {
  code: string;
  name: string;
  dial: string;
  flag: string;
};

export const COUNTRIES: Country[] = [
  { code: "NL", name: "Netherlands", dial: "+31", flag: "🇳🇱" },
  { code: "BE", name: "Belgium", dial: "+32", flag: "🇧🇪" },
  { code: "DE", name: "Germany", dial: "+49", flag: "🇩🇪" },
  { code: "FR", name: "France", dial: "+33", flag: "🇫🇷" },
  { code: "ES", name: "Spain", dial: "+34", flag: "🇪🇸" },
  { code: "IT", name: "Italy", dial: "+39", flag: "🇮🇹" },
  { code: "PT", name: "Portugal", dial: "+351", flag: "🇵🇹" },
  { code: "IE", name: "Ireland", dial: "+353", flag: "🇮🇪" },
  { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
  { code: "AT", name: "Austria", dial: "+43", flag: "🇦🇹" },
  { code: "CH", name: "Switzerland", dial: "+41", flag: "🇨🇭" },
  { code: "PL", name: "Poland", dial: "+48", flag: "🇵🇱" },
  { code: "SE", name: "Sweden", dial: "+46", flag: "🇸🇪" },
  { code: "NO", name: "Norway", dial: "+47", flag: "🇳🇴" },
  { code: "DK", name: "Denmark", dial: "+45", flag: "🇩🇰" },
  { code: "FI", name: "Finland", dial: "+358", flag: "🇫🇮" },
  { code: "LU", name: "Luxembourg", dial: "+352", flag: "🇱🇺" },
  { code: "CZ", name: "Czechia", dial: "+420", flag: "🇨🇿" },
  { code: "GR", name: "Greece", dial: "+30", flag: "🇬🇷" },
  { code: "RO", name: "Romania", dial: "+40", flag: "🇷🇴" },
  { code: "HU", name: "Hungary", dial: "+36", flag: "🇭🇺" },
  { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
  { code: "CA", name: "Canada", dial: "+1", flag: "🇨🇦" },
  { code: "AU", name: "Australia", dial: "+61", flag: "🇦🇺" },
  { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
];

export const DEFAULT_COUNTRY: Country = COUNTRIES[0];

export function findCountryByCode(code: string): Country {
  return COUNTRIES.find((c) => c.code === code) ?? DEFAULT_COUNTRY;
}

/** Group local digits into "6 12 34 56 78" style chunks for readability. */
export function formatLocal(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (!d) return "";
  if (d.length <= 1) return d;
  // First "trunk" digit, then pairs.
  const head = d.slice(0, 1);
  const rest = d.slice(1);
  const pairs = rest.match(/.{1,2}/g) ?? [];
  return [head, ...pairs].join(" ");
}

type Props = {
  country: Country;
  onCountryChange: (c: Country) => void;
  value: string; // local digits only (no dial code, no spaces)
  onChangeText: (digits: string) => void;
  label?: string;
  placeholder?: string;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
};

export function PhoneInputField({
  country,
  onCountryChange,
  value,
  onChangeText,
  label = "Mobile number",
  placeholder = "6 12 34 56 78",
  autoFocus,
  onSubmitEditing,
}: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const insets = useSafeAreaInsets();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dial.includes(q) ||
        c.code.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={styles.countryChip}
          activeOpacity={0.75}
          onPress={() => {
            haptics.tap();
            setPickerOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Country code, currently ${country.name} ${country.dial}. Tap to change.`}
        >
          <Text style={styles.flag}>{country.flag}</Text>
          <Text style={styles.dial}>{country.dial}</Text>
          <Feather name="chevron-down" size={14} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          value={formatLocal(value)}
          onChangeText={(t) => onChangeText(t.replace(/\D/g, ""))}
          placeholder={placeholder}
          placeholderTextColor="rgba(255,255,255,0.3)"
          keyboardType="phone-pad"
          inputMode="tel"
          autoComplete="tel-national"
          textContentType="telephoneNumber"
          autoFocus={autoFocus}
          autoCorrect={false}
          maxLength={20}
          returnKeyType="done"
          onSubmitEditing={onSubmitEditing}
        />
      </View>

      <Modal
        visible={pickerOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setPickerOpen(false)}>
          <Pressable
            style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Select country</Text>

            <View style={styles.searchWrap}>
              <Feather name="search" size={16} color="rgba(255,255,255,0.5)" />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder="Search by name or code"
                placeholderTextColor="rgba(255,255,255,0.35)"
                autoCorrect={false}
                autoCapitalize="none"
              />
            </View>

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.code}
              keyboardShouldPersistTaps="handled"
              ItemSeparatorComponent={() => <View style={styles.sep} />}
              style={{ maxHeight: 420 }}
              renderItem={({ item }) => {
                const selected = item.code === country.code;
                return (
                  <TouchableOpacity
                    style={styles.itemRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      haptics.tap();
                      onCountryChange(item);
                      setQuery("");
                      setPickerOpen(false);
                    }}
                  >
                    <Text style={styles.itemFlag}>{item.flag}</Text>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemDial}>{item.dial}</Text>
                    {selected && (
                      <Feather name="check" size={16} color="#fff" style={{ marginLeft: spacing.sm }} />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  fieldLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
    letterSpacing: 0.2,
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: spacing.sm,
  },
  countryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 14,
    minHeight: 52,
  },
  flag: { fontSize: 18 },
  dial: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Raleway_600SemiBold",
  },
  input: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm,
    color: "#fff",
    fontSize: 16,
    fontFamily: "Raleway_500Medium",
    letterSpacing: 0.5,
    minHeight: 52,
  },

  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#160922",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginBottom: spacing.lg,
  },
  sheetTitle: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Raleway_700Bold",
    marginBottom: spacing.md,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === "ios" ? 10 : 4,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    color: "#fff",
    fontSize: 14,
    fontFamily: "Raleway_500Medium",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  itemFlag: { fontSize: 22 },
  itemName: { flex: 1, color: "#fff", fontSize: 15, fontFamily: "Raleway_500Medium" },
  itemDial: { color: "rgba(255,255,255,0.6)", fontSize: 14, fontFamily: "Raleway_500Medium" },
  sep: { height: 1, backgroundColor: "rgba(255,255,255,0.05)" },
});
