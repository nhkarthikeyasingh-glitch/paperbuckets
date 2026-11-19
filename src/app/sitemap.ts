import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://paperbuckets.vercel.app";
  const now = new Date();

  // Common high-demand research topics to be indexed by Google
  const popularTopics = [
    "solar-car",
    "battery-cooling",
    "wireless-charging",
    "quantum-computing",
    "solid-state-battery",
    "autonomous-vehicles",
    "carbon-capture",
    "perovskite-solar-cells",
  ];

  const topicEntries: MetadataRoute.Sitemap = popularTopics.map((topic) => ({
    url: `${baseUrl}/?q=${encodeURIComponent(topic.replace(/-/g, " "))}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    ...topicEntries,
  ];
}
