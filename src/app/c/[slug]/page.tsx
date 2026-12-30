import ScrollToTop from "@/components/ScrollToTop";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createServerClient } from "@/lib/supabase/server";
import { toHebrewDateString, toGregorianString } from "@/lib/hebcal";
import { getCountdownState } from "@/lib/time";
import { getBaseUrl } from "@/lib/url";
import type { Countdown, Blessing } from "@/types/db";
import { CountdownClient } from "./CountdownClient";
import { ScrollHint } from "./ScrollHint";
import { CreatedBanner } from "./CreatedBanner";
import { BlessingsWall } from "./BlessingsWall";
import { ShareWhatsAppButton } from "@/components/ShareWhatsAppButton";
import { DonationCTA } from "@/components/DonationCTA";
import { AdSlot } from "@/components/AdSlot";
import { VendorsLink } from "@/components/VendorsLink";
import { SiteHeader } from "@/components/SiteHeader";
import { getLiveVendorCount } from "@/lib/vendors-data";
import { vendorsAudience } from "@/lib/vendors";
import { FloatingBackground } from "@/components/FloatingBackground";
import { InvitationView } from "@/components/InvitationView";
import { invitationPublicUrl } from "@/lib/storage";
import { Divider, EventOrnament, Check } from "@/components/Ornaments";
import { WallpaperChip } from "@/components/WallpaperChip";
import { AddToCalendar } from "@/components/AddToCalendar";
import { customThemeVars } from "@/lib/themes";
import { DesignNotice } from "@/components/DesignNotice";
import { UpgradeButton } from "@/components/UpgradeButton";
import { paymentsOpen } from "@/lib/upay";
import { isUpgraded } from "@/lib/upgraded";
import { GiftUpgradeButton } from "@/components/GiftUpgradeButton";
import { PendingBlessingsNotice } from "@/components/PendingBlessingsNotice";
import { PageV2 } from "./PageV2";

async function getCountdown(slug: string): Promise<Countdown | null> {
  try {
    const supabase = createServerClient();
    // קריאה דרך RPC מאובטח (get_countdown) — מחזיר שורה לפי slug מדויק בלבד,
    // ללא אפשרות לשלוף את כל הטבלה (ראו migration 0003).
    const { data } = await supabase.rpc("get_countdown", { p_slug: slug });
    const row = Array.isArray(data) ? data[0] : data;
    return (row as Countdown) ?? null;
  } catch {
    // תקלת חיבור → מתייחסים כ"לא נמצא" במקום לקרוס ל-error.tsx
    return null;
  }
}

