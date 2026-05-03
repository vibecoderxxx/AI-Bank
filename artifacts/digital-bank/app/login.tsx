import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DEMO_PIN = "1234";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const shake = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true, easing: Easing.out(Easing.quad) }).start();
  }, [fade]);

  const triggerShake = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    Animated.sequence([
      Animated.timing(shake, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const press = async (digit: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(null);
    if (next.length === 4) {
      await new Promise((r) => setTimeout(r, 120));
      if (next === DEMO_PIN) {
        await AsyncStorage.setItem("authenticated", "1");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        router.replace("/(tabs)" as never);
      } else {
        triggerShake();
        setError("Incorrect PIN. Try 1234.");
        setPin("");
      }
    }
  };

  const backspace = () => {
    Haptics.selectionAsync().catch(() => {});
    setPin((p) => p.slice(0, -1));
    setError(null);
  };

  const useFaceId = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await AsyncStorage.setItem("authenticated", "1");
    router.replace("/(tabs)" as never);
  };

  if (showIntro) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={["#6B099C", "#160722", "#0a0612"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        <Animated.View style={[styles.introWrap, { opacity: fade, paddingTop: topPadding + spacing.xxxl, paddingBottom: bottomPadding + spacing.xl }]}>
          <View style={styles.introBrand}>
            <View style={styles.brandMark}>
              <Text style={styles.brandSymbol}>€</Text>
            </View>
            <Text style={styles.brandName}>Digital Bank</Text>
            <Text style={styles.brandTag}>Banking, simplified.</Text>
          </View>
          <View style={{ gap: spacing.xl }}>
            {[
              { icon: "zap", title: "Instant transfers", desc: "Send Euros to anyone in seconds." },
              { icon: "shield", title: "Bank-grade security", desc: "Biometrics, 2FA and EU-licensed." },
              { icon: "message-circle", title: "AI assistant", desc: "Voice and chat support, day or night." },
            ].map((f) => (
              <View key={f.title} style={styles.feature}>
                <View style={styles.featureIcon}>
                  <Feather name={f.icon as never} size={20} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text style={styles.featureDesc}>{f.desc}</Text>
                </View>
              </View>
            ))}
          </View>
          <View style={{ gap: spacing.md }}>
            <TouchableOpacity activeOpacity={0.85} onPress={() => setShowIntro(false)} style={styles.cta}>
              <Text style={styles.ctaText}>Get started</Text>
            </TouchableOpacity>
            <Text style={styles.legal}>By continuing you agree to the Terms and Privacy Policy.</Text>
          </View>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#6B099C", "#160722", "#0a0612"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <View style={[styles.loginWrap, { paddingTop: topPadding + spacing.xxxl, paddingBottom: bottomPadding + spacing.xl }]}>
        <TouchableOpacity onPress={() => setShowIntro(true)} style={styles.backBtnTop} hitSlop={10}>
          <Feather name="arrow-left" size={20} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
        <View style={styles.loginHeader}>
          <View style={styles.brandMarkSm}>
            <Text style={styles.brandSymbolSm}>€</Text>
          </View>
          <Text style={styles.welcomeBack}>Welcome back, Diana</Text>
          <Text style={styles.welcomeSub}>Enter your 4-digit PIN to continue</Text>
        </View>

        <Animated.View style={[styles.pinDots, { transform: [{ translateX: shake }] }]}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.pinDot, pin.length > i && styles.pinDotFilled]} />
          ))}
        </Animated.View>

        {error && <Text style={styles.loginError}>{error}</Text>}

        <View style={styles.keypad}>
          {([
            ["1", "2", "3"],
            ["4", "5", "6"],
            ["7", "8", "9"],
            ["face", "0", "back"],
          ]).map((row, ri) => (
            <View key={ri} style={styles.keyRow}>
              {row.map((key) => {
                if (key === "face") {
                  return (
                    <Pressable key="face" onPress={useFaceId} style={styles.keyBtn} android_ripple={{ color: "rgba(255,255,255,0.1)", borderless: true }}>
                      <Feather name="user-check" size={26} color="rgba(255,255,255,0.85)" />
                    </Pressable>
                  );
                }
                if (key === "back") {
                  return (
                    <Pressable key="back" onPress={backspace} style={styles.keyBtn} android_ripple={{ color: "rgba(255,255,255,0.1)", borderless: true }}>
                      <Feather name="delete" size={26} color="rgba(255,255,255,0.85)" />
                    </Pressable>
                  );
                }
                return (
                  <Pressable key={key} onPress={() => press(key)} style={({ pressed }) => [styles.keyBtn, pressed && styles.keyBtnPressed]} android_ripple={{ color: "rgba(255,255,255,0.15)", borderless: true }}>
                    <Text style={styles.keyText}>{key}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <Text style={styles.demoHint}>Demo PIN: 1234</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0612" },
  introWrap: { flex: 1, paddingHorizontal: spacing.xxl, justifyContent: "space-between" },
  introBrand: { alignItems: "center", marginTop: spacing.xxxl },
  brandMark: { width: 84, height: 84, borderRadius: 24, backgroundColor: "#BD1FB8", justifyContent: "center", alignItems: "center", marginBottom: spacing.lg, shadowColor: "#BD1FB8", shadowOpacity: 0.6, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } },
  brandSymbol: { color: "#fff", fontSize: 44, fontFamily: "Raleway_700Bold" },
  brandName: { color: "#fff", fontSize: 28, fontFamily: "Raleway_700Bold", letterSpacing: -0.5 },
  brandTag: { color: "rgba(255,255,255,0.65)", fontSize: 14, fontFamily: "Raleway_400Regular", marginTop: spacing.xs },
  feature: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  featureIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  featureTitle: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  featureDesc: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Raleway_400Regular", marginTop: 2 },
  cta: { backgroundColor: "#BD1FB8", borderRadius: 16, paddingVertical: spacing.lg, alignItems: "center" },
  ctaText: { color: "#fff", fontSize: 16, fontFamily: "Raleway_600SemiBold", letterSpacing: 0.3 },
  legal: { color: "rgba(255,255,255,0.5)", fontSize: 11, textAlign: "center", fontFamily: "Raleway_400Regular" },
  loginWrap: { flex: 1, paddingHorizontal: spacing.xxl, alignItems: "center", justifyContent: "space-between" },
  backBtnTop: { position: "absolute", top: spacing.xxl, left: spacing.lg, padding: spacing.xs },
  loginHeader: { alignItems: "center", marginTop: spacing.xxxl },
  brandMarkSm: { width: 64, height: 64, borderRadius: 18, backgroundColor: "#BD1FB8", justifyContent: "center", alignItems: "center", marginBottom: spacing.lg },
  brandSymbolSm: { color: "#fff", fontSize: 32, fontFamily: "Raleway_700Bold" },
  welcomeBack: { color: "#fff", fontSize: 22, fontFamily: "Raleway_600SemiBold" },
  welcomeSub: { color: "rgba(255,255,255,0.6)", fontSize: 13, fontFamily: "Raleway_400Regular", marginTop: spacing.xs },
  pinDots: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.xxl },
  pinDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: "rgba(255,255,255,0.4)" },
  pinDotFilled: { backgroundColor: "#BD1FB8", borderColor: "#BD1FB8" },
  loginError: { color: "#fca5a5", marginTop: spacing.md, fontSize: 13, fontFamily: "Raleway_500Medium" },
  keypad: { width: "100%", gap: spacing.md, marginTop: spacing.xxl },
  keyRow: { flexDirection: "row", justifyContent: "space-around" },
  keyBtn: { width: 72, height: 72, borderRadius: 36, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(255,255,255,0.05)" },
  keyBtnPressed: { backgroundColor: "rgba(255,255,255,0.12)" },
  keyText: { color: "#fff", fontSize: 28, fontFamily: "Raleway_500Medium" },
  demoHint: { color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "Raleway_400Regular" },
});
