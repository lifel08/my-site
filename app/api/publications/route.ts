import { NextResponse } from "next/server";
import { getAllArticles, getLinkedInPosts } from "@/lib/content";
import { getTopics, type PublicationTopic } from "@/lib/publication-topics";

type FeedItem =
  | {
      type: "linkedin";
      title: string;
      date: string;
      description?: string;
      url: string;
      image?: string;
      topics: PublicationTopic[];
      featured?: boolean;
    }
  | {
      type: "article";
      title: string;
      date: string;
      description?: string;
      slug: string;
      topics: PublicationTopic[];
      featured?: boolean;
    };

function sortByDateDesc(items: FeedItem[]) {
  return [...items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function getFeed(): FeedItem[] {
  const articles = getAllArticles();
  const linkedIn = getLinkedInPosts();

  return sortByDateDesc([
    ...linkedIn.map((p) => ({
      type: "linkedin" as const,
      title: p.title,
      date: p.date,
      description: p.description,
      url: p.url,
      image: p.image,
      topics: getTopics({ title: p.title, description: p.description, topics: p.topics }),
      featured: p.featured,
    })),
    ...articles.map((a) => ({
      type: "article" as const,
      slug: a.slug,
      title: a.title,
      date: a.date,
      description: a.description,
      topics: getTopics({ title: a.title, description: a.description, topics: a.topics }),
    })),
  ]);
}

export const runtime = "nodejs";

export function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const offset = Math.max(0, Number(searchParams.get("offset") ?? "0"));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? "12")));
  const requestedFilter = searchParams.get("filter");

  const allItems = getFeed();
  const feed = requestedFilter === "top-posts"
    ? allItems.filter((item) => item.featured === true)
    : requestedFilter && ["seo", "ai-visibility", "web-analytics", "freelancing"].includes(requestedFilter)
      ? allItems.filter((item) => item.topics.includes(requestedFilter as PublicationTopic))
      : allItems;
  const items = feed.slice(offset, offset + limit);

  return NextResponse.json({
    items,
    total: feed.length,
    nextOffset: offset + items.length,
    hasMore: offset + items.length < feed.length,
  });
}
