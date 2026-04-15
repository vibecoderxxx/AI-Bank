import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "What's my balance?",
  "How do I transfer money?",
  "Show recent transactions",
  "Explain my interest rate",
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
  const colors = useColors();
  const isUser = message.role === "user";

  return (
    <View style={[styles.bubbleWrapper, isUser ? styles.bubbleRight : styles.bubbleLeft]}>
      {!isUser && (
        <LinearGradient
          colors={[colors.gradientStart, colors.gradientEnd]}
          style={styles.botAvatar}
        >
          <Feather name="cpu" size={14} color="#fff" />
        </LinearGradient>
      )}
      <View
        style={[
          styles.bubble,
          isUser
            ? [styles.userBubble, { backgroundColor: colors.primary }]
            : [styles.botBubble, { backgroundColor: colors.card, borderColor: colors.border }],
        ]}
      >
        <Text style={[styles.bubbleText, { color: isUser ? "#fff" : colors.foreground }]}>
          {message.content}
        </Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hi! I'm your AI banking assistant. I can help you with account inquiries, transactions, financial advice, and more. How can I help you today?",
    },
  ]);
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

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
    };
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

      if (!res.ok || !res.body) {
        throw new Error("Failed to send message");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                full += data.content;
                setStreamingContent(full);
              }
              if (data.done) {
                const assistantMsg: Message = {
                  id: (Date.now() + 1).toString(),
                  role: "assistant",
                  content: full,
                };
                setMessages((prev) => [assistantMsg, ...prev]);
                setStreamingContent("");
              }
            } catch {}
          }
        }
      }
    } catch (err) {
      const errorMsg: Message = {
        id: (Date.now() + 2).toString(),
        role: "assistant",
        content: "Sorry, I'm having trouble connecting right now. Please try again.",
      };
      setMessages((prev) => [errorMsg, ...prev]);
      setStreamingContent("");
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading]);

  const renderItem = useCallback(({ item }: { item: Message }) => (
    <ChatBubble message={item} />
  ), []);

  const keyExtractor = useCallback((item: Message) => item.id, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        style={[styles.header, { paddingTop: topPadding + 16 }]}
      >
        <View style={styles.headerContent}>
          <View style={styles.botInfo}>
            <View style={styles.botIconWrapper}>
              <Feather name="cpu" size={20} color="#fff" />
            </View>
            <View>
              <Text style={styles.headerTitle}>AI Banking Assistant</Text>
              <View style={styles.onlineDot}>
                <View style={styles.dot} />
                <Text style={styles.onlineText}>Online</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => {
              setMessages([{
                id: "welcome-reset",
                role: "assistant",
                content: "Chat cleared. How can I help you today?",
              }]);
              activeConversationId = null;
            }}
          >
            <Feather name="trash-2" size={20} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        inverted
        contentContainerStyle={[styles.messagesList, { paddingBottom: 12 }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          streamingContent ? (
            <View style={[styles.bubbleWrapper, styles.bubbleLeft]}>
              <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.botAvatar}>
                <Feather name="cpu" size={14} color="#fff" />
              </LinearGradient>
              <View style={[styles.bubble, styles.botBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.bubbleText, { color: colors.foreground }]}>{streamingContent}</Text>
                <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 4 }} />
              </View>
            </View>
          ) : isLoading ? (
            <View style={[styles.bubbleWrapper, styles.bubbleLeft]}>
              <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.botAvatar}>
                <Feather name="cpu" size={14} color="#fff" />
              </LinearGradient>
              <View style={[styles.bubble, styles.botBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            </View>
          ) : null
        }
      />

      {/* Quick Prompts */}
      {messages.length <= 2 && !isLoading && (
        <View style={styles.quickPromptsRow}>
          {QUICK_PROMPTS.map((prompt) => (
            <Pressable
              key={prompt}
              onPress={() => sendMessage(prompt)}
              style={({ pressed }) => [
                styles.quickPrompt,
                { backgroundColor: pressed ? colors.secondary : colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.quickPromptText, { color: colors.primary }]}>{prompt}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <View
          style={[
            styles.inputRow,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingBottom: bottomPadding + 8,
            },
          ]}
        >
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask me anything..."
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
            multiline
            maxLength={500}
            onSubmitEditing={() => sendMessage()}
            returnKeyType="send"
          />
          <TouchableOpacity
            onPress={() => sendMessage()}
            disabled={!input.trim() || isLoading}
            style={[styles.sendBtn, { backgroundColor: !input.trim() || isLoading ? colors.secondary : colors.primary }]}
          >
            <Feather name="send" size={18} color={!input.trim() || isLoading ? colors.mutedForeground : "#fff"} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerContent: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  botInfo: { flexDirection: "row", alignItems: "center", gap: 12 },
  botIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { color: "#fff", fontSize: 16, fontFamily: "Onest_600SemiBold" },
  onlineDot: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4ade80" },
  onlineText: { color: "rgba(255,255,255,0.7)", fontSize: 12 },
  messagesList: { paddingHorizontal: 16, paddingTop: 16, flexGrow: 1 },
  bubbleWrapper: {
    flexDirection: "row",
    marginBottom: 12,
    alignItems: "flex-end",
    gap: 8,
  },
  bubbleLeft: { justifyContent: "flex-start" },
  bubbleRight: { justifyContent: "flex-end" },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  bubble: { maxWidth: "75%", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  userBubble: { borderBottomRightRadius: 4 },
  botBubble: { borderWidth: 1, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, lineHeight: 22, fontFamily: "Onest_400Regular" },
  quickPromptsRow: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickPrompt: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickPromptText: { fontSize: 13, fontFamily: "Onest_500Medium" },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    borderWidth: 1,
    maxHeight: 100,
    fontFamily: "Onest_400Regular",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
});
