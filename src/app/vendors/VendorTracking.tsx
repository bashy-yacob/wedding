"use client";

import { useEffect } from "react";
import { callRpc } from "@/lib/supabase/rpc";

// ============================================================================
// VendorTracking — ספירת הצגות ולחיצות של ספקים (log_vendor_* ב-0021).
//   הצגה    — כרטיס עם data-vendor-id שהגיע למסך (פעם אחת לכל ספק בביקור).
//   לחיצה   — אלמנט עם data-vendor-track="phone|site" ו-data-vendor-id.
//   כניסה   — pageViewId: עמוד ספק נפתח.
// הספירה לעולם לא חוסמת את הלחיצה עצמה (callRpc לא זורק).
// ============================================================================

const seen = new Set<string>();

export function VendorTracking({ pageViewId }: { pageViewId?: string }) {
  useEffect(() => {
    if (pageViewId) void callRpc("log_vendor_event", { p_vendor_id: pageViewId, p_kind: "page_view" });
  }, [pageViewId]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.type === "auxclick" && e.button !== 1) return;
      const el = (e.target as Element | null)?.closest?.("[data-vendor-track]");
      if (!el) return;
      const id = el.getAttribute("data-vendor-id");
      const kind = el.getAttribute("data-vendor-track");
      if (id && (kind === "phone" || kind === "site")) {
        void callRpc("log_vendor_event", { p_vendor_id: id, p_kind: kind });
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("auxclick", onClick);

    let pending: string[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      if (pending.length) void callRpc("log_vendor_impressions", { p_vendor_ids: pending.slice(0, 50) });
      pending = [];
    };
    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                const id = entry.target.getAttribute("data-vendor-card");
                if (!entry.isIntersecting || !id || seen.has(id)) continue;
                seen.add(id);
                pending.push(id);
              }
              clearTimeout(timer);
              timer = setTimeout(flush, 800);
            },
            { threshold: 0.5 },
          )
        : null;
    document.querySelectorAll("[data-vendor-card]").forEach((el) => observer?.observe(el));

    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("auxclick", onClick);
      observer?.disconnect();
      clearTimeout(timer);
      flush();
    };
  }, []);

  return null;
}
