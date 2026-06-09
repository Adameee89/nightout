import { useState } from "react";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import {
  useClubs,
  useEvents,
  useArtists,
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
} from "@/hooks/useData";
import { formatEventDateLong } from "@/lib/utils";
import { SlideOverPanel, Field, inputClass } from "@/components/admin/SlideOverPanel";
import type { EventItem } from "@/types";

export const Route = createFileRoute("/admin/events")({
  component: AdminEvents,
});

type FormState = {
  clubId: string;
  title: string;
  description: string;
  slug: string;
  eventDate: string;
  doorsOpen: string;
  coverCharge: string;
  imageUrl: string;
  isFeatured: boolean;
  artistIds: string[];
};

const empty = (): FormState => ({
  clubId: "",
  slug: "",
  title: "",
  description: "",
  eventDate: new Date().toISOString().slice(0, 10),
  doorsOpen: "23:00",
  coverCharge: "Free",
  imageUrl: "https://picsum.photos/seed/new-event/800/600",
  isFeatured: false,
  artistIds: [],
});

function AdminEvents() {
  const { data: events } = useEvents();
  const { data: clubs } = useClubs();
  const { data: artists } = useArtists();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [form, setForm] = useState<FormState>(empty());
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const openNew = () => {
    setEditing(null);
    setForm({ ...empty(), clubId: clubs?.[0]?.id ?? "" });
    setOpen(true);
  };

  const openEdit = (e: EventItem) => {
    setEditing(e);
    setForm({
      clubId: e.clubId,
      slug: e.slug,
      title: e.title,
      description: e.description,
      eventDate: e.eventDate,
      doorsOpen: e.doorsOpen,
      coverCharge: e.coverCharge,
      imageUrl: e.imageUrl,
      isFeatured: e.isFeatured,
      artistIds: e.artistIds,
    });
    setOpen(true);
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form.clubId || !form.title || !form.slug) return;
    setSubmitting(true);
    try {
      if (editing) {
        await updateEvent.mutateAsync({ id: editing.id, ...form });
      } else {
        await createEvent.mutateAsync(form);
      }
      setOpen(false);
    } catch {
      // toast could go here
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-extrabold">Events</h1>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-95"
        >
          <Plus className="h-4 w-4" /> Add event
        </button>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {(events ?? []).map((e) => {
          const club = clubs?.find((c) => c.id === e.clubId);
          const isExpanded = expanded[e.id];
          return (
            <div key={e.id} className="relative overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="absolute right-3 top-3 z-10 flex gap-1">
                <button
                  onClick={() => openEdit(e)}
                  className="inline-grid h-8 w-8 place-items-center rounded-lg bg-background/80 backdrop-blur-sm border border-border hover:bg-surface-elevated"
                  aria-label="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => { if (confirm("Delete this event?")) deleteEvent.mutate(e.id); }}
                  className="inline-grid h-8 w-8 place-items-center rounded-lg bg-background/80 backdrop-blur-sm border border-border text-destructive hover:bg-destructive/10"
                  aria-label="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="aspect-[4/3] overflow-hidden bg-surface-elevated">
                <img
                  src={e.imageUrl}
                  alt={e.title}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">{e.title}</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">{club?.name ?? "—"}</p>
                  </div>
                  <button
                    onClick={() =>
                      updateEvent.mutate({
                        id: e.id,
                        isFeatured: !e.isFeatured,
                        artistIds: e.artistIds,
                      })
                    }
                    className={
                      "shrink-0 rounded-full px-3 py-1 text-xs font-semibold " +
                      (e.isFeatured
                        ? "bg-accent-pink/15 text-accent-pink"
                        : "border border-border text-muted-foreground")
                    }
                  >
                    {e.isFeatured ? "Featured" : "Toggle"}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{formatEventDateLong(e.eventDate)}</span>
                  {e.doorsOpen && <span>Doors {e.doorsOpen}</span>}
                  {e.coverCharge && <span>{e.coverCharge}</span>}
                </div>
                {e.description && (
                  <div className="mt-3">
                    <p className={"text-sm text-muted-foreground leading-relaxed whitespace-pre-line " + (isExpanded ? "" : "line-clamp-2")}>
                      {e.description}
                    </p>
                    {e.description.length > 120 && (
                      <button
                        onClick={() => setExpanded({ ...expanded, [e.id]: !isExpanded })}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {isExpanded ? "Show less" : "Read more"}
                      </button>
                    )}
                  </div>
                )}
                {e.instagramPostUrl && (
                  <a
                    href={e.instagramPostUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    View on Instagram →
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <SlideOverPanel
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit event" : "Add event"}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Slug">
            <input
              className={inputClass}
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="my-event-slug"
              required
            />
          </Field>
          <Field label="Title">
            <input
              className={inputClass}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </Field>
          <Field label="Club">
            <select
              className={inputClass}
              value={form.clubId}
              onChange={(e) => setForm({ ...form, clubId: e.target.value })}
              required
            >
              <option value="">Select club…</option>
              {(clubs ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.city}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Description">
            <textarea
              className={inputClass + " min-h-24"}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date">
              <input
                type="date"
                className={inputClass}
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              />
            </Field>
            <Field label="Doors">
              <input
                type="time"
                className={inputClass}
                value={form.doorsOpen}
                onChange={(e) => setForm({ ...form, doorsOpen: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Cover charge">
            <input
              className={inputClass}
              placeholder="Free or 500 RSD"
              value={form.coverCharge}
              onChange={(e) => setForm({ ...form, coverCharge: e.target.value })}
            />
          </Field>
          <Field label="Image URL">
            <input
              className={inputClass}
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
          </Field>
          <Field label="Artists">
            <div className="flex flex-wrap gap-2">
              {(artists ?? []).map((a) => {
                const active = form.artistIds.includes(a.id);
                return (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() =>
                      setForm({
                        ...form,
                        artistIds: active
                          ? form.artistIds.filter((x) => x !== a.id)
                          : [...form.artistIds, a.id],
                      })
                    }
                    className={
                      "rounded-full border px-3 py-1 text-xs font-medium " +
                      (active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-muted-foreground hover:text-foreground")
                    }
                  >
                    {a.name}
                  </button>
                );
              })}
            </div>
          </Field>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              className="h-4 w-4 rounded border-border"
            />
            <span className="text-sm">Mark as featured</span>
          </label>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? "Saving…" : editing ? "Save changes" : "Create event"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl border border-border px-5 text-sm font-semibold hover:bg-surface-elevated"
            >
              Cancel
            </button>
          </div>
        </form>
      </SlideOverPanel>
    </div>
  );
}
