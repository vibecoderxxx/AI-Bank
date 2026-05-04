import { spacing } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { Audio } from "expo-av";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import * as Haptics from "expo-haptics";
import { haptics } from "@/lib/haptics";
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
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from "react-native-svg";

import FaceIdModal from "@/components/FaceIdModal";
import { ListeningBlob } from "@/components/ListeningBlob";
import { useBankData } from "@/context/BankContext";

function ChatIllustration() {
  return (
    <Svg width={180} height={140} viewBox="0 0 180 140" fill="none">
      <Defs>
        <SvgGradient id="bubA" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#6B099C" />
          <Stop offset="1" stopColor="#ec4899" />
        </SvgGradient>
        <SvgGradient id="bubB" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#22d3ee" />
          <Stop offset="1" stopColor="#BD1FB8" />
        </SvgGradient>
        <SvgGradient id="spark" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#fde68a" />
          <Stop offset="1" stopColor="#f59e0b" />
        </SvgGradient>
      </Defs>

      {/* Soft background blob */}
      <Circle cx={90} cy={70} r={56} fill="rgba(168,85,247,0.10)" />

      {/* Back bubble (cyan→purple, outlined) */}
      <Path
        d="M28 40 Q28 24 44 24 H102 Q118 24 118 40 V70 Q118 86 102 86 H66 L52 100 V86 H44 Q28 86 28 70 Z"
        fill="rgba(34,211,238,0.10)"
        stroke="url(#bubB)"
        strokeWidth={2}
      />

      {/* Front bubble (purple→pink, filled gradient) */}
      <Path
        d="M70 56 Q70 44 82 44 H146 Q158 44 158 56 V84 Q158 96 146 96 H110 L96 110 L100 96 H82 Q70 96 70 84 Z"
        fill="url(#bubA)"
      />

      {/* Three dots inside front bubble (typing) */}
      <Circle cx={102} cy={70} r={4} fill="#fff" opacity={0.95} />
      <Circle cx={114} cy={70} r={4} fill="#fff" opacity={0.75} />
      <Circle cx={126} cy={70} r={4} fill="#fff" opacity={0.55} />

      {/* Sparkle top-right */}
      <Path
        d="M150 22 L153 30 L161 33 L153 36 L150 44 L147 36 L139 33 L147 30 Z"
        fill="url(#spark)"
      />
      {/* Tiny sparkle bottom-left */}
      <Path
        d="M30 100 L31.5 104 L35.5 105.5 L31.5 107 L30 111 L28.5 107 L24.5 105.5 L28.5 104 Z"
        fill="#22d3ee"
        opacity={0.85}
      />
      {/* Pink dot */}
      <Circle cx={160} cy={92} r={3} fill="#ec4899" />
    </Svg>
  );
}

interface PaymentCardData {
  kind?: "send" | "request";
  recipientName: string;
  recipientInitials: string;
  recipientColor: string;
  amount: number;
  phone: string;
  iban: string;
  reference?: string;
  status: "pending" | "confirmed" | "cancelled";
}

interface TikkieCardData {
  tikkieId: string;
  amount: number;
  note: string;
  link: string;
  status: "open" | "paid" | "expired";
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUri?: string;
  paymentCard?: PaymentCardData;
  tikkieCard?: TikkieCardData;
}

interface Contact {
  id: string;
  name: string;
  initials: string;
  color: string;
  phone: string;
  iban: string;
}

const CONTACTS: Contact[] = [
  { id: "1", name: "Emma Larsson",   initials: "EL", color: "#6366f1", phone: "+33 6 12 34 56**", iban: "FR76 3000 6000 0112 3456 7890 189" },
  { id: "2", name: "Marco Ricci",    initials: "MR", color: "#10b981", phone: "+39 320 5567 89**", iban: "IT60 X054 2811 1010 0000 0123 456" },
  { id: "3", name: "Priya Nair",     initials: "PN", color: "#f59e0b", phone: "+91 98 7654 32**", iban: "DE89 3704 0044 0532 0130 00" },
  { id: "4", name: "James Müller",   initials: "JM", color: "#ef4444", phone: "+49 171 2345 67**", iban: "DE27 1007 0024 0066 4440 00" },
  { id: "5", name: "Sofia Andersen", initials: "SA", color: "#8b5cf6", phone: "+45 22 33 44 5**", iban: "DK50 0040 0440 1162 43" },
  { id: "6", name: "Luca Ferrari",   initials: "LF", color: "#0ea5e9", phone: "+39 333 1122 33**", iban: "IT40 S054 2811 1010 0000 0654 321" },
  { id: "7", name: "Amelia Chen",    initials: "AC", color: "#ec4899", phone: "+60 16 2345 67**", iban: "NL91 ABNA 0417 1643 00" },
];

function parseRequestIntent(text: string): { contact: Contact; amount: number; reference?: string } | null {
  const requestVerbRe = /\b(?:request|ask(?:ing)?\s+for|charge|bill|collect|invoice|remind)\b/i;
  if (!requestVerbRe.test(text)) return null;
  const base = parsePaymentIntent(text);
  if (!base) return null;
  return base;
}

