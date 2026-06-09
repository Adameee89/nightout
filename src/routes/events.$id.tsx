import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Clock, MapPin, Ticket } from "lucide-react";
import { ArtistChip } from "@/components/ArtistChip";
import { EventCard } from "@/components/EventCard";
import { MapView } from "@/components/MapView";
import { useEventBySlug, useClubById, useArtistsByIds, useEventsByClubId } from "@/hooks/useData";
import { formatEventDateLong, cn } from "@/lib/utils";

export const Route = createFileRoute("/events/$id")({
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
          content: `Event details, lineup, venue info and more for ${name} in Serbia.`,
        },
        { property: "og:title", content: `${name} — NightOut Serbia` },
        {
          property: "og:description",
          content: `Full details for ${name}.`,
        },
        { property: "og:url", content: `/events/${params.id}` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: `${name} — NightOut Serbia` },
      ],
      links: [{ rel: "canonical", href: `/events/${params.id}` }],
    };
  },
  component: EventDetail,
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Event not found</h1>
      <Link to="/events" className="mt-4 inline-block text-primary">
        ← Back to events
      </Link>
    </div>
  ),
});

function EventSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="h-4 w-24 animate-pulse rounded bg-surface-elevated" />
      <div className="mt-4 h-[300px] animate-pulse rounded-2xl bg-surface-elevated sm:h-[500px]" />
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="h-10 w-3/4 animate-pulse rounded bg-surface-elevated sm:h-14" />
          <div className="mt-4 flex gap-2">
            <div className="h-7 w-28 animate-pulse rounded-full bg-surface-elevated" />
            <div className="h-7 w-20 animate-pulse rounded-full bg-surface-elevated" />
            <div className="h-7 w-16 animate-pulse rounded-full bg-surface-elevated" />
          </div>
          <div className="mt-8 space-y-2">
            <div className="h-4 w-16 animate-pulse rounded bg-surface-elevated" />
            <div className="h-4 w-full animate-pulse rounded bg-surface-elevated" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-surface-elevated" />
            <div className="h-4 w-4/6 animate-pulse rounded bg-surface-elevated" />
          </div>
        </div>
        <div>
          <div className="h-64 animate-pulse rounded-2xl bg-surface-elevated" />
        </div>
      </div>
    </div>
  );
}

function EventDetail() {
  const { id } = Route.useParams();
  const { data: event, isLoading } = useEventBySlug(id);
  const clubId = event?.clubId;
  const { data: club } = useClubById(clubId);
  const { data: artists } = useArtistsByIds(event?.artistIds ?? []);
  const { data: moreEvents } = useEventsByClubId(clubId);
  if (isLoading) return <EventSkeleton />;
  if (!event) throw notFound();
  const otherEvents = (moreEvents ?? []).filter((e) => e.id !== event.id).slice(0, 3);
  const isFree = event.coverCharge.toLowerCase() === "free";

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All events
      </Link>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-surface">
        <img src={event.imageUrl} alt={event.title} className="max-h-[500px] w-full object-cover" />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h1 className="font-display text-3xl font-extrabold sm:text-5xl">{event.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
              {formatEventDateLong(event.eventDate)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold">
              <Clock className="h-3 w-3" /> Doors {event.doorsOpen}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                isFree
                  ? "bg-success/15 text-success border border-success/30"
                  : "border border-border bg-surface text-foreground/80",
              )}
            >
              <Ticket className="h-3 w-3" /> {event.coverCharge}
            </span>
          </div>

          {artists && artists.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Lineup
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {artists.map((a) => (
                  <ArtistChip key={a.id} artist={a} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-8">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              About
            </h2>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-foreground/90">
              {event.description}
            </p>
          </section>
        </div>

        {club ? (
          <aside className="lg:sticky lg:top-24 h-fit">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center gap-3">
                <img
                  src={club.logoUrl}
                  alt={club.name}
                  className="h-12 w-12 rounded-lg object-cover"
                />
                <div className="min-w-0">
                  <Link
                    to="/clubs/$id"
                    params={{ id: club.slug }}
                    className="block truncate font-bold hover:text-primary"
                  >
                    {club.name}
                  </Link>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {club.address}, {club.city}
                  </div>
                </div>
              </div>
              <div className="mt-4 overflow-hidden rounded-xl">
                <MapView
                  clubs={[club]}
                  events={[event]}
                  center={[club.lng, club.lat]}
                  zoom={14}
                  className="h-40 w-full"
                  interactive={false}
                />
              </div>
            </div>
          </aside>
        ) : null}
      </div>

      {otherEvents.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-extrabold">
            More at {club?.name ?? "this club"}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherEvents.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
