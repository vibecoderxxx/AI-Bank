import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";

type Mode = "login" | "signup";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingRoot}>
        <ActivityIndicator color="#fff" />
      </View>
    );
  }

  if (!token) {
    return <AuthScreen />;
  }

  return <>{children}</>;
}

function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (mode === "signup" && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (mode === "signup" && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password, name.trim());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#4a0a6a", "#1a0428", "#0a0612"]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { height: 520 }]}
        pointerEvents="none"
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + spacing.xxxl, paddingBottom: insets.bottom + spacing.xxl },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandWrap}>
            <View style={styles.brandIcon}>
              <Feather name="zap" size={20} color="#fff" />
            </View>
            <Text style={styles.brandText}>Lumen Bank</Text>
          </View>

          <Text style={styles.title}>
            {mode === "login" ? "Welcome back" : "Create your account"}
          </Text>
          <Text style={styles.subtitle}>
            {mode === "login"
              ? "Sign in to access your accounts and transfers."
              : "We'll generate your IBAN and seed a demo balance."}
          </Text>

          <View style={styles.card}>
            {mode === "signup" && (
              <Field
                label="Full name"
                value={name}
                onChangeText={setName}
                placeholder="Diana Thompson"
                autoCapitalize="words"
              />
            )}
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
              secureTextEntry
            />

            {error && <Text style={styles.error}>{error}</Text>}

            <TouchableOpacity
              style={[styles.primaryBtn, busy && { opacity: 0.6 }]}
              onPress={submit}
              activeOpacity={0.85}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color="#0a0612" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {mode === "login" ? "Sign in" : "Create account"}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.toggleBtn}
            onPress={() => {
              setError(null);
              setMode((m) => (m === "login" ? "signup" : "login"));
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.toggleText}>
              {mode === "login" ? "New here? " : "Already have an account? "}
              <Text style={styles.toggleAccent}>
                {mode === "login" ? "Create an account" : "Sign in"}
              </Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({
  label,
  ...props
}: React.ComponentProps<typeof TextInput> & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor="rgba(255,255,255,0.35)"
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0612" },
  loadingRoot: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0a0612" },
  scroll: { paddingHorizontal: spacing.xl },
  brandWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: { color: "#fff", fontSize: 16, fontFamily: "Raleway_700Bold", letterSpacing: 0.3 },
  title: {
    color: "#fff",
    fontSize: 30,
    fontFamily: "Raleway_700Bold",
    letterSpacing: -0.6,
    marginBottom: spacing.sm,
  },
  subtitle: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 14,
    fontFamily: "Raleway_400Regular",
    marginBottom: spacing.xxl,
    lineHeight: 20,
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: spacing.xl,
    gap: spacing.lg,
  },
  field: { gap: spacing.xs },
  fieldLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm,
    color: "#fff",
    fontSize: 15,
    fontFamily: "Raleway_500Medium",
  },
  error: {
    color: "#fca5a5",
    fontSize: 13,
    fontFamily: "Raleway_500Medium",
  },
  primaryBtn: {
    backgroundColor: "#fff",
    borderRadius: 999,
    paddingVertical: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#0a0612",
    fontSize: 15,
    fontFamily: "Raleway_700Bold",
  },
  toggleBtn: {
    alignItems: "center",
    marginTop: spacing.xl,
  },
  toggleText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    fontFamily: "Raleway_500Medium",
  },
  toggleAccent: {
    color: "#fff",
    fontFamily: "Raleway_700Bold",
  },
});
