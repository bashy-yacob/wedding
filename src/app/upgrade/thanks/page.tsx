import Link from "next/link";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { ArrowLeft, Check, Rings } from "@/components/Ornaments";
import { gmailComposeUrl } from "@/lib/contact";
import { AutoRefresh } from "./AutoRefresh";
import { getOrder } from "@/lib/upgrade-orders";
import "../../pages-v3.css";

// עמוד החזרה אחרי התשלום. לא מבטיח שהתשלום עבר לפני שאומת.

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "השדרוג שלכם",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function ThanksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = await searchParams;
  const ref = one(q.ref);
  const order = await getOrder(ref, one(q.k));

  const [title, text] = !order
    ? ["לא מצאנו את ההזמנה.", "אם שילמתם, כתבו לנו ונבדוק מיד."]
    : order.status === "paid"
      ? ["השדרוג פעיל.", "תודה! התשלום התקבל והספירה שלכם שודרגה."]
      : order.status === "cancelled"
        ? ["השדרוג בוטל.", "אם זו טעות, כתבו לנו עם מספר ההזמנה ונבדוק."]
      : order.status === "failed"
        ? ["התשלום לא עבר.", "חברת הסליקה הודיעה שהתשלום נדחה. אפשר לחזור לספירה ולנסות שוב, גם עם כרטיס אחר."]
      : order.status === "pending"
        ? ["עוד לא קיבלנו אישור תשלום.", "אם שילמתם, האישור אמור להגיע תוך זמן קצר, ואין צורך לשלם שוב. אם לא סיימתם, אפשר לחזור לספירה ולנסות שוב."]
        : ["תודה! אנחנו מאמתים את התשלום.", "קיבלנו הודעה על התשלום. השדרוג ייפתח מיד אחרי האימות, ואין צורך לשלם שוב."];

  return (
    <>
      {order?.status === "pending" && <AutoRefresh />}
      <SiteHeader />
      <main className="pg site-page">
        <header className="pg-top">
          {order?.status === "paid" ? <Check className="nf-icon" /> : <Rings className="nf-icon" />}
          <h1>{title}</h1>
          <p>{text}</p>
        </header>
        <div className="pg-sheet">
          <div className="nf-card">
            <div className="nf-main">
              <Link href={order?.slug ? `/c/${order.slug}` : "/"} className="pg-btn">
                {order?.slug ? "חזרה לספירה" : "לדף הבית"}
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <a
                className="nf-link"
                target="_blank"
                rel="noopener noreferrer"
                href={gmailComposeUrl({
                  subject: "שאלה על תשלום באתר עד החתונה",
                  body: `הי בשי,\n\nמספר הזמנה: ${order ? ref : ""}\n\nהשאלה שלי:\n`,
                })}
              >
                שאלה על התשלום
              </a>
            </div>
            {order && <p className="nf-sub">מספר הזמנה: <bdi dir="ltr">{ref}</bdi></p>}
          </div>
        </div>
      </main>
    </>
  );
}
