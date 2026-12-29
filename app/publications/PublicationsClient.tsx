"use client"; // Required for interactive filter state and button click handling.

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import posthog from "posthog-js";

type FeedItem =
  | {
      type: "linkedin";
      title: string;
      date: string;
      description?: string;
      url: string;
      image?: string;
      topics: import("@/lib/publication-topics").PublicationTopic[];
      featured?: boolean;
    }
  | {
      type: "article";
      title: string;
      date: string;
      description?: string;
      slug: string;
      topics: import("@/lib/publication-topics").PublicationTopic[];
      featured?: boolean;
    };

function LinkedInCard({ item }: { item: Extract<FeedItem, { type: "linkedin" }> }) {
  const LI_BLUE = "#445f7a";

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer"
      className="group block h-[360px] rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 transition overflow-hidden"
    >
      <div className="relative w-full h-[140px] border-b bg-neutral-100">
        {item.image ? (
          /\.(mov|mp4|webm)$/i.test(item.image) ? (
            <video
              src={item.image}
              muted
              loop
              autoPlay
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full object-cover pointer-events-none"
              aria-hidden
            />
          ) : (
            <Image
              src={item.image}
              alt=""
              fill
              className="object-cover"
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            />
          )
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-neutral-100 via-white to-neutral-100" />
        )}

        <div className="absolute right-3 top-3">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded text-[11px] font-bold text-white shadow-sm"
            style={{ backgroundColor: LI_BLUE }}
            aria-hidden
          >
            in
          </span>
        </div>
      </div>

      <div className="p-4 h-[220px] flex flex-col">
        <div className="flex items-center gap-2 min-w-0">
          <Image
            src="/images/lisa_fellinger_linkedin_profile.jpg"
            alt="Lisa Fellinger"
            width={32}
            height={32}
            className="aspect-square rounded-full object-cover"
          />
          <div className="min-w-0 leading-tight">
            <div className="text-sm font-medium truncate">Lisa Fellinger</div>
            <div className="text-xs text-neutral-500 truncate">Freelance Web Analytics Consultant & SEO</div>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          <h3 className="text-sm font-semibold leading-snug line-clamp-2">{item.title}</h3>
          {item.description ? (
            <p className="text-sm text-neutral-600 line-clamp-3">{item.description}</p>
          ) : null}
        </div>

        <div className="mt-auto h-8 flex items-center justify-between text-xs text-neutral-500">
          <span>{item.date}</span>
          <span className="inline-flex items-center gap-1 font-medium" style={{ color: LI_BLUE }}>
            View on LinkedIn <span aria-hidden>↗</span>
          </span>
        </div>
      </div>
    </a>
  );
}

function ArticleCard({ item }: { item: Extract<FeedItem, { type: "article" }> }) {
  return (
    <Link
      href={`/publications/${item.slug}`}
      className="group block h-[360px] rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 transition overflow-hidden"
    >
      <div className="w-full h-[140px] border-b bg-gradient-to-br from-neutral-100 via-white to-neutral-100" />

      <div className="p-4 h-[220px] flex flex-col">
        <div className="text-xs text-neutral-500">{item.date}</div>

        <div className="mt-2 space-y-2">
          <h3 className="text-sm font-semibold leading-snug line-clamp-2">{item.title}</h3>
          {item.description ? <p className="text-sm text-neutral-600 line-clamp-3">{item.description}</p> : null}
        </div>

        <div className="mt-auto h-8 flex items-center justify-between text-xs text-neutral-500">
          <span className="font-medium text-neutral-700">Article</span>
          <span className="group-hover:underline">Read article →</span>
        </div>
      </div>
    </Link>
  );
}

type FilterId = "all" | "seo" | "ai-visibility" | "web-analytics" | "freelancing" | "top-posts";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "top-posts", label: "Top posts" },
  { id: "web-analytics", label: "Web Analytics" },
  { id: "ai-visibility", label: "AI Visibility" },
  { id: "seo", label: "SEO" },
  { id: "freelancing", label: "Freelancing" },
];

type TopicFilter = "seo" | "ai-visibility" | "web-analytics" | "freelancing";
type FilterCounts = Record<"all" | "top-posts" | TopicFilter, number>;

export function PublicationsClient({
  initialItems,
  initialHasMore,
  filterCounts,
}: {
  initialItems: FeedItem[];
  initialHasMore: boolean;
  filterCounts: FilterCounts;
}) {
  const [items, setItems] = useState<FeedItem[]>(initialItems);
  const [nextOffset, setNextOffset] = useState(initialItems.length);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterId>("all");
  const filterRequestId = useRef(0);

  const countForFilter = (filter: FilterId) => filterCounts[filter];

  const loadMore = async () => {
    if (!hasMore || loading) return;

    const requestId = filterRequestId.current;
    setLoading(true);
    try {
      const filterQuery = activeFilter === "all" ? "" : `&filter=${activeFilter}`;
      const res = await fetch(
        `/api/publications?offset=${nextOffset}&limit=12${filterQuery}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("fetch_failed");

      const data: {
        items: FeedItem[];
        nextOffset: number;
        hasMore: boolean;
      } = await res.json();

      if (requestId === filterRequestId.current) {
        setItems((prev) => [...prev, ...data.items]);
        posthog.capture("publications_more_loaded", {
          items_loaded: data.items.length,
        });
        setNextOffset(data.nextOffset);
        setHasMore(data.hasMore);
      }
    } finally {
      if (requestId === filterRequestId.current) setLoading(false);
    }
  };

  const matchesFilter = (item: FeedItem) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "top-posts") return item.featured === true;
    return item.topics.includes(activeFilter);
  };

  const visibleCount = items.filter(matchesFilter).length;

  const changeFilter = async (filter: FilterId) => {
    if (filter === activeFilter) return;
    const requestId = ++filterRequestId.current;
    setActiveFilter(filter);
    setItems([]);
    setNextOffset(0);
    setHasMore(false);
    setLoading(true);

    try {
      const filterQuery = filter === "all" ? "" : `&filter=${filter}`;
      const res = await fetch(`/api/publications?offset=0&limit=12${filterQuery}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("fetch_failed");

      const data: {
        items: FeedItem[];
        nextOffset: number;
        hasMore: boolean;
      } = await res.json();
      if (requestId === filterRequestId.current) {
        setItems(data.items);
        setNextOffset(data.nextOffset);
        setHasMore(data.hasMore);
      }
    } finally {
      if (requestId === filterRequestId.current) setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="Filter publications"
        className="flex flex-wrap gap-2"
      >
        {FILTERS.map((filter) => {
          const active = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={active}
              onClick={() => void changeFilter(filter.id)}
              className={`rounded-full border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6400] ${active ? "border-[#FF6400] bg-[#fafafa] text-black shadow-md" : ""}`}
            >
              {filter.label} ({countForFilter(filter.id)})
            </button>
          );
        })}
      </div>

      {visibleCount === 0 && !loading ? (
        <p className="text-neutral-700">No publications match this filter.</p>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
        {items.map((item, idx) =>
          item.type === "linkedin" ? (
            <LinkedInCard key={`li:${item.url}:${idx}`} item={item} />
          ) : (
            <ArticleCard key={`a:${item.slug}:${idx}`} item={item} />
          )
        )}
      </div>

      {hasMore ? (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
          >
            {loading ? "Loading…" : "Load more"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
