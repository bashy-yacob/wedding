// ============================================================================
// נתונים מובנים (JSON-LD) מסוג BreadcrumbList — "פירורי לחם" שמסבירים לגוגל
// איפה העמוד יושב במבנה האתר. תמיד מתחילים מעמוד הבית.
// ============================================================================

export interface Crumb {
  name: string;
  /** נתיב יחסי לאתר, למשל "/faq" */
  path: string;
}

export function breadcrumbJsonLd(baseUrl: string, crumbs: Crumb[]) {
  const all: Crumb[] = [{ name: "עד החתונה", path: "/" }, ...crumbs];
  return {
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.path === "/" ? baseUrl : `${baseUrl}${c.path}`,
    })),
  };
}
