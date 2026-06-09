import { useCallback, useMemo, useState } from "react";
import { GoogleMap, Marker, InfoWindow, useJsApiLoader } from "@react-google-maps/api";
import type { Club, EventItem } from "@/types";
import { formatEventDateBadge } from "@/lib/utils";

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY as string ?? "";

type Props = {
  clubs: Club[];
  events?: EventItem[];
  center?: [number, number];
  zoom?: number;
  className?: string;
  interactive?: boolean;
  onClubClick?: (clubId: string) => void;
};

const svgMarker = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="9" fill="#a855f7" stroke="white" stroke-width="3"/>
  </svg>`,
)}`;

const darkStyle = [
  { elementType: "geometry", stylers: [{ color: "#1a1a2e" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1a1a2e" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8e8ea0" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#8e8ea0" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#2d2d44" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#8e8ea0" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0f0f23" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#515175" }],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#1a1a2e" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#515175" }],
  },
  {
    featureType: "transit",
    elementType: "geometry",
    stylers: [{ color: "#2d2d44" }],
  },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ color: "#2d2d44" }],
  },
] as google.maps.MapTypeStyle[];

export function MapView({
  clubs,
  events = [],
  center,
  zoom = 11,
  className,
  interactive = true,
  onClubClick,
}: Props) {
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_KEY,
  });

  const markerIcon = useMemo(() => {
    if (typeof window.google !== "undefined" && window.google.maps) {
      return {
        url: svgMarker,
        anchor: new window.google.maps.Point(14, 14),
        scaledSize: new window.google.maps.Size(28, 28),
      };
    }
    return svgMarker;
  }, [isLoaded]);

  const mapCenter = useMemo(() => {
    if (center) return { lat: center[1], lng: center[0] };
    if (clubs.length > 0) {
      const avgLat = clubs.reduce((s, c) => s + c.lat, 0) / clubs.length;
      const avgLng = clubs.reduce((s, c) => s + c.lng, 0) / clubs.length;
      return { lat: avgLat, lng: avgLng };
    }
    return { lat: 44.8045, lng: 20.4612 };
  }, [center, clubs]);

  const selectedClub = useMemo(
    () => (selectedClubId ? clubs.find((c) => c.id === selectedClubId) ?? null : null),
    [selectedClubId, clubs],
  );

  const nextEventByClub = useMemo(() => {
    const map = new Map<string, EventItem>();
    for (const event of events) {
      const existing = map.get(event.clubId);
      if (!existing || event.eventDate < existing.eventDate) {
        map.set(event.clubId, event);
      }
    }
    return map;
  }, [events]);

  const handleViewClub = useCallback(
    (slug: string) => {
      setSelectedClubId(null);
      onClubClick?.(slug);
    },
    [onClubClick],
  );

  if (!GOOGLE_MAPS_KEY) {
    return (
      <div
        className={
          "grid place-items-center bg-surface-elevated border border-border rounded-xl text-center p-6 " +
          (className ?? "")
        }
      >
        <div>
          <div className="font-semibold">Map unavailable</div>
          <p className="mt-1 text-sm text-muted-foreground max-w-xs">
            Add <code className="text-primary">VITE_GOOGLE_MAPS_KEY</code> to your environment
            to enable the interactive map.
          </p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        className={
          "grid place-items-center bg-surface-elevated border border-border rounded-xl text-center p-6 " +
          (className ?? "")
        }
      >
        <div>
          <div className="font-semibold text-red-500">Map failed to load</div>
          <p className="mt-1 text-sm text-muted-foreground max-w-xs">
            Check that your Google Maps API key is valid and has the{" "}
            <strong>Maps JavaScript API</strong> enabled.
          </p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div
        className={
          "grid place-items-center bg-surface-elevated border border-border rounded-xl " +
          (className ?? "")
        }
        style={{ minHeight: 200 }}
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerClassName={className}
      center={mapCenter}
      zoom={zoom}
      options={{
        disableDefaultUI: !interactive,
        draggable: interactive,
        zoomControl: interactive,
        scrollwheel: interactive,
        disableDoubleClickZoom: !interactive,
        styles: darkStyle,
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
      }}
    >
      {clubs.map((club) => (
        <Marker
          key={club.id}
          position={{ lat: club.lat, lng: club.lng }}
          onClick={interactive ? () => setSelectedClubId(club.id) : undefined}
          icon={markerIcon}
        />
      ))}

      {selectedClub && interactive && (
        <InfoWindow
          position={{ lat: selectedClub.lat, lng: selectedClub.lng }}
          onCloseClick={() => setSelectedClubId(null)}
        >
          <div className="min-w-[260px]">
            <div className="text-base font-bold">{selectedClub.name}</div>
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <svg className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              {selectedClub.address}
            </div>
            {(() => {
              const nextEvent = nextEventByClub.get(selectedClub.id);
              if (nextEvent) {
                return (
                  <div className="mt-3 rounded-lg border border-border bg-surface p-3">
                    <div className="text-[10px] uppercase tracking-wider text-purple-400 font-bold">
                      {formatEventDateBadge(nextEvent.eventDate)}
                    </div>
                    <div className="mt-0.5 text-sm font-semibold leading-snug">{nextEvent.title}</div>
                  </div>
                );
              }
              return (
                <div className="mt-3 text-xs text-muted-foreground italic">No upcoming events</div>
              );
            })()}
            <div className="mt-3 flex gap-2">
              {selectedClub.websiteUrl && (
                <a
                  href={selectedClub.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 rounded-lg bg-purple-500 px-3 py-2 text-xs font-semibold text-white text-center hover:bg-purple-600 transition-colors"
                >
                  Website
                </a>
              )}
              <button
                onClick={() => handleViewClub(selectedClub.slug)}
                className="flex-1 rounded-lg bg-purple-500 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-600 transition-colors"
              >
                View Club
              </button>
            </div>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
}
