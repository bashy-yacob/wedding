// ============================================================================
// og-text.ts — סידור טקסט עברי לתמונות שיתוף (ImageResponse).
// המנוע שמצייר את התמונה (satori) אינו תומך בכיוון RTL ומצייר כל מחרוזת
// משמאל לימין, כך שעברית יוצאת הפוכה. כאן מפרקים את הטקסט ליחידות לפי
// סדר הקריאה: כל מילה עברית מתהפכת בתוכה, ורצף לטיני או מספר נשאר כמו שהוא.
// את סדר היחידות מימין לשמאל קובע רכיב התצוגה (flex בכיוון row-reverse).
// ============================================================================

type Dir = "R" | "L" | "N";

// אותיות עבריות (כולל צורות מצגת) ופיסוק עברי כמו גרשיים.
const RTL_RE = /[א-תׯ-״יִ-ﭏ]/;
// ניקוד וטעמים — נשארים צמודים לאות שלפניהם.
const MARK_RE = /[֑-ׇ]/;
// אותיות לטיניות וספרות.
const LTR_RE = /[A-Za-z0-9À-ɏ]/;
// תווי בקרת כיוון שאין להם משמעות בציור.
const BIDI_CONTROL_RE = /[‎‏‪-‮⁦-⁩]/g;

const MIRROR: Record<string, string> = {
  "(": ")",
  ")": "(",
  "[": "]",
  "]": "[",
  "{": "}",
  "}": "{",
  "<": ">",
  ">": "<",
};

/** מחלק לאשכולות: תו בסיס יחד עם סימני הניקוד שאחריו. */
function clusters(text: string): string[] {
  const out: string[] = [];
  for (const ch of Array.from(text)) {
    if (MARK_RE.test(ch) && out.length > 0) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

function dirOf(cluster: string): Dir {
  const base = Array.from(cluster)[0] ?? "";
  if (RTL_RE.test(base)) return "R";
  if (LTR_RE.test(base)) return "L";
  return "N";
}

/**
 * הופך מילה עברית לסדר ציור (משמאל לימין), עם היפוך סוגריים.
 * בכל אשכול סימני הניקוד באים לפני האות: satori מצייר סימן ברוחב אפס
 * במקום העט, ואם הוא אחרי האות הוא נוחת על האות שמימינה.
 */
function reverseRtlWord(parts: string[]): string {
  return parts
    .slice()
    .reverse()
    .map((c) => {
      const [base, ...marks] = Array.from(c);
      return marks.reverse().join("") + (MIRROR[base] ?? base);
    })
    .join("");
}

/**
 * מחזיר את יחידות הטקסט בסדר הקריאה (הראשונה היא הימנית ביותר),
 * כל אחת כבר בסדר הציור שלה.
 */
export function rtlTokens(text: string): string[] {
  const cs = clusters(text.replace(BIDI_CONTROL_RE, ""));
  const dirs = cs.map(dirOf);

  // תווים ניטרליים (רווח, פיסוק) מקבלים L רק אם יש L משני צדיהם; אחרת R.
  const resolved: Dir[] = dirs.slice();
  let i = 0;
  while (i < cs.length) {
    if (dirs[i] !== "N") {
      i++;
      continue;
    }
    let j = i;
    while (j < cs.length && dirs[j] === "N") j++;
    const before = i > 0 ? dirs[i - 1] : "R";
    const after = j < cs.length ? dirs[j] : "R";
    const d: Dir = before === "L" && after === "L" ? "L" : "R";
    for (let k = i; k < j; k++) resolved[k] = d;
    i = j;
  }

  const tokens: string[] = [];
  let k = 0;
  while (k < cs.length) {
    const d = resolved[k];
    let end = k;
    while (end < cs.length && resolved[end] === d) end++;
    const run = cs.slice(k, end);
    if (d === "L") {
      const ltr = run.join("").trim();
      if (ltr) tokens.push(ltr);
    } else {
      // רצף עברי: מפצלים למילים לפי רווחים, וכל מילה מתהפכת בתוכה.
      let word: string[] = [];
      for (const c of [...run, " "]) {
        if (/\s/.test(c)) {
          if (word.length) tokens.push(reverseRtlWord(word));
          word = [];
        } else {
          word.push(c);
        }
      }
    }
    k = end;
  }
  return tokens;
}
