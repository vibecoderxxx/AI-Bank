import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Props = {
  /** Show / hide the blob. Mount/unmount is animated. */
  visible: boolean;
  /** Optional label under the orb. */
  label?: string;
};

const SIZE = 180; // base orb diameter

/**
 * Animated gradient "listening" indicator.
 *
 * Three concentric rings pulse outward (scale + fade), the inner orb
 * breathes, and a slow rotating gradient sheen gives it life. Designed
 * to overlay the center of the chat while the mic is recording.
 */
export function ListeningBlob({ visible, label = "Listening…" }: Props) {
  // Ring pulses — staggered so they ripple outward.
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;
  // Inner orb breath.
  const breath = useRef(new Animated.Value(0)).current;
  // Slow rotation for the sheen.
  const spin = useRef(new Animated.Value(0)).current;
  // Mount fade.
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      Animated.timing(appear, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
      return;
    }

    Animated.timing(appear, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const makeRing = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 1800,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );

    const ringAnims = [
      makeRing(ring1, 0),
      makeRing(ring2, 600),
      makeRing(ring3, 1200),
    ];
    ringAnims.forEach((a) => a.start());

    const breathAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    breathAnim.start();

    const spinAnim = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 6000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    spinAnim.start();

    return () => {
      ringAnims.forEach((a) => a.stop());
      breathAnim.stop();
      spinAnim.stop();
      ring1.setValue(0);
      ring2.setValue(0);
      ring3.setValue(0);
    };
  }, [visible, ring1, ring2, ring3, breath, spin, appear]);

  if (!visible) return null;

  const ringStyle = (val: Animated.Value) => ({
    opacity: val.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
    transform: [
      {
        scale: val.interpolate({ inputRange: [0, 1], outputRange: [0.9, 2.2] }),
      },
    ],
  });

  const orbScale = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.08],
  });
  const orbGlow = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0.95],
  });
  const sheenRotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View pointerEvents="none" style={styles.root}>
      <Animated.View style={[styles.center, { opacity: appear }]}>
        <View style={styles.stack}>
          {/* Outer pulsing rings */}
          <Animated.View style={[styles.ring, ringStyle(ring1)]}>
            <LinearGradient
              colors={["rgba(189,31,184,0.45)", "rgba(107,9,156,0)"]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
            />
          </Animated.View>
          <Animated.View style={[styles.ring, ringStyle(ring2)]}>
            <LinearGradient
              colors={["rgba(168,85,247,0.45)", "rgba(74,10,106,0)"]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
            />
          </Animated.View>
          <Animated.View style={[styles.ring, ringStyle(ring3)]}>
            <LinearGradient
              colors={["rgba(236,72,153,0.4)", "rgba(189,31,184,0)"]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
            />
          </Animated.View>

          {/* Soft outer glow */}
          <Animated.View
            style={[
              styles.glow,
              {
                opacity: orbGlow,
                transform: [{ scale: orbScale }],
              },
            ]}
          />

          {/* Inner breathing orb */}
          <Animated.View
            style={[styles.orb, { transform: [{ scale: orbScale }] }]}
          >
            <LinearGradient
              colors={["#ec4899", "#bd1fb8", "#6b099c"]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0.2, y: 0.1 }}
              end={{ x: 0.9, y: 1 }}
            />
            {/* Rotating sheen highlight */}
            <Animated.View
              style={[
                styles.sheen,
                { transform: [{ rotate: sheenRotate }] },
              ]}
            >
              <LinearGradient
                colors={[
                  "rgba(255,255,255,0)",
                  "rgba(255,255,255,0.35)",
                  "rgba(255,255,255,0)",
                ]}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
              />
            </Animated.View>
            {/* Top-left specular highlight */}
            <View style={styles.specular} />
          </Animated.View>
        </View>

        <Text style={styles.label}>{label}</Text>
        <Text style={styles.hint}>Speak now — tap the mic again to send</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  center: { alignItems: "center", justifyContent: "center" },
  stack: {
    width: SIZE,
    height: SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  glow: {
    position: "absolute",
    width: SIZE * 1.05,
    height: SIZE * 1.05,
    borderRadius: SIZE,
    backgroundColor: "rgba(189,31,184,0.45)",
    // iOS-only soft glow; Android uses the layered ring opacity.
    ...(Platform.OS === "ios"
      ? {
          shadowColor: "#bd1fb8",
          shadowOpacity: 0.9,
          shadowRadius: 40,
          shadowOffset: { width: 0, height: 0 },
        }
      : null),
  },
  orb: {
    width: SIZE * 0.62,
    height: SIZE * 0.62,
    borderRadius: SIZE,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  sheen: {
    position: "absolute",
    width: SIZE * 1.2,
    height: SIZE * 1.2,
    top: -SIZE * 0.3,
    left: -SIZE * 0.3,
    opacity: 0.7,
  },
  specular: {
    position: "absolute",
    top: SIZE * 0.06,
    left: SIZE * 0.08,
    width: SIZE * 0.18,
    height: SIZE * 0.12,
    borderRadius: SIZE,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  label: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Raleway_700Bold",
    letterSpacing: 0.4,
    marginTop: 28,
  },
  hint: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
    marginTop: 6,
  },
});
