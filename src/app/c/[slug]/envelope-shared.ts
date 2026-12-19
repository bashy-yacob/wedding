// קבועים משותפים לפתיחת המעטפה — בקובץ רגיל (לא "use client"),
// כדי שגם PageV2 (קומפוננטת שרת) יוכל להשתמש בהם.

export const ENVELOPE_IMAGES = [
  "/envelope/linen.webp",
  "/envelope/back-plain.webp",
  "/envelope/back.webp",
  "/envelope/pocket.webp",
  "/envelope/flap.webp",
  "/envelope/flapin.webp",
  "/envelope/seal.webp",
];

export const seenKey = (slug: string) => `env-seen:${slug}`;

// רץ מיד כשהדפדפן מגיע אליו ב-HTML, לפני ההידרציה של React.
export function envelopeGateScript(slug: string, force = false) {
  const key = JSON.stringify(seenKey(slug));
  return `(function(){try{var o=document.getElementById("env-ov");if(!o)return;var s=false;try{s=${force ? "false" : `localStorage.getItem(${key})==="1"`}}catch(e){}if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)s=true;o.setAttribute("data-state",s?"skip":"play")}catch(e){}})();`;
}