async function getBlessings(slug: string): Promise<Blessing[]> {
  try {
    const supabase = createServerClient();
    const { data } = await supabase.rpc("get_blessings", { p_slug: slug });
    return (data as Blessing[]) ?? [];
  } catch {
    // כשל בטעינת הברכות לא אמור להפיל את כל עמוד הספירה — מחזירים ריק.
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const countdown = await getCountdown(slug);
  // דפי הספירה האישיים פרטיים — חוסמים אינדוקס בגוגל בכל מקרה.
  const noindex = { robots: { index: false, follow: false } } as const;
  if (!countdown) return { title: "ספירה לא נמצאה", ...noindex };

  const hebrew = toHebrewDateString(countdown.wedding_date);
  const title = countdown.display_names;
  const description = `${hebrew} · הצטרפו לספירה לאחור`;
  const baseUrl = await getBaseUrl();

  return {
    title,
    description,
    ...noindex,
    openGraph: {
      title: `${title} | עד החתונה`,
      description,
      url: `${baseUrl}/c/${slug}`,
      type: "website",
      locale: "he_IL",
    },
    twitter: { card: "summary_large_image", title: `${title} | עד החתונה`, description },
  };
}

export default async function CountdownPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string; token?: string; updated?: string; preview?: string; envelope?: string }>;
}) {
  const { slug } = await params;
  const { created, token, updated, preview, envelope } = await searchParams;

  const countdown = await getCountdown(slug);
  if (!countdown) notFound();

  const [blessings, upgraded] = await Promise.all([
    countdown.allow_blessings ? getBlessings(slug) : Promise.resolve<Blessing[]>([]),
    isUpgraded(slug),
  ]);

  const baseUrl = await getBaseUrl();
  // קישור הספקים: לספקים בזמן הכרזת הפתיחה (אין ספקים פעילים), אחר כך לזוגות.
  const vendorsAudienceValue = vendorsAudience(await getLiveVendorCount());
  const hebrewDate = toHebrewDateString(countdown.wedding_date);
  const gregorianDate = toGregorianString(countdown.wedding_date);
  // סוג האירוע — נופל ל"חתונה" עבור ספירות ישנות שנוצרו לפני התוספת.
  const eventType = countdown.event_type || "חתונה";

  // למצב מזל טוב — נסתיר את הברכה הכפולה (CountdownClient כבר מציג אותה)
  const state = getCountdownState({
    weddingDate: countdown.wedding_date,
    weddingTime: countdown.wedding_time,
  });

  // דריסות התאמה אישית (צבע דגש / פונט) מעל עיצוב הבסיס
  const customStyle = customThemeVars({
    accentColor: countdown.accent_color,
    fontKey: countdown.font_key,
  }) as React.CSSProperties;

  // גרסת העיצוב: השמורה ב-DB, או תצוגה מקדימה (?preview=2) שלא משנה כלום ב-DB.
  const savedVersion = countdown.design_version === 2 ? 2 : 1;
  const previewing = preview === "2" && savedVersion === 1;
  if (savedVersion === 2 || previewing) {
    return (
      <PageV2
        countdown={{ ...countdown, design_version: savedVersion }}
        blessings={blessings}
        slug={slug}
        eventType={eventType}
        hebrewDate={hebrewDate}
        gregorianDate={gregorianDate}
        baseUrl={baseUrl}
        showCreatorBlessing={state.status === "countdown"}
        vendorsAudience={vendorsAudienceValue}
        created={created}
        token={token}
        updated={updated}
        previewing={previewing}
        upgraded={upgraded}
        deletionNotice={!upgraded && <DeletionNotice weddingDate={countdown.wedding_date} />}
        forceEnvelope={envelope === "1" || envelope === "slow"}
        slowEnvelope={envelope === "slow"}
        showEnvelope={
          envelope === "1" ||
          envelope === "slow" ||
          (countdown.theme === "classic" &&
          !created &&
          !updated &&
          !previewing &&
          state.status !== "after")
        }
      />
    );
  }

  return (
    <main
      data-theme={countdown.theme}
      style={customStyle}
      className="bg-animated relative min-h-screen"
    >
      <FloatingBackground />
      {(created || updated) && <ScrollToTop />}

      {/* כפתור צד פינתי קבוע — מדריך לרקע חי על שולחן העבודה */}
      <WallpaperChip slug={slug} />
      <SiteHeader themed />

      {/* ----- מסך ראשון: כותרת + ספירה במלוא הגובה ----- */}
      <section className="relative flex min-h-screen flex-col justify-start px-6 pt-16 pb-36 sm:justify-center sm:pb-16">
        <div className="mx-auto w-full max-w-2xl">
          <DesignNotice slug={slug} version={1} />
          {upgraded && <PendingBlessingsNotice slug={slug} />}
          {!created && !upgraded && <UpgradeButton slug={slug} placement="page" payments={paymentsOpen()} />}
          {created && token && <CreatedBanner
              slug={slug}
              editToken={token}
              names={countdown.display_names}
              eventType={eventType}
              weddingDate={countdown.wedding_date}
            />}

          {updated && (
            <div className="surface-card reveal mb-8 rounded-2xl p-5 text-center">
              <p className="flex items-center justify-center gap-1.5 font-semibold">
                <Check className="h-4 w-4 text-[var(--accent)]" />
                השינויים נשמרו
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                הספירה עודכנה. קישור השיתוף נשאר זהה.
              </p>
            </div>
          )}

          {/* כותרת + שיתוף מאופק בצד (בגובה השמות) */}
          <header className="reveal relative mb-8 text-center" style={{ animationDelay: "0.05s" }}>
            <EventOrnament eventType={eventType} className="mx-auto mb-4 h-10 w-auto" />
            <p className="text-sm text-[var(--muted)]">הספירה ל{eventType} של</p>
            <h1 className="font-display accent-gradient-text mt-1 text-4xl font-extrabold sm:text-5xl">
              {countdown.display_names}
            </h1>

            {/* הקישורים בצד, בגובה השמות; במובייל יורדים למטה וממורכזים */}
            <div className="mt-6 flex justify-center sm:absolute sm:top-1/2 sm:left-0 sm:mt-0 sm:-translate-y-1/2">
              <ShareWhatsAppButton
                compact
                slug={slug}
                displayNames={countdown.display_names}
                eventType={eventType}
                hebrewDate={hebrewDate}
              />
            </div>
          </header>

          {/* מונה / מזל טוב */}
          <div
            className="surface-card reveal rounded-3xl px-6 py-12"
            style={{ animationDelay: "0.15s" }}
          >
            <CountdownClient
              weddingDate={countdown.wedding_date}
              weddingTime={countdown.wedding_time}
              displayNames={countdown.display_names}
              eventType={eventType}
              blessing={countdown.blessing}
            />

            <Divider className="my-8" />

            {/* תאריך עברי כראשי, לועזי קטן לצדו */}
            <div className="text-center">
              <p className="wedding-date font-display text-2xl font-bold sm:text-3xl">
                {hebrewDate}
              </p>
              {countdown.show_gregorian && (
                <p className="mt-1 text-sm text-[var(--muted)]">{gregorianDate}</p>
              )}

              <div className="mt-6">
                <AddToCalendar
                  slug={slug}
                  displayNames={countdown.display_names}
                  eventType={eventType}
                  weddingDate={countdown.wedding_date}
                  weddingTime={countdown.wedding_time}
                  hebrewDate={hebrewDate}
                  url={`${baseUrl}/c/${slug}`}
                />
              </div>
            </div>
          </div>

          {/* ברכת היוצר (בזמן ספירה בלבד) */}
          {countdown.blessing && state.status === "countdown" && (
            <p
              className="creator-blessing font-display reveal mt-8 text-center text-lg"
              style={{ animationDelay: "0.25s" }}
            >
              {countdown.blessing}
            </p>
          )}
        </div>

        {/* עמעום + חיווי גלילה — נעלמים כשמתחילים לגלול */}
        <ScrollHint
          label={countdown.allow_blessings ? "לקיר הברכות" : "להמשך"}
          withHeart={countdown.allow_blessings}
        />
      </section>

      {/* ----- שאר התוכן: קיר ברכות, הזמנה, יצירה ----- */}
      <div id="more" className="mx-auto max-w-2xl px-6 pb-16 pt-4">
        {/* אחרי האירוע — הודעה על מועד המחיקה לפי /policy */}
        {!upgraded && <DeletionNotice weddingDate={countdown.wedding_date} />}

        {/* ספירה משודרגת: בלי שום פרסומת, גם לא קישור הספקים */}
        {/* פרסומת (באנר הידר) — מתחת למסך הראשון, כך שנראית רק בגלילה;
            הסקריפט נטען רק כשהמשבצת מתקרבת למסך */}
        {!upgraded && <AdSlot slot="header" className="ad-countdown-header" lazy />}

        {/* ספקים מומלצים — קישור קטן לדף הספקים */}
        {!upgraded && <VendorsLink eventType={eventType} audience={vendorsAudienceValue} />}

        {/* קיר ברכות — מיד מתחת לספירה */}
        {countdown.allow_blessings && (
          <BlessingsWall slug={slug} blessings={blessings} ads={!upgraded} />
        )}
        {!created && !upgraded && <GiftUpgradeButton slug={slug} eventType={eventType} />}

        {/* הזמנת החתונה */}
        {countdown.invitation_path && (
          <InvitationView
            url={invitationPublicUrl(countdown.invitation_path)}
            displayNames={countdown.display_names}
          />
        )}

        {/* צרו ספירה משלכם */}
        <div className="mt-12 text-center">
          <p className="mb-3 text-sm text-[var(--muted)]">
            רוצים ספירה כזו לחתונה שלכם?
          </p>
          <Link
            href="/create"
            className="inline-block rounded-full bg-[var(--accent)] px-8 py-3 text-sm font-semibold text-[var(--on-accent)] shadow-lg transition hover:opacity-90"
          >
            צרו ספירה משלכם
          </Link>
        </div>

        {/* תרומה */}
        <DonationCTA />
      </div>
    </main>
  );
}

