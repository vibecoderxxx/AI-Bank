import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { haptics } from "@/lib/haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Phase = "scanning" | "verifying" | "success" | "failed";

interface Props {
  visible: boolean;
  amount: number;
  recipientName: string;
  recipientIban?: string;
  recipientPhone?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function FaceIdModal({
  visible,
  amount,
  recipientName,
  recipientIban,
  recipientPhone,
  onSuccess,
  onCancel,
}: Props) {
  const [phase, setPhase] = useState<Phase>("scanning");
  const ringSpin = useRef(new Animated.Value(0)).current;
  const scanLine = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  // Reset whenever the modal opens
  useEffect(() => {
    if (!visible) return;
    setPhase("scanning");
    ringSpin.setValue(0);
    scanLine.setValue(0);
    pulse.setValue(0);
    checkScale.setValue(0);

    // Continuous animations
    const ring = Animated.loop(
      Animated.timing(ringSpin, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const scan = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLine, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(scanLine, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    const puls = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.in(Easing.ease), useNativeDriver: true }),
      ]),
    );
    ring.start();
    scan.start();
    puls.start();

    // Phase progression: scanning -> verifying -> success
    const t1 = setTimeout(() => {
      setPhase("verifying");
      haptics.tap();
    }, 1400);
    const t2 = setTimeout(() => {
      setPhase("success");
      haptics.unlock();
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }).start();
    }, 2400);
    const t3 = setTimeout(() => {
      onSuccess();
    }, 3300);

    return () => {
      ring.stop();
      scan.stop();
      puls.stop();
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [visible, ringSpin, scanLine, pulse, checkScale, onSuccess]);

  const ringRotate = ringSpin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const scanY = scanLine.interpolate({ inputRange: [0, 1], outputRange: [-70, 70] });
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });

  const title =
    phase === "success" ? "Identity verified"
    : phase === "verifying" ? "Verifying…"
    : "Look at the camera";

  const subtitle =
    phase === "success"
      ? `Releasing €${amount.toFixed(2)} to ${recipientName}`
      : `Confirming €${amount.toFixed(2)} to ${recipientName}`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.faceWrap}>
            {/* Outer pulsing halo */}
            <Animated.View
              style={[
                styles.halo,
                { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
              ]}
            />

            {/* Spinning gradient ring */}
            <Animated.View style={{ transform: [{ rotate: ringRotate }] }}>
              <LinearGradient
                colors={["#6B099C", "#BD1FB8", "#d048cb", "#BD1FB8", "#6B099C"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ring}
              >
                <View style={styles.ringInner} />
              </LinearGradient>
            </Animated.View>

            {/* Centered face icon + scan-line */}
            <View style={styles.faceCenter} pointerEvents="none">
              {phase === "success" ? (
                <Animated.View style={{ transform: [{ scale: checkScale }] }}>
                  <View style={styles.successCircle}>
                    <Feather name="check" size={42} color="#10b981" />
                  </View>
                </Animated.View>
              ) : (
                <>
                  <FaceMask />
                  <View style={styles.scanWindow}>
                    <Animated.View style={[styles.scanLine, { transform: [{ translateY: scanY }] }]}>
                      <LinearGradient
                        colors={["rgba(34,211,238,0)", "#22d3ee", "rgba(34,211,238,0)"]}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={StyleSheet.absoluteFill}
                      />
                    </Animated.View>
                  </View>
                </>
              )}
            </View>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          {(recipientIban || recipientPhone) && (
            <View style={styles.detailsCard}>
              {recipientIban ? (
                <View style={styles.detailRow}>
                  <Feather name="credit-card" size={12} color="rgba(255,255,255,0.5)" />
                  <Text style={styles.detailText} numberOfLines={1}>{recipientIban}</Text>
                </View>
              ) : null}
              {recipientPhone ? (
                <View style={styles.detailRow}>
                  <Feather name="phone" size={12} color="rgba(255,255,255,0.5)" />
                  <Text style={styles.detailText}>{recipientPhone}</Text>
                </View>
              ) : null}
            </View>
          )}

          <View style={styles.dotsRow}>
            <View style={[styles.dot, phase !== "scanning" && styles.dotDone]} />
            <View style={[styles.dot, (phase === "verifying" || phase === "success") && styles.dotDone]} />
            <View style={[styles.dot, phase === "success" && styles.dotDone]} />
          </View>

          {phase !== "success" && (
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [styles.cancelBtn, pressed && { opacity: 0.6 }]}
              hitSlop={10}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

function FaceMask() {
  // Simple stylized face outline drawn with Views
  return (
    <View style={faceStyles.wrap}>
      <View style={faceStyles.head} />
      <View style={[faceStyles.eye, { left: 28 }]} />
      <View style={[faceStyles.eye, { right: 28 }]} />
      <View style={faceStyles.mouth} />
    </View>
  );
}

const faceStyles = StyleSheet.create({
  wrap: { width: 110, height: 110, alignItems: "center", justifyContent: "center" },
  head: {
    position: "absolute",
    width: 90,
    height: 110,
    borderRadius: 45,
    borderWidth: 2.5,
    borderColor: "rgba(255,255,255,0.85)",
  },
  eye: {
    position: "absolute",
    top: 42,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fff",
  },
  mouth: {
    position: "absolute",
    bottom: 30,
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.85)",
  },
});

const RING_SIZE = 200;
const RING_THICKNESS = 4;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(5,2,12,0.86)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xxl,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#150b2a",
    borderRadius: 28,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.xl,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    ...Platform.select({
      web: { boxShadow: "0 20px 60px rgba(0,0,0,0.5)" } as any,
      default: { shadowColor: "#000", shadowOpacity: 0.5, shadowRadius: 30, shadowOffset: { width: 0, height: 18 } },
    }),
  },
  faceWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  halo: {
    position: "absolute",
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    backgroundColor: "rgba(168,85,247,0.35)",
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    justifyContent: "center",
    alignItems: "center",
  },
  ringInner: {
    width: RING_SIZE - RING_THICKNESS * 2,
    height: RING_SIZE - RING_THICKNESS * 2,
    borderRadius: (RING_SIZE - RING_THICKNESS * 2) / 2,
    backgroundColor: "#150b2a",
  },
  faceCenter: {
    position: "absolute",
    width: RING_SIZE,
    height: RING_SIZE,
    justifyContent: "center",
    alignItems: "center",
  },
  scanWindow: {
    position: "absolute",
    width: 120,
    height: 140,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  scanLine: {
    width: 120,
    height: 3,
    borderRadius: 2,
  },
  successCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(16,185,129,0.18)",
    borderWidth: 2,
    borderColor: "#10b981",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Raleway_700Bold",
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  subtitle: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 13,
    fontFamily: "Raleway_500Medium",
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  dotsRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.lg },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  dotDone: { backgroundColor: "#22d3ee" },
  detailsCard: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
    gap: 6,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
    flexShrink: 1,
  },
  cancelBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.xxl },
  cancelText: { color: "rgba(255,255,255,0.7)", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
});
