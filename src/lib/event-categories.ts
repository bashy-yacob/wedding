// ============================================================================
// event-categories.ts — קיבוץ "סוג האירוע" (טקסט חופשי) לקטגוריות לדף הניהול.
// אנשים כותבים "חתונהההה", "ח-ת-ו-נ-ה!!", "WEDDING", "יומולדת 13"...
// מנרמלים (רק אותיות, בלי אותיות כפולות ברצף) ומחפשים מילות מפתח.
// הסדר חשוב: "חתונת הזהב" היא יום נישואין, "בר מצווה" לפני "ברית".
// ============================================================================

export const EVENT_CATEGORIES = [
  { key: "anniversary", label: "יום נישואין", words: ["נישואין", "חתונתהזהב", "חתונתהכסף", "חתונההכסף", "חתונההזהב"] },
  { key: "wedding", label: "חתונה", words: ["חתונה", "חתונת", "wedding"] },
  { key: "engagement", label: "אירוסין ושידוך", words: ["אירוסין", "שידוך", "וארט", "ורט"] },
  { key: "bar", label: "בר מצווה", words: ["ברמצוה"] },
  { key: "bat", label: "בת מצווה", words: ["בתמצוה"] },
  { key: "brit", label: "ברית", words: ["ברית"] },
  { key: "upsherin", label: "חלאקה", words: ["חלאקה", "חאלקה"] },
  { key: "birthday", label: "יום הולדת", words: ["יומהולדת", "יומולדת", "יומלדת", "יומולת", "יוםהולדת", "יוםההולדת", "birthday"] },
  { key: "birth", label: "לידה", words: ["לידה"] },
  { key: "studies", label: "לימודים ומבחנים", words: ["מבחן", "לימודים", "סיום", "סמינר", "בגרות", "רשיון", "רישיון", "מועצה", "גומר", "סוףשנה"] },
  { key: "trip", label: "טיול, מחנה וחופש", words: ["טיסה", "טיול", "ירחדבש", "חופש", "מחנה", "holiday", "trip"] },
  { key: "other", label: "אחר", words: [] },
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number]["key"];

/** רק אותיות (עברית ולטינית), באותיות קטנות, בלי אות שחוזרת ברצף. */
export function normalizeEventType(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-zא-ת]/g, "")
    .replace(/(.)\1+/g, "$1");
}

// מילות המפתח עוברות את אותו נרמול (למשל "מצווה" → "מצוה")
const MATCHERS = EVENT_CATEGORIES.map((c) => ({
  key: c.key,
  words: c.words.map(normalizeEventType),
}));

/** "חזרה לעבודה מחופשת לידה" היא לא לידה ולא חופש. */
const EXCEPTIONS: [RegExp, EventCategory][] = [[/חופשתלידה/, "other"]];

export function eventCategory(text: string | null | undefined): EventCategory {
  const n = normalizeEventType(text ?? "");
  if (!n) return "other";
  for (const [re, cat] of EXCEPTIONS) if (re.test(n)) return cat;
  for (const m of MATCHERS) if (m.words.some((w) => n.includes(w))) return m.key;
  return "other";
}

export function eventCategoryLabel(key: string): string {
  return EVENT_CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

/** סדר התצוגה בתפריטים (חתונה ראשונה, "אחר" אחרון) — לא סדר הבדיקה. */
export const EVENT_CATEGORY_ORDER: EventCategory[] = [
  "wedding", "bar", "bat", "birthday", "birth", "brit", "upsherin", "engagement",
  "anniversary", "studies", "trip", "other",
];

/** סיכום לפי קטגוריה, ממוין מהגדול לקטן ("אחר" תמיד אחרון). */
export function groupEventTypes(rows: { value: string; n: number }[]): {
  key: EventCategory;
  label: string;
  n: number;
  values: { value: string; n: number }[];
}[] {
  const map = new Map<EventCategory, { value: string; n: number }[]>();
  for (const r of rows) {
    const k = eventCategory(r.value);
    map.set(k, [...(map.get(k) ?? []), r]);
  }
  return [...map.entries()]
    .map(([key, values]) => ({
      key,
      label: eventCategoryLabel(key),
      n: values.reduce((s, v) => s + v.n, 0),
      values: values.sort((a, b) => b.n - a.n),
    }))
    .sort((a, b) => (a.key === "other" ? 1 : b.key === "other" ? -1 : b.n - a.n));
}
