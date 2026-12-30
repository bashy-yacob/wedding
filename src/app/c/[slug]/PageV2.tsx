import ScrollToTop from "@/components/ScrollToTop";
import { MagnetSkyscraper } from "@/components/MagnetAd";
import Link from "next/link";
import type { Countdown, Blessing } from "@/types/db";
import { CountdownClient } from "./CountdownClient";
import { CreatedBanner } from "./CreatedBanner";
import { BlessingsWall } from "./BlessingsWall";
import { ShareWhatsAppButton } from "@/components/ShareWhatsAppButton";
import { DonationCTA } from "@/components/DonationCTA";
import { AdSlot } from "@/components/AdSlot";
import { VendorsLink } from "@/components/VendorsLink";
import { SiteHeader } from "@/components/SiteHeader";
import type { VendorsAudience } from "@/lib/vendors";
import { InvitationView } from "@/components/InvitationView";
import { WallpaperChip } from "@/components/WallpaperChip";
import { AddToCalendar } from "@/components/AddToCalendar";
import { Check } from "@/components/Ornaments";
import { AnimatedEventOrnament, AnimatedPlus } from "@/components/AnimatedIcons";
import { DesignNotice } from "@/components/DesignNotice";
import { UpgradeButton } from "@/components/UpgradeButton";
import { paymentsOpen } from "@/lib/upay";
import { GiftUpgradeButton } from "@/components/GiftUpgradeButton";
import { PendingBlessingsNotice } from "@/components/PendingBlessingsNotice";
import { invitationPublicUrl } from "@/lib/storage";
import { customThemeVars } from "@/lib/themes";
import { preload } from "react-dom";
import { EnvelopeIntro } from "./EnvelopeIntro";
import { ENVELOPE_IMAGES, envelopeGateScript } from "./envelope-shared";
import { CardFit } from "./CardFit";
import { cardFitScript } from "./card-fit";
import "../../design-v2.css";

function ChevronDown() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

interface Props {
  countdown: Countdown;
  blessings: Blessing[];
  slug: string;
  eventType: string;
  vendorsAudience?: VendorsAudience;
  hebrewDate: string;
  gregorianDate: string;
  baseUrl: string;
  showCreatorBlessing: boolean;
  created?: string;
  token?: string;
  updated?: string;
  previewing: boolean;
  /** ספירה משודרגת: בלי שום פרסומת, גם לא קישור הספקים */
  upgraded?: boolean;
  deletionNotice: React.ReactNode;
  // פתיחת מעטפה בכניסה — page.tsx מחליט מתי (ערכה קלאסית, לא ליוצרים, לא אחרי האירוע)
  showEnvelope?: boolean;
  // ?envelope=1 — מציג את המעטפה בכל מקרה, לבדיקה ולהדגמה, בלי לסמן "נצפה"
  forceEnvelope?: boolean;
  // ?envelope=slow — כמו ?envelope=1, אבל לאט פי 5
  slowEnvelope?: boolean;
}

