import type { Artist } from "@/types";

export function ArtistChip({ artist }: { artist: Artist }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-elevated pl-1 pr-3 py-1">
      <img
        src={artist.imageUrl}
        alt={artist.name}
        className="h-6 w-6 rounded-full object-cover"
        loading="lazy"
      />
      <span className="text-sm font-medium">{artist.name}</span>
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {artist.genre}
      </span>
    </div>
  );
}
