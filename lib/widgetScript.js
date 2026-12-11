/** The Scriptable widget, with this app's address and key filled in. */
export function widgetScript(url, token, name) {
  return `// ${name}: home screen widget for Scriptable. Shows what is still to do today.
const URL_BASE = ${JSON.stringify(url)};
const TOKEN = ${JSON.stringify(token || '')};

const req = new Request(URL_BASE + "/api/today");
req.headers = { Authorization: "Bearer " + TOKEN, Accept: "application/json" };
let data = null;
try { data = await req.loadJSON(); } catch (e) {}

const small = config.widgetFamily === "small";
const w = new ListWidget();
w.backgroundColor = new Color("#17191B");
w.url = URL_BASE + "/";
w.setPadding(14, 14, 14, 14);
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

function text(t, size, color, bold) {
  const x = w.addText(t);
  x.font = bold ? Font.boldSystemFont(size) : Font.mediumSystemFont(size);
  x.textColor = new Color(color);
  x.lineLimit = 1;
  return x;
}

if (!data || !data.summary) {
  text(${JSON.stringify(name.toUpperCase())}, 12, "#A9D6D2", true);
  w.addSpacer(6);
  text("Can't reach the app", 13, "#FFFFFF", false);
} else {
  const s = data.summary;
  if (small) {
    text(data.name.toUpperCase(), 11, "#A9D6D2", true);
    w.addSpacer();
    text(s.done + "/" + s.total, 34, "#FFFFFF", true);
    text("done today", 12, "#C9CBD0", false);
    w.addSpacer();
    const late = data.pending.find(p => p.late);
    if (late) text(late.name + " late", 12, "#FFB27A", true);
    else if (data.pending[0]) text("Next: " + data.pending[0].time, 12, "#A9D6D2", true);
    else text("All done", 12, "#A9D6D2", true);
  } else {
    const head = w.addStack();
    head.centerAlignContent();
    const h = head.addText(data.name.toUpperCase() + " · " + s.done + "/" + s.total + " DONE");
    h.font = Font.heavySystemFont(12); h.textColor = Color.white();
    head.addSpacer();
    if (s.late) { const l = head.addText(s.late + " late"); l.font = Font.boldSystemFont(11); l.textColor = new Color("#FF8A3D"); }
    w.addSpacer(8);
    if (!data.pending.length) text("All done for today", 14, "#FFFFFF", true);
    for (const p of data.pending.slice(0, 3)) {
      const row = w.addStack();
      row.centerAlignContent();
      const dot = row.addText("● ");
      dot.font = Font.systemFont(9); dot.textColor = new Color(p.late ? "#FF8A3D" : "#6FC2BB");
      const n = row.addText(p.name);
      n.font = Font.semiboldSystemFont(14); n.textColor = Color.white(); n.lineLimit = 1;
      row.addSpacer();
      const t = row.addText(p.time);
      t.font = Font.mediumSystemFont(12); t.textColor = new Color(p.late ? "#FFB27A" : "#C9CBD0");
      w.addSpacer(5);
    }
    w.addSpacer();
    if (data.tip) text("Tip: " + data.tip, 12, "#FFD27A", true);
    else if (data.next) text(data.next.title + (data.next.days > 0 ? " in " + data.next.days + " days" : data.next.days === 0 ? " today" : ", overdue"), 12, "#A9D6D2", true);
  }
}

if (config.runsInWidget) Script.setWidget(w);
else await (small ? w.presentSmall() : w.presentMedium());
Script.complete();
`;
}
