import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBankData } from "@/context/BankContext";
import { useColors } from "@/hooks/useColors";

const CARD_THEMES: { base: [string, string]; accent: string }[] = [
  { base: ["#4a0a6a", "#0a0612"], accent: "#BD1FB8" },
  { base: ["#0e3a4a", "#0a0612"], accent: "#22d3ee" },
  { base: ["#3a1240", "#0a0612"], accent: "#ec4899" },
  { base: ["#0d3b2e", "#0a0612"], accent: "#10b981" },
];

interface CardModel {
  id: string;
  name: string;
  cardholder: string;
  number: string;
  last4: string;
  expiry: string;
  balance: number;
  type: "visa" | "mastercard";
  frozen: boolean;
  pin: string;
  onlinePay: boolean;
  overseas: boolean;
  dailyLimit: number;
}

function BankCard({
  card,
  theme,
  balanceVisible,
  scrollX,
  index,
  cardWidth,
  snap,
}: {
  card: CardModel;
  theme: (typeof CARD_THEMES)[number];
  balanceVisible: boolean;
  scrollX: Animated.Value;
  index: number;
  cardWidth: number;
  snap: number;
}) {
  const inputRange = [(index - 1) * snap, index * snap, (index + 1) * snap];
  const scale = scrollX.interpolate({
    inputRange,
    outputRange: [0.88, 1, 0.88],
    extrapolate: "clamp",
  });
  const opacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.55, 1, 0.55],
    extrapolate: "clamp",
  });
  const rotateY = scrollX.interpolate({
    inputRange,
    outputRange: ["8deg", "0deg", "-8deg"],
    extrapolate: "clamp",
  });
  const translateY = scrollX.interpolate({
    inputRange,
    outputRange: [12, 0, 12],
    extrapolate: "clamp",
  });

  return (
    <Animated.View
      style={[
        styles.cardOuter,
        {
          width: cardWidth,
          opacity,
          transform: [{ perspective: 900 }, { scale }, { rotateY }, { translateY }],
        },
      ]}
    >
      <View style={styles.card}>
        <LinearGradient
          colors={theme.base}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cornerGlowTL}
        />
        <LinearGradient
          colors={[theme.accent + "55", "rgba(255,255,255,0)"]}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.cornerGlowTR}
        />
        <LinearGradient
          colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.08)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cornerGlowBR}
        />

        <View style={styles.cardTop}>
          <View>
            <Text style={styles.cardName}>{card.name}</Text>
            {card.frozen && (
              <View style={styles.frozenBadge}>
                <Feather name="lock" size={10} color="#fff" />
                <Text style={styles.frozenText}>Frozen</Text>
              </View>
            )}
          </View>
          <View style={styles.cardBrand}>
            {card.type === "visa" ? (
              <Text style={styles.visaText}>VISA</Text>
            ) : (
              <View style={styles.mastercardCircles}>
                <View style={[styles.mcCircle, { backgroundColor: "#eb001b" }]} />
                <View style={[styles.mcCircle, { backgroundColor: "#f79e1b", marginLeft: -10 }]} />
              </View>
            )}
          </View>
        </View>

        <View style={styles.cardMiddle}>
          <View style={styles.chip}>
            <View style={styles.chipInner} />
          </View>
          <Text style={styles.cardNumber}>•••• •••• •••• {card.last4}</Text>
        </View>

        <View style={styles.cardBottom}>
          <View>
            <Text style={styles.cardLabel}>Balance</Text>
            <Text style={styles.cardBalance}>
              €{balanceVisible ? card.balance.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : "••••••"}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.cardLabel}>Expires</Text>
            <Text style={styles.cardExpiry}>{card.expiry}</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

