import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";

const OUT = "brand/LULU-Bank-Brand-Guide.pdf";
const ICON = "artifacts/digital-bank/assets/images/icon.png";
const SPLASH = "artifacts/digital-bank/assets/images/splash.png";

const C = {
  purple: "#6B099C",
  magenta: "#BD1FB8",
  dark: "#0a0612",
  ink: "#1a0a24",
  surface: "#170a22",
  surfaceAlt: "#22102e",
  text: "#F5EAFE",
  textDim: "#B9A6CC",
  white: "#FFFFFF",
  success: "#3DD68C",
  warn: "#F4B740",
  danger: "#FF5C7A",
};

const W = 612;
const H = 792;
const M = 48;

const doc = new PDFDocument({ size: [W, H], margin: 0, autoFirstPage: false, info: {
  Title: "LULU Bank — Brand Guidelines",
  Author: "LULU Bank",
  Subject: "Brand identity, color, typography, and product UI guidelines",
}});

fs.mkdirSync(path.dirname(OUT), { recursive: true });
doc.pipe(fs.createWriteStream(OUT));

function bg(color = C.dark) {
  doc.rect(0, 0, W, H).fill(color);
}
function gradientBg() {
  const g = doc.linearGradient(0, 0, W, H);
  g.stop(0, C.dark).stop(0.55, "#1b0833").stop(1, C.purple);
  doc.rect(0, 0, W, H).fill(g);
}
function brandBar(y = M) {
  const g = doc.linearGradient(M, y, W - M, y);
  g.stop(0, C.purple).stop(1, C.magenta);
  doc.rect(M, y, W - 2 * M, 4).fill(g);
}
function header(eyebrow, title, page) {
  doc.fillColor(C.magenta).font("Helvetica-Bold").fontSize(10)
    .text(eyebrow.toUpperCase(), M, M, { characterSpacing: 2 });
  doc.fillColor(C.text).font("Helvetica-Bold").fontSize(28)
    .text(title, M, M + 18, { width: W - 2 * M });
  brandBar(M + 70);
  if (page) {
    doc.fillColor(C.textDim).font("Helvetica").fontSize(9)
      .text(`Page ${page}`, W - M - 60, M + 4, { width: 60, align: "right" });
  }
}
function footer(pageNum) {
  doc.fillColor(C.textDim).font("Helvetica").fontSize(8)
    .text("LULU Bank — Brand Guidelines  ·  v1.0  ·  May 2026",
      M, H - 30, { width: W - 2 * M, align: "left" });
  doc.text(String(pageNum), M, H - 30, { width: W - 2 * M, align: "right" });
}
function newPage(themeDark = true) {
  doc.addPage();
  bg(themeDark ? C.dark : C.white);
}

// ---------- COVER ----------
doc.addPage();
gradientBg();
// big monogram
const cx = W / 2;
const cy = 280;
doc.save();
doc.circle(cx, cy, 78).lineWidth(0).fill(C.white);
doc.fillColor(C.purple).font("Helvetica-Bold").fontSize(110)
  .text("L", cx - 32, cy - 60);
doc.restore();
doc.fillColor(C.white).font("Helvetica-Bold").fontSize(46)
  .text("LULU Bank", 0, 410, { align: "center", width: W });
doc.fillColor("#EAD7FA").font("Helvetica").fontSize(14)
  .text("Brand Guidelines", 0, 462, { align: "center", width: W, characterSpacing: 4 });
doc.moveTo(W / 2 - 30, 498).lineTo(W / 2 + 30, 498).lineWidth(2).stroke(C.magenta);
doc.fillColor("#D9C2EE").font("Helvetica").fontSize(11)
  .text("Identity · Color · Typography · Product UI", 0, 514, { align: "center", width: W });
doc.fillColor("#B79CD0").fontSize(9)
  .text("Version 1.0  ·  May 2026  ·  Confidential", 0, H - 60, { align: "center", width: W });

// ---------- TOC / INTRO ----------
newPage();
header("Introduction", "About this guide", 2);
doc.fillColor(C.textDim).font("Helvetica").fontSize(11)
  .text(
    "LULU Bank is a mobile-first European challenger bank built around a fast, voice-enabled assistant. " +
    "These guidelines define the visual and verbal system that makes every LULU touchpoint feel calm, " +
    "confident, and unmistakably ours.",
    M, M + 100, { width: W - 2 * M, lineGap: 4 }
  );
