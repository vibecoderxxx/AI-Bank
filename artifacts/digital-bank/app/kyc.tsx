import { spacing } from "@/constants/colors";
import { useBankData, type KycSubmission } from "@/context/BankContext";
import { useColors } from "@/hooks/useColors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Step = "personal" | "id-type" | "id-front" | "id-back" | "selfie" | "review" | "success";

const STEP_ORDER: Step[] = ["personal", "id-type", "id-front", "id-back", "selfie", "review"];

const ID_TYPES: { value: KycSubmission["idType"]; label: string; icon: string; needsBack: boolean }[] = [
  { value: "passport", label: "Passport", icon: "book", needsBack: false },
  { value: "id_card", label: "National ID Card", icon: "credit-card", needsBack: true },
  { value: "drivers_license", label: "Driver's License", icon: "truck", needsBack: true },
];

export default function KycScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, submitKyc } = useBankData();

  const [step, setStep] = useState<Step>("personal");
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState(data.accountName);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [nationality, setNationality] = useState("Dutch");
  const [address, setAddress] = useState(data.address);
  const [idType, setIdType] = useState<KycSubmission["idType"]>("passport");
  const [idFrontUri, setIdFrontUri] = useState<string | undefined>();
  const [idBackUri, setIdBackUri] = useState<string | undefined>();
  const [selfieUri, setSelfieUri] = useState<string | undefined>();

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;
  const needsBack = ID_TYPES.find((t) => t.value === idType)?.needsBack ?? true;

  const stepIndex = STEP_ORDER.indexOf(step);
  const totalSteps = STEP_ORDER.length;
  const progressPct = step === "success" ? 100 : ((stepIndex + 1) / totalSteps) * 100;

  const goNext = () => {
    Haptics.selectionAsync().catch(() => {});
    if (step === "personal") setStep("id-type");
    else if (step === "id-type") setStep("id-front");
    else if (step === "id-front") setStep(needsBack ? "id-back" : "selfie");
    else if (step === "id-back") setStep("selfie");
    else if (step === "selfie") setStep("review");
  };

  const goBack = () => {
    Haptics.selectionAsync().catch(() => {});
    if (step === "personal") {
      router.back();
      return;
    }
    if (step === "id-type") setStep("personal");
    else if (step === "id-front") setStep("id-type");
    else if (step === "id-back") setStep("id-front");
    else if (step === "selfie") setStep(needsBack ? "id-back" : "id-front");
    else if (step === "review") setStep("selfie");
  };

  const pickImage = async (which: "front" | "back" | "selfie") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const useCamera = Platform.OS !== "web";
    if (useCamera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.status !== "granted") return;
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.7,
        allowsEditing: true,
        cameraType: which === "selfie" ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
      });
      if (result.canceled) return;
      const uri = result.assets[0]?.uri;
      if (!uri) return;
      if (which === "front") setIdFrontUri(uri);
      else if (which === "back") setIdBackUri(uri);
      else setSelfieUri(uri);
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== "granted") return;
      const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7, allowsEditing: true });
      if (result.canceled) return;
      const uri = result.assets[0]?.uri;
      if (!uri) return;
      if (which === "front") setIdFrontUri(uri);
      else if (which === "back") setIdBackUri(uri);
      else setSelfieUri(uri);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await new Promise((r) => setTimeout(r, 1400));
    submitKyc({
      fullName: fullName.trim(),
      dateOfBirth: dateOfBirth.trim(),
      nationality: nationality.trim(),
      address: address.trim(),
      idType,
      idFrontUri,
      idBackUri: needsBack ? idBackUri : undefined,
      selfieUri,
    });
    setSubmitting(false);
    setStep("success");
  };

  const canContinue = (() => {
    if (step === "personal") return fullName.trim().length > 1 && dateOfBirth.trim().length >= 4 && nationality.trim().length > 1 && address.trim().length > 4;
    if (step === "id-type") return !!idType;
    if (step === "id-front") return !!idFrontUri;
    if (step === "id-back") return !!idBackUri;
    if (step === "selfie") return !!selfieUri;
    return true;
  })();

  const stepTitle: Record<Step, string> = {
    personal: "Personal details",
    "id-type": "Choose ID type",
    "id-front": "ID — front side",
    "id-back": "ID — back side",
    selfie: "Take a selfie",
    review: "Review & submit",
    success: "Verified",
  };

  const stepHint: Record<Step, string> = {
    personal: "Tell us who you are. This must match your government ID.",
    "id-type": "Pick the document you'd like to verify with.",
    "id-front": "Make sure all four corners are visible and text is sharp.",
    "id-back": "Capture the back side of the document.",
    selfie: "Hold your phone at eye level. Look straight at the camera.",
    review: "Double-check before sending. You won't be able to edit later.",
    success: "Your account is now fully verified.",
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={["#6B099C", "#160722", colors.background]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.header, { paddingTop: topPadding + spacing.md }]}>
        <TouchableOpacity onPress={goBack} style={styles.backBtn} hitSlop={8}>
          <Feather name={step === "success" ? "x" : "arrow-left"} size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Verify Identity</Text>
          {step !== "success" && (
            <Text style={styles.headerSub}>Step {stepIndex + 1} of {totalSteps}</Text>
          )}
        </View>
      </View>

      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: bottomPadding + 120 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.stepTitle}>{stepTitle[step]}</Text>
          <Text style={styles.stepHint}>{stepHint[step]}</Text>

          {step === "personal" && (
            <View style={styles.formCard}>
              <Field label="Full legal name" value={fullName} onChangeText={setFullName} placeholder="Diana Thompson" />
              <Field label="Date of birth" value={dateOfBirth} onChangeText={setDateOfBirth} placeholder="DD / MM / YYYY" keyboardType="numbers-and-punctuation" />
              <Field label="Nationality" value={nationality} onChangeText={setNationality} placeholder="Dutch" />
              <Field label="Residential address" value={address} onChangeText={setAddress} placeholder="Street, city, country" multiline />
            </View>
          )}

          {step === "id-type" && (
            <View style={{ gap: spacing.md }}>
              {ID_TYPES.map((t) => {
                const active = idType === t.value;
                return (
                  <TouchableOpacity
                    key={t.value}
                    activeOpacity={0.85}
                    onPress={() => { setIdType(t.value); Haptics.selectionAsync().catch(() => {}); }}
                    style={[styles.idOption, active && styles.idOptionActive]}
                  >
                    <View style={[styles.idIcon, active && styles.idIconActive]}>
                      <Feather name={t.icon as never} size={20} color="#fff" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.idLabel}>{t.label}</Text>
                      <Text style={styles.idSub}>{t.needsBack ? "Front + back required" : "Front only"}</Text>
                    </View>
                    <View style={[styles.radio, active && styles.radioActive]}>
                      {active && <View style={styles.radioDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {(step === "id-front" || step === "id-back" || step === "selfie") && (
            <UploadCard
              uri={step === "id-front" ? idFrontUri : step === "id-back" ? idBackUri : selfieUri}
              onPick={() => pickImage(step === "id-front" ? "front" : step === "id-back" ? "back" : "selfie")}
              icon={step === "selfie" ? "user" : "camera"}
              cta={
                (step === "id-front" && idFrontUri) || (step === "id-back" && idBackUri) || (step === "selfie" && selfieUri)
                  ? "Retake photo"
                  : Platform.OS === "web"
                    ? "Upload photo"
                    : step === "selfie"
                      ? "Open camera"
                      : "Capture document"
              }
            />
          )}

          {step === "review" && (
            <View style={styles.formCard}>
              <ReviewRow label="Full name" value={fullName} />
              <ReviewRow label="Date of birth" value={dateOfBirth} />
              <ReviewRow label="Nationality" value={nationality} />
              <ReviewRow label="Address" value={address} />
              <ReviewRow label="ID type" value={ID_TYPES.find((t) => t.value === idType)?.label || ""} />
              <View style={styles.thumbsRow}>
                {idFrontUri && <Image source={{ uri: idFrontUri }} style={styles.thumb} />}
                {needsBack && idBackUri && <Image source={{ uri: idBackUri }} style={styles.thumb} />}
                {selfieUri && <Image source={{ uri: selfieUri }} style={styles.thumb} />}
              </View>
              <View style={styles.consent}>
                <Feather name="info" size={14} color="rgba(255,255,255,0.7)" />
                <Text style={styles.consentText}>
                  By submitting you confirm the information above is accurate and consent to identity verification under EU AML rules.
                </Text>
              </View>
            </View>
          )}

          {step === "success" && (
            <View style={styles.successCard}>
              <View style={styles.successIcon}>
                <Feather name="check" size={36} color="#fff" />
              </View>
              <Text style={styles.successTitle}>You're verified!</Text>
              <Text style={styles.successDesc}>
                Your account limits have been raised and all features are now unlocked.
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: bottomPadding + spacing.lg }]}>
          {step === "review" ? (
            <PrimaryButton
              label={submitting ? "Submitting…" : "Submit verification"}
              disabled={submitting}
              loading={submitting}
              onPress={submit}
            />
          ) : step === "success" ? (
            <PrimaryButton label="Done" onPress={() => router.back()} />
          ) : (
            <PrimaryButton label="Continue" disabled={!canContinue} onPress={goNext} />
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({ label, multiline, ...rest }: { label: string; multiline?: boolean } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...rest}
        placeholderTextColor="rgba(255,255,255,0.35)"
        multiline={multiline}
        style={[styles.input, multiline && { minHeight: 64, textAlignVertical: "top" }]}
      />
    </View>
  );
}

function UploadCard({ uri, onPick, icon, cta }: { uri?: string; onPick: () => void; icon: string; cta: string }) {
  return (
    <Pressable onPress={onPick} style={styles.uploadCard} android_ripple={{ color: "rgba(255,255,255,0.05)" }}>
      {uri ? (
        <Image source={{ uri }} style={styles.uploadPreview} resizeMode="cover" />
      ) : (
        <View style={styles.uploadEmpty}>
          <View style={styles.uploadIcon}>
            <Feather name={icon as never} size={28} color="#fff" />
          </View>
          <Text style={styles.uploadHint}>Tap to capture</Text>
        </View>
      )}
      <View style={styles.uploadCta}>
        <Feather name="camera" size={14} color="#fff" />
        <Text style={styles.uploadCtaText}>{cta}</Text>
      </View>
    </Pressable>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue} numberOfLines={2}>{value || "—"}</Text>
    </View>
  );
}

function PrimaryButton({ label, onPress, disabled, loading }: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} disabled={disabled} style={{ borderRadius: 16, overflow: "hidden", opacity: disabled ? 0.5 : 1 }}>
      <LinearGradient colors={["#BD1FB8", "#6B099C"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtn}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>{label}</Text>}
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.xl, paddingBottom: spacing.md, gap: spacing.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", justifyContent: "center", alignItems: "center" },
  headerTitle: { color: "#fff", fontSize: 18, fontFamily: "Raleway_600SemiBold" },
  headerSub: { color: "rgba(255,255,255,0.65)", fontSize: 12, fontFamily: "Raleway_500Medium", marginTop: 2 },
  progressBg: { height: 3, marginHorizontal: spacing.xl, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.12)", overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#BD1FB8" },
  stepTitle: { color: "#fff", fontSize: 24, fontFamily: "Raleway_700Bold", marginBottom: spacing.xs },
  stepHint: { color: "rgba(255,255,255,0.7)", fontSize: 14, lineHeight: 20, marginBottom: spacing.xl, fontFamily: "Raleway_400Regular" },
  formCard: { backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 20, padding: spacing.xl, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  fieldLabel: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontFamily: "Raleway_500Medium", marginBottom: spacing.xs, textTransform: "uppercase", letterSpacing: 0.6 },
  input: { backgroundColor: "rgba(0,0,0,0.25)", borderRadius: 12, paddingHorizontal: spacing.md, paddingVertical: spacing.md, color: "#fff", fontSize: 15, fontFamily: "Raleway_500Medium", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  idOption: { flexDirection: "row", alignItems: "center", padding: spacing.lg, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", gap: spacing.md },
  idOptionActive: { borderColor: "#BD1FB8", backgroundColor: "rgba(189,31,184,0.12)" },
  idIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.1)", justifyContent: "center", alignItems: "center" },
  idIconActive: { backgroundColor: "#6B099C" },
  idLabel: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold" },
  idSub: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Raleway_400Regular", marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: "rgba(255,255,255,0.3)", justifyContent: "center", alignItems: "center" },
  radioActive: { borderColor: "#BD1FB8" },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#BD1FB8" },
  uploadCard: { borderRadius: 24, overflow: "hidden", aspectRatio: 4 / 5, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", borderStyle: "dashed" },
  uploadPreview: { width: "100%", height: "100%" },
  uploadEmpty: { flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.md },
  uploadIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: "rgba(189,31,184,0.2)", justifyContent: "center", alignItems: "center" },
  uploadHint: { color: "rgba(255,255,255,0.65)", fontSize: 13, fontFamily: "Raleway_500Medium" },
  uploadCta: { position: "absolute", bottom: spacing.md, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 999 },
  uploadCtaText: { color: "#fff", fontSize: 13, fontFamily: "Raleway_500Medium" },
  reviewRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)", gap: spacing.lg },
  reviewLabel: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Raleway_500Medium", textTransform: "uppercase", letterSpacing: 0.6, flex: 1 },
  reviewValue: { color: "#fff", fontSize: 14, fontFamily: "Raleway_500Medium", flex: 2, textAlign: "right" },
  thumbsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  thumb: { width: 70, height: 90, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.3)" },
  consent: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, marginTop: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  consentText: { color: "rgba(255,255,255,0.7)", fontSize: 12, lineHeight: 18, flex: 1, fontFamily: "Raleway_400Regular" },
  successCard: { alignItems: "center", paddingVertical: spacing.xxxl },
  successIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: "#10b981", justifyContent: "center", alignItems: "center", marginBottom: spacing.xl },
  successTitle: { color: "#fff", fontSize: 24, fontFamily: "Raleway_700Bold", marginBottom: spacing.sm },
  successDesc: { color: "rgba(255,255,255,0.7)", fontSize: 14, lineHeight: 20, textAlign: "center", paddingHorizontal: spacing.xl, fontFamily: "Raleway_400Regular" },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, backgroundColor: "rgba(10,6,18,0.85)" },
  primaryBtn: { paddingVertical: spacing.lg, alignItems: "center", justifyContent: "center" },
  primaryBtnText: { color: "#fff", fontSize: 15, fontFamily: "Raleway_600SemiBold", letterSpacing: 0.3 },
});
