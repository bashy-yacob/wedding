import type { NextConfig } from "next";
import { LANDINGS } from "./src/lib/landings";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // קיצורי דרך לדפי הנחיתה: /brit → /countdown/brit וכו', כדי שגם מי
  // שמקליד את הכתובת בעצמו או שומע אותה בעל פה יגיע לדף הנכון.
  async redirects() {
    return LANDINGS.map((l) => ({
      source: `/${l.slug}`,
      destination: `/countdown/${l.slug}`,
      permanent: true,
    }));
  },
};

export default nextConfig;