const toc = [
  ["01", "Logo & Monogram", "3"],
  ["02", "Color System", "4"],
  ["03", "Typography", "5"],
  ["04", "App Icon & Splash", "6"],
  ["05", "Voice & Tone", "7"],
  ["06", "UI Components", "8"],
];
let ty = M + 220;
toc.forEach(([n, label, p]) => {
  doc.fillColor(C.magenta).font("Helvetica-Bold").fontSize(11).text(n, M, ty);
  doc.fillColor(C.text).font("Helvetica").fontSize(13).text(label, M + 40, ty - 2);
  doc.fillColor(C.textDim).fontSize(11).text(p, W - M - 30, ty - 1, { width: 30, align: "right" });
  doc.moveTo(M + 40, ty + 18).lineTo(W - M - 40, ty + 18).lineWidth(0.5).stroke("#3a2050");
  ty += 36;
});
footer(2);

// ---------- 01 LOGO ----------
newPage();
header("01 — Identity", "Logo & Monogram", 3);
// monogram lockup
const lx = M, ly = M + 110;
doc.roundedRect(lx, ly, 220, 220, 28).fill(C.ink);
doc.save();
const lg = doc.linearGradient(lx + 30, ly + 30, lx + 190, ly + 190);
lg.stop(0, C.purple).stop(1, C.magenta);
doc.roundedRect(lx + 30, ly + 30, 160, 160, 36).fill(lg);
doc.fillColor(C.white).font("Helvetica-Bold").fontSize(110).text("L", lx + 78, ly + 70);
doc.restore();

// wordmark sample
const wx = lx + 250;
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(36).text("LULU Bank", wx, ly + 30);
doc.fillColor(C.textDim).font("Helvetica").fontSize(11)
  .text("Primary wordmark — set in Raleway Bold. Tracking 0, optical kerning. " +
    "Always pair with the monogram on dark surfaces; the wordmark may stand alone " +
    "in body copy or legal contexts.", wx, ly + 80, { width: W - wx - M, lineGap: 3 });

doc.fillColor(C.magenta).font("Helvetica-Bold").fontSize(10).text("CLEAR SPACE", wx, ly + 170);
doc.fillColor(C.textDim).font("Helvetica").fontSize(10)
  .text("Maintain a margin equal to the height of the L on all sides.", wx, ly + 186, { width: W - wx - M });

doc.fillColor(C.magenta).font("Helvetica-Bold").fontSize(10).text("MIN SIZE", wx, ly + 232);
doc.fillColor(C.textDim).font("Helvetica").fontSize(10)
  .text("Monogram: 24 px digital · 8 mm print.  Wordmark: 80 px digital.", wx, ly + 248, { width: W - wx - M });

// don'ts
const dy = ly + 260;
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(13).text("Don't", M, dy);
const donts = [
  "Don't recolor the monogram — keep the purple→magenta gradient.",
  "Don't outline, drop-shadow, or add a glow to the L.",
  "Don't place the wordmark on busy photography without a scrim.",
  "Don't squash, rotate, or skew the lockup.",
];
donts.forEach((t, i) => {
  doc.fillColor(C.danger).fontSize(11).font("Helvetica-Bold").text("✕", M, dy + 24 + i * 18);
  doc.fillColor(C.textDim).font("Helvetica").fontSize(10).text(t, M + 16, dy + 24 + i * 18, { width: W - 2 * M - 16 });
});
footer(3);

