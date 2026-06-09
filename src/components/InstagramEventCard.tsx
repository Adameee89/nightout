import { Link } from "@tanstack/react-router";
import { ExternalLink, Sparkles } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { ClubPostWithClub } from "@/types";
import { logoFallback, stripGeminiSuffix, parseGeminiExtracted } from "@/lib/utils";

export function InstagramEventCard({ post }: { post: ClubPostWithClub }) {
  const displayCaption = stripGeminiSuffix(post.caption);
  const extracted = parseGeminiExtracted(post.caption);
  const isEvent = extracted?.isEvent === true;

  return (
    <Link
      to="/clubs/$id"
      params={{ id: post.clubSlug }}
      className="group block overflow-hidden rounded-xl border border-border bg-surface transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/20 hover:border-primary/30"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <img
          src={post.imageUrl}
          alt={displayCaption ?? "Instagram post"}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(9,9,15,0.95)] via-transparent to-transparent" />
        {isEvent && (
          <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-primary/80 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-lg backdrop-blur-sm">
            <Sparkles className="h-3 w-3" />
            Event
          </div>
        )}
        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <img
            src={post.clubLogoUrl}
            alt={post.clubName}
            referrerPolicy="no-referrer"
            className="h-6 w-6 rounded-full ring-1 ring-white/30"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = logoFallback(post.clubName);
            }}
          />
          <span className="text-xs font-medium text-white/90 drop-shadow">
            {post.clubName} · {post.clubCity}
          </span>
        </div>
        <span
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            window.open(`https://instagram.com/p/${post.shortcode}`, "_blank", "noreferrer");
          }}
          className="absolute top-3 right-3 cursor-pointer rounded-full bg-black/50 p-1.5 text-white opacity-0 transition-opacity hover:bg-black/70 group-hover:opacity-100"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="p-4">
        {isEvent && extracted?.eventName && (
          <div className="mb-1 text-xs font-semibold text-primary">
            {extracted.eventName}
            {extracted.date && <span className="ml-2 font-normal text-muted-foreground">· {extracted.date}</span>}
            {extracted.time && <span className="ml-1 font-normal text-muted-foreground">{extracted.time}</span>}
          </div>
        )}
        <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-primary">
          {formatDistanceToNow(new Date(post.postDate), { addSuffix: true })}
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
          {displayCaption ?? "No caption"}
        </p>
      </div>
    </Link>
  );
}
