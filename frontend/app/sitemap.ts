import type { MetadataRoute } from "next";

const BASE_URL = "https://kirayaguard.ashanpicture.workers.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-04T00:00:00Z");

  return [
    { url: `${BASE_URL}/`, lastModified },
    { url: `${BASE_URL}/agreement`, lastModified },
    { url: `${BASE_URL}/inspect`, lastModified },
    { url: `${BASE_URL}/moveout`, lastModified },
    { url: `${BASE_URL}/letter`, lastModified },
    { url: `${BASE_URL}/about`, lastModified },
    { url: `${BASE_URL}/terms`, lastModified },
    { url: `${BASE_URL}/privacy`, lastModified },
    { url: `${BASE_URL}/cookies`, lastModified },
  ];
}
