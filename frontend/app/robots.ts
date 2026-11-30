import type { MetadataRoute } from "next";

const AI_BOTS = [
  "Googlebot",
  "Google-Extended",
  "GoogleOther",
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "anthropic-ai",
  "Claude-Web",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Applebot-Extended",
  "FacebookBot",
  "Meta-ExternalAgent",
  "YouBot",
  "cohere-ai",
  "MistralAI-User",
  "CCBot",
  "Bytespider",
  "Diffbot",
  "Amazonbot",
  "DuckDuckBot",
  "YandexBot",
  "Bingbot",
];

export default function robots(): MetadataRoute.Robots {
  const disallow = ["/ack/", "/auth/", "/login", "/signup"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow,
      },
      ...AI_BOTS.map((bot) => ({
        userAgent: bot,
        allow: "/",
        disallow,
      })),
    ],
    sitemap: "https://kirayaguard.ashanpicture.workers.dev/sitemap.xml",
  };
}
