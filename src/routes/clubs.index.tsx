import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ClubCard } from "@/components/ClubCard";
import { FilterBar } from "@/components/FilterBar";
import { useFilteredClubs } from "@/hooks/useData";
import { useClubs } from "@/hooks/useData";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/clubs/")({
  head: () => ({
    meta: [
      { title: "All Clubs — NightOut Serbia" },
      {
        name: "description",
        content:
          "Browse every nightclub and venue across Serbia. Filter by city, distance, or search for your next dancefloor.",
      },
      { property: "og:title", content: "All Clubs — NightOut Serbia" },
      {
        property: "og:description",
        content: "Browse every nightclub and venue across Serbia.",
      },
      { property: "og:url", content: "/clubs" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/clubs" }],
  }),
  component: ClubsPage,
});

function ClubsPage() {
  const filtered = useFilteredClubs();
  const { data: allClubs } = useClubs();
  const [page, setPage] = useState(1);

  const totalPages = Math.ceil(filtered.length / 12);
  const paginated = filtered.slice((page - 1) * 12, page * 12);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">Clubs</div>
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">
        Every dancefloor in Serbia
      </h1>
      <p className="mt-2 text-muted-foreground">
        {filtered.length} of {allClubs?.length ?? 0} venues match your filters.
      </p>
      <div className="mt-6">
        <FilterBar showDateFilter={false} />
      </div>
      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            title="No clubs match your filters"
            subtitle="Try removing a city, widening your radius, or clearing your search."
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paginated.map((c) => (
                <ClubCard key={c.id} club={c} />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-4">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
