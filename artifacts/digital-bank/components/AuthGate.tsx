import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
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
import {
  Country,
  DEFAULT_COUNTRY,
  formatLocal,
  PhoneInputField,
} from "@/components/PhoneInputField";

type Mode = "login" | "signup";
type Step = "phone" | "otp" | "docs" | "selfie" | "success";

const OTP_LENGTH = 6;

function deriveCredentials(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return {
    digits,
    email: `${digits}@phone.lumen.local`,
    password: `Lumen_${digits}_v1!`,
  };
}

function composePhone(country: Country, local: string): string {
  const d = local.replace(/\D/g, "");
  return d ? `${country.dial} ${formatLocal(d)}` : "";
}

function getApiBase(): string {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  return domain ? `https://${domain}` : "";
}

async function checkPhoneExists(email: string): Promise<boolean> {
  try {
    const res = await fetch(`${getApiBase()}/api/auth/check-phone`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { exists?: boolean };
    return Boolean(data.exists);
  } catch {
    return false;
  }
}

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

  const [mode, setMode] = useState<Mode>("signup");

  // login fields (phone + OTP)
  const [loginStep, setLoginStep] = useState<"phone" | "otp">("phone");
  const [loginOtp, setLoginOtp] = useState("");

  // signup fields
  const [step, setStep] = useState<Step>("phone");
  const [name, setName] = useState("");
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [localPhone, setLocalPhone] = useState("");
  const phone = composePhone(country, localPhone);
  const [otp, setOtp] = useState("");
  const [docUploading, setDocUploading] = useState(false);
  const [docOk, setDocOk] = useState(false);
  const [selfieUploading, setSelfieUploading] = useState(false);
  const [selfieOk, setSelfieOk] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchMode = (m: Mode) => {
    setError(null);
    setMode(m);
    if (m === "signup") setStep("phone");
    if (m === "login") {
      setLoginStep("phone");
      setLoginOtp("");
    }
  };

  const sendLoginCode = async () => {
    setError(null);
    if (localPhone.replace(/\D/g, "").length < 6) {
      return setError("Please enter a valid mobile number.");
    }
    setBusy(true);
    try {
      const { email: derivedEmail } = deriveCredentials(phone);
      const exists = await checkPhoneExists(derivedEmail);
      if (!exists) {
        setError("No account found for this number. Please sign up.");
        return;
      }
      setLoginOtp("");
      setLoginStep("otp");
    } finally {
      setBusy(false);
    }
  };

  const submitLogin = async () => {
    setError(null);
    if (!/^\d{6}$/.test(loginOtp)) {
      setError("Enter the 6-digit code we sent you.");
      return;
    }
    setBusy(true);
    try {
      const { email: derivedEmail, password: derivedPassword } = deriveCredentials(phone);
      await signIn(derivedEmail, derivedPassword);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  const goNext = async () => {
    setError(null);
    if (step === "phone") {
      if (!name.trim()) return setError("Please enter your full name.");
      if (localPhone.replace(/\D/g, "").length < 6) {
        return setError("Please enter a valid mobile number.");
      }

      // Check if this number already has an account; if so, send the user
      // straight to the login OTP step instead of failing later in signup.
      setBusy(true);
      try {
        const { email: derivedEmail } = deriveCredentials(phone);
        const exists = await checkPhoneExists(derivedEmail);
        if (exists) {
          setLoginOtp("");
          setLoginStep("otp");
          setMode("login");
          setError("This number is already registered. Enter the code to sign in.");
          return;
        }
      } finally {
        setBusy(false);
      }

      setStep("otp");
    } else if (step === "otp") {
      if (!/^\d{6}$/.test(otp)) return setError("Enter the 6-digit code we sent you.");
      setStep("docs");
    } else if (step === "docs") {
      if (!docOk) return setError("Please upload your ID to continue.");
      setStep("selfie");
    } else if (step === "selfie") {
      if (!selfieOk) return setError("Please take a selfie to continue.");
      setStep("success");
    }
  };

  const startSpending = async () => {
    setError(null);
    setBusy(true);
    try {
      // Derive credentials from the phone flow so the backend (which
      // still wants email + password) is happy, while keeping the
      // user-facing flow purely mobile-first. Stable derivation so the
      // same mobile number can sign back in later — intentionally does
      // NOT depend on the OTP (which is ephemeral).
      const { email: derivedEmail, password: derivedPassword } = deriveCredentials(phone);
      await signUp(derivedEmail, derivedPassword, name.trim());
      // AuthGate will swap to <children/> automatically once token is set.
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create your account.");
    } finally {
      setBusy(false);
    }
  };

  const fakeUpload = (target: "doc" | "selfie") => {
    if (target === "doc") {
      setDocUploading(true);
      setTimeout(() => { setDocUploading(false); setDocOk(true); }, 1200);
    } else {
      setSelfieUploading(true);
      setTimeout(() => { setSelfieUploading(false); setSelfieOk(true); }, 1200);
    }
  };

  const stepIndex = ["phone", "otp", "docs", "selfie", "success"].indexOf(step);
  const totalSteps = 4;

  const back = () => {
    setError(null);
    if (step === "otp") setStep("phone");
    else if (step === "docs") setStep("otp");
    else if (step === "selfie") setStep("docs");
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

          {mode === "login" ? (
            <LoginView
              step={loginStep}
              country={country}
              localPhone={localPhone}
              phone={phone}
              otp={loginOtp}
              onCountry={setCountry}
              onLocalPhone={setLocalPhone}
              onOtp={setLoginOtp}
              onSendCode={sendLoginCode}
              onSubmit={submitLogin}
              onBack={() => {
                setError(null);
                setLoginStep("phone");
              }}
              onResend={() => setLoginOtp("")}
              busy={busy}
              error={error}
              onSwitch={() => switchMode("signup")}
            />
          ) : (
            <View>
              {step !== "success" && (
                <View style={styles.progressRow}>
                  {Array.from({ length: totalSteps }).map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.progressPip,
                        i <= stepIndex && styles.progressPipActive,
                      ]}
                    />
                  ))}
                </View>
              )}

              {step === "phone" && (
                <StepPhone
                  name={name}
                  country={country}
                  localPhone={localPhone}
                  onName={setName}
                  onCountry={setCountry}
                  onLocalPhone={setLocalPhone}
                  onNext={goNext}
                  onBackToLogin={() => switchMode("login")}
                  error={error}
                  busy={busy}
                />
              )}

              {step === "otp" && (
                <StepOtp
                  phone={phone}
                  otp={otp}
                  onOtp={setOtp}
                  onResend={() => setOtp("")}
                  onNext={goNext}
                  onBack={back}
                  error={error}
                />
              )}

              {step === "docs" && (
                <StepDocs
                  uploading={docUploading}
                  ok={docOk}
                  onUpload={() => fakeUpload("doc")}
                  onNext={goNext}
                  onBack={back}
                  error={error}
                />
              )}

              {step === "selfie" && (
                <StepSelfie
                  uploading={selfieUploading}
                  ok={selfieOk}
                  onCapture={() => fakeUpload("selfie")}
                  onNext={goNext}
                  onBack={back}
                  error={error}
                />
              )}

              {step === "success" && (
                <StepSuccess
                  name={name}
                  busy={busy}
                  error={error}
                  onStart={startSpending}
                />
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/* ----- Login view (returning users): phone + OTP ----- */

function LoginView({
  step, country, localPhone, phone, otp,
  onCountry, onLocalPhone, onOtp,
  onSendCode, onSubmit, onBack, onResend,
  busy, error, onSwitch,
}: {
  step: "phone" | "otp";
  country: Country;
  localPhone: string;
  phone: string;
  otp: string;
  onCountry: (c: Country) => void;
  onLocalPhone: (v: string) => void;
  onOtp: (v: string) => void;
  onSendCode: () => void; onSubmit: () => void;
  onBack: () => void; onResend: () => void;
  busy: boolean; error: string | null; onSwitch: () => void;
}) {
  return (
    <View>
      {step === "phone" ? (
        <>
          <Text style={styles.eyebrow}>Sign in</Text>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Enter your mobile number and we'll text you a 6-digit code to sign in.
          </Text>

          <View style={styles.card}>
            <PhoneInputField
              country={country}
              onCountryChange={onCountry}
              value={localPhone}
              onChangeText={onLocalPhone}
              autoFocus
              onSubmitEditing={onSendCode}
            />
            <Text style={styles.helperText}>
              We'll never share your number. Standard SMS rates may apply.
            </Text>
            {error && <Text style={styles.error}>{error}</Text>}
            <PrimaryButton label="Send code" onPress={onSendCode} busy={busy} />
          </View>

          <TouchableOpacity style={styles.toggleBtn} onPress={onSwitch} activeOpacity={0.7}>
            <Text style={styles.toggleText}>
              New here? <Text style={styles.toggleAccent}>Create an account</Text>
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        <StepOtp
          phone={phone}
          otp={otp}
          onOtp={onOtp}
          onResend={onResend}
          onNext={onSubmit}
          onBack={onBack}
          error={error}
          ctaLabel="Sign in"
          busy={busy}
        />
      )}
    </View>
  );
}

/* ----- Signup steps ----- */

function StepPhone({
  name, country, localPhone,
  onName, onCountry, onLocalPhone,
  onNext, onBackToLogin, error, busy,
}: {
  name: string;
  country: Country;
  localPhone: string;
  onName: (v: string) => void;
  onCountry: (c: Country) => void;
  onLocalPhone: (v: string) => void;
  onNext: () => void; onBackToLogin: () => void; error: string | null; busy: boolean;
}) {
  return (
    <View>
      <Text style={styles.eyebrow}>Get started</Text>
      <Text style={styles.title}>Create your account</Text>
      <Text style={styles.subtitle}>
        Just your name and mobile number — we'll send a one-time code to verify it's you.
      </Text>

      <View style={styles.card}>
        <Field
          label="Full name"
          value={name}
          onChangeText={onName}
          placeholder="Diana Thompson"
          autoCapitalize="words"
          returnKeyType="next"
        />
        <PhoneInputField
          country={country}
          onCountryChange={onCountry}
          value={localPhone}
          onChangeText={onLocalPhone}
          onSubmitEditing={onNext}
        />
        <Text style={styles.helperText}>
          By continuing you agree to Lumen Bank's Terms and Privacy Policy.
        </Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <PrimaryButton label="Send code" onPress={onNext} busy={busy} />
      </View>

      <TouchableOpacity style={styles.toggleBtn} onPress={onBackToLogin} activeOpacity={0.7}>
        <Text style={styles.toggleText}>
          Already have an account? <Text style={styles.toggleAccent}>Sign in</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function StepOtp({
  phone, otp, onOtp, onResend, onNext, onBack, error, ctaLabel, busy,
}: {
  phone: string; otp: string;
  onOtp: (v: string) => void; onResend: () => void;
  onNext: () => void; onBack: () => void; error: string | null;
  ctaLabel?: string; busy?: boolean;
}) {
  const inputRef = useRef<TextInput>(null);
  const focusInput = () => inputRef.current?.focus();

  // Auto-focus on mount so the keyboard pops up immediately.
  useEffect(() => {
    const t = setTimeout(focusInput, 200);
    return () => clearTimeout(t);
  }, []);

  const cells = Array.from({ length: OTP_LENGTH }, (_, i) => otp[i] ?? "");
  const focusedIndex = Math.min(otp.length, OTP_LENGTH - 1);

  return (
    <View>
      <BackChip onPress={onBack} />
      <Text style={styles.title}>Verify your number</Text>
      <Text style={styles.subtitle}>
        We sent a 6-digit code to <Text style={styles.subtitleStrong}>{phone || "your phone"}</Text>.
      </Text>

      <View style={styles.card}>
        <Text style={styles.fieldLabel}>One-time code</Text>

        <TouchableOpacity activeOpacity={1} onPress={focusInput}>
          <View style={otpStyles.row}>
            {cells.map((digit, i) => {
              const filled = digit !== "";
              const isActive = i === focusedIndex && otp.length < OTP_LENGTH;
              return (
                <View
                  key={i}
                  style={[
                    otpStyles.cell,
                    filled && otpStyles.cellFilled,
                    isActive && otpStyles.cellActive,
                  ]}
                >
                  <Text style={otpStyles.cellText}>{digit}</Text>
                </View>
              );
            })}
          </View>
        </TouchableOpacity>

        <TextInput
          ref={inputRef}
          value={otp}
          onChangeText={(v) => {
            const cleaned = v.replace(/\D/g, "").slice(0, OTP_LENGTH);
            onOtp(cleaned);
            if (cleaned.length === OTP_LENGTH) {
              // Auto-submit when all 6 digits entered.
              setTimeout(onNext, 80);
            }
          }}
          keyboardType="number-pad"
          maxLength={OTP_LENGTH}
          autoFocus
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          style={otpStyles.hiddenInput}
          caretHidden
        />

        {error && <Text style={styles.error}>{error}</Text>}
        <PrimaryButton
          label={ctaLabel ?? "Verify"}
          onPress={onNext}
          disabled={otp.length !== OTP_LENGTH}
          busy={busy}
        />
        <TouchableOpacity onPress={onResend} style={{ alignSelf: "center", marginTop: spacing.sm }}>
          <Text style={styles.linkText}>Didn't get it? Resend code</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function StepDocs({
  uploading, ok, onUpload, onNext, onBack, error,
}: {
  uploading: boolean; ok: boolean;
  onUpload: () => void; onNext: () => void; onBack: () => void; error: string | null;
}) {
  return (
    <View>
      <BackChip onPress={onBack} />
      <Text style={styles.title}>Verify your identity</Text>
      <Text style={styles.subtitle}>
        Upload a clear photo of your passport, ID card, or driver's licence.
      </Text>

      <View style={styles.card}>
        <UploadTile
          icon="credit-card"
          label={ok ? "ID uploaded" : uploading ? "Uploading…" : "Tap to upload ID"}
          subLabel={ok ? "Tap to replace" : "Front side, all four corners visible"}
          uploading={uploading}
          ok={ok}
          onPress={onUpload}
        />
        {error && <Text style={styles.error}>{error}</Text>}
        <PrimaryButton label="Continue" onPress={onNext} disabled={!ok || uploading} />
      </View>
    </View>
  );
}

function StepSelfie({
  uploading, ok, onCapture, onNext, onBack, error,
}: {
  uploading: boolean; ok: boolean;
  onCapture: () => void; onNext: () => void; onBack: () => void; error: string | null;
}) {
  return (
    <View>
      <BackChip onPress={onBack} />
      <Text style={styles.title}>Take a selfie</Text>
      <Text style={styles.subtitle}>
        We'll match it with your ID to confirm it's really you.
      </Text>

      <View style={styles.card}>
        <UploadTile
          icon="camera"
          label={ok ? "Selfie captured" : uploading ? "Capturing…" : "Tap to take selfie"}
          subLabel={ok ? "Tap to retake" : "Good lighting, face centered, no glasses"}
          uploading={uploading}
          ok={ok}
          onPress={onCapture}
        />
        {error && <Text style={styles.error}>{error}</Text>}
        <PrimaryButton label="Continue" onPress={onNext} disabled={!ok || uploading} />
      </View>
    </View>
  );
}

function StepSuccess({
  name, busy, error, onStart,
}: {
  name: string; busy: boolean; error: string | null; onStart: () => void;
}) {
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(scale, { toValue: 1, duration: 480, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }),
    ]).start();
  }, [scale, opacity]);

  const firstName = (name || "there").trim().split(/\s+/)[0];

  return (
    <View style={{ alignItems: "center", paddingTop: spacing.xl }}>
      <Animated.View style={[styles.successIcon, { transform: [{ scale }], opacity }]}>
        <Feather name="check" size={44} color="#0a0612" />
      </Animated.View>

      <Text style={[styles.title, { textAlign: "center", marginTop: spacing.xl }]}>
        You're all set, {firstName}!
      </Text>
      <Text style={[styles.subtitle, { textAlign: "center" }]}>
        Your account is ready and your IBAN is being issued. Welcome to Lumen Bank.
      </Text>

      <View style={[styles.card, { width: "100%", marginTop: spacing.lg }]}>
        <SuccessRow icon="smartphone" label="Mobile verified" />
        <SuccessRow icon="credit-card" label="ID verified" />
        <SuccessRow icon="user-check" label="Selfie matched" />
        <SuccessRow icon="gift" label="Demo balance & recent activity ready" />

        {error && <Text style={[styles.error, { marginTop: spacing.md }]}>{error}</Text>}

        <PrimaryButton label="Start spending" onPress={onStart} busy={busy} />
      </View>
    </View>
  );
}

/* ----- Small reusables ----- */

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

function PrimaryButton({
  label, onPress, busy, disabled,
}: { label: string; onPress: () => void; busy?: boolean; disabled?: boolean }) {
  const dimmed = busy || disabled;
  return (
    <TouchableOpacity
      style={[styles.primaryBtn, dimmed && { opacity: 0.5 }]}
      onPress={onPress}
      activeOpacity={0.85}
      disabled={!!dimmed}
    >
      {busy ? (
        <ActivityIndicator color="#0a0612" />
      ) : (
        <Text style={styles.primaryBtnText}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

function BackChip({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.backChip} activeOpacity={0.7} hitSlop={8}>
      <Feather name="arrow-left" size={16} color="#fff" />
      <Text style={styles.backChipText}>Back</Text>
    </TouchableOpacity>
  );
}

function UploadTile({
  icon, label, subLabel, uploading, ok, onPress,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string; subLabel: string;
  uploading: boolean; ok: boolean; onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.uploadTile, ok && styles.uploadTileOk]}
    >
      <View style={[styles.uploadIcon, ok && styles.uploadIconOk]}>
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : ok ? (
          <Feather name="check" size={22} color="#0a0612" />
        ) : (
          <Feather name={icon} size={22} color="#fff" />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.uploadLabel}>{label}</Text>
        <Text style={styles.uploadSubLabel}>{subLabel}</Text>
      </View>
      {!uploading && (
        <Feather name={ok ? "refresh-cw" : "chevron-right"} size={18} color="rgba(255,255,255,0.5)" />
      )}
    </TouchableOpacity>
  );
}

function SuccessRow({ icon, label }: { icon: React.ComponentProps<typeof Feather>["name"]; label: string }) {
  return (
    <View style={styles.successRow}>
      <View style={styles.successRowIcon}>
        <Feather name={icon} size={16} color="#fff" />
      </View>
      <Text style={styles.successRowLabel}>{label}</Text>
      <Feather name="check-circle" size={16} color="#4ade80" style={{ marginLeft: "auto" }} />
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
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center", justifyContent: "center",
  },
  brandText: { color: "#fff", fontSize: 16, fontFamily: "Raleway_700Bold", letterSpacing: 0.3 },
  eyebrow: {
    color: "rgba(189,31,184,0.95)",
    fontSize: 12,
    fontFamily: "Raleway_700Bold",
    letterSpacing: 1.6,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
  },
  title: {
    color: "#fff", fontSize: 32, fontFamily: "Raleway_700Bold",
    letterSpacing: -0.8, marginBottom: spacing.sm, lineHeight: 38,
  },
  subtitle: {
    color: "rgba(255,255,255,0.72)", fontSize: 15,
    fontFamily: "Raleway_400Regular", marginBottom: spacing.xxl, lineHeight: 22,
  },
  subtitleStrong: { color: "#fff", fontFamily: "Raleway_600SemiBold" },
  helperText: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    fontFamily: "Raleway_400Regular",
    lineHeight: 17,
    marginTop: -spacing.xs,
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 24,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.lg,
  },
  field: { gap: spacing.xs },
  fieldLabel: { color: "rgba(255,255,255,0.72)", fontSize: 12, fontFamily: "Raleway_500Medium" },
  input: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm,
    color: "#fff", fontSize: 15, fontFamily: "Raleway_500Medium",
  },
  error: { color: "#fca5a5", fontSize: 13, fontFamily: "Raleway_500Medium" },
  primaryBtn: {
    backgroundColor: "#fff", borderRadius: 999,
    paddingVertical: spacing.lg, alignItems: "center", justifyContent: "center",
  },
  primaryBtnText: { color: "#0a0612", fontSize: 15, fontFamily: "Raleway_700Bold" },
  toggleBtn: { alignItems: "center", marginTop: spacing.xl },
  toggleText: { color: "rgba(255,255,255,0.72)", fontSize: 13, fontFamily: "Raleway_500Medium" },
  toggleAccent: { color: "#fff", fontFamily: "Raleway_700Bold" },
  linkText: { color: "rgba(255,255,255,0.72)", fontSize: 13, fontFamily: "Raleway_500Medium" },

  progressRow: { flexDirection: "row", gap: spacing.xs, marginBottom: spacing.xl },
  progressPip: {
    flex: 1, height: 4, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  progressPipActive: { backgroundColor: "#fff" },

  backChip: {
    flexDirection: "row", alignItems: "center", gap: spacing.xs,
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
    marginBottom: spacing.lg,
  },
  backChipText: { color: "#fff", fontSize: 12, fontFamily: "Raleway_500Medium" },

  uploadTile: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    padding: spacing.lg,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.10)",
    borderStyle: "dashed",
  },
  uploadTileOk: {
    borderStyle: "solid",
    borderColor: "rgba(74,222,128,0.4)",
    backgroundColor: "rgba(74,222,128,0.08)",
  },
  uploadIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center", justifyContent: "center",
  },
  uploadIconOk: { backgroundColor: "#4ade80" },
  uploadLabel: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  uploadSubLabel: { color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: 2 },

  successIcon: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: "#4ade80",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#4ade80", shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 8 },
  },
  successRow: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  successRowIcon: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center", justifyContent: "center",
  },
  successRowLabel: { color: "#fff", fontSize: 14, fontFamily: "Raleway_500Medium" },
});

const otpStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginVertical: spacing.sm,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 52,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFilled: {
    backgroundColor: 'rgba(189,31,184,0.18)',
    borderColor: 'rgba(189,31,184,0.55)',
  },
  cellActive: {
    borderColor: '#fff',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  cellText: {
    color: '#fff',
    fontSize: 22,
    fontFamily: 'Raleway_700Bold',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});
