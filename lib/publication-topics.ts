export type PublicationTopic = "seo" | "ai-visibility" | "web-analytics" | "freelancing";

export type TopicItem = {
  title?: string;
  description?: string;
  topics?: unknown;
};

const TOPIC_REGEXES: Record<PublicationTopic, RegExp> = {
  "web-analytics": /analytics|\bgtm\b|tag manager|tag gateway|tracking|\breports?\b|\breporting\b|dashboard|looker|data studio|\bga4\b|consent|cookie|\butms?\b|attribution|posthog|measurecamp|page_?views?|console checks|content security|\bcsp\b|\btest(s|ing|ed)?\b/i,
  seo: /organic|\bseo\w*|crawl|sitemap|search console|sistrix|ahrefs|screaming frog/i,
  "ai-visibility": /\bgeo\b|ai.?visib|ai (answers|search|traffic|citations?|monitoring|overviews?|mode)|\bllms?\b|citation|grounding pages|\bai\b|chatgpt/i,
  freelancing: /freelanc|invoic|\btaxes\b|vacation|holidays?|new chapter|admin system/i,
};

export function getTopics(item: TopicItem): PublicationTopic[] {
  if (Array.isArray(item.topics)) {
    const allowed = new Set<PublicationTopic>([
      "seo",
      "ai-visibility",
      "web-analytics",
      "freelancing",
    ]);

    return item.topics.filter(
      (topic): topic is PublicationTopic =>
        typeof topic === "string" && allowed.has(topic as PublicationTopic)
    );
  }

  const text = `${item.title ?? ""} ${item.description ?? ""}`;
  const topics = (Object.entries(TOPIC_REGEXES) as [PublicationTopic, RegExp][])
    .filter(([, regex]) => regex.test(text))
    .map(([topic]) => topic);

  return topics.length > 0 ? topics : ["freelancing"];
}
