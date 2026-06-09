import { Link } from "@tanstack/react-router";
import { MapPin, CalendarDays, Navigation } from "lucide-react";
import type { Club } from "@/types";
import { useDistanceTo } from "@/hooks/useData";
import { useEventsByClubId } from "@/hooks/useData";
import { formatDistanceKm, isUpcoming, logoFallback } from "@/lib/utils";

export function ClubCard({ club }: { club: Club }) {
  const { data: clubEvents } = useEventsByClubId(club.id);
  const upcomingCount = (clubEvents ?? []).filter((e) => isUpcoming(e.eventDate)).length;
  const distance = useDistanceTo({ lat: club.lat, lng: club.lng });

  return (
    <Link
      to="/clubs/$id"
      params={{ id: club.slug }}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10"
    >
      <div className="flex items-start gap-3">
        <img
          src={club.logoUrl}
          alt={club.name}
          referrerPolicy="no-referrer"
          className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-border"
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = logoFallback(club.name);
          }}
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold">{club.name}</h3>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              <span className="truncate">{club.city}</span>
            </span>
            {distance != null && (
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
                <Navigation className="h-2.5 w-2.5 text-primary" />
                {formatDistanceKm(distance)}
              </span>
            )}
          </div>
        </div>
      </div>
      <p className="line-clamp-2 text-sm text-muted-foreground">{club.description}</p>
      <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-foreground/80">
          <CalendarDays className="h-3.5 w-3.5 text-primary" />
          {upcomingCount} upcoming
        </span>
        <span className="text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
          View →
        </span>
      </div>
    </Link>
  );
}
