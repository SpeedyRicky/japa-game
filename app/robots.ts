import type { MetadataRoute } from "next";
import { SITE_URL } from "./launch/site";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/demo-3d"] }], sitemap: `${SITE_URL}/sitemap.xml`, host: SITE_URL };
}
