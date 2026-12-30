import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createServerClient } from "@/lib/supabase/server";
import { invitationPublicUrl } from "@/lib/storage";
import { CountdownForm } from "@/components/CountdownForm";
import type { Countdown } from "@/types/db";
import type { ThemeKey } from "@/lib/themes";
import { updateCountdown } from "./actions";
import { DesignNotice, EditTokenKeeper } from "@/components/DesignNotice";
import { UpgradeButton } from "@/components/UpgradeButton";
import { paymentsOpen } from "@/lib/upay";
import { isUpgraded } from "@/lib/upgraded";
import { getBlessingApproval } from "@/lib/blessing-approval";
import { BlessingApproval } from "@/components/BlessingApproval";
import { Check } from "@/components/Ornaments";

export const metadata: Metadata = {
  title: "עריכת הספירה",
  robots: { index: false, follow: false },
};

// שולפים את הספירה לפי מפתח העריכה הסודי בלבד (לא לפי slug).
async function getForEdit(token: string): Promise<Countdown | null> {
  try {
    const supabase = createServerClient();
    const { data } = await supabase.rpc("get_countdown_for_edit", {
      p_token: token,
    });
    const row = Array.isArray(data) ? data[0] : data;
    return (row as Countdown) ?? null;
  } catch {
    return null;
  }
}

export default async function EditPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug } = await params;
  const { token } = await searchParams;

  if (!token) notFound();

  const countdown = await getForEdit(token);
  // הטוקן חייב להתאים, וה-slug שבכתובת חייב להיות של אותה ספירה.
  if (!countdown || countdown.slug !== slug) notFound();
  const [upgraded, approval] = await Promise.all([isUpgraded(slug), getBlessingApproval(token)]);
  const canApprove = upgraded && countdown.allow_blessings;

  return (
    <>
    <EditTokenKeeper
      slug={slug}
      token={token}
      remember={{
        names: countdown.display_names,
        eventType: countdown.event_type || "חתונה",
        date: countdown.wedding_date,
        keep: upgraded,
      }}
    />
    <div className="px-6 pt-6">
      <DesignNotice slug={slug} version={countdown.design_version ?? 1} token={token} />
      {upgraded ? (
        <p className="mx-auto mb-6 flex max-w-2xl items-center justify-center gap-1.5 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] px-5 py-3 text-center text-sm text-[var(--text)]">
          <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          הספירה משודרגת: בלי פרסומות, ולא נמחקת אחרי האירוע.
        </p>
      ) : (
        <UpgradeButton slug={slug} placement="edit" token={token} payments={paymentsOpen()} />
      )}
      {approval && (canApprove || approval.pending.length > 0) && (
        <BlessingApproval
          slug={slug}
          token={token}
          enabled={approval.enabled}
          pending={approval.pending}
          canEnable={canApprove}
        />
      )}
    </div>
    <CountdownForm
      action={updateCountdown}
      editToken={token}
      heading="עריכת הספירה"
      submitLabel="שמרו שינויים"
      pendingLabel="שומר..."
      initial={{
        eventType: countdown.event_type || "חתונה",
        displayNames: countdown.display_names,
        weddingDate: countdown.wedding_date,
        // ה-DB שומר 'HH:MM:SS' — לטופס נדרש 'HH:MM'.
        weddingTime: countdown.wedding_time
          ? countdown.wedding_time.slice(0, 5)
          : "",
        blessing: countdown.blessing ?? "",
        theme: countdown.theme as ThemeKey,
        accentColor: countdown.accent_color,
        fontKey: countdown.font_key,
        showGregorian: countdown.show_gregorian,
        allowBlessings: countdown.allow_blessings,
        designVersion: countdown.design_version === 2 ? 2 : 1,
        invitationPath: countdown.invitation_path,
        invitationPreview: countdown.invitation_path
          ? invitationPublicUrl(countdown.invitation_path)
          : null,
      }}
    />
    </>
  );
}
