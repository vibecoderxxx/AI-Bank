import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db";
import { eq } from "drizzle-orm";
import { Router } from "express";
import { toFile } from "openai";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.get("/conversations", async (req, res) => {
  try {
    const convs = await db.select().from(conversations).orderBy(conversations.createdAt);
    res.json(convs);
  } catch (err) {
    req.log.error({ err }, "Failed to list conversations");
    res.status(500).json({ error: "Failed to list conversations" });
  }
});

router.post("/conversations", async (req, res) => {
  try {
    const { title } = req.body;
    const [conv] = await db.insert(conversations).values({ title: title || "New Chat" }).returning();
    res.status(201).json(conv);
  } catch (err) {
    req.log.error({ err }, "Failed to create conversation");
    res.status(500).json({ error: "Failed to create conversation" });
  }
});

router.get("/conversations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }
    const msgs = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(messages.createdAt);
    res.json({ ...conv, messages: msgs });
  } catch (err) {
    req.log.error({ err }, "Failed to get conversation");
    res.status(500).json({ error: "Failed to get conversation" });
  }
});

router.delete("/conversations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }
    await db.delete(messages).where(eq(messages.conversationId, id));
    await db.delete(conversations).where(eq(conversations.id, id));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Failed to delete conversation");
    res.status(500).json({ error: "Failed to delete conversation" });
  }
});

router.get("/conversations/:id/messages", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const msgs = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(messages.createdAt);
    res.json(msgs);
  } catch (err) {
    req.log.error({ err }, "Failed to list messages");
    res.status(500).json({ error: "Failed to list messages" });
  }
});

router.post("/conversations/:id/messages", async (req, res) => {
  const id = parseInt(req.params.id);
  const { content } = req.body;

  try {
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }

    await db.insert(messages).values({ conversationId: id, role: "user", content });

    const history = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(messages.createdAt);

    const chatMessages = history.map((m) => ({
      role: m.role as "user" | "assistant" | "system",
      content: m.content,
    }));

    chatMessages.unshift({
      role: "system",
      content: `You are a helpful AI banking assistant for LULU Bank, a digital bank operating in euros (€). You help with account inquiries, transaction questions, financial advice, and general banking support. Be friendly, concise, and professional.

Crucially, before taking ANY action on the user's behalf — sending money, paying a bill, moving funds between accounts, setting up a standing order, blocking a card, changing settings, etc. — you must first restate the action in one short sentence and ask the user to confirm with a clear yes/no question, e.g. "Send €25 to Marco Ricci now — yes or no?". Never assume approval. If the user is vague (missing amount, recipient, date, etc.), ask one short clarifying question before confirming.`,
    });

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    let fullResponse = "";

    const stream = await openai.chat.completions.create({
      model: "gpt-5-nano",
      max_completion_tokens: 4000,
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const chunkContent = chunk.choices[0]?.delta?.content;
      if (chunkContent) {
        fullResponse += chunkContent;
        res.write(`data: ${JSON.stringify({ content: chunkContent })}\n\n`);
      }
    }

    await db.insert(messages).values({ conversationId: id, role: "assistant", content: fullResponse });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Failed to send message");
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to send message" });
    } else {
      res.write(`data: ${JSON.stringify({ error: "Stream failed" })}\n\n`);
      res.end();
    }
  }
});

