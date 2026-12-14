import type { MetadataRoute } from "next";
import { getBaseUrl } from "@/lib/url";
import { LANDINGS } from "@/lib/landings";

const CONTENT_UPDATED = "2026-12-12";

// מפת אתר לגוגל. כוללת אך ורק את העמודים הציבוריים והקבועים —
// דפי הספירה האישיים (/c/[slug]) הם פרטיים ולא נכנסים לאינדוקס.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = await getBaseUrl();
  // תאריך קבוע — מעדכנים אותו כשתוכן העמודים הציבוריים משתנה. תאריך שמשתנה
  // בכל בקשה (new Date()) גורם לגוגל להתעלם מהשדה.
  const lastModified = new Date(CONTENT_UPDATED);

  // דפי הנחיתה לכל סוג אירוע — נכסי ה-SEO שמושכים תנועה ממוקדת מגוגל.
  const landings: MetadataRoute.Sitemap = LANDINGS.map((l) => ({
    url: `${baseUrl}/countdown/${l.slug}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/create`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    ...landings,
    {
      url: `${baseUrl}/faq`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/policy`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/vendors`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/vendors/join`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/wallpaper`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
