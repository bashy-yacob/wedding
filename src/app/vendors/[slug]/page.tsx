import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { ArrowLeft, Globe, MapPin, Phone } from "@/components/Ornaments";
import { getPublicVendor } from "@/lib/vendors-data";
import { categoryLabel, safeWebsite, telHref, vendorImageUrl } from "@/lib/vendors";
import { VendorTracking } from "../VendorTracking";
import { InquiryForm } from "./InquiryForm";
import "../vendors.css";
import "../../pages-v3.css";

// ============================================================================
// /vendors/[slug] — עמוד ספק: גלריה, פרטים, טלפון, אתר וטופס פנייה.
// ספק לא פעיל או שתוקפו עבר — 404.
// ============================================================================

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = await getPublicVendor((await params).slug);
  if (!v) return { title: "ספק לא נמצא" };
  return {
    title: `${v.name} · ${categoryLabel(v.category)}`,
    description: v.short_desc ?? `${categoryLabel(v.category)} לחתונה${v.region ? `, ${v.region}` : ""}`,
    alternates: { canonical: `/vendors/${v.slug}` },
  };
}

export default async function VendorPage({ params }: Props) {
  const v = await getPublicVendor((await params).slug);
  if (!v) notFound();

  const website = safeWebsite(v.website);
  const images = v.image_paths.slice(0, 5);

  return (
    <>
      <SiteHeader current="vendors" />
      <main className="pg vd-scope site-page">
        <header className="pg-top vdp-top">
          <Link href="/vendors" className="vdp-back">
            <ArrowLeft className="h-4 w-4 rotate-180" />
            לכל הספקים
          </Link>
          {v.logo_path && (
            <div className="vdp-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vendorImageUrl(v.logo_path)} alt={`הלוגו של ${v.name}`} />
            </div>
          )}
          <span className="pg-eyebrow"><i />{categoryLabel(v.category)}<i /></span>
          <h1>{v.name}</h1>
          {v.region && (
            <p className="vdp-region">
              <MapPin className="h-4 w-4" />
              {v.region}
            </p>
          )}
        </header>

        <div className="pg-sheet vdp-sheet">
          {images.length > 0 && (
            <section aria-label="תמונות" className="vd-gallery vdp-gallery" data-count={images.length}>
              {images.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p} src={vendorImageUrl(p)} alt={i === 0 ? `תמונה של ${v.name}` : ""} loading={i === 0 ? "eager" : "lazy"} />
              ))}
            </section>
          )}

          <div className="vdp-main">
            <article className="vdp-info">
              {(v.description || v.short_desc) && (
                <div className="vdp-about">
                  <h2>על העסק</h2>
                  <p>{v.description ?? v.short_desc}</p>
                </div>
              )}

              <div className="vd-buttons">
                {v.phone && (
                  <a href={telHref(v.phone)} className="vd-call" data-vendor-track="phone" data-vendor-id={v.id}>
                    <Phone className="h-[18px] w-[18px]" />
                    התקשרו: <span dir="ltr">{v.phone}</span>
                  </a>
                )}
                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="vd-site"
                    data-vendor-track="site"
                    data-vendor-id={v.id}
                  >
                    <Globe className="h-[18px] w-[18px]" />
                    לאתר העסק
                  </a>
                )}
              </div>
              <p className="vd-mention">כשאתם פונים, ספרו שהגעתם דרך &quot;עד החתונה&quot;.</p>
            </article>

            {v.accepts_inquiries && <InquiryForm vendorId={v.id} />}
          </div>
        </div>

        <VendorTracking pageViewId={v.id} />
      </main>
    </>
  );
}