export default function CardsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, balanceVisible } = useBankData();
  const [cards, setCards] = useState<CardModel[]>(() =>
    data.cards.map((c, i) => ({
      ...c,
      pin: (c as Partial<CardModel>).pin ?? ["4192", "8073"][i % 2],
      onlinePay: (c as Partial<CardModel>).onlinePay ?? true,
      overseas: (c as Partial<CardModel>).overseas ?? false,
      dailyLimit: (c as Partial<CardModel>).dailyLimit ?? 2500,
    })),
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [limitsCardId, setLimitsCardId] = useState<string | null>(null);
  const [pinCardId, setPinCardId] = useState<string | null>(null);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [replaceCardId, setReplaceCardId] = useState<string | null>(null);
  const [replaceReason, setReplaceReason] = useState<"lost" | "stolen" | "damaged" | "expired">("damaged");
  const [orderedCards, setOrderedCards] = useState<Set<string>>(new Set());

  const screenW = Dimensions.get("window").width;
  const cardWidth = Math.min(screenW, 440) - 56;
  const sidePad = (Math.min(screenW, 440) - cardWidth) / 2;
  const snap = cardWidth + 14;

  const scrollX = useRef(new Animated.Value(0)).current;

  // 67/34 are raw web fallbacks emulating iOS safe-area insets, not spacing-scale tokens.
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const toggleFreeze = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, frozen: !c.frozen } : c)));
  };

  const updateCard = (id: string, patch: Partial<CardModel>) => {
    Haptics.selectionAsync();
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleViewPin = (card: CardModel) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      `${card.name} PIN`,
      `Your 4-digit PIN is ${card.pin}.\n\nKeep it private — we'll never ask for it.`,
      [{ text: "Got it" }],
    );
  };

  const handleToggleOnlinePay = (card: CardModel) => {
    const next = !card.onlinePay;
    updateCard(card.id, { onlinePay: next });
    Alert.alert("Online Payments", next ? "Online payments enabled." : "Online payments disabled.");
  };

  const handleToggleOverseas = (card: CardModel) => {
    const next = !card.overseas;
    updateCard(card.id, { overseas: next });
    Alert.alert("Overseas Spending", next ? "Overseas spending enabled." : "Overseas spending disabled.");
  };

  const handleLimits = (card: CardModel) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLimitsCardId(card.id);
  };

  const handleChangePin = (card: CardModel) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setNewPin("");
    setConfirmPin("");
    setPinError(null);
    setPinCardId(card.id);
  };

  const submitNewPin = () => {
    if (!/^\d{4}$/.test(newPin)) { setPinError("PIN must be 4 digits"); return; }
    if (newPin !== confirmPin) { setPinError("PINs do not match"); return; }
    if (pinCardId) updateCard(pinCardId, { pin: newPin });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setPinCardId(null);
  };

  const handleReplace = (card: CardModel) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setReplaceReason("damaged");
    setReplaceCardId(card.id);
  };

  const confirmReplace = () => {
    if (!replaceCardId) return;
    setOrderedCards((prev) => new Set(prev).add(replaceCardId));
    if (replaceReason === "lost" || replaceReason === "stolen") {
      setCards((prev) => prev.map((c) => (c.id === replaceCardId ? { ...c, frozen: true } : c)));
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setReplaceCardId(null);
  };

  const limitsCard = cards.find((c) => c.id === limitsCardId) ?? null;
  const closeLimits = () => setLimitsCardId(null);
  const pickLimit = (value: number) => {
    if (limitsCardId) updateCard(limitsCardId, { dailyLimit: value });
    closeLimits();
  };

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / snap);
    if (idx !== activeIdx) {
      setActiveIdx(idx);
      Haptics.selectionAsync();
    }
  };

  const activeCard = cards[activeIdx] ?? cards[0];
  const activeTheme = CARD_THEMES[activeIdx % CARD_THEMES.length];

  return (
    <>
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      // +90 reserves room for the floating tab bar above the bottom safe-area; layout offset.
      contentContainerStyle={{ paddingBottom: bottomPadding + 90 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: topPadding + spacing.lg }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Cards</Text>
      </View>

      {/* Swipeable card carousel */}
      <View style={styles.carouselWrap}>
        <Animated.ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={snap}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: sidePad }}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true },
          )}
          scrollEventThrottle={16}
          onMomentumScrollEnd={onMomentumEnd}
        >
          {cards.map((card, i) => (
            <BankCard
              key={card.id}
              card={card}
              theme={CARD_THEMES[i % CARD_THEMES.length]}
              balanceVisible={balanceVisible}
              scrollX={scrollX}
              index={i}
              cardWidth={cardWidth}
              snap={snap}
            />
          ))}
        </Animated.ScrollView>

        {/* Dot indicator */}
        <View style={styles.dotsRow}>
          {cards.map((_, i) => {
            const dotInputRange = [(i - 1) * snap, i * snap, (i + 1) * snap];
            const dotW = scrollX.interpolate({
              inputRange: dotInputRange,
              outputRange: [6, 22, 6],
              extrapolate: "clamp",
            });
            const dotOp = scrollX.interpolate({
              inputRange: dotInputRange,
              outputRange: [0.3, 1, 0.3],
              extrapolate: "clamp",
            });
            return (
              <Animated.View
                key={i}
                style={[
                  styles.dot,
                  { width: dotW, opacity: dotOp, backgroundColor: CARD_THEMES[i % CARD_THEMES.length].accent },
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Active card controls */}
      <View style={{ paddingHorizontal: spacing.xl }}>
        <View style={[styles.controlsCard, { backgroundColor: "#7373730a", borderColor: colors.border }]}>
          <View style={styles.controlsHeaderRow}>
            <Text style={[styles.controlsTitle, { color: colors.foreground }]}>
              {activeCard.name}
            </Text>
            <Text style={[styles.controlsLast4, { color: colors.mutedForeground }]}>
              •••• {activeCard.last4}
            </Text>
          </View>

          <View style={styles.controlRow}>
            <View style={styles.controlLeft}>
              <View
                style={[
                  styles.controlIcon,
                  { backgroundColor: activeCard.frozen ? "rgba(239,68,68,0.15)" : "rgba(16,185,129,0.15)" },
                ]}
              >
                <Feather
                  name={activeCard.frozen ? "lock" : "unlock"}
                  size={18}
                  color={activeCard.frozen ? "#ef4444" : "#10b981"}
                />
              </View>
              <View>
                <Text style={[styles.controlLabel, { color: colors.foreground }]}>
                  {activeCard.frozen ? "Card Frozen" : "Card Active"}
                </Text>
                <Text style={[styles.controlDesc, { color: colors.mutedForeground }]}>
                  {activeCard.frozen ? "Tap to unfreeze" : "Tap to freeze"}
                </Text>
              </View>
            </View>
            <Switch
              value={!activeCard.frozen}
              onValueChange={() => toggleFreeze(activeCard.id)}
              trackColor={{ false: "rgba(239,68,68,0.4)", true: "rgba(16,185,129,0.4)" }}
              thumbColor={activeCard.frozen ? "#ef4444" : "#10b981"}
            />
          </View>

          <View style={styles.quickControls}>
            {([
              { icon: "eye-off", label: "View PIN", onPress: () => handleViewPin(activeCard), active: true },
              { icon: "key", label: "Change PIN", onPress: () => handleChangePin(activeCard), active: true },
              { icon: "globe", label: "Online Pay", onPress: () => handleToggleOnlinePay(activeCard), active: activeCard.onlinePay },
              { icon: "map-pin", label: "Overseas", onPress: () => handleToggleOverseas(activeCard), active: activeCard.overseas },
              { icon: "settings", label: "Limits", onPress: () => handleLimits(activeCard), active: true },
              { icon: "refresh-ccw", label: "Replace", onPress: () => handleReplace(activeCard), active: true },
            ] as const).map((ctrl) => (
              <TouchableOpacity key={ctrl.label} style={styles.quickControlItem} onPress={ctrl.onPress} activeOpacity={0.7}>
                <View style={[styles.quickControlIcon, { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", opacity: ctrl.active ? 1 : 0.45 }]}>
                  <Feather name={ctrl.icon as any} size={18} color="#ffffff" />
                </View>
                <Text style={[styles.quickControlLabel, { color: colors.mutedForeground }]} numberOfLines={1}>{ctrl.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {orderedCards.has(activeCard.id) && (
            <View style={styles.orderedBanner}>
              <Feather name="package" size={14} color="#10b981" />
              <Text style={styles.orderedText}>New card ordered — arrives in 3–5 business days</Text>
            </View>
          )}
        </View>
      </View>

      {/* Cashback Section */}
      <View style={styles.sectionPad}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Cashback</Text>
        <View style={[styles.cashbackCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cashbackRow}>
            <View style={{ flex: 1, paddingRight: spacing.md }}>
              <Text style={[styles.cashbackTitle, { color: colors.foreground }]}>Overseas Cashback</Text>
              <Text style={[styles.cashbackDesc, { color: colors.mutedForeground }]}>
                Unlimited 1.2% on all overseas spend
              </Text>
            </View>
            <View style={[styles.cashbackBadge, { backgroundColor: "rgba(99,102,241,0.15)" }]}>
              <Text style={[styles.cashbackPct, { color: "#818cf8" }]}>1.2%</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>

    <Modal
      visible={limitsCard !== null}
      transparent
      animationType="fade"
      onRequestClose={closeLimits}
    >
      <Pressable style={styles.modalBackdrop} onPress={closeLimits}>
        <Pressable style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={(e) => e.stopPropagation()}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>Daily Spending Limit</Text>
          {limitsCard && (
            <Text style={[styles.modalSubtitle, { color: colors.mutedForeground }]}>
              Current limit: €{limitsCard.dailyLimit.toLocaleString("en-EU")}
            </Text>
          )}
          {[1000, 2500, 5000, 10000].map((amt) => {
            const selected = limitsCard?.dailyLimit === amt;
            return (
              <TouchableOpacity
                key={amt}
                style={[styles.modalOption, selected && styles.modalOptionSelected]}
                onPress={() => pickLimit(amt)}
                activeOpacity={0.7}
              >
                <Text style={[styles.modalOptionText, { color: colors.foreground }]}>
                  €{amt.toLocaleString("en-EU")}
                </Text>
                {selected && <Feather name="check" size={18} color="#ffffff" />}
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={styles.modalCancel} onPress={closeLimits} activeOpacity={0.7}>
            <Text style={[styles.modalCancelText, { color: colors.mutedForeground }]}>Cancel</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>

    <Modal visible={pinCardId !== null} transparent animationType="fade" onRequestClose={() => setPinCardId(null)}>
      <Pressable style={styles.modalBackdrop} onPress={() => setPinCardId(null)}>
        <Pressable style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={(e) => e.stopPropagation()}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>Change PIN</Text>
          <Text style={[styles.modalSubtitle, { color: colors.mutedForeground }]}>
            Set a new 4-digit PIN. Don't reuse a date of birth or 1234.
          </Text>
          <Text style={styles.pinFieldLabel}>New PIN</Text>
          <TextInput
            style={styles.pinInput}
            value={newPin}
            onChangeText={(t) => { setNewPin(t.replace(/\D/g, "").slice(0, 4)); setPinError(null); }}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            placeholder="••••"
            placeholderTextColor="rgba(255,255,255,0.25)"
          />
          <Text style={styles.pinFieldLabel}>Confirm new PIN</Text>
          <TextInput
            style={styles.pinInput}
            value={confirmPin}
            onChangeText={(t) => { setConfirmPin(t.replace(/\D/g, "").slice(0, 4)); setPinError(null); }}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            placeholder="••••"
            placeholderTextColor="rgba(255,255,255,0.25)"
          />
          {pinError && <Text style={styles.pinError}>{pinError}</Text>}
          <TouchableOpacity style={styles.primaryAction} onPress={submitNewPin} activeOpacity={0.85}>
            <Text style={styles.primaryActionText}>Save PIN</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.modalCancel} onPress={() => setPinCardId(null)} activeOpacity={0.7}>
            <Text style={[styles.modalCancelText, { color: colors.mutedForeground }]}>Cancel</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>

    <Modal visible={replaceCardId !== null} transparent animationType="fade" onRequestClose={() => setReplaceCardId(null)}>
      <Pressable style={styles.modalBackdrop} onPress={() => setReplaceCardId(null)}>
        <Pressable style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={(e) => e.stopPropagation()}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>Replace Card</Text>
          <Text style={[styles.modalSubtitle, { color: colors.mutedForeground }]}>
            Why do you need a new card? Lost or stolen cards are frozen immediately.
          </Text>
          <View style={styles.reasonRow}>
            {(["damaged", "lost", "stolen", "expired"] as const).map((r) => {
              const active = replaceReason === r;
              return (
                <TouchableOpacity
                  key={r}
                  onPress={() => setReplaceReason(r)}
                  style={[styles.reasonChip, active && styles.reasonChipActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.reasonChipText, active && styles.reasonChipTextActive]}>
                    {r[0].toUpperCase() + r.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={[styles.modalSubtitle, { color: colors.mutedForeground }]}>
            Ships free to your address on file. Arrives in 3–5 business days.
          </Text>
          <TouchableOpacity style={styles.primaryAction} onPress={confirmReplace} activeOpacity={0.85}>
            <Text style={styles.primaryActionText}>Order replacement</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.modalCancel} onPress={() => setReplaceCardId(null)} activeOpacity={0.7}>
            <Text style={[styles.modalCancelText, { color: colors.mutedForeground }]}>Cancel</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
  },
  title: { fontSize: 24, fontFamily: "Raleway_700Bold" },
  addCardBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  addCardText: { color: "#fff", fontSize: 13, fontFamily: "Raleway_500Medium" },

  carouselWrap: { paddingTop: spacing.lg, paddingBottom: spacing.md },
  cardOuter: { paddingRight: spacing.md },
  card: {
    borderRadius: 22,
    padding: spacing.xl,
    height: 210,
    justifyContent: "space-between",
    overflow: "hidden",
    backgroundColor: "#100620",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.45)",
  },
  cornerGlowTL: { position: "absolute", top: 0, left: 0, width: 180, height: 120 },
  cornerGlowTR: { position: "absolute", top: 0, right: 0, width: 220, height: 160 },
  cornerGlowBR: { position: "absolute", bottom: 0, right: 0, width: 160, height: 100 },

  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardName: { color: "rgba(255,255,255,0.92)", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  frozenBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 10,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    marginTop: spacing.xs,
    alignSelf: "flex-start",
  },
  frozenText: { color: "#fff", fontSize: 11, fontFamily: "Raleway_500Medium" },
  cardBrand: { alignItems: "flex-end" },
  visaText: { color: "#fff", fontSize: 22, fontFamily: "Raleway_700Bold", letterSpacing: 1, fontStyle: "italic" },
  mastercardCircles: { flexDirection: "row", alignItems: "center" },
  mcCircle: { width: 26, height: 26, borderRadius: 13, opacity: 0.92 },

  cardMiddle: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  chip: {
    width: 34,
    height: 26,
    borderRadius: 6,
    backgroundColor: "#d4af37",
    padding: spacing.xs,
  },
  chipInner: {
    flex: 1,
    borderRadius: 4,
    backgroundColor: "rgba(0,0,0,0.18)",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.25)",
  },
  cardNumber: { color: "rgba(255,255,255,0.85)", fontSize: 15, fontFamily: "Raleway_500Medium", letterSpacing: 2.5 },

  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  cardLabel: { color: "rgba(255,255,255,0.72)", fontSize: 10, marginBottom: spacing.xs, letterSpacing: 0.5 },
  cardBalance: { color: "#fff", fontSize: 18, fontFamily: "Raleway_700Bold" },
  cardExpiry: { color: "rgba(255,255,255,0.9)", fontSize: 13, fontFamily: "Raleway_500Medium" },

  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  dot: { height: 6, borderRadius: 3 },

  controlsCard: {
    borderRadius: 18,
    padding: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.xl,
    borderWidth: 1,
  },
  controlsHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  controlsTitle: { fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  controlsLast4: { fontSize: 12, fontFamily: "Raleway_500Medium", letterSpacing: 1 },
  controlRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  controlLeft: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  controlIcon: { width: 42, height: 42, borderRadius: 11, justifyContent: "center", alignItems: "center" },
  controlLabel: { fontSize: 14, fontFamily: "Raleway_500Medium" },
  controlDesc: { fontSize: 12, marginTop: spacing.xs },
  quickControls: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.md },
  quickControlItem: { alignItems: "center", gap: spacing.sm, width: "31%" },
  quickControlIcon: { width: 46, height: 46, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  quickControlLabel: { fontSize: 11, textAlign: "center" },
  orderedBanner: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.lg, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, backgroundColor: "rgba(16,185,129,0.12)", borderRadius: 10 },
  orderedText: { color: "#10b981", fontSize: 12, fontFamily: "Raleway_500Medium", flex: 1 },
  pinInput: { backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 12, paddingHorizontal: spacing.md, paddingVertical: spacing.md, color: "#fff", fontSize: 18, fontFamily: "Raleway_600SemiBold", letterSpacing: 8, textAlign: "center", marginTop: spacing.sm },
  pinError: { color: "#ef4444", fontSize: 12, fontFamily: "Raleway_500Medium", marginTop: spacing.sm, textAlign: "center" },
  pinFieldLabel: { color: "rgba(255,255,255,0.65)", fontSize: 12, fontFamily: "Raleway_500Medium", marginTop: spacing.md, textTransform: "uppercase", letterSpacing: 0.6 },
  reasonRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.md },
  reasonChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.04)" },
  reasonChipActive: { backgroundColor: "rgba(189,31,184,0.2)", borderColor: "#BD1FB8" },
  reasonChipText: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: "Raleway_500Medium" },
  reasonChipTextActive: { color: "#fff" },
  primaryAction: { backgroundColor: "#BD1FB8", borderRadius: 12, paddingVertical: spacing.md, alignItems: "center", marginTop: spacing.md },
  primaryActionText: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },

  sectionPad: { paddingHorizontal: spacing.xl, marginTop: spacing.xl },
  sectionTitle: { fontSize: 18, fontFamily: "Raleway_600SemiBold", marginBottom: spacing.md },
  cashbackCard: { borderRadius: 16, padding: spacing.lg, borderWidth: 1 },
  cashbackRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cashbackTitle: { fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  cashbackDesc: { fontSize: 12, marginTop: spacing.xs },
  cashbackBadge: { borderRadius: 12, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  cashbackPct: { fontSize: 20, fontFamily: "Raleway_700Bold" },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  modalSheet: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.xl,
  },
  modalTitle: { fontSize: 18, fontFamily: "Raleway_700Bold", marginBottom: spacing.xs },
  modalSubtitle: { fontSize: 13, fontFamily: "Raleway_400Regular", marginBottom: spacing.lg },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.xs,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  modalOptionSelected: {
    backgroundColor: "rgba(189,31,184,0.18)",
    borderColor: "rgba(189,31,184,0.45)",
  },
  modalOptionText: { fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  modalCancel: { alignItems: "center", paddingVertical: spacing.md, marginTop: spacing.xs },
  modalCancelText: { fontSize: 14, fontFamily: "Raleway_500Medium" },
});
