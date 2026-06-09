import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MapView } from "@/components/MapView";
import { FilterBar } from "@/components/FilterBar";
import { useFilteredClubs } from "@/hooks/useData";
import { useEvents } from "@/hooks/useData";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Map — NightOut Serbia" },
      {
        name: "description",
        content:
          "Interactive map of every nightclub across Serbia. Filter by city, search near you, and plan your night out.",
      },
      { property: "og:title", content: "Map — NightOut Serbia" },
      {
        property: "og:description",
        content: "Every nightclub across Serbia on one interactive map.",
      },
      { property: "og:url", content: "/map" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/map" }],
  }),
  component: MapPage,
});

function MapPage() {
  const visible = useFilteredClubs();
  const { data: events } = useEvents();
  const navigate = useNavigate();

  return (
    <div className="relative h-[calc(100vh-4rem)] w-full">
      <MapView
        clubs={visible}
        events={events ?? []}
        className="h-full w-full"
        onClubClick={(slug) => navigate({ to: "/clubs/$id", params: { id: slug } })}
      />
      <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center sm:inset-x-6 sm:top-6">
        <div className="pointer-events-auto w-full max-w-3xl">
          <FilterBar showDateFilter={false} />
        </div>
      </div>
    </div>
  );
}