// ----------------------------------------------------------------------------
// הודעת מחיקה — מוצגת רק אחרי תאריך האירוע. חייבת להישאר מסונכרנת עם
// /policy ועם 0012_retention.sql: 3 חודשים אחרי האירוע, לא לפני 6.12.2026.
// ----------------------------------------------------------------------------
const PURGE_START = "2026-12-06";

function DeletionNotice({ weddingDate }: { weddingDate: string }) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(
    new Date(),
  );
  if (weddingDate >= today) return null;

  const [y, m, d] = weddingDate.split("-").map(Number);
  // היום הראשון שבו התאריך כבר "לפני יותר מ-3 חודשים" — כמו ב-SQL:
  // אותו יום בעוד 3 חודשים (נחתך לסוף החודש אם צריך) ועוד יום אחד.
  const lastDayOfTarget = new Date(Date.UTC(y, m - 1 + 4, 0)).getUTCDate();
  const plus3 = Date.UTC(y, m - 1 + 3, Math.min(d, lastDayOfTarget));
  const due = new Date(plus3 + 86_400_000).toISOString().slice(0, 10);
  const deleteOn = due > PURGE_START ? due : PURGE_START;
  // תאריך עברי ראשון, הלועזי אחריו, קטן ו-muted (כלל מערכת העיצוב).
  const hebrewLabel = toHebrewDateString(deleteOn);
  const gregorianLabel = toGregorianString(deleteOn);

  return (
    <p className="surface-card mx-auto mb-8 max-w-xl rounded-2xl px-5 py-4 text-center text-sm leading-relaxed">
      הספירה הזו תימחק ב-<strong>{hebrewLabel}</strong>{" "}
      <span className="text-xs text-[var(--muted)]">({gregorianLabel})</span>, יחד עם כל הברכות ותמונת ההזמנה.
      רוצים לשמור את הברכות למזכרת? כדאי לצלם או להעתיק אותן עד אז.{" "}
      <Link href="/policy" className="accent-text underline-offset-4 hover:underline">
        למדיניות האתר
      </Link>
    </p>
  );
}
