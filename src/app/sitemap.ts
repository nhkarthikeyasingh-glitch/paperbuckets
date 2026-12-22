import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://paperbuckets.vercel.app").replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/research`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/datasets`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];

  const topics = [
    "object detection",
    "battery cooling",
    "solar car",
    "medical image classification",
    "wireless charging",
    "transformer architecture",
  ];

  const topicRoutes: MetadataRoute.Sitemap = topics.map((t) => ({
    url: `${baseUrl}/research?q=${encodeURIComponent(t)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...topicRoutes];
}
