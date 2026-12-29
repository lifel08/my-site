// app/publications/page.tsx
import { getAllArticles, getLinkedInPosts } from "@/lib/content";
import { getTopics } from "@/lib/publication-topics";
import { PublicationsClient } from "./PublicationsClient";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, jsonLdBreadcrumb } from "@/lib/structured-data";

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

function sortByDateDesc(items: FeedItem[]) {
  return [...items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function getFilterCounts(items: FeedItem[]) {
  return {
    all: items.length,
    seo: items.filter((item) => item.topics.includes("seo")).length,
    "ai-visibility": items.filter((item) => item.topics.includes("ai-visibility")).length,
    "web-analytics": items.filter((item) => item.topics.includes("web-analytics")).length,
    freelancing: items.filter((item) => item.topics.includes("freelancing")).length,
    "top-posts": items.filter((item) => item.featured === true).length,
  };
}

const title = "Publications | Practical Insights on Web Analytics, SEO & Measurement – Lisa Fellinger";
const description = "Selected LinkedIn posts and articles on web analytics, SEO and measurement with a focus on practical application and clear explanations.";

export const metadata = buildMetadata({
  title,
  description,
  path: "/publications",
  type: "website",
  // ogImage: "/og/publications.jpg", // optional
});

export default function ContentHubPage() {
  const articles = getAllArticles();
  const linkedIn = getLinkedInPosts();

  const feed = sortByDateDesc([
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
  const initialItems = feed.slice(0, 12);
  const filterCounts = getFilterCounts(feed);

  const breadcrumb = jsonLdBreadcrumb([
    { name: "Home", path: "/" },
    { name: "Publications", path: "/publications" },
  ]);

  return (
    <>
      <JsonLd data={breadcrumb} />

      <div className="space-y-10">
        <header className="space-y-3">
          <h1 className="text-4xl font-semibold">Publications: Web Analytics, SEO & AI Visibility</h1>
          <p className="text-lg text-neutral-700">Practical notes from my work as a freelance web analytics and SEO consultant on LinkedIn: tracking and consent, Google Tag Manager, GA4, AI visibility and freelancing. Filter by topic or start with my top posts.</p>
        </header>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Latest LinkedIn Posts</h2>

          <PublicationsClient
            initialItems={initialItems}
            initialHasMore={initialItems.length < feed.length}
            filterCounts={filterCounts}
          />
        </section>
      </div>
    </>
  );
}
