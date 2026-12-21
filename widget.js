// Little Book of Big Plans: Scriptable widget (runs inside the Scriptable app)
const BASE = "https://5v4s5ys2hh-crypto.github.io/Planner-/";
const param = (args.widgetParameter || "").trim(); // optional exam date, YYYY-MM-DD
const BG1 = new Color("#170c10"), BG2 = new Color("#3a1520");
const INK = new Color("#f6ecd8"), GOLD = new Color("#d4ad5a"), ROSE = new Color("#e8a6b8");
const TILE = new Color("#ffffff", 0.09);

const SYN = 29.530588861;
const age = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % SYN + SYN) % SYN;
const idx = Math.floor((age / SYN) * 8 + 0.5) % 8;
const MOON = ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"];
const NAME = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
const lit = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYN)) / 2) * 100);

let days = null;
if (/^\d{4}-\d{2}-\d{2}$/.test(param)) {
  const t = new Date(param + "T00:00:00"), n = new Date();
  n.setHours(0, 0, 0, 0);
  days = Math.round((t - n) / 864e5);
}

const fam = config.widgetFamily || "medium";
const w = new ListWidget();
const g = new LinearGradient();
g.colors = [BG2, BG1];
g.locations = [0, 1];
g.startPoint = new Point(0, 0);
g.endPoint = new Point(1, 1);
w.backgroundGradient = g;
w.setPadding(14, 14, 14, 14);
w.url = BASE;
w.refreshAfterDate = new Date(Date.now() + 3 * 3600 * 1000);

const serif = (s, wt) => new Font("Georgia", s);
const dateStr = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

function text(st, s, f, c) {
  const t = st.addText(s);
  t.font = f;
  t.textColor = c;
  return t;
}

function tile(parent, label, tab) {
  const s = parent.addStack();
  s.backgroundColor = TILE;
  s.cornerRadius = 14;
  s.setPadding(8, 10, 8, 10);
  s.centerAlignContent();
  s.url = BASE + "?tab=" + tab;
  text(s, label, Font.mediumSystemFont(13), INK);
  return s;
}

if (fam === "small") {
  text(w, dateStr, Font.mediumSystemFont(11), ROSE);
  w.addSpacer(4);
  text(w, MOON[idx], Font.systemFont(40), INK);
  w.addSpacer(2);
  text(w, NAME[idx], serif(15), INK);
  text(w, lit + "% lit", Font.systemFont(11), GOLD);
  w.addSpacer();
  if (days !== null && days >= 0) text(w, days + " days to exam", Font.semiboldSystemFont(12), GOLD);
  else text(w, "Big Plans", serif(12), ROSE);
} else {
  const row = w.addStack();
  row.layoutHorizontally();
  const left = row.addStack();
  left.layoutVertically();
  text(left, dateStr, Font.mediumSystemFont(11), ROSE);
  left.addSpacer(4);
  text(left, MOON[idx], Font.systemFont(38), INK);
  text(left, NAME[idx], serif(15), INK);
  text(left, lit + "% lit", Font.systemFont(11), GOLD);
  left.addSpacer();
  if (days !== null && days >= 0) text(left, days + " days to exam", Font.semiboldSystemFont(12), GOLD);
  else text(left, "Little Book of Big Plans", serif(11), ROSE);
  row.addSpacer(12);
  const right = row.addStack();
  right.layoutVertically();
  const r1 = right.addStack();
  tile(r1, "Today", "today");
  r1.addSpacer(8);
  tile(r1, "Money", "money");
  right.addSpacer(8);
  const r2 = right.addStack();
  tile(r2, "Planner", "plan");
  r2.addSpacer(8);
  tile(r2, "Sky", "sky");
}

if (config.runsInWidget) Script.setWidget(w);
else await w.presentMedium();
Script.complete();
