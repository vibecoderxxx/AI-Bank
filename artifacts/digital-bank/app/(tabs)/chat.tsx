import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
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
        <Text style={[styles.bubbleText, isUser ? styles.userBubbleText : styles.botBubbleText]}>
          {message.content}
        </Text>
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
  const listRef = useRef<FlatList>(null);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const sendMessage = useCallback(async (text?: string) => {
    const content = (text || input).trim();
    if (!content || isLoading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInput("");

    const userMsg: Message = { id: Date.now().toString(), role: "user", content };
    setMessages((prev) => [userMsg, ...prev]);
    setIsLoading(true);
    setStreamingContent("");

    try {
      const conversationId = await getOrCreateConversation();
      const res = await fetch(`${BASE_URL}/api/openai/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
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
                setMessages((prev) => [{ id: (Date.now() + 1).toString(), role: "assistant", content: full }, ...prev]);
                setStreamingContent("");
              }
            } catch {}
          }
        }
      }
    } catch {
      setMessages((prev) => [{ id: (Date.now() + 2).toString(), role: "assistant", content: "Sorry, I'm having trouble connecting right now. Please try again." }, ...prev]);
      setStreamingContent("");
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading]);

  const renderItem = useCallback(({ item }: { item: Message }) => <ChatBubble message={item} />, []);
  const keyExtractor = useCallback((item: Message) => item.id, []);

  const isEmpty = messages.length === 0 && !isLoading;

  return (
    <LinearGradient
      colors={["#050d2e", "#0d0628", "#1a0535"]}
      locations={[0, 0.5, 1]}
      style={styles.container}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Feather name="x" size={20} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerSparkle}>✦ </Text>
          <Text style={styles.headerTitle}>AI Assistant</Text>
          <View style={styles.betaBadge}>
            <Text style={styles.betaText}>beta</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => {
            setMessages([]);
            activeConversationId = null;
          }}
        >
          <Feather name="refresh-ccw" size={18} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>
      </View>

      {/* Body */}
      <View style={styles.body}>
        {isEmpty ? (
          /* Welcome / suggestion state */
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
          /* Chat messages */
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            inverted
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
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

      {/* Input bar */}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
        <View style={[styles.inputBar, { paddingBottom: bottomPadding + 10 }]}>
          <View style={styles.inputRow}>
            <View style={styles.inputActions}>
              <TouchableOpacity style={styles.actionBtn}>
                <Feather name="plus" size={20} color="rgba(255,255,255,0.6)" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn}>
                <Text style={styles.actionEmoji}>😊</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn}>
                <Text style={styles.actionAt}>@</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask AI Assistant"
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={styles.textInput}
              multiline
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity
              onPress={() => sendMessage()}
              disabled={!input.trim() || isLoading}
              style={[styles.sendBtn, (!input.trim() || isLoading) && styles.sendBtnDisabled]}
            >
              <Feather name="arrow-up" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.footerText}>Powered by AI · Not financial advice</Text>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  closeBtn: {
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

  /* Body */
  body: { flex: 1 },

  /* Welcome */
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

  /* Messages */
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
  bubble: { maxWidth: "75%", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  userBubble: {
    backgroundColor: "#4f46e5",
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderBottomLeftRadius: 4,
  },
  bubbleText: { fontSize: 15, lineHeight: 22, fontFamily: "Onest_400Regular" },
  userBubbleText: { color: "#fff" },
  botBubbleText: { color: "rgba(255,255,255,0.9)" },

  /* Input bar */
  inputBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.07)",
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
  },
  inputActions: { flexDirection: "row", alignItems: "center", gap: 4, paddingBottom: 2 },
  actionBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  actionEmoji: { fontSize: 16 },
  actionAt: { color: "rgba(255,255,255,0.6)", fontSize: 16, fontFamily: "Onest_600SemiBold" },
  textInput: {
    flex: 1,
    color: "#fff",
    fontSize: 15,
    fontFamily: "Onest_400Regular",
    maxHeight: 100,
    paddingVertical: 4,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#4f46e5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 2,
  },
  sendBtnDisabled: { backgroundColor: "rgba(79,70,229,0.4)" },
  footerText: {
    textAlign: "center",
    color: "rgba(255,255,255,0.25)",
    fontSize: 11,
    fontFamily: "Onest_400Regular",
    marginTop: 8,
  },
});