// ---------- 02 COLOR ----------
newPage();
header("02 — Color", "Color System", 4);
const swatches = [
  { name: "Royal Purple", hex: C.purple, role: "Primary brand", contrast: "AAA on white" },
  { name: "Electric Magenta", hex: C.magenta, role: "Accent / gradient end", contrast: "AA Large" },
  { name: "Deep Night", hex: C.dark, role: "App background", contrast: "Base surface" },
  { name: "Ink", hex: C.ink, role: "Cards, modals", contrast: "Surface 1" },
  { name: "Surface Alt", hex: C.surfaceAlt, role: "Inputs, chips", contrast: "Surface 2" },
  { name: "Text", hex: C.text, role: "Primary text on dark", contrast: "AAA" },
  { name: "Text Dim", hex: C.textDim, role: "Secondary text", contrast: "AA" },
  { name: "Success", hex: C.success, role: "Positive state", contrast: "AA" },
  { name: "Warn", hex: C.warn, role: "Caution", contrast: "AA" },
  { name: "Danger", hex: C.danger, role: "Errors, declines", contrast: "AA" },
];
const cols = 2;
const cardW = (W - 2 * M - 20) / cols;
const cardH = 84;
let sy = M + 110;
swatches.forEach((s, i) => {
  const col = i % cols;
  const row = Math.floor(i / cols);
  const x = M + col * (cardW + 20);
  const y = sy + row * (cardH + 12);
  doc.roundedRect(x, y, cardW, cardH, 12).fill(C.ink);
  doc.roundedRect(x + 10, y + 10, 64, 64, 10).fill(s.hex);
  doc.fillColor(C.text).font("Helvetica-Bold").fontSize(12).text(s.name, x + 86, y + 14);
  doc.fillColor(C.textDim).font("Helvetica").fontSize(9).text(s.hex.toUpperCase(), x + 86, y + 30);
  doc.fillColor(C.textDim).fontSize(9).text(s.role, x + 86, y + 46, { width: cardW - 96 });
  doc.fillColor(C.magenta).fontSize(8).text(s.contrast, x + 86, y + 64);
});

// gradient strip
const gy = sy + Math.ceil(swatches.length / cols) * (cardH + 12) + 14;
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(11).text("Signature Gradient", M, gy);
const sig = doc.linearGradient(M, gy + 20, W - M, gy + 20);
sig.stop(0, C.purple).stop(1, C.magenta);
doc.roundedRect(M, gy + 20, W - 2 * M, 36, 8).fill(sig);
doc.fillColor(C.textDim).font("Helvetica").fontSize(9)
  .text("linear-gradient(135deg, #6B099C 0%, #BD1FB8 100%) — used on the monogram, primary CTAs, and progress.",
    M, gy + 64, { width: W - 2 * M });
footer(4);

// ---------- 03 TYPOGRAPHY ----------
newPage();
header("03 — Type", "Typography", 5);
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(16).text("Raleway", M, M + 110);
doc.fillColor(C.textDim).font("Helvetica").fontSize(11)
  .text("A geometric sans-serif chosen for its calm, modern voice. Use Bold for product UI " +
    "headings and balances; Regular for body; Medium for labels.",
    M, M + 132, { width: W - 2 * M, lineGap: 3 });

const samples = [
  { label: "Display / 32 Bold", size: 32, weight: "Helvetica-Bold", text: "Your money, made simple." },
  { label: "H1 / 24 Bold", size: 24, weight: "Helvetica-Bold", text: "Welcome back, Diana" },
  { label: "H2 / 18 Bold", size: 18, weight: "Helvetica-Bold", text: "Send money in seconds" },
  { label: "Body / 14 Regular", size: 14, weight: "Helvetica", text: "Just your name and mobile number — we'll send a one-time code." },
  { label: "Caption / 11 Medium", size: 11, weight: "Helvetica-Bold", text: "AVAILABLE BALANCE" },
];
let typY = M + 200;
samples.forEach((s) => {
  doc.fillColor(C.magenta).font("Helvetica-Bold").fontSize(8).text(s.label.toUpperCase(), M, typY, { characterSpacing: 1.5 });
  doc.fillColor(C.text).font(s.weight).fontSize(s.size).text(s.text, M, typY + 14, { width: W - 2 * M });
  typY += 28 + s.size;
});

