import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Instagram, Sparkles } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { EmptyState } from "@/components/EmptyState";
import { InstagramEventCard } from "@/components/InstagramEventCard";
import { FilterBar } from "@/components/FilterBar";
import { useAppStore } from "@/store/useAppStore";
import { useFilteredEvents, useAllClubPosts } from "@/hooks/useData";
import { parseGeminiExtracted } from "@/lib/utils";

export const Route = createFileRoute("/events/")({
  head: () => ({
    meta: [
      { title: "All Events — NightOut Serbia" },
      {
        name: "description",
        content:
          "Browse every upcoming club night and party across Serbia. Filter by city, date, distance, or search for DJs and venues.",
      },
      { property: "og:title", content: "All Events — NightOut Serbia" },
      {
        property: "og:description",
        content: "Browse every upcoming club night across Serbia.",
      },
      { property: "og:url", content: "/events" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/events" }],
  }),
  component: EventsPage,
});

const POSTS_PER_PAGE = 12;

function EventsPage() {
  const events = useFilteredEvents();
  const nearMeEnabled = useAppStore((s) => s.nearMeEnabled);
  const radiusKm = useAppStore((s) => s.radiusKm);
  const { data: igPosts } = useAllClubPosts();
  const [igPage, setIgPage] = useState(1);

  const totalIgPages = igPosts ? Math.ceil(igPosts.length / POSTS_PER_PAGE) : 0;
  const paginatedPosts = igPosts?.slice((igPage - 1) * POSTS_PER_PAGE, igPage * POSTS_PER_PAGE) ?? [];

  const aiDetected = (igPosts ?? [])
    .map((p) => ({ post: p, extracted: parseGeminiExtracted(p.caption) }))
    .filter((x) => x.extracted?.isEvent && !x.extracted?._approved && !x.extracted?._rejected);

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
          Events
        </div>
        <h1 className="font-display text-4xl font-extrabold sm:text-5xl">
          Find your next night out
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Search by city, distance, vibe and date. Pin your location to see what's happening within
          a few kilometers of you.
        </p>
        <div className="mt-6">
          <FilterBar />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-4 flex items-center justify-between text-sm">
          <div className="text-muted-foreground">
            {events.length} event{events.length === 1 ? "" : "s"}
            {nearMeEnabled && (
              <span className="ml-2 inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-foreground">
                within {radiusKm} km of you
              </span>
            )}
          </div>
        </div>
        {events.length === 0 ? (
          <EmptyState
            title="No events match your filters"
            subtitle="Try widening your radius, clearing cities, or picking a different date range."
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        )}
      </div>

      {aiDetected.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
          <div className="mb-6 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-extrabold">AI Detected Events</h2>
            <Link
              to="/admin/gemini"
              className="ml-auto text-xs font-medium text-primary hover:underline"
            >
              Review all
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {aiDetected.slice(0, 6).map(({ post }) => (
              <InstagramEventCard key={post.shortcode} post={post} />
            ))}
          </div>
        </section>
      )}

      {paginatedPosts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
          <div className="mb-6 flex items-center gap-2">
            <Instagram className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-extrabold">Latest from Instagram</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginatedPosts.map((post) => (
              <InstagramEventCard key={post.shortcode} post={post} />
            ))}
          </div>
          {totalIgPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                onClick={() => setIgPage((p) => Math.max(1, p - 1))}
                disabled={igPage === 1}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="text-sm text-muted-foreground">
                Page {igPage} of {totalIgPages}
              </span>
              <button
                onClick={() => setIgPage((p) => Math.min(totalIgPages, p + 1))}
                disabled={igPage === totalIgPages}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