// עיצוב גרסה 2 — "הזמנת נייר": כרטיס נייר עם מסגרת כפולה וחותם, ספירה בקווי שיער.
export function PageV2({
  countdown,
  blessings,
  slug,
  eventType,
  vendorsAudience,
  hebrewDate,
  gregorianDate,
  baseUrl,
  showCreatorBlessing,
  created,
  token,
  updated,
  previewing,
  upgraded = false,
  deletionNotice,
  showEnvelope = false,
  forceEnvelope = false,
  slowEnvelope = false,
}: Props) {
  const customStyle = customThemeVars({
    accentColor: countdown.accent_color,
    fontKey: countdown.font_key,
  }) as React.CSSProperties;

  if (countdown.theme === "classic") preload("/envelope/seal.webp", { as: "image" });
  if (showEnvelope) {
    ENVELOPE_IMAGES.forEach((href) => preload(href, { as: "image", fetchPriority: "high" }));
  }

  return (
    <main data-theme={countdown.theme} data-design="2" style={customStyle} className="v2 min-h-screen">
      {(created || updated) && <ScrollToTop />}
      {showEnvelope && (
        <>
          <EnvelopeIntro
            slug={slug}
            names={countdown.display_names}
            eventType={eventType}
            weddingDate={countdown.wedding_date}
            weddingTime={countdown.wedding_time}
            force={forceEnvelope}
            slow={slowEnvelope}
          />
          <script dangerouslySetInnerHTML={{ __html: envelopeGateScript(slug, forceEnvelope) }} />
        </>
      )}
      <WallpaperChip slug={slug} />
      {!upgraded && <MagnetSkyscraper />}
      <SiteHeader themed />

      <section className="v2-hero">
        <div className="mx-auto w-full max-w-3xl">
          <DesignNotice slug={slug} version={countdown.design_version ?? 2} previewing={previewing} />
          {upgraded && <PendingBlessingsNotice slug={slug} />}
          {!created && !previewing && !upgraded && <UpgradeButton slug={slug} placement="page" payments={paymentsOpen()} />}
          {created && token && <CreatedBanner
              slug={slug}
              editToken={token}
              names={countdown.display_names}
              eventType={eventType}
              weddingDate={countdown.wedding_date}
            />}
          {updated && (
            <div className="surface-card mx-auto mb-6 max-w-2xl p-5 text-center">
              <p className="flex items-center justify-center gap-1.5 font-semibold">
                <Check className="h-4 w-4 text-[var(--accent)]" />
                השינויים נשמרו
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                הספירה עודכנה. קישור השיתוף נשאר זהה.
              </p>
            </div>
          )}
        </div>

        <article className="v2-card">
          <div className={countdown.theme === "classic" ? "v2-seal v2-seal-wax" : "v2-seal"} aria-hidden="true">
            {/* בעיצוב הקלאסי: חותם שעווה — אותו חותם של המעטפה, עם סמל האירוע מוטבע בו */}
            {countdown.theme === "classic" && (
              // eslint-disable-next-line @next/next/no-img-element -- תמונה קטנה וקבועה, בלי אופטימיזציה
              <img className="v2-wax" src="/envelope/seal.webp" alt="" width={360} height={368} />
            )}
            <AnimatedEventOrnament
              eventType={eventType}
              className="v2-ornament"
            />
          </div>

          <div className="v2-inner">
            <span className="v2-eyebrow">הספירה ל{eventType} של</span>
            <h1 className="v2-names">{countdown.display_names}</h1>

            <CountdownClient
              weddingDate={countdown.wedding_date}
              weddingTime={countdown.wedding_time}
              displayNames={countdown.display_names}
              eventType={eventType}
              blessing={countdown.blessing}
              design={2}
            />

            <div className="v2-rule" aria-hidden="true">
              <span />
              <svg viewBox="0 0 10 10"><path d="M5 0l5 5-5 5-5-5z" /></svg>
              <span />
            </div>
            <p className="v2-date">{hebrewDate}</p>
            {countdown.show_gregorian && <p className="v2-greg">{gregorianDate}</p>}

            <div className="v2-actions">
              <AddToCalendar
                slug={slug}
                displayNames={countdown.display_names}
                eventType={eventType}
                weddingDate={countdown.wedding_date}
                weddingTime={countdown.wedding_time}
                hebrewDate={hebrewDate}
                url={`${baseUrl}/c/${slug}`}
                animated
              />
              <ShareWhatsAppButton
                compact
                animated
                slug={slug}
                displayNames={countdown.display_names}
                eventType={eventType}
                hebrewDate={hebrewDate}
              />
            </div>
          </div>
        </article>
        {/* מקטין את הכרטיס אם הוא לא נכנס כולו במסך — לפני הציור הראשון */}
        <script dangerouslySetInnerHTML={{ __html: cardFitScript }} />
        <CardFit />

        {showCreatorBlessing && countdown.blessing && (
          <p className="v2-creator-blessing">{countdown.blessing}</p>
        )}

        <a href="#more" aria-label="לקיר הברכות" className="v2-hint">
          <span>לקיר הברכות</span>
          <ChevronDown />
        </a>
      </section>

      <div id="more" className="v2-more">
        {deletionNotice}

        {!upgraded && <AdSlot slot="header" className="ad-countdown-header" lazy />}

        {!upgraded && <VendorsLink eventType={eventType} audience={vendorsAudience} />}

        {countdown.allow_blessings && <BlessingsWall slug={slug} blessings={blessings} design={2} ads={!upgraded} />}
        {!created && !previewing && !upgraded && <GiftUpgradeButton slug={slug} eventType={eventType} />}

        {countdown.invitation_path && (
          <InvitationView
            url={invitationPublicUrl(countdown.invitation_path)}
            displayNames={countdown.display_names}
          />
        )}

        <div className="mt-14 text-center">
          <p className="mb-3 text-sm text-[var(--muted)]">רוצים ספירה כזו לחתונה שלכם?</p>
          <Link
            href="/create"
            className="ai-hover-host inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-10 py-3.5 text-base font-bold text-[var(--on-accent)] transition hover:-translate-y-0.5 hover:opacity-90"
          >
            <AnimatedPlus className="h-5 w-5" />
            צרו ספירה משלכם
          </Link>
        </div>

        <DonationCTA />
      </div>
    </main>
  );
}
