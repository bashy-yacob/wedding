// ============================================================================
// my-countdowns.ts — הספירות שנוצרו (או נפתחו לעריכה) בדפדפן הזה.
// נשמר רק במכשיר (localStorage), בלי שום דבר בשרת. משמש את דף היצירה כדי
// להראות "כבר יצרתם ספירה" עם קישור עריכה — ולחסוך יצירה כפולה של אותה
// ספירה כשרוצים רק לשנות עיצוב או כשאיבדו את קישור העריכה.
// ============================================================================

export type MyCountdown = {
  slug: string;
  token: string;
  names: string;
  eventType: string;
  date: string; // YYYY-MM-DD
  savedAt: number; // ms
  keep?: boolean; // ספירה משודרגת: לא נמחקת, ולכן מוצגת גם אחרי 3 חודשים
};

const KEY = "ad-my-countdowns";
const MAX = 10;
const SLUG_RE = /^[A-Za-z0-9_-]{1,64}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{8,200}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isEntry(x: unknown): x is MyCountdown {
  const e = x as MyCountdown;
  return (
    !!e &&
    typeof e === "object" &&
    typeof e.slug === "string" &&
    SLUG_RE.test(e.slug) &&
    typeof e.token === "string" &&
    TOKEN_RE.test(e.token) &&
    typeof e.names === "string" &&
    typeof e.eventType === "string" &&
    typeof e.date === "string" &&
    DATE_RE.test(e.date) &&
    typeof e.savedAt === "number"
  );
}

/** מוסיף או מעדכן לפי slug, החדש ראשון, עד 10 רשומות. */
export function upsertEntry(list: MyCountdown[], entry: MyCountdown): MyCountdown[] {
  return [entry, ...list.filter((e) => e.slug !== entry.slug)].slice(0, MAX);
}

/**
 * מה להציג בדף היצירה: רק אירועים שעוד לא עברו (או עברו עד 3 חודשים,
 * כמו מדיניות המחיקה) וספירות משודרגות, מהשמור האחרון לראשון.
 */
export function visibleEntries(list: MyCountdown[], today: string): MyCountdown[] {
  const [y, m, d] = today.split("-").map(Number);
  const cutoff = new Date(Date.UTC(y, m - 1 - 3, d)).toISOString().slice(0, 10);
  return list.filter((e) => e.keep === true || e.date >= cutoff).sort((a, b) => b.savedAt - a.savedAt);
}

export function parseStored(raw: string | null): MyCountdown[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter(isEntry).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function readMyCountdowns(): MyCountdown[] {
  try {
    return parseStored(window.localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export function rememberCountdown(entry: Omit<MyCountdown, "savedAt">): void {
  const full = { ...entry, names: entry.names.slice(0, 80), eventType: entry.eventType.slice(0, 30), savedAt: Date.now() };
  if (!isEntry(full)) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(upsertEntry(readMyCountdowns(), full)));
  } catch {
    /* אחסון חסום (מצב פרטי) — פשוט לא נזכור */
  }
}

export function forgetCountdown(slug: string): void {
  try {
    const next = readMyCountdowns().filter((e) => e.slug !== slug);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}
