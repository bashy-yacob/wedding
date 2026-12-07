// ============================================================================
// compress-existing-invitations.mjs — הקטנה חד-פעמית של הזמנות ישנות ב-Storage.
// ----------------------------------------------------------------------------
// מאז #41 כל הזמנה חדשה מוקטנת בדפדפן לפני ההעלאה (src/lib/compressImage.ts).
// הסקריפט הזה עושה את אותו הדבר להזמנות שהועלו לפני כן:
//   - מוריד כל קובץ גדול מ-MIN_BYTES
//   - מקטין לצלע ארוכה של 1600px ושומר כ-JPEG באיכות 82 (כמו בדפדפן)
//   - מעלה בחזרה באותו שם בדיוק — הנתיב ב-DB והקישורים לא משתנים
//
// ברירת המחדל היא הרצת ניסיון (לא משנה כלום). רק עם --apply הקבצים מוחלפים,
// ולפני כל החלפה נשמר עותק של המקור בתיקייה invitation-backups/
// (אלא אם מוסיפים --no-backup, כמו בהרצה מ-GitHub Actions).
//
// הרצה מ-GitHub: Actions → "Compress existing invitations" → Run workflow.
// הרצה מקומית (Node 20.6 ומעלה), מתיקיית הפרויקט:
//   npm i --no-save sharp
//   node --env-file=.env.local scripts/compress-existing-invitations.mjs
//   node --env-file=.env.local scripts/compress-existing-invitations.mjs --apply
//
// צריך ב-.env.local גם SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings →
// API Keys → service_role). המפתח עוקף RLS — לא להעלות אותו לגיט ולא ל-Vercel.
// ============================================================================

import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const BUCKET = "invitations";
const MAX_SIDE = 1600;
const QUALITY = 82;
const MIN_BYTES = 600 * 1024; // קבצים קטנים מזה כבר בסדר
const BACKUP_DIR = "invitation-backups";
const APPLY = process.argv.includes("--apply");
const BACKUP = APPLY && !process.argv.includes("--no-backup");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("חסרים NEXT_PUBLIC_SUPABASE_URL או SUPABASE_SERVICE_ROLE_KEY ב-.env.local");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

async function listAll() {
  const files = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .list("", { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw error;
    files.push(...data.filter((f) => f.id)); // בלי "תיקיות"
    if (data.length < 1000) return files;
  }
}

const mb = (n) => (n / 1024 / 1024).toFixed(1) + "MB";

const files = (await listAll()).filter((f) => (f.metadata?.size ?? 0) > MIN_BYTES);
console.log(`${files.length} קבצים גדולים מ-${mb(MIN_BYTES)}${APPLY ? "" : " (הרצת ניסיון)"}\n`);
if (BACKUP) await mkdir(BACKUP_DIR, { recursive: true });

let before = 0;
let after = 0;
let failed = 0;

for (const f of files) {
  try {
    const { data, error } = await supabase.storage.from(BUCKET).download(f.name);
    if (error) throw error;
    const original = Buffer.from(await data.arrayBuffer());

    const compressed = await sharp(original)
      .rotate() // מיישר לפי EXIF, כמו imageOrientation: "from-image"
      .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" }) // PNG שקוף → רקע לבן
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toBuffer();

    if (compressed.length >= original.length) {
      console.log(`דילוג  ${f.name}  (לא קטן יותר)`);
      continue;
    }

    if (APPLY) {
      if (BACKUP) await writeFile(path.join(BACKUP_DIR, f.name), original);
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(f.name, compressed, {
        upsert: true,
        contentType: "image/jpeg",
        cacheControl: "3600",
      });
      if (upErr) throw upErr;
    }

    before += original.length;
    after += compressed.length;
    console.log(`${APPLY ? "הוחלף" : "יוחלף"}  ${f.name}  ${mb(original.length)} → ${mb(compressed.length)}`);
  } catch (e) {
    failed++;
    console.error(`שגיאה  ${f.name}: ${e.message ?? e}`);
  }
}

console.log(`\nסה"כ: ${mb(before)} → ${mb(after)}  (חיסכון ${mb(before - after)})`);
if (failed) console.log(`${failed} קבצים נכשלו ולא שונו`);
if (!APPLY) console.log("זו הייתה הרצת ניסיון. להחלפה בפועל: הוסיפו --apply");
