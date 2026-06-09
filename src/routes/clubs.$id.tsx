import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, Instagram, MapPin } from "lucide-react";
import { useState } from "react";
import { EventCard } from "@/components/EventCard";
import { EmptyState } from "@/components/EmptyState";
import { InstagramPostTile } from "@/components/InstagramPostTile";
import { MapView } from "@/components/MapView";
import { useClubBySlug, useEventsByClubId, useClubPosts } from "@/hooks/useData";
import { isUpcoming, logoFallback } from "@/lib/utils";

export const Route = createFileRoute("/clubs/$id")({
  head: ({ params }) => {
    const name = params.id
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    return {
      meta: [
        { title: `${name} — NightOut Serbia` },
        {
          name: "description",
          content: `Upcoming events, Instagram posts, and venue info for ${name} in Serbia.`,
        },
        { property: "og:title", content: `${name} — NightOut Serbia` },
        {
          property: "og:description",
          content: `Check out upcoming nights at ${name}.`,
        },
        { property: "og:url", content: `/clubs/${params.id}` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: `${name} — NightOut Serbia` },
      ],
      links: [{ rel: "canonical", href: `/clubs/${params.id}` }],
    };
  },
  component: ClubDetail,
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Club not found</h1>
      <Link to="/clubs" className="mt-4 inline-block text-primary">
        ← All clubs
      </Link>
    </div>
  ),
});

function ClubDetail() {
  const { id } = Route.useParams();
  const { data: club, isPending } = useClubBySlug(id);
  const { data: allEvents } = useEventsByClubId(club?.id);
  const { data: clubPosts } = useClubPosts(club?.id);
  const [descExpanded, setDescExpanded] = useState(false);
  if (isPending)
    return (
      <div className="mx-auto max-w-6xl px-4 py-24 text-center text-muted-foreground">
        Loading...
      </div>
    );
  if (!club) throw notFound();
  const events = (allEvents ?? []).filter((e) => isUpcoming(e.eventDate));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Link
        to="/clubs"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All clubs
      </Link>

      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end">
        <img
          src={club.logoUrl}
          alt={club.name}
          referrerPolicy="no-referrer"
          className="h-28 w-28 rounded-2xl object-cover ring-1 ring-border"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = logoFallback(club.name);
          }}
        />
        <div className="flex-1">
          <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
            {club.city}
          </span>
          <h1 className="mt-2 font-display text-4xl font-extrabold sm:text-5xl">{club.name}</h1>
          <div className="mt-2 max-w-2xl">
            <p className={`text-muted-foreground ${descExpanded ? "" : "line-clamp-3"}`}>
              {club.description}
            </p>
            {club.description.length > 150 && (
              <button
                onClick={() => setDescExpanded(!descExpanded)}
                className="mt-1 text-sm font-medium text-primary hover:underline"
              >
                {descExpanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="h-4 w-4" /> {club.address}
            </span>
            <a
              href={`https://instagram.com/${club.instagramHandle}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold hover:bg-surface-elevated"
            >
              <Instagram className="h-3.5 w-3.5" /> @{club.instagramHandle}
            </a>
            {club.websiteUrl ? (
              <a
                href={club.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold hover:bg-surface-elevated"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Website
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-border">
        <MapView
          clubs={[club]}
          events={events}
          center={[club.lng, club.lat]}
          zoom={14}
          className="h-[300px] w-full"
        />
      </div>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-extrabold">Upcoming Events</h2>
        <div className="mt-6">
          {events.length === 0 ? (
            <EmptyState
              title="No upcoming events"
              subtitle="Check back soon — schedules update often."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-extrabold">Instagram Posts</h2>
        <div className="mt-6">
          {!clubPosts || clubPosts.length === 0 ? (
            <EmptyState
              icon={<Instagram className="h-6 w-6" />}
              title="No posts yet"
              subtitle="Instagram posts will appear here once the scraper runs."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {clubPosts.map((post) => (
                <InstagramPostTile key={post.shortcode} post={post} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