router.post("/extract-iban", async (req, res) => {
  const { image, mimeType } = req.body as { image?: string; mimeType?: string };
  if (!image) {
    res.status(400).json({ error: "No image provided" });
    return;
  }
  try {
    const dataUrl = image.startsWith("data:")
      ? image
      : `data:${mimeType || "image/jpeg"};base64,${image}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 400,
      messages: [
        {
          role: "system",
          content:
            "You extract bank transfer details from images of invoices, IBAN cards, receipts, or bank slips. Reply ONLY with strict JSON matching: {\"iban\": string|null, \"name\": string|null, \"bic\": string|null, \"bankName\": string|null, \"amount\": number|null, \"reference\": string|null}. Use null when a field is not visible. The IBAN must be uppercased with spaces removed.",
        },
        {
          role: "user",
          content: [
            { type: "text", text: "Extract the bank transfer details from this image." },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content || "{}";
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {};
    }

    const iban =
      typeof parsed.iban === "string" ? parsed.iban.replace(/\s+/g, "").toUpperCase() : null;
    if (!iban || !/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(iban)) {
      res.status(422).json({ error: "Could not detect a valid IBAN in this image." });
      return;
    }

    res.json({
      iban,
      name: typeof parsed.name === "string" ? parsed.name : null,
      bic: typeof parsed.bic === "string" ? parsed.bic.toUpperCase() : null,
      bankName: typeof parsed.bankName === "string" ? parsed.bankName : null,
      amount: typeof parsed.amount === "number" ? parsed.amount : null,
      reference: typeof parsed.reference === "string" ? parsed.reference : null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to extract IBAN");
    res.status(500).json({ error: "Failed to extract IBAN from image" });
  }
});

router.post("/transcribe", async (req, res) => {
  const { audio, mimeType } = req.body;
  if (!audio) {
    res.status(400).json({ error: "No audio provided" });
    return;
  }
  try {
    const buffer = Buffer.from(audio, "base64");
    const ext = (mimeType || "audio/m4a").includes("webm") ? "webm" : "m4a";
    const file = await toFile(buffer, `recording.${ext}`, { type: mimeType || "audio/m4a" });
    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "gpt-4o-mini-transcribe",
    });
    res.json({ text: transcription.text });
  } catch (err) {
    req.log.error({ err }, "Failed to transcribe audio");
    res.status(500).json({ error: "Failed to transcribe audio" });
  }
});

router.post("/voice-reply", async (req, res) => {
  const { conversationId, audio, mimeType } = req.body as {
    conversationId?: number;
    audio?: string;
    mimeType?: string;
  };
  if (!conversationId || !audio) {
    res.status(400).json({ error: "Missing conversationId or audio" });
    return;
  }
  try {
    const buffer = Buffer.from(audio, "base64");
    const ext = (mimeType || "audio/m4a").includes("webm") ? "webm" : "m4a";
    const file = await toFile(buffer, `recording.${ext}`, { type: mimeType || "audio/m4a" });

    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "gpt-4o-mini-transcribe",
    });
    const userText = transcription.text?.trim() || "";
    if (!userText) {
      res.status(400).json({ error: "Could not transcribe audio" });
      return;
    }

    const [conv] = await db.select().from(conversations).where(eq(conversations.id, conversationId));
    if (!conv) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }

    await db.insert(messages).values({ conversationId, role: "user", content: userText });
    const history = await db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.createdAt);

    const chatMessages: { role: "system" | "user" | "assistant"; content: string }[] = [
      {
        role: "system",
        content:
          "You are a helpful AI banking assistant for LULU Bank, a digital bank operating in euros (€). The user is speaking to you, so keep replies short, friendly, and conversational — usually 1–2 sentences. Avoid bullet lists or markdown. Before taking ANY action — sending money, paying a bill, moving funds, changing settings, blocking a card, etc. — restate the action in one short sentence and ask for a yes/no confirmation, e.g. 'Send €25 to Marco now — yes or no?'. Never assume approval. If a key detail is missing (amount, recipient, date), ask one short clarifying question first, then confirm.",
      },
      ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    ];

    const [replyCompletion, ttsPromiseHolder] = [
      openai.chat.completions.create({
        model: "gpt-5-nano",
        max_completion_tokens: 1500,
        messages: chatMessages,
      }),
      null as null,
    ];
    void ttsPromiseHolder;

    const reply = await replyCompletion;
    const replyText = reply.choices[0]?.message?.content?.trim() || "Sorry, I didn't catch that.";

    await db.insert(messages).values({ conversationId, role: "assistant", content: replyText });

    const ttsCompletion = await openai.chat.completions.create({
      model: "gpt-audio",
      modalities: ["text", "audio"],
      audio: { voice: "alloy", format: "mp3" },
      messages: [
        {
          role: "system",
          content:
            "You are a text-to-speech engine. Read the user's message aloud verbatim in a friendly, natural tone. Do not add any commentary, greetings, or extra words.",
        },
        { role: "user", content: replyText.slice(0, 1500) },
      ],
    } as Parameters<typeof openai.chat.completions.create>[0]);

    const audioData = (ttsCompletion.choices[0]?.message as unknown as { audio?: { data?: string } })?.audio?.data;

    res.json({
      userText,
      replyText,
      audio: audioData || null,
      mimeType: "audio/mpeg",
    });
  } catch (err) {
    req.log.error({ err }, "Failed voice reply");
    res.status(500).json({ error: "Failed to generate voice reply" });
  }
});

router.post("/tts", async (req, res) => {
  const { text } = req.body as { text?: string };
  if (!text || !text.trim()) {
    res.status(400).json({ error: "No text provided" });
    return;
  }
  try {
    const trimmed = text.length > 1500 ? text.slice(0, 1500) : text;
    const completion = await openai.chat.completions.create({
      model: "gpt-audio",
      modalities: ["text", "audio"],
      audio: { voice: "alloy", format: "mp3" },
      messages: [
        {
          role: "system",
          content:
            "You are a text-to-speech engine. Read the user's message aloud verbatim in a friendly, natural tone. Do not add any commentary, greetings, or extra words.",
        },
        { role: "user", content: trimmed },
      ],
    } as Parameters<typeof openai.chat.completions.create>[0]);

    const audioData = (completion.choices[0]?.message as unknown as { audio?: { data?: string } })?.audio?.data;
    if (!audioData) {
      res.status(500).json({ error: "No audio returned" });
      return;
    }
    res.json({ audio: audioData, mimeType: "audio/mpeg" });
  } catch (err) {
    req.log.error({ err }, "Failed to synthesize speech");
    res.status(500).json({ error: "Failed to synthesize speech" });
  }
});

export default router;
