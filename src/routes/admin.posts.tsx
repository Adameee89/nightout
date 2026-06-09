import { useState } from "react";
import { ChevronDown, ChevronUp, Megaphone } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { useAllClubPosts, useClubs, useCreateEvent } from "@/hooks/useData";
import { SlideOverPanel, Field, inputClass } from "@/components/admin/SlideOverPanel";
import { stripGeminiSuffix } from "@/lib/utils";

export const Route = createFileRoute("/admin/posts")({
  component: AdminPosts,
});

type PromoteForm = {
  clubId: string;
  title: string;
  slug: string;
  description: string;
  eventDate: string;
  doorsOpen: string;
  coverCharge: string;
  imageUrl: string;
  instagramPostUrl: string;
  isFeatured: boolean;
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function AdminPosts() {
  const { data: posts } = useAllClubPosts();
  const { data: clubs } = useClubs();
  const createEvent = useCreateEvent();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PromoteForm | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const openPromote = (post: NonNullable<typeof posts>[number]) => {
    const caption = stripGeminiSuffix(post.caption) ?? "";
    const title = caption
      ? caption.length > 80
        ? caption.slice(0, 77) + "..."
        : caption
      : "Post from @" + post.instagramHandle;
    setForm({
      clubId: post.clubId,
      title,
      slug: post.instagramHandle + "-" + post.shortcode,
      description: caption,
      eventDate: todayStr(),
      doorsOpen: "23:00",
      coverCharge: "Free",
      imageUrl: post.imageUrl,
      instagramPostUrl: "https://www.instagram.com/p/" + post.shortcode + "/",
      isFeatured: false,
    });
    setOpen(true);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !form.clubId || !form.title || !form.slug) return;
    setSubmitting(true);
    try {
      await createEvent.mutateAsync({
        clubId: form.clubId,
        title: form.title,
        slug: form.slug,
        description: form.description,
        eventDate: form.eventDate,
        doorsOpen: form.doorsOpen,
        coverCharge: form.coverCharge,
        imageUrl: form.imageUrl,
        isFeatured: form.isFeatured,
        artistIds: [],
        instagramPostUrl: form.instagramPostUrl,
      });
      setOpen(false);
      setForm(null);
    } catch {
      // toast could go here
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-extrabold">Instagram Posts</h1>
        <span className="text-sm text-muted-foreground">{posts?.length ?? 0} posts</span>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {(posts ?? []).map((post) => {
          const hasCaption = !!post.caption;
          const isExpanded = expanded[post.shortcode];
          return (
            <div
              key={post.shortcode}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="aspect-[4/3] overflow-hidden bg-surface-elevated">
                <img
                  src={post.imageUrl}
                  alt={post.caption ?? "Instagram post"}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2.5">
                  <img
                    src={post.clubLogoUrl}
                    alt=""
                    className="h-7 w-7 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <span className="text-base font-semibold">{post.clubName}</span>
                </div>
                {hasCaption && (
                  <div className="mt-3">
                    <p className={"text-sm text-muted-foreground leading-relaxed whitespace-pre-line " + (isExpanded ? "" : "line-clamp-3")}>
                      {stripGeminiSuffix(post.caption)}
                    </p>
                    {stripGeminiSuffix(post.caption)!.length > 150 && (
                      <button
                        onClick={() => setExpanded({ ...expanded, [post.shortcode]: !isExpanded })}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {isExpanded ? "Show less" : "Read more"}
                      </button>
                    )}
                  </div>
                )}
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>@{post.instagramHandle}</span>
                    <span>Posted {new Date(post.postDate).toLocaleDateString("en-GB")}</span>
                  </div>

                </div>
                <button
                  onClick={() => openPromote(post)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:opacity-95"
                >
                  <Megaphone className="h-4 w-4" />
                  Promote to event
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <SlideOverPanel
        open={open}
        onClose={() => { setOpen(false); setForm(null); }}
        title="Promote post to event"
      >
        {form && (
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Title">
              <input
                className={inputClass}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </Field>
            <Field label="Slug">
              <input
                className={inputClass}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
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
            {form.imageUrl && (
              <div className="overflow-hidden rounded-lg border border-border">
                <img
                  src={form.imageUrl}
                  alt="Preview"
                  className="max-h-48 w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
            <div className="rounded-lg border border-border bg-surface-elevated/50 p-3">
              <span className="text-xs font-semibold text-muted-foreground">Instagram URL</span>
              <a
                href={form.instagramPostUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block truncate text-sm text-primary underline underline-offset-2"
              >
                {form.instagramPostUrl}
              </a>
            </div>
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
                {submitting ? "Creating…" : "Create event"}
              </button>
              <button
                type="button"
                onClick={() => { setOpen(false); setForm(null); }}
                className="rounded-xl border border-border px-5 text-sm font-semibold hover:bg-surface-elevated"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </SlideOverPanel>
    </div>
  );
}
