import { Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import type { EventItem } from "@/types";
import { formatEventDateBadge, cn } from "@/lib/utils";
import { useClubById, useArtistsByIds } from "@/hooks/useData";
import { useCountdown } from "@/hooks/useCountdown";

export function EventCard({
  event,
  className,
  variant,
}: {
  event: EventItem;
  className?: string;
  variant?: "default" | "spotlight";
}) {
  const { data: club } = useClubById(event.clubId);
  const { data: artists } = useArtistsByIds(event.artistIds);
  const isFree = event.coverCharge.toLowerCase() === "free";

  if (variant === "spotlight") {
    return <SpotlightCard event={event} club={club} artists={artists} />;
  }

  return (
    <Link
      to="/events/$id"
      params={{ id: event.slug }}
      className={cn(
        "gradient-border group block overflow-hidden rounded-xl border border-border bg-surface transition-all duration-200",
        "hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/20",
        className,
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <img
          src={event.imageUrl}
          alt={event.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(9,9,15,0.95)] via-transparent to-transparent" />
        {club ? (
          <span className="absolute bottom-3 left-3 text-xs font-medium text-white/90 drop-shadow">
            {club.name} · {club.city}
          </span>
        ) : null}
        {event.isFeatured ? (
          <span className="absolute top-3 left-3 rounded-full bg-accent-pink/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Featured
          </span>
        ) : null}
      </div>
      <div className="p-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-primary">
          {formatEventDateBadge(event.eventDate)} · {event.doorsOpen}
        </div>
        <h3 className="mt-1.5 truncate text-lg font-bold leading-tight">{event.title}</h3>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="truncate text-sm text-accent-pink">
            {artists && artists.length > 0
              ? artists.map((a) => a.name).join(", ")
              : "Resident lineup"}
          </p>
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
              isFree
                ? "bg-success/15 text-success border border-success/30"
                : "bg-muted text-muted-foreground border border-border",
            )}
          >
            {event.coverCharge}
          </span>
        </div>
      </div>
    </Link>
  );
}

function SpotlightCard({
  event,
  club,
  artists,
}: {
  event: EventItem;
  club: ReturnType<typeof useClubById>["data"];
  artists: ReturnType<typeof useArtistsByIds>["data"];
}) {
  const countdown = useCountdown(event.eventDate);
  const isFree = event.coverCharge.toLowerCase() === "free";

  return (
    <Link
      to="/events/$id"
      params={{ id: event.slug }}
      className="group relative block overflow-hidden rounded-2xl border border-border bg-surface transition-all duration-200 hover:shadow-2xl hover:shadow-primary/30"
    >
      <div className="relative aspect-[21/9] w-full overflow-hidden sm:aspect-[21/8]">
        <img
          src={event.imageUrl}
          alt={event.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[rgba(9,9,15,0.92)] via-[rgba(9,9,15,0.5)] to-transparent" />
        <div className="absolute inset-0 p-6 sm:p-10 flex flex-col justify-end">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-accent-pink/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Headliner
            </span>
            {club && (
              <span className="text-sm font-medium text-white/80">
                {club.name} · {club.city}
              </span>
            )}
          </div>
          <h3 className="mt-3 max-w-2xl font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            {event.title}
          </h3>
          {artists && artists.length > 0 && (
            <p className="mt-2 text-sm text-accent-pink/90">
              {artists.map((a) => a.name).join(" · ")}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {countdown && countdown.days + countdown.hours + countdown.minutes + countdown.seconds > 0 ? (
              <div className="flex items-center gap-3 rounded-lg bg-black/40 px-4 py-2 backdrop-blur-sm">
                <Clock className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-white">
                  {countdown.days > 0 && `${countdown.days}d `}
                  {countdown.hours}h {countdown.minutes}m
                </span>
              </div>
            ) : (
              <span className="rounded-lg bg-success/20 px-4 py-2 text-sm font-semibold text-success backdrop-blur-sm">
                Happening now
              </span>
            )}
            <span
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold",
                isFree
                  ? "bg-success/15 text-success border border-success/30"
                  : "bg-white/10 text-white/80 border border-white/20",
              )}
            >
              {event.coverCharge}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