function parseTikkieIntent(text: string): { amount: number; note: string } | null {
  const tikkieRe = /\b(?:tikkie|payment\s+link|pay(?:ment)?\s+request|share(?:\s+a)?\s+link|request\s+link)\b/i;
  if (!tikkieRe.test(text)) return null;

  const amountPatterns: RegExp[] = [
    /(?:€|eur|euros?)\s*(\d+(?:[.,]\d{1,2})?)/i,
    /(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur|euros?)\b/i,
    /\b(?:for|of|amount|worth)\s+(\d+(?:[.,]\d{1,2})?)/i,
    /\btikkie\s+(?:for\s+|of\s+)?(\d+(?:[.,]\d{1,2})?)/i,
  ];
  let amount: number | null = null;
  for (const re of amountPatterns) {
    const m = text.match(re);
    if (m) {
      const v = parseFloat(m[1].replace(",", "."));
      if (!isNaN(v) && v > 0 && v < 1_000_000) { amount = v; break; }
    }
  }
  if (amount === null) return null;

  let note = "Payment request";
  const noteRe = /\b(?:for|reference|ref|memo|note|about)[:\s]+([A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9 '\-]{1,40})/i;
  const m = text.match(noteRe);
  if (m) {
    const r = m[1].trim().replace(/\s+(to|the|please|pls|thanks|thx)$/i, "").trim();
    if (r && r.length >= 2 && r.length <= 40 && !/^\d+([.,]\d+)?$/.test(r)) {
      note = r.charAt(0).toUpperCase() + r.slice(1);
    }
  }
  return { amount, note };
}

function parsePaymentIntent(text: string): { contact: Contact; amount: number; reference?: string } | null {
  let contact: Contact | undefined;

  const mentionMatch = text.match(/@([A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)?)/);
  if (mentionMatch) {
    const mentionedName = mentionMatch[1].trim().toLowerCase();
    contact = CONTACTS.find((c) => {
      const full = c.name.toLowerCase();
      const first = full.split(" ")[0];
      return full === mentionedName || full.startsWith(mentionedName) || first === mentionedName;
    });
  }

  if (!contact) {
    const lower = text.toLowerCase();
    contact = CONTACTS.find((c) => {
      const full = c.name.toLowerCase();
      const first = full.split(" ")[0];
      return lower.includes(full) || lower.includes(first);
    });
  }

  if (!contact) return null;

  // Require either a CURRENCY-marked amount, or a payment verb followed
  // directly by a number. Bare numbers alone never trigger a payment card —
  // that prevents false positives like "@Amelia see you at 7".
  const amountPatterns: RegExp[] = [
    /(?:€|eur|euros?)\s*(\d+(?:[.,]\d{1,2})?)/i,
    /(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur|euros?)\b/i,
    /(?:\$|£|rm|usd|gbp)\s*(\d+(?:[.,]\d{1,2})?)/i,
    /(\d+(?:[.,]\d{1,2})?)\s*(?:dollars?|pounds?|usd|gbp|rm)\b/i,
    /\b(?:pay|send|transfer|give|wire)\s+(?:€|\$|£|rm|usd|gbp)?\s*(\d+(?:[.,]\d{1,2})?)/i,
  ];

  let amount: number | null = null;
  for (const re of amountPatterns) {
    const m = text.match(re);
    if (m) {
      const v = parseFloat(m[1].replace(",", "."));
      if (!isNaN(v) && v > 0 && v < 1_000_000) { amount = v; break; }
    }
  }
  if (amount === null) return null;

  // Optional reference / memo: "for lunch", "reference: rent", "ref groceries"
  let reference: string | undefined;
  const refPatterns: RegExp[] = [
    /\b(?:reference|ref|memo|note|for)[:\s]+([A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9 '\-]{1,40})/i,
  ];
  for (const re of refPatterns) {
    const m = text.match(re);
    if (m) {
      const r = m[1].trim().replace(/\s+(to|the|please|pls|thanks|thx)$/i, "").trim();
      if (r && r.length >= 2 && r.length <= 40) { reference = r.charAt(0).toUpperCase() + r.slice(1); break; }
    }
  }

  return { contact, amount, reference };
}

const SUGGESTIONS: Array<{
  label: string;
  dot: string;
  width: `${number}%`;
}> = [
  { label: "Pay €25 to @Marco for dinner", dot: "#ec4899", width: "82%" },
  { label: "Create a tikkie for €30 for pizza", dot: "#BD1FB8", width: "78%" },
  { label: "Request €40 from @Emma",       dot: "#22d3ee", width: "70%" },
  { label: "Snap a receipt and pay",       dot: "#10b981", width: "58%" },
  { label: "What can you do?",             dot: "#f59e0b", width: "48%" },
];

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

let activeConversationId: number | null = null;

interface ConversationSummary {
  id: number;
  title: string;
  createdAt: string;
}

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

async function listConversations(): Promise<ConversationSummary[]> {
  try {
    const res = await fetch(`${BASE_URL}/api/openai/conversations`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function loadConversationMessages(id: number): Promise<Message[]> {
  try {
    const res = await fetch(`${BASE_URL}/api/openai/conversations/${id}`);
    if (!res.ok) return [];
    const data = await res.json();
    const list: Array<{ id: number; role: string; content: string }> = data.messages || [];
    // FlatList is inverted, so newest first
    return list
      .map((m) => ({
        id: `srv-${m.id}`,
        role: (m.role === "assistant" ? "assistant" : "user") as Message["role"],
        content: m.content,
      }))
      .reverse();
  } catch {
    return [];
  }
}

async function deleteConversationRemote(id: number): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/api/openai/conversations/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
}

function PaymentCard({
  data,
  onConfirm,
  onCancel,
  onEdit,
}: {
  data: PaymentCardData;
  onConfirm: () => void;
  onCancel: () => void;
  onEdit: () => void;
}) {
  const confirmed = data.status === "confirmed";
  const cancelled = data.status === "cancelled";
  const pending = data.status === "pending";

  return (
    <View style={styles.payCard}>
      {/* Header: Transfer/Request + type pill */}
      <View style={styles.payHeaderRow}>
        <Text style={styles.payHeaderTitle}>{data.kind === "request" ? "Money Request" : "Transfer"}</Text>
        <View style={styles.payTypePill}>
          <Text style={styles.payTypePillText}>{data.kind === "request" ? "Request payment" : "Fund transfer"}</Text>
        </View>
      </View>

      {/* Big amount */}
      <Text style={styles.payAmountBig}>
        €{data.amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
      </Text>
      {!!data.reference && (
        <Text style={styles.payReference}>Reference: {data.reference}</Text>
      )}

      {/* Recipient row inside bordered inset */}
      <View style={styles.payRecipientCard}>
        <View style={[styles.payAvatarRound, { backgroundColor: data.recipientColor }]}>
          <Text style={styles.payAvatarRoundText}>{data.recipientInitials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.payRecipientName}>{data.recipientName}</Text>
          <View style={styles.payDetailRow}>
            <Feather name="credit-card" size={11} color="rgba(255,255,255,0.5)" />
            <Text style={styles.payRecipientMeta} numberOfLines={1}>{data.iban}</Text>
          </View>
          <View style={styles.payDetailRow}>
            <Feather name="phone" size={11} color="rgba(255,255,255,0.5)" />
            <Text style={styles.payRecipientMeta}>{data.phone}</Text>
          </View>
        </View>
      </View>

      {pending && (
        <>
          <View style={styles.payConfirmRow}>
            <Feather name="alert-circle" size={14} color="rgba(255,255,255,0.55)" />
            <Text style={styles.payConfirmText}>
              {data.kind === "request"
                ? `Request €${data.amount.toFixed(2)} from ${data.recipientName} — confirm?`
                : `Send €${data.amount.toFixed(2)} to ${data.recipientName} — confirm?`}
            </Text>
          </View>
          <View style={styles.payActions}>
            <TouchableOpacity onPress={onCancel} activeOpacity={0.7} hitSlop={8}>
              <Text style={styles.payTextLink}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onEdit} activeOpacity={0.7} hitSlop={8}>
              <Text style={styles.payTextLink}>Edit</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }} />
            <TouchableOpacity onPress={onConfirm} activeOpacity={0.85}>
              <LinearGradient
                colors={["#6B099C", "#BD1FB8", "#d048cb"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.payApproveBorder}
              >
                <View style={styles.payApproveInner}>
                  <Text style={styles.payApproveText}>{data.kind === "request" ? "Send request" : "Approve"}</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </>
      )}

      {confirmed && (
        <View style={styles.payStatusBadge}>
          <View style={[styles.payStatusIcon, { backgroundColor: "rgba(16,185,129,0.2)" }]}>
            <Feather name="check" size={14} color="#10b981" />
          </View>
          <Text style={[styles.payStatusText, { color: "#10b981" }]}>
            {data.kind === "request" ? "Request sent · Awaiting payment" : "Approved · Sent successfully"}
          </Text>
        </View>
      )}

      {cancelled && (
        <View style={styles.payStatusBadge}>
          <View style={[styles.payStatusIcon, { backgroundColor: "rgba(255,255,255,0.08)" }]}>
            <Feather name="x" size={14} color="rgba(255,255,255,0.72)" />
          </View>
          <Text style={[styles.payStatusText, { color: "rgba(255,255,255,0.72)" }]}>Declined</Text>
        </View>
      )}
    </View>
  );
}

/**
 * Lightweight inline markdown renderer for chat bubbles.
 * Supports **bold**, *italic*, `code`, line breaks, and "- " / "* " bullets.
 * No external dependency — keeps bundle size small and avoids RN-web quirks.
 */
function MarkdownText({
  text,
  baseStyle,
}: {
  text: string;
  baseStyle: any;
}) {
  const boldStyle = { fontFamily: "Raleway_700Bold", color: "#fff" } as const;
  const italicStyle = { fontStyle: "italic" as const };
  const codeStyle = {
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: spacing.xs,
    borderRadius: 4,
    fontSize: 13,
  };

  const renderInline = (segment: string, keyPrefix: string) => {
    // Tokenize **bold** / __bold__, *italic* / _italic_, `code`.
    // Non-greedy so multiple occurrences on one line work, and inner spaces
    // (e.g. "** name **") are tolerated and trimmed when rendered.
    const regex = /(\*\*[\s\S]+?\*\*|__[\s\S]+?__|`[^`\n]+`|(?<![A-Za-z0-9])\*[^*\n]+?\*(?![A-Za-z0-9])|(?<![A-Za-z0-9])_[^_\n]+?_(?![A-Za-z0-9]))/g;
    const parts = segment.split(regex).filter((p) => p !== undefined && p !== "");
    return parts.map((part, i) => {
      const key = `${keyPrefix}-${i}`;
      if ((part.startsWith("**") && part.endsWith("**") && part.length >= 4) ||
          (part.startsWith("__") && part.endsWith("__") && part.length >= 4)) {
        return <Text key={key} style={boldStyle}>{part.slice(2, -2).trim()}</Text>;
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
        return <Text key={key} style={codeStyle}>{part.slice(1, -1)}</Text>;
      }
      if ((part.startsWith("*") && part.endsWith("*") && part.length >= 2) ||
          (part.startsWith("_") && part.endsWith("_") && part.length >= 2)) {
        return <Text key={key} style={italicStyle}>{part.slice(1, -1).trim()}</Text>;
      }
      return <Text key={key}>{part}</Text>;
    });
  };

  const lines = text.split("\n");
  return (
    <Text style={baseStyle}>
      {lines.map((rawLine, lineIdx) => {
        const bulletMatch = rawLine.match(/^(\s*)([-*•])\s+(.*)$/);
        const isBullet = !!bulletMatch;
        const lineContent = isBullet ? bulletMatch![3] : rawLine;
        const prefix = isBullet ? "•  " : "";
        return (
          <Text key={lineIdx}>
            {prefix}
            {renderInline(lineContent, `l${lineIdx}`)}
            {lineIdx < lines.length - 1 ? "\n" : ""}
          </Text>
        );
      })}
    </Text>
  );
}

function TikkieCard({
  data,
  onCopy,
  onShare,
  onMarkPaid,
}: {
  data: TikkieCardData;
  onCopy: () => void;
  onShare: () => void;
  onMarkPaid: () => void;
}) {
  const paid = data.status === "paid";
  return (
    <View style={styles.tkCard}>
      <View style={styles.tkHeaderRow}>
        <Text style={styles.tkHeaderTitle}>Payment Link</Text>
        <View style={styles.tkTypePill}>
          <Feather name="link" size={10} color="rgba(255,255,255,0.85)" />
          <Text style={styles.tkTypePillText}>Tikkie</Text>
        </View>
      </View>

      <Text style={styles.tkAmountBig}>
        €{data.amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
      </Text>
      <Text style={styles.tkNote}>{data.note}</Text>

      <View style={styles.tkQrWrap}>
        <View style={styles.tkQrInner}>
          <QRCode value={data.link} size={132} backgroundColor="#ffffff" color="#1a0428" />
        </View>
        <Text style={styles.tkLink} numberOfLines={1}>{data.link}</Text>
      </View>

      {paid ? (
        <View style={styles.tkPaidBadge}>
          <View style={[styles.payStatusIcon, { backgroundColor: "rgba(16,185,129,0.2)" }]}>
            <Feather name="check" size={14} color="#10b981" />
          </View>
          <Text style={[styles.payStatusText, { color: "#10b981" }]}>Paid · Credited to your account</Text>
        </View>
      ) : (
        <View style={styles.tkActionsRow}>
          <TouchableOpacity onPress={onCopy} activeOpacity={0.7} style={styles.tkSecondaryBtn} hitSlop={6}>
            <Feather name="copy" size={13} color="rgba(255,255,255,0.85)" />
            <Text style={styles.tkSecondaryText}>Copy</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onMarkPaid} activeOpacity={0.7} style={styles.tkSecondaryBtn} hitSlop={6}>
            <Feather name="check-circle" size={13} color="rgba(255,255,255,0.85)" />
            <Text style={styles.tkSecondaryText}>Mark paid</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <TouchableOpacity onPress={onShare} activeOpacity={0.85}>
            <LinearGradient
              colors={["#6B099C", "#BD1FB8", "#d048cb"]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.payApproveBorder}
            >
              <View style={styles.payApproveInner}>
                <Text style={styles.payApproveText}>Share link</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function ChatBubble({
  message,
  onConfirmPayment,
  onCancelPayment,
  onEditPayment,
  onTikkieCopy,
  onTikkieShare,
  onTikkieMarkPaid,
}: {
  message: Message;
  onConfirmPayment: (id: string) => void;
  onCancelPayment: (id: string) => void;
  onEditPayment: (id: string) => void;
  onTikkieCopy: (id: string) => void;
  onTikkieShare: (id: string) => void;
  onTikkieMarkPaid: (id: string) => void;
}) {
  const isUser = message.role === "user";
  const hasPayCard = !!message.paymentCard;
  const hasTikkieCard = !!message.tikkieCard;
  const hasCard = hasPayCard || hasTikkieCard;

  return (
    <View style={[styles.bubbleWrapper, isUser ? styles.bubbleRight : styles.bubbleLeft]}>
      {!isUser && (
        <View style={styles.botAvatar}>
          <Text style={styles.botAvatarText}>✦</Text>
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.botBubble,
          hasCard && styles.bubblePayWrap,
        ]}
      >
        {message.imageUri && (
          <Image source={{ uri: message.imageUri }} style={styles.bubbleImage} resizeMode="cover" />
        )}
        {!!message.content && !hasCard && (
          isUser ? (
            <Text style={[styles.bubbleText, styles.userBubbleText]}>
              {message.content}
            </Text>
          ) : (
            <MarkdownText
              text={message.content}
              baseStyle={[styles.bubbleText, styles.botBubbleText]}
            />
          )
        )}
        {hasPayCard && (
          <PaymentCard
            data={message.paymentCard!}
            onConfirm={() => onConfirmPayment(message.id)}
            onCancel={() => onCancelPayment(message.id)}
            onEdit={() => onEditPayment(message.id)}
          />
        )}
        {hasTikkieCard && (
          <TikkieCard
            data={message.tikkieCard!}
            onCopy={() => onTikkieCopy(message.id)}
            onShare={() => onTikkieShare(message.id)}
            onMarkPaid={() => onTikkieMarkPaid(message.id)}
          />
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
  const [showContacts, setShowContacts] = useState(false);
  const [contactQuery, setContactQuery] = useState("");
  const [historyVisible, setHistoryVisible] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [scanningIban, setScanningIban] = useState(false);
  const { addTransaction, createTikkie, markTikkiePaid } = useBankData();
  const inputRef = useRef<TextInput>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const ttsSoundRef = useRef<Audio.Sound | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const listRef = useRef<FlatList>(null);

  // 67/34 are raw web fallbacks emulating iOS safe-area insets, not spacing-scale tokens.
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

  const playBase64Audio = useCallback(async (base64: string) => {
    if (Platform.OS === "web") {
      try {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: "audio/mpeg" });
        const url = URL.createObjectURL(blob);
        const audio = new (window as unknown as { Audio: typeof globalThis.Audio }).Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        audio.onerror = () => URL.revokeObjectURL(url);
        await audio.play();
      } catch {}
      return;
    }
    try { await ttsSoundRef.current?.unloadAsync(); } catch {}
    ttsSoundRef.current = null;
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
    const { sound } = await Audio.Sound.createAsync(
      { uri: `data:audio/mpeg;base64,${base64}` },
      { shouldPlay: true }
    );
    ttsSoundRef.current = sound;
    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        sound.unloadAsync().catch(() => {});
        if (ttsSoundRef.current === sound) ttsSoundRef.current = null;
      }
    });
  }, []);

  const speakReply = useCallback(async (text: string) => {
    if (!text || !text.trim()) return;
    try {
      const res = await fetch(`${BASE_URL}/api/openai/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { audio?: string };
      if (!data.audio) return;
      await playBase64Audio(data.audio);
    } catch {}
  }, [playBase64Audio]);

  const sendMessage = useCallback(async (text?: string, imageUri?: string, viaVoice?: boolean) => {
    const content = (text || input).trim();
    const imgUri = imageUri || attachedImage;
    if (!content && !imgUri) return;
    if (isLoading) return;

    haptics.send();
    setInput("");
    setAttachedImage(null);
    setShowContacts(false);
    setContactQuery("");

    const messageContent = content || (imgUri ? "Here is an image I'd like to share." : "");
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageContent,
      imageUri: imgUri || undefined,
    };

    const tikkieIntent = !imgUri ? parseTikkieIntent(messageContent) : null;
    if (tikkieIntent) {
      const tikkie = createTikkie({ amount: tikkieIntent.amount, note: tikkieIntent.note });
      const cardMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        tikkieCard: {
          tikkieId: tikkie.id,
          amount: tikkie.amount,
          note: tikkie.note,
          link: tikkie.link,
          status: "open",
        },
      };
      setMessages((prev) => [cardMsg, userMsg, ...prev]);
      haptics.moneyRequested();
      return;
    }

    const requestIntent = !imgUri ? parseRequestIntent(messageContent) : null;
    const intent = !imgUri && !requestIntent ? parsePaymentIntent(messageContent) : null;
    const matched = requestIntent || intent;
    if (matched) {
      const cardMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        paymentCard: {
          kind: requestIntent ? "request" : "send",
          recipientName: matched.contact.name,
          recipientInitials: matched.contact.initials,
          recipientColor: matched.contact.color,
          amount: matched.amount,
          phone: matched.contact.phone,
          iban: matched.contact.iban,
          reference: matched.reference,
          status: "pending",
        },
      };
      setMessages((prev) => [cardMsg, userMsg, ...prev]);
      haptics.warning();
      return;
    }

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

      if (!res.ok) throw new Error(`Chat request failed: ${res.status}`);

      let full = "";
      let doneSeen = false;
      const handleLine = (line: string) => {
        if (!line.startsWith("data: ")) return;
        try {
          const data = JSON.parse(line.slice(6));
          if (typeof data.content === "string") full += data.content;
          if (data.done) doneSeen = true;
        } catch {}
      };

      const text = await res.text();
      for (const line of text.split("\n")) handleLine(line);

      if (!full) {
        throw new Error(doneSeen ? "Empty response" : "No data received");
      }

      const aiPayIntent = parsePaymentIntent(full);
      const aiReqIntent = !aiPayIntent ? parseRequestIntent(full) : null;
      const aiMatched = aiPayIntent || aiReqIntent;
      if (aiMatched) {
        const cardMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "",
          paymentCard: {
            kind: aiReqIntent ? "request" : "send",
            recipientName: aiMatched.contact.name,
            recipientInitials: aiMatched.contact.initials,
            recipientColor: aiMatched.contact.color,
            amount: aiMatched.amount,
            phone: aiMatched.contact.phone,
            iban: aiMatched.contact.iban,
            reference: aiMatched.reference,
            status: "pending",
          },
        };
        setMessages((prev) => [cardMsg, ...prev]);
      } else {
        setMessages((prev) => [
          { id: (Date.now() + 1).toString(), role: "assistant", content: full },
          ...prev,
        ]);
      }
      setStreamingContent("");
      speakReply(full);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown error";
      console.warn("[chat] send failed:", reason);
      setMessages((prev) => [
        { id: (Date.now() + 2).toString(), role: "assistant", content: `Sorry, I couldn't reply just now (${reason}). Please try again.` },
        ...prev,
      ]);
      setStreamingContent("");
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, attachedImage, createTikkie, speakReply]);

  const handleTikkieCopy = useCallback(async (messageId: string) => {
    const target = messagesRef.current.find((m) => m.id === messageId);
    if (!target?.tikkieCard) return;
    await Clipboard.setStringAsync(target.tikkieCard.link);
    haptics.copy();
    Alert.alert("Link copied", "Share it anywhere to get paid.");
  }, []);

  const handleTikkieShare = useCallback(async (messageId: string) => {
    const target = messagesRef.current.find((m) => m.id === messageId);
    if (!target?.tikkieCard) return;
    const c = target.tikkieCard;
    try {
      await Share.share({
        message: `${c.note} — €${c.amount.toFixed(2)}\nPay me here: ${c.link}`,
      });
    } catch {}
  }, []);

  const handleTikkieMarkPaid = useCallback((messageId: string) => {
    const target = messagesRef.current.find((m) => m.id === messageId);
    if (!target?.tikkieCard || target.tikkieCard.status !== "open") return;
    const c = target.tikkieCard;
    markTikkiePaid(c.tikkieId);
    addTransaction({
      type: "credit",
      title: c.note,
      description: "Tikkie payment",
      amount: c.amount,
      category: "Income",
      icon: "link",
    });
    haptics.moneyReceived();
    setMessages((prev) => {
      const updated = prev.map((m) =>
        m.id === messageId && m.tikkieCard
          ? { ...m, tikkieCard: { ...m.tikkieCard, status: "paid" as const } }
          : m
      );
      const followUp: Message = {
        id: Date.now().toString() + "-tkok",
        role: "assistant",
        content: `Nice — €${c.amount.toFixed(2)} for "${c.note}" credited to your account.`,
      };
      return [followUp, ...updated];
    });
  }, [markTikkiePaid, addTransaction]);

  const openConversation = useCallback(async (conv: ConversationSummary) => {
    setHistoryVisible(false);
    setIsLoading(true);
    setStreamingContent("");
    setAttachedImage(null);
    processedPaymentsRef.current.clear();
    activeConversationId = conv.id;
    const msgs = await loadConversationMessages(conv.id);
    setMessages(msgs);
    setIsLoading(false);
  }, []);

  const removeConversation = useCallback(async (id: number) => {
    const ok = await deleteConversationRemote(id);
    if (!ok) return;
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversationId === id) {
      activeConversationId = null;
      setMessages([]);
      processedPaymentsRef.current.clear();
    }
  }, []);

  const scanIbanFromUri = useCallback(async (uri: string) => {
    setScanningIban(true);
    try {
      const base64 = uri.startsWith("data:")
        ? uri.split(",")[1]
        : await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const res = await fetch(`${BASE_URL}/api/openai/extract-iban`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mimeType: "image/jpeg" }),
      });
      const data = await res.json();
      if (!res.ok || !data.iban) {
        Alert.alert("No IBAN found", data.error || "I couldn't read an IBAN from that image.");
        return;
      }
      haptics.scanComplete();
      setAttachedImage(null);
      router.push({
        pathname: "/transfer",
        params: {
          iban: data.iban,
          name: data.name || "",
          bankName: data.bankName || "",
          amount: data.amount ? String(data.amount) : "",
        },
      });
    } catch {
      Alert.alert("Scan failed", "Could not analyze that image. Please try again.");
    } finally {
      setScanningIban(false);
    }
  }, []);

  const handleIbanSnap = useCallback(async () => {
    Haptics.selectionAsync();
    if (attachedImage) {
      await scanIbanFromUri(attachedImage);
      return;
    }
    Alert.alert("Snap to pay", "Use a photo of an IBAN, invoice, or bank slip.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Take photo",
        onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== "granted") {
            Alert.alert("Permission needed", "Please allow camera access.");
            return;
          }
          const result = await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true });
          if (!result.canceled && result.assets[0]) await scanIbanFromUri(result.assets[0].uri);
        },
      },
      {
        text: "Choose from gallery",
        onPress: async () => {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== "granted") {
            Alert.alert("Permission needed", "Please allow access to your photo library.");
            return;
          }
          const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7, allowsEditing: true });
          if (!result.canceled && result.assets[0]) await scanIbanFromUri(result.assets[0].uri);
        },
      },
    ]);
  }, [attachedImage, scanIbanFromUri]);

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

  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingStartedAtRef = useRef<number>(0);
  const silenceStartRef = useRef<number | null>(null);
  const speechMsRef = useRef(0);
  const lastMeteringAtRef = useRef<number>(0);
  // Safety cap — recording also ends when the user taps stop or after a
  // sustained silence following detected speech.
  const MAX_RECORDING_MS = 120_000;
  // Minimum useful audio length. Whisper returns empty text for very short
  // clips, which surfaces as a confusing 400 from /voice-reply.
  const MIN_RECORDING_MS = 500;
  // Silence-based auto-stop tuning. Optimised for responsiveness — end
  // the turn quickly once the user clearly stops talking, while still
  // ignoring the warm-up frames iOS produces in the first ~half second
  // (which can read near 0 dBFS before the audio pipeline settles).
  const SILENCE_DB_THRESHOLD = -38; // dBFS — voice clearly above this
  const SILENCE_HOLD_MS = 800;      // end turn ~0.8s after speech stops
  const SILENCE_ARM_AFTER_MS = 700; // ignore warm-up; arm after 0.7s
  const SPEECH_REQUIRED_MS = 250;   // require ~250ms of real voice first

  const finishVoiceTurn = useCallback(async () => {
    const recording = recordingRef.current;
    if (!recording) return;
    recordingRef.current = null;
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    const durationMs = Date.now() - (recordingStartedAtRef.current || Date.now());
    setIsRecording(false);

    if (durationMs < MIN_RECORDING_MS) {
      // Too short to transcribe — discard cleanly without bothering the server.
      try { await recording.stopAndUnloadAsync(); } catch {}
      try {
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      } catch {}
      Alert.alert("Hold to speak", "Tap Mic, speak your question, then tap Stop. The recording was too short to understand.");
      return;
    }

    setIsTranscribing(true);
    try {
      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const uri = recording.getURI();
      if (!uri) throw new Error("No URI");

      // Detect actual container from the recording URI so the server uses
      // the right extension when handing the file to Whisper.
      const lowerUri = uri.toLowerCase();
      let mimeType = "audio/m4a";
      if (lowerUri.endsWith(".webm")) mimeType = "audio/webm";
      else if (lowerUri.endsWith(".mp4")) mimeType = "audio/mp4";
      else if (lowerUri.endsWith(".caf")) mimeType = "audio/x-caf";
      else if (lowerUri.endsWith(".wav")) mimeType = "audio/wav";
      else if (lowerUri.endsWith(".3gp")) mimeType = "audio/3gpp";

      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const conversationId = await getOrCreateConversation();
      const placeholderId = (Date.now() + 4).toString();
      setMessages((prev) => [
        { id: placeholderId, role: "assistant", content: "…" },
        ...prev,
      ]);
      setIsLoading(true);

      const res = await fetch(`${BASE_URL}/api/openai/voice-reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, audio: base64, mimeType }),
      });
      if (!res.ok) {
        let serverMsg = "";
        try {
          const errBody = (await res.json()) as { error?: string };
          serverMsg = errBody?.error || "";
        } catch {}
        // Drop placeholder before showing the alert.
        setMessages((prev) => prev.filter((m) => m.id !== placeholderId));
        throw new Error(serverMsg || "voice-reply failed");
      }
      const data = (await res.json()) as { userText?: string; replyText?: string; audio?: string };

      setMessages((prev) => {
        const filtered = prev.filter((m) => m.id !== placeholderId);
        const next = [...filtered];

        if (data.replyText) {
          const voicePayIntent = parsePaymentIntent(data.replyText);
          const voiceReqIntent = !voicePayIntent ? parseRequestIntent(data.replyText) : null;
          const voiceMatched = voicePayIntent || voiceReqIntent;
          if (voiceMatched) {
            next.unshift({
              id: (Date.now() + 5).toString(),
              role: "assistant",
              content: "",
              paymentCard: {
                kind: voiceReqIntent ? "request" : "send",
                recipientName: voiceMatched.contact.name,
                recipientInitials: voiceMatched.contact.initials,
                recipientColor: voiceMatched.contact.color,
                amount: voiceMatched.amount,
                phone: voiceMatched.contact.phone,
                iban: voiceMatched.contact.iban,
                reference: voiceMatched.reference,
                status: "pending",
              },
            });
          } else {
            next.unshift({ id: (Date.now() + 5).toString(), role: "assistant", content: data.replyText });
          }
        }
        if (data.userText) {
          next.unshift({ id: (Date.now() + 6).toString(), role: "user", content: data.userText });
        }
        return next;
      });

      if (data.audio) {
        await playBase64Audio(data.audio);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.content !== "…"));
      const msg = err instanceof Error ? err.message : "";
      const friendly =
        msg === "Could not transcribe audio"
          ? "I couldn't make out what you said. Please try again in a quieter spot or speak a little closer to the mic."
          : "Could not get a response. Please check your connection and try again.";
      Alert.alert("Voice reply failed", friendly);
    } finally {
      setIsTranscribing(false);
      setIsLoading(false);
    }
  }, [playBase64Audio]);

  const startRecording = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission needed", "Please allow microphone access.");
        return;
      }
      try { await ttsSoundRef.current?.stopAsync(); } catch {}
      try { await ttsSoundRef.current?.unloadAsync(); } catch {}
      ttsSoundRef.current = null;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const opts = {
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
        isMeteringEnabled: true,
      };
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(opts as Audio.RecordingOptions);
      recording.setProgressUpdateInterval(150);

      silenceStartRef.current = null;
      speechMsRef.current = 0;
      lastMeteringAtRef.current = 0;

      recording.setOnRecordingStatusUpdate((status) => {
        if (!status.isRecording) return;
        if (recordingRef.current !== recording) return;
        const m = (status as unknown as { metering?: number }).metering;
        if (typeof m !== "number") return;
        const startedAt = recordingStartedAtRef.current;
        if (!startedAt) return; // ignore frames before start time is recorded
        const now = Date.now();
        const elapsed = now - startedAt;

        // Always-on voice accumulator: count cumulative ms of frames
        // that read above the voice threshold.
        if (m > SILENCE_DB_THRESHOLD) {
          if (lastMeteringAtRef.current > 0) {
            const dt = now - lastMeteringAtRef.current;
            if (dt > 0 && dt < 600) speechMsRef.current += dt;
          }
        }
        lastMeteringAtRef.current = now;

        // Don't even think about auto-stopping until the recording is
        // old enough AND we've actually heard the user talk for a while.
        if (elapsed < SILENCE_ARM_AFTER_MS) return;
        if (elapsed < MIN_RECORDING_MS) return;
        if (speechMsRef.current < SPEECH_REQUIRED_MS) return;

        if (m > SILENCE_DB_THRESHOLD) {
          // Voice present — reset silence timer.
          silenceStartRef.current = null;
        } else {
          if (silenceStartRef.current == null) {
            silenceStartRef.current = now;
          } else if (now - silenceStartRef.current >= SILENCE_HOLD_MS) {
            finishVoiceTurn();
          }
        }
      });

      await recording.startAsync();
      recordingRef.current = recording;
      recordingStartedAtRef.current = Date.now();
      setIsRecording(true);
      haptics.medium();

      autoStopTimerRef.current = setTimeout(() => {
        if (recordingRef.current === recording) finishVoiceTurn();
      }, MAX_RECORDING_MS);
    } catch {
      Alert.alert("Error", "Could not start recording.");
    }
  };

  const stopRecording = async () => {
    await finishVoiceTurn();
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

  const handleInputChange = (text: string) => {
    setInput(text);
    const atIdx = text.lastIndexOf("@");
    if (atIdx !== -1) {
      const query = text.slice(atIdx + 1).split(" ")[0];
      setContactQuery(query);
      setShowContacts(true);
    } else {
      setShowContacts(false);
      setContactQuery("");
    }
  };

  const selectContact = (name: string) => {
    const atIdx = input.lastIndexOf("@");
    const newText = input.slice(0, atIdx) + `@${name} `;
    setInput(newText);
    setShowContacts(false);
    setContactQuery("");
    inputRef.current?.focus();
  };

  const filteredContacts = CONTACTS.filter((c) =>
    c.name.toLowerCase().includes(contactQuery.toLowerCase())
  );

  const messagesRef = useRef<Message[]>([]);
  const processedPaymentsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const [faceIdMessageId, setFaceIdMessageId] = useState<string | null>(null);

  const finalizePayment = useCallback((messageId: string) => {
    if (processedPaymentsRef.current.has(messageId)) return;
    const target = messagesRef.current.find((m) => m.id === messageId);
    if (!target?.paymentCard || target.paymentCard.status !== "pending") return;
    processedPaymentsRef.current.add(messageId);

    const card = target.paymentCard;
    const isRequest = card.kind === "request";
    if (isRequest) {
      haptics.moneyRequested();
    } else {
      haptics.moneySent();
    }

    if (!isRequest) {
      addTransaction({
        type: "debit",
        title: card.recipientName,
        description: "AI Assistant transfer",
        amount: -card.amount,
        category: "Transfer",
        icon: "send",
      });
    }

    setMessages((prev) => {
      const updated = prev.map((m) =>
        m.id === messageId && m.paymentCard
          ? { ...m, paymentCard: { ...m.paymentCard, status: "confirmed" as const } }
          : m
      );
      const followUp: Message = {
        id: Date.now().toString() + "-ok",
        role: "assistant",
        content: isRequest
          ? `Request for €${card.amount.toFixed(2)} sent to ${card.recipientName}. I'll let you know when they pay.`
          : `Face ID verified. €${card.amount.toFixed(2)} sent to ${card.recipientName}. Anything else I can help with?`,
      };
      return [followUp, ...updated];
    });
  }, [addTransaction]);

  const handleConfirmPayment = useCallback((messageId: string) => {
    if (processedPaymentsRef.current.has(messageId)) return;
    const target = messagesRef.current.find((m) => m.id === messageId);
    if (!target?.paymentCard || target.paymentCard.status !== "pending") return;

    // Send-money cards must pass Face ID first. Money requests don't.
    if (target.paymentCard.kind === "request") {
      finalizePayment(messageId);
    } else {
      haptics.buttonPress();
      setFaceIdMessageId(messageId);
    }
  }, [finalizePayment]);

  const faceIdCard = faceIdMessageId
    ? messagesRef.current.find((m) => m.id === faceIdMessageId)?.paymentCard ?? null
    : null;

  const handleCancelPayment = useCallback((messageId: string) => {
    if (processedPaymentsRef.current.has(messageId)) return;
    const target = messagesRef.current.find((m) => m.id === messageId);
    if (!target?.paymentCard || target.paymentCard.status !== "pending") return;
    processedPaymentsRef.current.add(messageId);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMessages((prev) => {
      const updated = prev.map((m) =>
        m.id === messageId && m.paymentCard
          ? { ...m, paymentCard: { ...m.paymentCard, status: "cancelled" as const } }
          : m
      );
      const followUp: Message = {
        id: Date.now().toString() + "-cx",
        role: "assistant",
        content: "No problem. Let me know if you'd like to try a different amount or recipient.",
      };
      return [followUp, ...updated];
    });
  }, []);

  const handleEditPayment = useCallback((messageId: string) => {
    const target = messagesRef.current.find((m) => m.id === messageId);
    if (!target?.paymentCard || target.paymentCard.status !== "pending") return;

    const card = target.paymentCard;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.paymentCard
          ? { ...m, paymentCard: { ...m.paymentCard, status: "cancelled" as const } }
          : m
      )
    );

    router.push({
      pathname: "/transfer",
      params: {
        amount: card.amount.toString(),
        name: card.recipientName,
        iban: card.iban || "",
      },
    });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Message }) => (
      <ChatBubble
        message={item}
        onConfirmPayment={handleConfirmPayment}
        onCancelPayment={handleCancelPayment}
        onEditPayment={handleEditPayment}
        onTikkieCopy={handleTikkieCopy}
        onTikkieShare={handleTikkieShare}
        onTikkieMarkPaid={handleTikkieMarkPaid}
      />
    ),
    [handleConfirmPayment, handleCancelPayment, handleEditPayment, handleTikkieCopy, handleTikkieShare, handleTikkieMarkPaid]
  );
  const keyExtractor = useCallback((item: Message) => item.id, []);
  const isEmpty = messages.length === 0 && !isLoading;

  const canSend = (input.trim().length > 0 || !!attachedImage) && !isLoading;

  return (
    <View style={styles.container}>
      {/* Purple gradient backdrop — same as Home/Insights */}
      <LinearGradient
        colors={["#4a0a6a", "#1a0428", "#0a0612"]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFillObject, { pointerEvents: "none" }]}
      />
      <LinearGradient
        colors={["rgba(168,85,247,0.35)", "rgba(168,85,247,0)"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFillObject, { height: 320, pointerEvents: "none" }]}
      />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + spacing.sm }]}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <Feather name="chevron-left" size={22} color="rgba(255,255,255,0.85)" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>AI Assistant</Text>
          <View style={styles.betaBadge}><Text style={styles.betaText}>beta</Text></View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => {
              Haptics.selectionAsync();
              setMessages([]);
              setAttachedImage(null);
              setStreamingContent("");
              activeConversationId = null;
              processedPaymentsRef.current.clear();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="refresh-cw" size={15} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Body */}
      <View style={styles.body}>
        <ListeningBlob visible={isRecording} />
        {isRecording ? null : isEmpty ? (
          <ScrollView contentContainerStyle={styles.welcomeContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.illoWrap}>
              <ChatIllustration />
            </View>
            <Text style={styles.welcomeHeading}>How can I help you?</Text>
            <View style={styles.draftStack}>
              {SUGGESTIONS.map((s, i) => (
                <Pressable
                  key={s.label}
                  onPress={() => sendMessage(s.label)}
                  style={({ pressed }) => [styles.draftRow, pressed && { opacity: 0.7 }]}
                >
                  <View style={[styles.draftBubble, { width: s.width }]}>
                    <View style={[styles.draftDot, { backgroundColor: s.dot }]} />
                    <Text style={styles.draftText} numberOfLines={2}>{s.label}</Text>
                    <View style={styles.draftTail} />
                  </View>
                  <View style={styles.draftSendBtn}>
                    <Feather name="arrow-up-right" size={13} color="rgba(255,255,255,0.78)" />
                  </View>
                </Pressable>
              ))}
            </View>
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
                    <MarkdownText
                      text={streamingContent}
                      baseStyle={[styles.bubbleText, styles.botBubbleText]}
                    />
                    <ActivityIndicator size="small" color="#a78bfa" style={{ marginTop: spacing.xs, marginLeft: spacing.lg, marginBottom: spacing.sm }} />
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
        <View style={[styles.inputArea, { paddingBottom: bottomPadding + spacing.sm }]}>

          {/* Contact mention suggestions */}
          {!isRecording && showContacts && filteredContacts.length > 0 && (
            <View style={styles.contactPopover}>
              <Text style={styles.contactPopoverLabel}>Tag to send money</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contactList}>
                {filteredContacts.map((c) => (
                  <TouchableOpacity key={c.id} style={styles.contactChip} onPress={() => selectContact(c.name)}>
                    <View style={[styles.contactAvatar, { backgroundColor: c.color + "33" }]}>
                      <Text style={[styles.contactInitials, { color: c.color }]}>{c.initials}</Text>
                    </View>
                    <Text style={styles.contactName} numberOfLines={1}>{c.name.split(" ")[0]}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Image preview + recording status row */}
          {(attachedImage || isRecording || isTranscribing) && (
            <View style={styles.statusRow}>
              {attachedImage && (
                <View style={styles.imagePreviewWrapper}>
                  <Image source={{ uri: attachedImage }} style={styles.imagePreview} resizeMode="cover" />
                  <TouchableOpacity style={styles.removeImageBtn} onPress={() => setAttachedImage(null)}>
                    <Feather name="x" size={11} color="#fff" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {isRecording ? (
            /* Minimal listening UI — single big stop button */
            <View style={styles.recordingDock}>
              <TouchableOpacity
                style={styles.stopBtn}
                onPress={handleMic}
                accessibilityRole="button"
                accessibilityLabel="Stop recording"
              >
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                  <Feather name="square" size={22} color="#fff" />
                </Animated.View>
              </TouchableOpacity>
              <Text style={styles.stopHint}>Tap to stop and send</Text>
            </View>
          ) : (
            <>
              {/* Stacked input card — text on top, action row below */}
              <View style={styles.inputCard}>
                <TextInput
                  ref={inputRef}
                  value={input}
                  onChangeText={handleInputChange}
                  placeholder="Message"
                  placeholderTextColor="rgba(255,255,255,0.55)"
                  style={styles.textInput}
                  multiline
                  maxLength={500}
                  returnKeyType="send"
                  blurOnSubmit={false}
                  onSubmitEditing={() => sendMessage()}
                />

                <View style={styles.inputActionRow}>
                  <TouchableOpacity style={styles.actionBtn} onPress={takePhoto} hitSlop={6}>
                    <Feather name="image" size={20} color="rgba(255,255,255,0.75)" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={handleIbanSnap}
                    hitSlop={6}
                    disabled={scanningIban}
                  >
                    {scanningIban ? (
                      <ActivityIndicator size="small" color="rgba(255,255,255,0.75)" />
                    ) : (
                      <Feather name="camera" size={20} color="rgba(255,255,255,0.75)" />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    hitSlop={6}
                    onPress={() => {
                      const newText = input.endsWith(" ") || input === "" ? input + "@" : input + " @";
                      setInput(newText);
                      setShowContacts(true);
                      setContactQuery("");
                      inputRef.current?.focus();
                    }}
                  >
                    <Feather name="at-sign" size={20} color="rgba(255,255,255,0.75)" />
                  </TouchableOpacity>

                  <View style={{ flex: 1 }} />

                  {canSend ? (
                    <TouchableOpacity style={styles.sendBtn} onPress={() => sendMessage()}>
                      <Feather name="arrow-up" size={18} color="#0a0612" />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={styles.micBtn} onPress={handleMic}>
                      <Feather name="mic" size={18} color="rgba(255,255,255,0.7)" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <Text style={styles.footerText}>Made in Europe ♥</Text>
            </>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* History modal */}
      <Modal
        visible={historyVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setHistoryVisible(false)}
      >
        <Pressable style={styles.historyBackdrop} onPress={() => setHistoryVisible(false)}>
          <Pressable
            style={[styles.historySheet, { paddingBottom: bottomPadding + spacing.lg }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.historyHandle} />
            <View style={styles.historyHeader}>
              <Text style={styles.historyTitle}>Conversations</Text>
              <TouchableOpacity onPress={() => setHistoryVisible(false)} hitSlop={8}>
                <Feather name="x" size={18} color="rgba(255,255,255,0.85)" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.newChatRow}
              onPress={() => {
                setHistoryVisible(false);
                setMessages([]);
                setStreamingContent("");
                activeConversationId = null;
                processedPaymentsRef.current.clear();
              }}
              activeOpacity={0.75}
            >
              <View style={styles.newChatIcon}>
                <Feather name="plus" size={16} color="#fff" />
              </View>
              <Text style={styles.newChatText}>Start a new chat</Text>
            </TouchableOpacity>
            {loadingHistory ? (
              <View style={styles.historyLoader}>
                <ActivityIndicator size="small" color="#a78bfa" />
              </View>
            ) : conversations.length === 0 ? (
              <View style={styles.historyEmpty}>
                <Feather name="message-circle" size={20} color="rgba(255,255,255,0.4)" />
                <Text style={styles.historyEmptyText}>No previous conversations.</Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                {[...conversations].reverse().map((c) => {
                  const isActive = activeConversationId === c.id;
                  return (
                    <View key={c.id} style={[styles.historyRow, isActive && styles.historyRowActive]}>
                      <TouchableOpacity
                        style={styles.historyRowMain}
                        onPress={() => openConversation(c)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.historyDot}>
                          <Feather name="message-square" size={13} color="#fff" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.historyRowTitle} numberOfLines={1}>
                            {c.title || "Untitled chat"}
                          </Text>
                          <Text style={styles.historyRowMeta}>
                            {new Date(c.createdAt).toLocaleDateString("en-EU", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {isActive ? " · current" : ""}
                          </Text>
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          Alert.alert("Delete conversation?", "This cannot be undone.", [
                            { text: "Cancel", style: "cancel" },
                            { text: "Delete", style: "destructive", onPress: () => removeConversation(c.id) },
                          ])
                        }
                        hitSlop={8}
                        style={styles.historyDelete}
                      >
                        <Feather name="trash-2" size={14} color="rgba(255,150,150,0.8)" />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <FaceIdModal
        visible={!!faceIdCard}
        amount={faceIdCard?.amount ?? 0}
        recipientName={faceIdCard?.recipientName ?? ""}
        recipientIban={faceIdCard?.iban}
        recipientPhone={faceIdCard?.phone}
        onSuccess={() => {
          const id = faceIdMessageId;
          setFaceIdMessageId(null);
          if (id) finalizePayment(id);
        }}
        onCancel={() => setFaceIdMessageId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  headerSparkle: { color: "#a78bfa", fontSize: 16 },
  headerTitle: { color: "#fff", fontSize: 16, fontFamily: "Raleway_600SemiBold" },
  betaBadge: {
    backgroundColor: "rgba(167,139,250,0.2)",
    borderRadius: 6,
    paddingHorizontal: spacing.xs,
    paddingVertical: 0,
    marginLeft: spacing.xs,
  },
  betaText: { color: "#a78bfa", fontSize: 10, fontFamily: "Raleway_500Medium" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },

  historyBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  historySheet: {
    backgroundColor: "#15101f",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  historyHandle: {
    alignSelf: "center",
    width: 38, height: 4, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginBottom: spacing.md,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: spacing.md,
  },
  historyTitle: { color: "#fff", fontSize: 17, fontFamily: "Raleway_700Bold" },
  newChatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 14,
    backgroundColor: "rgba(189,31,184,0.14)",
    borderWidth: 1,
    borderColor: "rgba(189,31,184,0.35)",
    marginBottom: spacing.md,
  },
  newChatIcon: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "#BD1FB8",
    alignItems: "center", justifyContent: "center",
  },
  newChatText: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  historyLoader: { paddingVertical: spacing.xl, alignItems: "center" },
  historyEmpty: { paddingVertical: spacing.xl, alignItems: "center", gap: spacing.sm },
  historyEmptyText: { color: "rgba(255,255,255,0.5)", fontSize: 13, fontFamily: "Raleway_500Medium" },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 12,
    marginBottom: 4,
  },
  historyRowActive: { backgroundColor: "rgba(255,255,255,0.05)" },
  historyRowMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md },
  historyDot: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "rgba(107,9,156,0.5)",
    alignItems: "center", justifyContent: "center",
  },
  historyRowTitle: { color: "#fff", fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  historyRowMeta: { color: "rgba(255,255,255,0.5)", fontSize: 11, fontFamily: "Raleway_400Regular", marginTop: 2 },
  historyDelete: { padding: spacing.sm },

  actionBtnAccent: {
    backgroundColor: "rgba(189,31,184,0.25)",
    borderWidth: 1,
    borderColor: "rgba(189,31,184,0.5)",
    borderRadius: 999,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: spacing.xs,
  },

  body: { flex: 1 },

  welcomeContainer: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  illoWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  welcomeHeading: {
    color: "#fff",
    fontSize: 28,
    fontFamily: "Raleway_700Bold",
    textAlign: "center",
    marginBottom: spacing.xl,
    letterSpacing: -0.5,
  },
  suggestionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing.sm,
    rowGap: spacing.md,
    justifyContent: "flex-start",
    width: "100%",
  },
  suggestionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    width: "48%",
  },
  suggestionChipPressed: { backgroundColor: "rgba(255,255,255,0.12)" },
  suggestionIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  suggestionIcon: { fontSize: 18 },
  suggestionLabel: { color: "rgba(255,255,255,0.9)", fontSize: 13, fontFamily: "Raleway_500Medium", flex: 1 },
  welcomeSub: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    fontFamily: "Raleway_400Regular",
    marginTop: -8,
    marginBottom: spacing.xl,
  },
  draftStack: { width: "100%", gap: spacing.md, marginBottom: spacing.xs },
  draftRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    position: "relative",
  },
  draftBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    borderBottomLeftRadius: 4,
    minHeight: 42,
  },
  draftDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  draftText: {
    flex: 1,
    color: "rgba(255,255,255,0.9)",
    fontSize: 13.5,
    fontFamily: "Raleway_500Medium",
  },
  draftTail: {
    position: "absolute",
    left: -1,
    bottom: -1,
    width: 10,
    height: 10,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderBottomLeftRadius: 4,
  },
  draftSendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.xs,
  },
  draftHintRow: {
    position: "absolute",
    right: 0,
    top: -16,
  },
  draftHint: {
    color: "rgba(168,85,247,0.85)",
    fontSize: 10.5,
    fontFamily: "Raleway_600SemiBold",
    letterSpacing: 0.3,
  },
  learnLink: { marginTop: spacing.xxxl },
  learnText: { color: "rgba(255,255,255,0.72)", fontSize: 13, fontFamily: "Raleway_400Regular" },

  messagesList: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, flexGrow: 1 },
  bubbleWrapper: { flexDirection: "row", marginBottom: spacing.md, alignItems: "flex-end", gap: spacing.sm },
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
  userBubble: { backgroundColor: "#6B099C", borderBottomRightRadius: 4 },
  botBubble: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderBottomLeftRadius: 4,
  },
  bubbleText: { fontSize: 15, lineHeight: 22, fontFamily: "Raleway_400Regular", paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  userBubbleText: { color: "#fff" },
  botBubbleText: { color: "rgba(255,255,255,0.9)", paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  bubbleImage: { width: 200, height: 150, borderRadius: 12 },

  /* Contact popover */
  contactPopover: {
    backgroundColor: "rgba(20,10,50,0.95)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    marginBottom: spacing.xs,
  },
  contactPopoverLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 11,
    fontFamily: "Raleway_500Medium",
    letterSpacing: 0.4,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
  },
  contactList: { paddingHorizontal: spacing.sm, gap: spacing.xs },
  contactChip: {
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    minWidth: 56,
  },
  contactAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
  },
  contactInitials: { fontSize: 14, fontFamily: "Raleway_600SemiBold" },
  contactName: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontFamily: "Raleway_500Medium", textAlign: "center" },

  /* Status row (image preview / recording) */
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.xs,
  },
  imagePreviewWrapper: { position: "relative" },
  imagePreview: { width: 56, height: 56, borderRadius: 10, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  removeImageBtn: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
  },
  recordingBadge: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  recordingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#ff4d6d" },
  recordingText: { color: "#a78bfa", fontSize: 13, fontFamily: "Raleway_500Medium" },

  /* Input area wrapper */
  inputArea: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.07)",
    backgroundColor: "rgba(255,255,255,0.02)",
    gap: spacing.xs,
  },

  /* Stacked input card */
  inputCard: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  textInput: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Raleway_400Regular",
    minHeight: 24,
    maxHeight: 110,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  textInputRecording: { color: "#a78bfa" },
  inputActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: 0,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },
  atIcon: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 17,
    fontFamily: "Raleway_600SemiBold",
    lineHeight: 20,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  micBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  micBtnActive: { backgroundColor: "rgba(255,77,109,0.2)" },
  recordingDock: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  stopBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#bd1fb8",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#bd1fb8",
    shadowOpacity: 0.6,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  stopHint: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
  },
  footerText: {
    textAlign: "center",
    color: "rgba(255,255,255,0.45)",
    fontSize: 11,
    fontFamily: "Raleway_400Regular",
    paddingBottom: 0,
  },

  /* Payment confirmation card */
  bubblePayWrap: {
    maxWidth: "85%",
    backgroundColor: "transparent",
    borderWidth: 0,
    padding: 0,
  },
  payCard: {
    backgroundColor: "#1a1530",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    borderRadius: 22,
    padding: spacing.lg,
    minWidth: 300,
  },
  payHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  payHeaderTitle: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Raleway_700Bold",
  },
  payTypePill: {
    backgroundColor: "rgba(99,102,241,0.18)",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 999,
  },
  payTypePillText: {
    color: "#a5b4fc",
    fontSize: 12,
    fontFamily: "Raleway_600SemiBold",
  },
  payAmountBig: {
    color: "#fff",
    fontSize: 30,
    fontFamily: "Raleway_700Bold",
    letterSpacing: -0.5,
  },
  payReference: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    fontFamily: "Raleway_400Regular",
    marginTop: spacing.xs,
  },
  payRecipientCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
  },
  payAvatarRound: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  payAvatarRoundText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Raleway_700Bold",
  },
  payRecipientName: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Raleway_600SemiBold",
  },
  payRecipientMeta: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 11,
    fontFamily: "Raleway_400Regular",
    marginTop: 0,
    flexShrink: 1,
  },
  payDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  payConfirmRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  payConfirmText: {
    flex: 1,
    color: "rgba(255,255,255,0.78)",
    fontSize: 13,
    fontFamily: "Raleway_500Medium",
    lineHeight: 18,
  },
  payActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  payTextLink: {
    color: "#7c8cff",
    fontSize: 15,
    fontFamily: "Raleway_600SemiBold",
  },
  payApproveBorder: {
    borderRadius: 999,
    padding: 0,
  },
  payApproveInner: {
    backgroundColor: "#1a1530",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  payApproveText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Raleway_700Bold",
  },
  payStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  tkCard: {
    width: 300,
    borderRadius: 22,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: "rgba(15,8,30,0.92)",
    borderWidth: 1,
    borderColor: "rgba(189,31,184,0.35)",
  },
  tkHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  tkHeaderTitle: {
    color: "rgba(255,255,255,0.92)",
    fontSize: 13,
    fontFamily: "Raleway_600SemiBold",
    letterSpacing: 0.3,
  },
  tkTypePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  tkTypePillText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 10,
    fontFamily: "Raleway_600SemiBold",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  tkAmountBig: {
    color: "#fff",
    fontSize: 34,
    lineHeight: 38,
    fontFamily: "Raleway_700Bold",
    marginTop: spacing.xs,
  },
  tkNote: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 12,
    fontFamily: "Raleway_500Medium",
    marginTop: 2,
    marginBottom: spacing.md,
  },
  tkQrWrap: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 16,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  tkQrInner: {
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: 12,
  },
  tkLink: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    maxWidth: 240,
  },
  tkActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  tkSecondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tkSecondaryText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontFamily: "Raleway_600SemiBold",
  },
  tkPaidBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  payStatusIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  payStatusText: {
    fontSize: 13,
    fontFamily: "Raleway_600SemiBold",
  },
});
