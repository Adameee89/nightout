import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { useCities, useClubs, useCreateClub, useUpdateClub, useDeleteClub } from "@/hooks/useData";
import { SlideOverPanel, Field, inputClass } from "@/components/admin/SlideOverPanel";
import { type City, CITIES } from "@/types";

export const Route = createFileRoute("/admin/clubs")({
  component: AdminClubs,
});

type FormState = {
  slug: string;
  name: string;
  instagramHandle: string;
  description: string;
  address: string;
  city: City;
  lat: number;
  lng: number;
  logoUrl: string;
  websiteUrl: string;
};

const empty = (): FormState => ({
  slug: "",
  name: "",
  instagramHandle: "",
  description: "",
  address: "",
  city: "Novi Sad",
  lat: 45.2671,
  lng: 19.8335,
  logoUrl: "https://picsum.photos/seed/new-club/200/200",
  websiteUrl: "",
});

function AdminClubs() {
  const { data: clubs } = useClubs();
  const { data: dbCityList } = useCities();
  const createClub = useCreateClub();
  const updateClub = useUpdateClub();
  const deleteClub = useDeleteClub();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(empty());
  const [submitting, setSubmitting] = useState(false);

  const openNew = () => {
    setEditing(null);
    setEditId(null);
    setForm(empty());
    setOpen(true);
  };

  const openEdit = (c: {
    id: string;
    slug: string;
    name: string;
    instagramHandle: string;
    description: string;
    address: string;
    city: City;
    lat: number;
    lng: number;
    logoUrl: string;
    websiteUrl?: string;
  }) => {
    setEditing(c.id);
    setEditId(c.id);
    setForm({
      slug: c.slug,
      name: c.name,
      instagramHandle: c.instagramHandle,
      description: c.description,
      address: c.address,
      city: c.city,
      lat: c.lat,
      lng: c.lng,
      logoUrl: c.logoUrl,
      websiteUrl: c.websiteUrl ?? "",
    });
    setOpen(true);
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form.name || !form.slug) return;
    setSubmitting(true);
    try {
      if (editing && editId) {
        await updateClub.mutateAsync({ id: editId, ...form });
      } else {
        await createClub.mutateAsync(form);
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
        <h1 className="font-display text-3xl font-extrabold">Clubs</h1>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-95"
        >
          <Plus className="h-4 w-4" /> Add club
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-elevated text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Address</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(clubs ?? []).map((c) => (
              <tr key={c.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.city}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.address}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => openEdit(c)}
                    className="inline-grid h-8 w-8 place-items-center rounded-lg border border-border hover:bg-surface-elevated"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Delete this club?")) deleteClub.mutate(c.id);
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
        title={editing ? "Edit club" : "Add club"}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Slug">
            <input
              className={inputClass}
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="my-club-slug"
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
          <Field label="Instagram handle">
            <input
              className={inputClass}
              value={form.instagramHandle}
              onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
            />
          </Field>
          <Field label="City">
            <input
              className={inputClass}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Novi Sad"
              list="city-suggestions"
              required
            />
            <datalist id="city-suggestions">
              {[...new Set([...CITIES, ...(dbCityList ?? [])])].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Address">
            <input
              className={inputClass}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </Field>
          <Field label="Description">
            <textarea
              className={inputClass + " min-h-20"}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Latitude">
              <input
                type="number"
                step="0.0001"
                className={inputClass}
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })}
              />
            </Field>
            <Field label="Longitude">
              <input
                type="number"
                step="0.0001"
                className={inputClass}
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })}
              />
            </Field>
          </div>
          <Field label="Logo URL">
            <input
              className={inputClass}
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
            />
          </Field>
          <Field label="Website URL">
            <input
              className={inputClass}
              value={form.websiteUrl ?? ""}
              onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
            />
          </Field>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? "Saving…" : editing ? "Save changes" : "Create club"}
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
