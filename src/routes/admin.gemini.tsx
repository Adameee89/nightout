import { useState } from "react";
import { Sparkles, Check, X, Edit3, ExternalLink, Play } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@/lib/supabase/client";
import { useAllClubPosts, useClubs, useCreateEvent, useUpdatePostCaption } from "@/hooks/useData";
import { parseGeminiExtracted, encodeGeminiData, makeGeminiSlug, stripGeminiSuffix } from "@/lib/utils";
import { SlideOverPanel, Field } from "@/components/admin/SlideOverPanel";
import { runScraper } from "@/lib/server/scrape";
import type { GeminiExtractedData } from "@/lib/utils";

export const Route = createFileRoute("/admin/gemini")({
  component: AdminGemini,
});

type Tab = "pending" | "approved" | "rejected";

const TABS: { key: Tab; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

type EditForm = {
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
  shortcode: string;
  caption: string;
};

function AdminGemini() {
  const { data: posts } = useAllClubPosts();
  const { data: clubs } = useClubs();
  const createEvent = useCreateEvent();
  const updateCaption = useUpdatePostCaption();
  const [tab, setTab] = useState<Tab>("pending");
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [scrapeOutput, setScrapeOutput] = useState<string | null>(null);

  const handleRunScraper = async () => {
    setScraping(true);
    setScrapeOutput(null);
    try {
      const result = await runScraper();
      setScrapeOutput(result.output);
    } catch (e) {
      setScrapeOutput(`Failed to start scraper: ${e}`);
    } finally {
      setScraping(false);
    }
  };

  const detected = (posts ?? [])
    .map((p) => ({ post: p, extracted: parseGeminiExtracted(p.caption) }))
    .filter((x) => x.extracted?.isEvent === true);

  const pending = detected.filter((x) => !x.extracted!._approved && !x.extracted!._rejected);
  const approved = detected.filter((x) => x.extracted!._approved);
  const rejected = detected.filter((x) => x.extracted!._rejected);

  const current = tab === "pending" ? pending : tab === "approved" ? approved : rejected;

  const handleApprove = async (item: (typeof pending)[number]) => {
    const ext = item.extracted!;
    setSubmitting(true);
    try {
      await createEvent.mutateAsync({
        slug: makeGeminiSlug(item.post.shortcode, ext.eventName ?? "event"),
        clubId: item.post.clubId,
        title: ext.eventName ?? `Event @${item.post.instagramHandle}`,
        description: stripGeminiSuffix(item.post.caption) ?? "",
        eventDate: ext.date ?? item.post.postDate.slice(0, 10),
        doorsOpen: ext.time ?? "23:00",
        coverCharge: ext.ticketPrice ?? (ext.isFree ? "Free" : ""),
        imageUrl: item.post.imageUrl,
        isFeatured: false,
        artistIds: ext.djName
          ? await resolveArtistId(ext.djName)
          : [],
        instagramPostUrl: `https://instagram.com/p/${item.post.shortcode}`,
      });

      const updated: GeminiExtractedData = { ...ext, _approved: true };
      await updateCaption.mutateAsync({
        shortcode: item.post.shortcode,
        caption: encodeGeminiData(item.post.caption, updated),
      });
    } catch (e) {
      console.error("Approve failed", e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (item: (typeof detected)[number]) => {
    const updated: GeminiExtractedData = { ...item.extracted!, _rejected: true };
    try {
      await updateCaption.mutateAsync({
        shortcode: item.post.shortcode,
        caption: encodeGeminiData(item.post.caption, updated),
      });
    } catch (e) {
      console.error("Reject failed", e);
    }
  };

  const handleEdit = (item: (typeof detected)[number]) => {
    const ext = item.extracted!;
    setEditForm({
      clubId: item.post.clubId,
      title: ext.eventName ?? "",
      slug: makeGeminiSlug(item.post.shortcode, ext.eventName ?? "event"),
      description: stripGeminiSuffix(item.post.caption) ?? "",
      eventDate: ext.date ?? item.post.postDate.slice(0, 10),
      doorsOpen: ext.time ?? "23:00",
      coverCharge: ext.ticketPrice ?? (ext.isFree ? "Free" : ""),
      imageUrl: item.post.imageUrl,
      instagramPostUrl: `https://instagram.com/p/${item.post.shortcode}`,
      isFeatured: false,
      shortcode: item.post.shortcode,
      caption: item.post.caption ?? "",
    });
  };

  const submitEdit = async () => {
    if (!editForm) return;
    setSubmitting(true);
    try {
      await createEvent.mutateAsync({
        slug: editForm.slug,
        clubId: editForm.clubId,
        title: editForm.title,
        description: editForm.description,
        eventDate: editForm.eventDate,
        doorsOpen: editForm.doorsOpen,
        coverCharge: editForm.coverCharge,
        imageUrl: editForm.imageUrl,
        isFeatured: editForm.isFeatured,
        artistIds: [],
        instagramPostUrl: editForm.instagramPostUrl,
      });

      const ext = parseGeminiExtracted(editForm.caption);
      const updated: GeminiExtractedData = { ...ext!, _approved: true };
      await updateCaption.mutateAsync({
        shortcode: editForm.shortcode,
        caption: encodeGeminiData(editForm.caption, updated),
      });

      setEditForm(null);
    } catch (e) {
      console.error("Edit submit failed", e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-extrabold flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          AI Detection
        </h1>
        <span className="text-sm text-muted-foreground">
          {pending.length} pending · {approved.length} approved · {rejected.length} rejected
        </span>
      </div>

      <div className="mt-6 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={
              "rounded-lg px-4 py-2 text-sm font-semibold transition-colors " +
              (tab === t.key
                ? "bg-primary text-primary-foreground"
                : "bg-surface text-muted-foreground hover:bg-surface-elevated hover:text-foreground")
            }
          >
            {t.label}
            {t.key === "pending" && pending.length > 0 && (
              <span className="ml-2 rounded-full bg-destructive/20 px-1.5 py-0.5 text-[11px] text-destructive">
                {pending.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-border bg-surface p-4">
        <button
          onClick={handleRunScraper}
          disabled={scraping}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
        >
          <Play className={`h-4 w-4 ${scraping ? "animate-spin" : ""}`} />
          {scraping ? "Scraping…" : "Run Scraper"}
        </button>
        <span className="text-sm text-muted-foreground">
          Runs `python scrape.py` — processes all clubs through Gemini
        </span>
      </div>

      {scrapeOutput && (
        <div className="mt-4 relative">
          <button
            onClick={() => setScrapeOutput(null)}
            className="absolute top-3 right-3 text-xs text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
          <pre className="max-h-96 overflow-auto rounded-xl border border-border bg-background p-4 text-xs leading-relaxed text-muted-foreground">
            {scrapeOutput}
          </pre>
        </div>
      )}

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {current.length === 0 && (
          <div className="col-span-full flex flex-col items-center py-16 text-muted-foreground">
            <Sparkles className="mb-3 h-8 w-8 opacity-40" />
            <p className="text-sm">No {tab} detections</p>
          </div>
        )}

        {current.map((item) => {
          const ext = item.extracted!;
          return (
            <div
              key={item.post.shortcode}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="aspect-[16/10] overflow-hidden bg-surface-elevated relative">
                <img
                  src={item.post.imageUrl}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
                <a
                  href={`https://instagram.com/p/${item.post.shortcode}`}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute top-3 right-3 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <span>{item.post.clubName}</span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground font-normal">@{item.post.instagramHandle}</span>
                </div>

                <div className="mt-3 space-y-1 rounded-xl bg-surface-elevated/60 p-3 text-sm">
                  {ext.eventName && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Event</span>
                      <span className="font-medium text-foreground">{ext.eventName}</span>
                    </div>
                  )}
                  {ext.date && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Date</span>
                      <span>{ext.date}</span>
                    </div>
                  )}
                  {ext.time && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Time</span>
                      <span>{ext.time}</span>
                    </div>
                  )}
                  {ext.djName && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">DJ</span>
                      <span className="font-medium">{ext.djName}</span>
                    </div>
                  )}
                  {ext.ticketPrice && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Price</span>
                      <span>{ext.ticketPrice}</span>
                    </div>
                  )}
                  {ext.dressCode && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Dress code</span>
                      <span>{ext.dressCode}</span>
                    </div>
                  )}
                  {ext.isFree !== null && ext.isFree !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Free entry</span>
                      <span className={ext.isFree ? "text-green-400" : ""}>
                        {ext.isFree ? "Yes" : "No"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-2 text-xs text-muted-foreground line-clamp-2">
                  {stripGeminiSuffix(item.post.caption)}
                </div>

                <div className="mt-4 flex gap-2">
                  {tab === "pending" && (
                    <>
                      <button
                        onClick={() => handleApprove(item)}
                        disabled={submitting}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" /> Approve
                      </button>
                      <button
                        onClick={() => handleEdit(item)}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-surface-elevated px-3 py-2 text-sm font-semibold text-foreground hover:bg-border"
                      >
                        <Edit3 className="h-4 w-4" /> Edit
                      </button>
                      <button
                        onClick={() => handleReject(item)}
                        disabled={submitting}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-surface-elevated hover:text-foreground disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  {tab === "approved" && (
                    <span className="flex items-center gap-1.5 text-sm text-green-400">
                      <Check className="h-4 w-4" /> Approved
                    </span>
                  )}
                  {tab === "rejected" && (
                    <>
                      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <X className="h-4 w-4" /> Rejected
                      </span>
                      <button
                        onClick={() => handleReject(item)}
                        className="ml-auto text-xs text-primary hover:underline"
                      >
                        Undo
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {editForm && (
        <SlideOverPanel
          open
          onClose={() => setEditForm(null)}
          title="Edit & approve event"
        >
          <form onSubmit={(e) => { e.preventDefault(); submitEdit(); }}>
            <Field label="Title">
              <input
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:border-primary focus:ring-primary/30"
              />
            </Field>
            <Field label="Slug">
              <input
                value={editForm.slug}
                onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:border-primary focus:ring-primary/30 font-mono text-xs"
              />
            </Field>
            <Field label="Date">
              <input
                type="date"
                value={editForm.eventDate}
                onChange={(e) => setEditForm({ ...editForm, eventDate: e.target.value })}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:border-primary focus:ring-primary/30"
              />
            </Field>
            <Field label="Doors open">
              <input
                type="time"
                value={editForm.doorsOpen}
                onChange={(e) => setEditForm({ ...editForm, doorsOpen: e.target.value })}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:border-primary focus:ring-primary/30"
              />
            </Field>
            <Field label="Cover charge">
              <input
                value={editForm.coverCharge}
                onChange={(e) => setEditForm({ ...editForm, coverCharge: e.target.value })}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:border-primary focus:ring-primary/30"
              />
            </Field>
            <Field label="Description">
              <textarea
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:border-primary focus:ring-primary/30"
              />
            </Field>
            <button
              type="submit"
              disabled={submitting}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Approve & save"}
            </button>
          </form>
        </SlideOverPanel>
      )}
    </div>
  );
}

async function resolveArtistId(djName: string): Promise<string[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("artists")
    .select("id")
    .ilike("name", `%${djName}%`)
    .limit(1);
  if (data && data.length > 0) {
    return [data[0].id];
  }
  return [];
}
