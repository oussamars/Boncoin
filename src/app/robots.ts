import type { MetadataRoute } from "next";

/** Demo site: keep it out of search engines (pages also carry noindex). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
