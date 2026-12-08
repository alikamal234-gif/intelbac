import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/how-it-works", "/examples"].map((path) => ({
    url: new URL(path, site.url).href,
  }));
}
