// Reads numbers from a photo's text (the text comes from on-phone OCR). Always shown to you to check before saving.

const num = (s) => {
  let t = String(s).trim();
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, ''); // 3,800 or 3.800 → 3800
  return Number(t.replace(',', '.'));
};

/** Energy as kcal per 100 g, plus the pack size when the label gives energy per pouch or can. */
export function parseLabel(raw) {
  const text = String(raw || '').replace(/\s+/g, ' ').toLowerCase();
  const N = '(\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d+)?)';
  const unitG = packGrams(text);
  let m;

  // kcal per kg: "3,800 kcal/kg", "3800 kcal me/kg", "kcal/kg: 3800"
  if ((m = text.match(new RegExp(`${N}\\s*kcal\\s*(?:me|metabolisable energy|metabolizable energy)?\\s*(?:/|per)\\s*kg`))) || (m = text.match(new RegExp(`kcal\\s*(?:me)?\\s*(?:/|per)\\s*kg\\s*[:=]?\\s*${N}`)))) {
    return { kcalPer100g: round1(num(m[1]) / 10), unitG, found: m[0] };
  }
  // kcal per 100 g
  if ((m = text.match(new RegExp(`${N}\\s*kcal\\s*(?:/|per)\\s*100\\s*g`))) || (m = text.match(new RegExp(`kcal\\s*(?:/|per)\\s*100\\s*g\\s*[:=]?\\s*${N}`)))) {
    return { kcalPer100g: round1(num(m[1])), unitG, found: m[0] };
  }
  // kJ per 100 g
  if ((m = text.match(new RegExp(`${N}\\s*kj\\s*(?:/|per)\\s*100\\s*g`)))) {
    return { kcalPer100g: round1(num(m[1]) / 4.184), unitG, found: m[0] };
  }
  // kcal per pouch / can / tin / sachet / tray
  if ((m = text.match(new RegExp(`${N}\\s*kcal\\s*(?:me)?\\s*(?:/|per)\\s*(?:pouch|can|tin|sachet|tray|cup)`))) || (m = text.match(new RegExp(`kcal\\s*(?:/|per)\\s*(?:pouch|can|tin|sachet|tray)\\s*[:=]?\\s*${N}`)))) {
    const kcal = num(m[1]);
    return { kcalPer100g: unitG ? round1((kcal / unitG) * 100) : null, kcalPerUnit: kcal, unitG, found: m[0] };
  }
  return { kcalPer100g: null, unitG, found: null };
}

/** Net weight of one pouch or can: "net wt 85 g", "3 oz (85g)", "e 85g". */
export function packGrams(text) {
  const t = String(text).toLowerCase();
  let m = t.match(/(?:net\s*(?:wt|weight)?|poids net|e)\s*[:.]?\s*(\d+(?:[.,]\d+)?)\s*g\b/);
  if (m) return num(m[1]);
  m = t.match(/\((\d+(?:[.,]\d+)?)\s*g\)/);
  if (m) return num(m[1]);
  m = t.match(/(\d+(?:[.,]\d+)?)\s*oz\b/);
  if (m) return Math.round(num(m[1]) * 28.35);
  return null;
}

/** Best guess at the feeding chart's daily grams for her weight: rows like "1-2 kg 40-60 g". Check it against the photo. */
export function parseChart(raw, weightG) {
  const text = String(raw || '').toLowerCase().replace(/,/g, '.');
  const kg = weightG / 1000;
  const rows = [];
  const re = /(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*kg[^\d]{0,30}?(\d+(?:\.\d+)?)\s*(?:-|–|to)?\s*(\d+(?:\.\d+)?)?\s*g/g;
  let m;
  while ((m = re.exec(text))) rows.push({ from: +m[1], to: +m[2], low: +m[3], high: m[4] ? +m[4] : +m[3] });
  const row = rows.find((r) => kg >= r.from && kg <= r.to);
  return row ? { gPerDay: Math.round((row.low + row.high) / 2), row } : null;
}

const round1 = (x) => Math.round(x * 10) / 10;
