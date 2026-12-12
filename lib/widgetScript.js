/** The Scriptable widget, with this app's address and key filled in. Looks like the Today screen. */
export function widgetScript(url, token, name) {
  return `// ${name}: home screen widget for Scriptable. Small, medium and large all work.
const URL_BASE = ${JSON.stringify(url)};
const TOKEN = ${JSON.stringify(token || '')};

// The same colours as the big card on the Today screen.
const THEMES = {
  morning: { bg: "#FDE6CF", ink: "#1C1D1F", sub: "#5E5751", bar: "#0F6E6A", track: ["#FFFFFF", 0.7], card: ["#FFFFFF", 0.72] },
  day:     { bg: "#E3F0EC", ink: "#1C1D1F", sub: "#4E5A57", bar: "#0F6E6A", track: ["#FFFFFF", 0.75], card: ["#FFFFFF", 0.72] },
  late:    { bg: "#FFDCC2", ink: "#1C1D1F", sub: "#7A3F12", bar: "#C2560C", track: ["#FFFFFF", 0.7], card: ["#FFFFFF", 0.7] },
  night:   { bg: "#1C2750", ink: "#F4F1EA", sub: "#B9C1DD", bar: "#7FD3C8", track: ["#FFFFFF", 0.14], card: ["#FFFFFF", 0.08] },
};
// One iPhone symbol per task icon in the app.
const SYMBOLS = { bowl: "fork.knife", bin: "trash.fill", scoop: "tray.fill", water: "drop.fill", heart: "heart.fill", sofa: "sofa.fill",
  scale: "scalemass.fill", wash: "bubbles.and.sparkles.fill", sparkle: "sparkles", paw: "pawprint.fill", comb: "comb.fill",
  wand: "wand.and.stars", bag: "bag.fill", carrier: "briefcase.fill", tooth: "mouth.fill", pill: "pills.fill", star: "star.fill" };

const fam = config.widgetFamily || "medium";
const col = (c) => Array.isArray(c) ? new Color(c[0], c[1]) : new Color(c);

async function getData() {
  const req = new Request(URL_BASE + "/api/today");
  req.headers = { Authorization: "Bearer " + TOKEN, Accept: "application/json" };
  req.timeoutInterval = 15;
  return await req.loadJSON();
}

// The kitten picture, kept on the phone so the widget still shows her when offline.
async function kitten(url, mood) {
  const fm = FileManager.local();
  const path = fm.joinPath(fm.cacheDirectory(), "mochi-kitten-" + mood + ".png");
  if (fm.fileExists(path)) return fm.readImage(path);
  try { const img = await new Request(url).loadImage(); fm.writeImage(path, img); return img; } catch (e) { return null; }
}

function bar(done, total, t, width) {
  const h = 8, ctx = new DrawContext();
  ctx.size = new Size(width, h); ctx.opaque = false; ctx.respectScreenScale = true;
  const track = new Path(); track.addRoundedRect(new Rect(0, 0, width, h), h / 2, h / 2);
  ctx.addPath(track); ctx.setFillColor(col(t.track)); ctx.fillPath();
  const w = total ? Math.max(h, Math.round(width * done / total)) : 0;
  if (w) { const p = new Path(); p.addRoundedRect(new Rect(0, 0, w, h), h / 2, h / 2); ctx.addPath(p); ctx.setFillColor(col(t.bar)); ctx.fillPath(); }
  return ctx.getImage();
}

function text(stack, s, size, color, weight, lines) {
  const x = stack.addText(s);
  x.font = weight === "heavy" ? Font.heavyRoundedSystemFont(size) : weight === "bold" ? Font.boldRoundedSystemFont(size) : weight === "semi" ? Font.semiboldRoundedSystemFont(size) : Font.mediumRoundedSystemFont(size);
  x.textColor = new Color(color);
  x.lineLimit = lines || 1;
  x.minimumScaleFactor = 0.8;
  return x;
}

function icon(stack, p, size) {
  const box = stack.addStack();
  box.size = new Size(size, size);
  box.cornerRadius = size * 0.3;
  box.backgroundColor = new Color(p.bg);
  box.centerAlignContent();
  const sym = SFSymbol.named(SYMBOLS[p.icon] || "star.fill") || SFSymbol.named("star.fill");
  sym.applyFont(Font.semiboldSystemFont(size * 0.48));
  const img = box.addImage(sym.image);
  img.imageSize = new Size(size * 0.56, size * 0.56);
  img.tintColor = new Color(p.fg);
  img.resizable = true;
  img.containerRelativeShape = false;
}

function row(stack, p, t, size) {
  const r = stack.addStack();
  r.centerAlignContent();
  icon(r, p, size);
  r.addSpacer(8);
  text(r, p.name, size >= 24 ? 14 : 13, t.ink, "semi", 1);
  r.addSpacer();
  text(r, p.late ? p.lateText : p.time, 11.5, p.late ? "#C2560C" : t.sub, p.late ? "bold" : "medium", 1);
}

const w = new ListWidget();
let data = null;
try { data = await getData(); } catch (e) {}

if (!data || !data.summary) {
  const t = THEMES.day;
  w.backgroundColor = new Color(t.bg);
  text(w, ${JSON.stringify(name)}, 16, t.ink, "heavy");
  w.addSpacer(4);
  text(w, "Can't reach the app right now.", 12, t.sub, "medium", 2);
  w.url = URL_BASE + "/";
} else {
  const t = THEMES[data.period] || THEMES.day;
  const s = data.summary;
  w.backgroundColor = new Color(t.bg);
  w.url = data.url;
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  const pic = await kitten(data.kitten, data.mood);
  const count = s.done + " of " + s.total + " done" + (s.late ? " · " + s.late + " late" : "");

  if (fam === "small") {
    w.setPadding(12, 12, 12, 12);
    const top = w.addStack(); top.topAlignContent();
    if (pic) { const k = top.addImage(pic); k.imageSize = new Size(62, 58); }
    top.addSpacer();
    const n = top.addStack(); n.layoutVertically();
    text(n, s.done + "/" + s.total, 24, t.ink, "heavy");
    if (s.late) text(n, s.late + " late", 11, "#C2560C", "bold");
    w.addSpacer();
    const late = data.pending.find((p) => p.late);
    text(w, late ? late.name + ": " + late.lateText : data.pending[0] ? "Next: " + data.pending[0].name : "All done!", 12.5, late ? "#9A4508" : t.ink, "bold", 2);
    w.addSpacer(6);
    w.addImage(bar(s.done, s.total, t, 140)).imageSize = new Size(140, 8);
  } else {
    const large = fam === "large" || fam === "extraLarge";
    w.setPadding(14, 14, 14, 16);
    const head = w.addStack(); head.centerAlignContent();
    if (pic) { const k = head.addImage(pic); k.imageSize = large ? new Size(96, 90) : new Size(78, 73); }
    head.addSpacer(8);
    const info = head.addStack(); info.layoutVertically();
    text(info, data.title, large ? 19 : 16, t.ink, "heavy", 2);
    info.addSpacer(3);
    text(info, large ? data.sub : count, 12, t.sub, "medium", 2);
    info.addSpacer(6);
    const bw = large ? 210 : 200;
    info.addImage(bar(s.done, s.total, t, bw)).imageSize = new Size(bw, 8);
    w.addSpacer(large ? 12 : 8);

    const list = w.addStack(); list.layoutVertically();
    const show = data.pending.slice(0, large ? 5 : 2);
    if (!show.length) text(list, "Everything is done for today.", 13, t.ink, "semi");
    show.forEach((p, i) => { if (i) list.addSpacer(large ? 8 : 5); row(list, p, t, large ? 26 : 22); });

    if (large) {
      w.addSpacer();
      if (data.tip || data.portion) {
        const card = w.addStack();
        card.backgroundColor = col(t.card); card.cornerRadius = 12; card.setPadding(8, 10, 8, 10);
        card.layoutVertically();
        if (data.portion) text(card, "Each meal: " + data.portion, 12, t.ink, "semi", 1);
        if (data.tip) text(card, "Tip: " + data.tip, 12, t.sub, "medium", 2);
      }
    }
  }
}

if (config.runsInWidget) Script.setWidget(w);
else if (fam === "small") await w.presentSmall();
else if (fam === "large") await w.presentLarge();
else await w.presentMedium();
Script.complete();
`;
}
