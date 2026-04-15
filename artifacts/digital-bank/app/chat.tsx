import { Feather } from "@expo/vector-icons";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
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

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUri?: string;
}

const SUGGESTIONS = [
  { icon: "✦", label: "What can AI do?" },
  { icon: "💳", label: "Check my balance" },
  { icon: "💸", label: "Transfer money" },
  { icon: "📊", label: "Latest transactions" },
  { icon: "📷", label: "Snap & pay" },
  { icon: "📈", label: "Spending habits" },
];

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

let activeConversationId: number | null = null;

async function getOrCreateConversation(): Promise<number> {
  if (activeConversationId !== null) return activeConversationId;
  const res = await fetch(`${BASE_URL}/api/openai/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "AI Banking Assistant" }),
  });
  const data = await res.json();
  activeConversationId = data.id;
  return data.id;
}

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.bubbleWrapper, isUser ? styles.bubbleRight : styles.bubbleLeft]}>
      {!isUser && (
        <View style={styles.botAvatar}>
          <Text style={styles.botAvatarText}>✦</Text>
        </View>
      )}
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.botBubble]}>
        {message.imageUri && (
          <Image
            source={{ uri: message.imageUri }}
            style={styles.bubbleImage}
            resizeMode="cover"
          />
        )}
        {!!message.content && (
          <Text style={[styles.bubbleText, isUser ? styles.userBubbleText : styles.botBubbleText]}>
            {message.content}
          </Text>
        )}
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const listRef = useRef<FlatList>(null);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    if (isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [isRecording]);

  const sendMessage = useCallback(async (text?: string, imageUri?: string) => {
    const content = (text || input).trim();
    const imgUri = imageUri || attachedImage;
    if (!content && !imgUri) return;
    if (isLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInput("");
    setAttachedImage(null);

    const messageContent = content || (imgUri ? "Here is an image I'd like to share." : "");
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageContent,
      imageUri: imgUri || undefined,
    };
    setMessages((prev) => [userMsg, ...prev]);
    setIsLoading(true);
    setStreamingContent("");

    try {
      const conversationId = await getOrCreateConversation();
      const aiContent = imgUri
        ? `${messageContent}\n[User has attached an image]`
        : messageContent;

      const res = await fetch(`${BASE_URL}/api/openai/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: aiContent }),
      });

      if (!res.ok || !res.body) throw new Error("Failed");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n")) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) { full += data.content; setStreamingContent(full); }
              if (data.done) {
                setMessages((prev) => [
                  { id: (Date.now() + 1).toString(), role: "assistant", content: full },
                  ...prev,
                ]);
                setStreamingContent("");
              }
            } catch {}
          }
        }
      }
    } catch {
      setMessages((prev) => [
        { id: (Date.now() + 2).toString(), role: "assistant", content: "Sorry, I'm having trouble connecting right now. Please try again." },
        ...prev,
      ]);
      setStreamingContent("");
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, attachedImage]);

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow access to your photo library.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      setAttachedImage(result.assets[0].uri);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow camera access.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      setAttachedImage(result.assets[0].uri);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const startVoiceWeb = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      Alert.alert("Not supported", "Voice input is not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.start();
  };

  const startRecording = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission needed", "Please allow microphone access.");
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      Alert.alert("Error", "Could not start recording.");
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    setIsRecording(false);
    setIsTranscribing(true);
    try {
      await recordingRef.current.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      if (!uri) throw new Error("No URI");

      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const res = await fetch(`${BASE_URL}/api/openai/transcribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: base64, mimeType: "audio/m4a" }),
      });
      const data = await res.json();
      if (data.text) {
        setInput((prev) => (prev ? `${prev} ${data.text}` : data.text));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {
      Alert.alert("Transcription failed", "Could not convert speech to text.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleMic = () => {
    if (Platform.OS === "web") {
      startVoiceWeb();
      return;
    }
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const renderItem = useCallback(({ item }: { item: Message }) => <ChatBubble message={item} />, []);
  const keyExtractor = useCallback((item: Message) => item.id, []);
  const isEmpty = messages.length === 0 && !isLoading;

  const canSend = (input.trim().length > 0 || !!attachedImage) && !isLoading;

  return (
    <LinearGradient colors={["#050d2e", "#0d0628", "#1a0535"]} locations={[0, 0.5, 1]} style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <Feather name="x" size={20} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerSparkle}>✦ </Text>
          <Text style={styles.headerTitle}>AI Assistant</Text>
          <View style={styles.betaBadge}><Text style={styles.betaText}>beta</Text></View>
        </View>
        <TouchableOpacity style={styles.iconBtn} onPress={() => { setMessages([]); setAttachedImage(null); activeConversationId = null; }}>
          <Feather name="refresh-ccw" size={18} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>
      </View>

      {/* Body */}
      <View style={styles.body}>
        {isEmpty ? (
          <ScrollView contentContainerStyle={styles.welcomeContainer} showsVerticalScrollIndicator={false}>
            <Text style={styles.welcomeHeading}>How can I help you?</Text>
            <View style={styles.suggestionsGrid}>
              {SUGGESTIONS.map((s) => (
                <Pressable
                  key={s.label}
                  style={({ pressed }) => [styles.suggestionChip, pressed && styles.suggestionChipPressed]}
                  onPress={() => sendMessage(s.label)}
                >
                  <Text style={styles.suggestionIcon}>{s.icon}</Text>
                  <Text style={styles.suggestionLabel}>{s.label}</Text>
                </Pressable>
              ))}
            </View>
            <TouchableOpacity style={styles.learnLink}>
              <Text style={styles.learnText}>Learn how to use AI Assistant →</Text>
            </TouchableOpacity>
          </ScrollView>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            inverted
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              streamingContent ? (
                <View style={[styles.bubbleWrapper, styles.bubbleLeft]}>
                  <View style={styles.botAvatar}><Text style={styles.botAvatarText}>✦</Text></View>
                  <View style={[styles.bubble, styles.botBubble]}>
                    <Text style={styles.botBubbleText}>{streamingContent}</Text>
                    <ActivityIndicator size="small" color="#a78bfa" style={{ marginTop: 4 }} />
                  </View>
                </View>
              ) : isLoading ? (
                <View style={[styles.bubbleWrapper, styles.bubbleLeft]}>
                  <View style={styles.botAvatar}><Text style={styles.botAvatarText}>✦</Text></View>
                  <View style={[styles.bubble, styles.botBubble]}>
                    <ActivityIndicator size="small" color="#a78bfa" />
                  </View>
                </View>
              ) : null
            }
          />
        )}
      </View>

      {/* Input area */}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
        <View style={[styles.inputArea, { paddingBottom: bottomPadding + 10 }]}>

          {/* Attached image preview */}
          {attachedImage && (
            <View style={styles.previewRow}>
              <View style={styles.imagePreviewWrapper}>
                <Image source={{ uri: attachedImage }} style={styles.imagePreview} resizeMode="cover" />
                <TouchableOpacity style={styles.removeImageBtn} onPress={() => setAttachedImage(null)}>
                  <Feather name="x" size={12} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Recording indicator */}
          {isRecording && (
            <View style={styles.recordingBanner}>
              <Animated.View style={[styles.recordingDot, { transform: [{ scale: pulseAnim }] }]} />
              <Text style={styles.recordingText}>Listening… tap mic to finish</Text>
            </View>
          )}
          {isTranscribing && (
            <View style={styles.recordingBanner}>
              <ActivityIndicator size="small" color="#a78bfa" />
              <Text style={styles.recordingText}>Transcribing…</Text>
            </View>
          )}

          {/* Input pill */}
          <View style={styles.inputPill}>
            {/* Left actions */}
            <TouchableOpacity style={styles.actionBtn} onPress={pickFromGallery}>
              <Feather name="image" size={20} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={takePhoto}>
              <Feather name="camera" size={20} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>

            {/* Text input */}
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={isRecording ? "Listening…" : "Ask AI Assistant"}
              placeholderTextColor={isRecording ? "#a78bfa" : "rgba(255,255,255,0.35)"}
              style={[styles.textInput, isRecording && styles.textInputRecording]}
              multiline
              maxLength={500}
              returnKeyType="send"
              blurOnSubmit={false}
              onSubmitEditing={() => sendMessage()}
              editable={!isRecording}
            />

            {/* Right: mic (when empty) or send */}
            {canSend ? (
              <TouchableOpacity style={styles.sendBtn} onPress={() => sendMessage()}>
                <Feather name="arrow-up" size={18} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.micBtn, isRecording && styles.micBtnActive]}
                onPress={handleMic}
              >
                <Animated.View style={{ transform: [{ scale: isRecording ? pulseAnim : new Animated.Value(1) }] }}>
                  <Feather name="mic" size={18} color={isRecording ? "#ff4d6d" : "rgba(255,255,255,0.7)"} />
                </Animated.View>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.footerText}>Powered by AI · Not financial advice</Text>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: { flexDirection: "row", alignItems: "center", gap: 4 },
  headerSparkle: { color: "#a78bfa", fontSize: 16 },
  headerTitle: { color: "#fff", fontSize: 16, fontFamily: "Onest_600SemiBold" },
  betaBadge: {
    backgroundColor: "rgba(167,139,250,0.2)",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 4,
  },
  betaText: { color: "#a78bfa", fontSize: 10, fontFamily: "Onest_500Medium" },

  body: { flex: 1 },

  welcomeContainer: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
  },
  welcomeHeading: {
    color: "#fff",
    fontSize: 28,
    fontFamily: "Onest_700Bold",
    textAlign: "center",
    marginBottom: 32,
    letterSpacing: -0.5,
  },
  suggestionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
    width: "100%",
  },
  suggestionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    width: "47%",
  },
  suggestionChipPressed: { backgroundColor: "rgba(255,255,255,0.14)" },
  suggestionIcon: { fontSize: 16 },
  suggestionLabel: { color: "rgba(255,255,255,0.9)", fontSize: 13, fontFamily: "Onest_500Medium", flex: 1 },
  learnLink: { marginTop: 28 },
  learnText: { color: "rgba(255,255,255,0.45)", fontSize: 13, fontFamily: "Onest_400Regular" },

  messagesList: { paddingHorizontal: 16, paddingTop: 16, flexGrow: 1 },
  bubbleWrapper: { flexDirection: "row", marginBottom: 12, alignItems: "flex-end", gap: 8 },
  bubbleLeft: { justifyContent: "flex-start" },
  bubbleRight: { justifyContent: "flex-end" },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(167,139,250,0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  botAvatarText: { fontSize: 12, color: "#a78bfa" },
  bubble: { maxWidth: "75%", borderRadius: 18, overflow: "hidden" },
  userBubble: { backgroundColor: "#4f46e5", borderBottomRightRadius: 4 },
  botBubble: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderBottomLeftRadius: 4,
  },
  bubbleText: { fontSize: 15, lineHeight: 22, fontFamily: "Onest_400Regular", paddingHorizontal: 16, paddingVertical: 12 },
  userBubbleText: { color: "#fff" },
  botBubbleText: { color: "rgba(255,255,255,0.9)", paddingHorizontal: 16, paddingVertical: 12 },
  bubbleImage: { width: 200, height: 150, borderRadius: 12 },

  inputArea: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.07)",
    backgroundColor: "rgba(255,255,255,0.03)",
    gap: 8,
  },
  previewRow: { flexDirection: "row" },
  imagePreviewWrapper: { position: "relative" },
  imagePreview: { width: 64, height: 64, borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  removeImageBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  recordingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 4,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ff4d6d",
  },
  recordingText: { color: "#a78bfa", fontSize: 13, fontFamily: "Onest_500Medium" },
  inputPill: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },
  textInput: {
    flex: 1,
    color: "#fff",
    fontSize: 15,
    fontFamily: "Onest_400Regular",
    maxHeight: 100,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  textInputRecording: { color: "#a78bfa" },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#4f46e5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 1,
  },
  micBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 1,
  },
  micBtnActive: { backgroundColor: "rgba(255,77,109,0.2)" },
  footerText: {
    textAlign: "center",
    color: "rgba(255,255,255,0.2)",
    fontSize: 11,
    fontFamily: "Onest_400Regular",
    paddingBottom: 2,
  },
});
