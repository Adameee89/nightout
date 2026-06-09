import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { useArtists, useCreateArtist, useUpdateArtist, useDeleteArtist } from "@/hooks/useData";
import { SlideOverPanel, Field, inputClass } from "@/components/admin/SlideOverPanel";
import type { Artist } from "@/types";

export const Route = createFileRoute("/admin/artists")({
  component: AdminArtists,
});

type FormState = {
  slug: string;
  name: string;
  instagramHandle: string;
  genre: string;
  imageUrl: string;
};

const empty = (): FormState => ({
  slug: "",
  name: "",
  instagramHandle: "",
  genre: "Techno",
  imageUrl: "https://picsum.photos/seed/new-artist/400/400",
});

function AdminArtists() {
  const { data: artists } = useArtists();
  const createArtist = useCreateArtist();
  const updateArtist = useUpdateArtist();
  const deleteArtist = useDeleteArtist();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Artist | null>(null);
  const [form, setForm] = useState<FormState>(empty());
  const [submitting, setSubmitting] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm(empty());
    setOpen(true);
  };

  const openEdit = (a: Artist) => {
    setEditing(a);
    setForm({
      slug: a.slug,
      name: a.name,
      instagramHandle: a.instagramHandle ?? "",
      genre: a.genre,
      imageUrl: a.imageUrl,
    });
    setOpen(true);
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form.name || !form.slug) return;
    setSubmitting(true);
    try {
      if (editing) {
        await updateArtist.mutateAsync({ id: editing.id, ...form });
      } else {
        await createArtist.mutateAsync(form);
      }
      setOpen(false);
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-extrabold">Artists</h1>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-95"
        >
          <Plus className="h-4 w-4" /> Add artist
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-elevated text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Artist</th>
              <th className="px-4 py-3">Genre</th>
              <th className="px-4 py-3">Instagram</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(artists ?? []).map((a) => (
              <tr key={a.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={a.imageUrl}
                      alt={a.name}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                    <span className="font-medium">{a.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{a.genre}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {a.instagramHandle ? `@${a.instagramHandle}` : "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => openEdit(a)}
                    className="inline-grid h-8 w-8 place-items-center rounded-lg border border-border hover:bg-surface-elevated"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Delete this artist?")) deleteArtist.mutate(a.id);
                    }}
                    className="ml-1 inline-grid h-8 w-8 place-items-center rounded-lg border border-border text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SlideOverPanel
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit artist" : "Add artist"}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Slug">
            <input
              className={inputClass}
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="my-artist-slug"
              required
            />
          </Field>
          <Field label="Name">
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </Field>
          <Field label="Genre">
            <input
              className={inputClass}
              value={form.genre}
              onChange={(e) => setForm({ ...form, genre: e.target.value })}
            />
          </Field>
          <Field label="Instagram handle">
            <input
              className={inputClass}
              value={form.instagramHandle ?? ""}
              onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
            />
          </Field>
          <Field label="Image URL">
            <input
              className={inputClass}
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
          </Field>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? "Saving…" : editing ? "Save changes" : "Create artist"}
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