// scale table
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(11).text("Scale", M, typY);
const scale = [
  ["Display", "32 / 38", "Bold"],
  ["H1", "24 / 30", "Bold"],
  ["H2", "18 / 24", "Bold"],
  ["Body", "14 / 20", "Regular"],
  ["Label", "12 / 16", "Medium"],
  ["Caption", "11 / 14", "Medium · uppercase"],
];
typY += 22;
doc.fillColor(C.textDim).font("Helvetica-Bold").fontSize(9);
doc.text("ROLE", M, typY); doc.text("SIZE / LINE", M + 200, typY); doc.text("WEIGHT", M + 340, typY);
doc.moveTo(M, typY + 14).lineTo(W - M, typY + 14).stroke("#3a2050");
typY += 20;
scale.forEach(([r, sz, w]) => {
  doc.fillColor(C.text).font("Helvetica").fontSize(10).text(r, M, typY);
  doc.fillColor(C.textDim).text(sz, M + 200, typY);
  doc.text(w, M + 340, typY);
  typY += 18;
});
footer(5);

// ---------- 04 APP ICON & SPLASH ----------
newPage();
header("04 — Marks", "App Icon & Splash", 6);
const iy = M + 110;
const iconBox = 200;
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(11).text("App Icon", M, iy);
if (fs.existsSync(ICON)) {
  doc.save();
  doc.roundedRect(M, iy + 18, iconBox, iconBox, 36).clip();
  doc.image(ICON, M, iy + 18, { width: iconBox, height: iconBox });
  doc.restore();
}
doc.fillColor(C.textDim).font("Helvetica").fontSize(10)
  .text("1024×1024 PNG. iOS uses the rounded-square mask automatically; never pre-round " +
    "the source. The L sits optically centered.",
    M, iy + 18 + iconBox + 12, { width: iconBox, lineGap: 3 });

const sxBase = M + iconBox + 30;
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(11).text("Splash", sxBase, iy);
const splashW = W - sxBase - M;
const splashH = splashW * 1.5;
if (fs.existsSync(SPLASH)) {
  doc.save();
  doc.roundedRect(sxBase, iy + 18, splashW, Math.min(splashH, 320), 18).clip();
  doc.image(SPLASH, sxBase, iy + 18, { width: splashW, height: Math.min(splashH, 320), align: "center", valign: "center" });
  doc.restore();
}
doc.fillColor(C.textDim).font("Helvetica").fontSize(10)
  .text("Wordmark + monogram on the signature gradient. Shown for ~600 ms on cold launch.",
    sxBase, iy + 18 + Math.min(splashH, 320) + 12, { width: splashW, lineGap: 3 });
footer(6);

// ---------- 05 VOICE & TONE ----------
newPage();
header("05 — Voice", "Voice & Tone", 7);
doc.fillColor(C.textDim).font("Helvetica").fontSize(11)
  .text("LULU is the calm friend who happens to be brilliant with money. We are clear, " +
    "warm, and never pushy. We speak in short sentences. We confirm before we act.",
    M, M + 110, { width: W - 2 * M, lineGap: 4 });

const principles = [
  ["Clear over clever", "Plain language. Numbers and dates first. No jargon."],
  ["Confirm, then act", "Always summarize and ask yes/no before moving money or changing settings."],
  ["One question at a time", "If we need more info, ask the single most important thing."],
  ["Calm, not cute", "Friendly but adult. No exclamation marks. No emoji in financial copy."],
];
let py = M + 180;
principles.forEach(([h, b]) => {
  doc.fillColor(C.magenta).font("Helvetica-Bold").fontSize(11).text(h, M, py);
  doc.fillColor(C.textDim).font("Helvetica").fontSize(10).text(b, M, py + 16, { width: W - 2 * M, lineGap: 3 });
  py += 56;
});

// do / don't pairs
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(13).text("Examples", M, py + 10);
const pairs = [
  { do: "I can send €40 to Mum from your Main account. Confirm?", dont: "Sure thing!! Sending €40 right now 🚀" },
  { do: "Your balance is €1,284.50.", dont: "You've got a cool €1,284.50 sitting pretty 💰" },
  { do: "I need the IBAN to add this beneficiary. What is it?", dont: "Please provide IBAN, BIC, address, and reference." },
];
let qy = py + 36;
const colW = (W - 2 * M - 16) / 2;
pairs.forEach((p) => {
  doc.roundedRect(M, qy, colW, 60, 10).fill(C.ink);
  doc.fillColor(C.success).font("Helvetica-Bold").fontSize(9).text("DO", M + 12, qy + 10);
  doc.fillColor(C.text).font("Helvetica").fontSize(10).text(p.do, M + 12, qy + 24, { width: colW - 24 });
  doc.roundedRect(M + colW + 16, qy, colW, 60, 10).fill(C.ink);
  doc.fillColor(C.danger).font("Helvetica-Bold").fontSize(9).text("DON'T", M + colW + 28, qy + 10);
  doc.fillColor(C.text).font("Helvetica").fontSize(10).text(p.dont, M + colW + 28, qy + 24, { width: colW - 24 });
  qy += 72;
});
footer(7);

