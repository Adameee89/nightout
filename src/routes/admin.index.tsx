import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, Building2, Users, Sparkles } from "lucide-react";
import { useClubs, useEvents, useArtists, useThisWeekendEvents } from "@/hooks/useData";
import { formatEventDateLong } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { data: clubs } = useClubs();
  const { data: events } = useEvents();
  const { data: artists } = useArtists();
  const { data: weekend } = useThisWeekendEvents();

  const stats = [
    { label: "Clubs", value: clubs?.length ?? 0, icon: Building2 },
    { label: "Events", value: events?.length ?? 0, icon: Calendar },
    { label: "Artists", value: artists?.length ?? 0, icon: Users },
    { label: "This weekend", value: weekend?.length ?? 0, icon: Sparkles },
  ];

  const recent = [...(events ?? [])]
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    .slice(0, 8);

  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold">Dashboard</h1>
      <p className="mt-1 text-sm text-muted-foreground">Quick snapshot of the system.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">
                {s.label}
              </span>
              <s.icon className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 font-display text-4xl font-extrabold">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="font-semibold">Recent events</h2>
          <Link to="/admin/events" className="text-xs font-semibold text-primary">
            Manage →
          </Link>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-surface-elevated text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Club</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Featured</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((e) => {
              const club = clubs?.find((c) => c.id === e.clubId);
              return (
                <tr key={e.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{e.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{club?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatEventDateLong(e.eventDate)}
                  </td>
                  <td className="px-4 py-3">
                    {e.isFeatured ? (
                      <span className="rounded-full bg-accent-pink/15 px-2 py-0.5 text-xs font-semibold text-accent-pink">
                        Featured
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
