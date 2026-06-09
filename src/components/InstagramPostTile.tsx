import type { ClubPost } from "@/types";
import { ExternalLink, Sparkles } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { stripGeminiSuffix, parseGeminiExtracted } from "@/lib/utils";

export function InstagramPostTile({ post }: { post: ClubPost }) {
  const [expanded, setExpanded] = useState(false);
  const displayCaption = stripGeminiSuffix(post.caption);
  const extracted = parseGeminiExtracted(post.caption);
  const isEvent = extracted?.isEvent === true;

  return (
    <div className="group overflow-hidden rounded-xl border border-border bg-surface transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10 hover:border-primary/30">
      <a
        href={`https://instagram.com/p/${post.shortcode}`}
        target="_blank"
        rel="noreferrer"
        className="relative block w-full overflow-hidden"
      >
        <img
          src={post.imageUrl}
          alt={displayCaption ?? "Instagram post"}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
        {isEvent && (
          <div className="pointer-events-none absolute top-2 left-2 z-10 flex items-center gap-1.5 rounded-full bg-primary/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-lg backdrop-blur-sm">
            <Sparkles className="h-2.5 w-2.5" />
            Event
          </div>
        )}
        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-1 text-xs text-white opacity-70">
          @{post.instagramHandle}
        </div>
        <div className="pointer-events-none absolute top-2 right-2 flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <ExternalLink className="h-3 w-3" />
        </div>
      </a>
      <div className="p-4">
        {isEvent && extracted?.eventName && (
          <div className="mb-1 text-xs font-semibold text-primary">
            {extracted.eventName}
            {extracted.date && <span className="ml-2 font-normal text-muted-foreground">· {extracted.date}</span>}
            {extracted.time && <span className="ml-1 font-normal text-muted-foreground">{extracted.time}</span>}
          </div>
        )}
        <div>
          <p className={`text-sm font-medium text-foreground ${expanded ? "" : "line-clamp-3"}`}>
            {displayCaption ?? <span className="text-muted-foreground italic">No caption</span>}
          </p>
          {displayCaption && displayCaption.length > 120 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="mt-1 text-xs font-medium text-primary hover:underline"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {`Posted ${formatDistanceToNow(new Date(post.postDate), { addSuffix: true })}`}
        </p>
      </div>
    </div>
  );
}