// ---------- 06 COMPONENTS ----------
newPage();
header("06 — Product", "UI Components", 8);
const startY = M + 110;

// Primary button
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(11).text("Primary button", M, startY);
const btnG = doc.linearGradient(M, startY + 20, M + 220, startY + 20);
btnG.stop(0, C.purple).stop(1, C.magenta);
doc.roundedRect(M, startY + 20, 220, 48, 14).fill(btnG);
doc.fillColor(C.white).font("Helvetica-Bold").fontSize(14).text("Send code", M, startY + 36, { width: 220, align: "center" });
doc.fillColor(C.textDim).font("Helvetica").fontSize(9).text("Height 48 · Radius 14 · Raleway Bold 14", M, startY + 76);

// Secondary button
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(11).text("Secondary button", M + 270, startY);
doc.roundedRect(M + 270, startY + 20, 200, 48, 14).lineWidth(1.5).stroke(C.magenta);
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(14).text("Cancel", M + 270, startY + 36, { width: 200, align: "center" });
doc.fillColor(C.textDim).font("Helvetica").fontSize(9).text("1.5 px stroke · transparent fill", M + 270, startY + 76);

// Input
const inY = startY + 110;
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(11).text("Input field", M, inY);
doc.fillColor(C.textDim).font("Helvetica").fontSize(10).text("Full name", M, inY + 22);
doc.roundedRect(M, inY + 38, W - 2 * M, 48, 12).fill(C.surfaceAlt);
doc.fillColor(C.text).font("Helvetica").fontSize(13).text("Diana Thompson", M + 16, inY + 54);

// Card
const cY = inY + 110;
doc.fillColor(C.text).font("Helvetica-Bold").fontSize(11).text("Balance card", M, cY);
const cardG = doc.linearGradient(M, cY + 20, W - M, cY + 180);
cardG.stop(0, C.purple).stop(1, "#3d0858");
doc.roundedRect(M, cY + 20, W - 2 * M, 160, 20).fill(cardG);
doc.fillColor("#E6CFF6").font("Helvetica").fontSize(10).text("AVAILABLE BALANCE", M + 24, cY + 44, { characterSpacing: 1.5 });
doc.fillColor(C.white).font("Helvetica-Bold").fontSize(36).text("€1,284.50", M + 24, cY + 64);
doc.fillColor("#E6CFF6").font("Helvetica").fontSize(11).text("Main · NL98 LULU 0123 4567 89", M + 24, cY + 110);
const chip = doc.linearGradient(M + 24, cY + 140, M + 80, cY + 140);
chip.stop(0, C.magenta).stop(1, "#FF6FE0");
doc.roundedRect(M + 24, cY + 140, 56, 28, 10).fill(chip);
doc.fillColor(C.white).font("Helvetica-Bold").fontSize(10).text("Visa", M + 24, cY + 150, { width: 56, align: "center" });

footer(8);

// ---------- BACK COVER ----------
newPage();
gradientBg();
doc.fillColor(C.white).font("Helvetica-Bold").fontSize(28).text("Stay calm.", 0, 320, { align: "center", width: W });
doc.fillColor(C.white).fontSize(28).text("Stay clear.", 0, 360, { align: "center", width: W });
doc.fillColor("#E6CFF6").font("Helvetica").fontSize(12).text("That's how LULU sounds.", 0, 410, { align: "center", width: W });
doc.fillColor("#B79CD0").fontSize(9).text("brand@lulubank.example  ·  v1.0", 0, H - 60, { align: "center", width: W });

doc.end();
console.log("Wrote", OUT);
