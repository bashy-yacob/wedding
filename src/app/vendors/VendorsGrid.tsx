"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, Phone } from "@/components/Ornaments";
import {
  categoriesInUse,
  categoryLabel,
  showCategoryFilter,
  telHref,
  vendorImageUrl,
  type PublicVendor,
} from "@/lib/vendors";
import { VendorTracking } from "./VendorTracking";

// רשת כרטיסי הספקים. הסינון לפי תחום מופיע רק כשיש יותר מ-5 ספקים.
export function VendorsGrid({ vendors }: { vendors: PublicVendor[] }) {
  const [cat, setCat] = useState<string | null>(null);
  const cats = categoriesInUse(vendors);
  const withFilter = showCategoryFilter(vendors.length) && cats.length > 1;
  const shown = cat ? vendors.filter((v) => v.category === cat) : vendors;

  return (
    <>
      {withFilter && (
        <div role="group" aria-label="סינון לפי תחום" className="vd-filters">
          <button type="button" className="vd-chip" aria-pressed={cat === null} onClick={() => setCat(null)}>
            הכול
          </button>
          {cats.map((c) => (
            <button
              key={c.key}
              type="button"
              className="vd-chip"
              aria-pressed={cat === c.key}
              onClick={() => setCat(c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      <div className="vd-grid">
        {shown.map((v) => (
          <article key={v.id} className="vd-card" data-vendor-card={v.id}>
            <div className="vd-cover">
              {v.image_paths[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={vendorImageUrl(v.image_paths[0])} alt="" loading="lazy" />
              )}
              <span className="vd-cat">{categoryLabel(v.category)}</span>
              {v.logo_path && (
                <div className="vd-logo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={vendorImageUrl(v.logo_path)} alt={`הלוגו של ${v.name}`} loading="lazy" />
                </div>
              )}
            </div>
            <div className="vd-body">
              <h2 className="b-display">
                <Link href={`/vendors/${v.slug}`}>{v.name}</Link>
              </h2>
              {v.region && (
                <div className="vd-region">
                  <MapPin className="h-4 w-4" />
                  {v.region}
                </div>
              )}
              {v.short_desc && <p className="vd-desc">{v.short_desc}</p>}
              <div className="vd-actions">
                {v.phone && (
                  <a href={telHref(v.phone)} className="vd-call" data-vendor-track="phone" data-vendor-id={v.id}>
                    <Phone className="h-[18px] w-[18px]" />
                    התקשרו
                  </a>
                )}
                <Link href={`/vendors/${v.slug}`} className="vd-more">
                  לפרטים נוספים
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <VendorTracking key={cat ?? "all"} />
    </>
  );
}
