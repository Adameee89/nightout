import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Club, Artist, EventItem, ClubPost, ClubPostWithClub } from "@/types";
import { useAppStore } from "@/store/useAppStore";
import { haversineKm, isUpcoming, isThisWeekend, isWithinDays, type GeminiExtractedData } from "@/lib/utils";

const supabase = () => createClient();

async function fetchClubs(): Promise<Club[]> {
  const { data } = await supabase().from("clubs").select("*").order("name");
  return (data ?? []).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    instagramHandle: r.instagram_handle ?? "",
    description: r.description ?? "",
    address: r.address ?? "",
    city: r.city,
    lat: r.lat,
    lng: r.lng,
    logoUrl: r.logo_url ?? "",
    websiteUrl: r.website_url ?? undefined,
  }));
}

async function fetchArtists(): Promise<Artist[]> {
  const { data } = await supabase().from("artists").select("*").order("name");
  return (data ?? []).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    instagramHandle: r.instagram_handle ?? undefined,
    genre: r.genre ?? "",
    imageUrl: r.image_url ?? "",
  }));
}

async function fetchEvents(): Promise<EventItem[]> {
  const { data } = await supabase()
    .from("events")
    .select("*, event_artists(artist_id)")
    .order("event_date");
  return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    clubId: r.club_id as string,
    title: r.title as string,
    description: (r.description as string) ?? "",
    eventDate: r.event_date as string,
    doorsOpen: (r.doors_open as string) ?? "",
    coverCharge: (r.cover_charge as string) ?? "",
    instagramPostUrl: (r.instagram_post_url as string | undefined) ?? undefined,
    imageUrl: (r.image_url as string) ?? "",
    isFeatured: (r.is_featured as boolean) ?? false,
    artistIds: ((r.event_artists ?? []) as Array<Record<string, unknown>>).map(
      (ea) => ea.artist_id as string,
    ),
  }));
}

export function useClubs() {
  return useQuery({ queryKey: ["clubs"], queryFn: fetchClubs, staleTime: 30_000 });
}

export function useClubBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ["clubs", slug],
    queryFn: async () => {
      const clubs = await fetchClubs();
      return clubs.find((c) => c.slug === slug) ?? null;
    },
    enabled: !!slug,
    staleTime: 30_000,
  });
}

async function fetchCities(): Promise<string[]> {
  const { data } = await supabase().from("clubs").select("city");
  if (!data) return [];
  return [...new Set(data.map((r) => (r as { city: string }).city).filter(Boolean))].sort();
}

export function useCities() {
  return useQuery({
    queryKey: ["cities"],
    queryFn: fetchCities,
    staleTime: 5 * 60_000,
  });
}

export function useClubById(id: string | undefined) {
  return useQuery({
    queryKey: ["clubs", "id", id],
    queryFn: async () => {
      const clubs = await fetchClubs();
      return clubs.find((c) => c.id === id) ?? null;
    },
    enabled: !!id,
    staleTime: 30_000,
  });
}

export function useArtists() {
  return useQuery({ queryKey: ["artists"], queryFn: fetchArtists, staleTime: 30_000 });
}

export function useArtistsByIds(ids: string[]) {
  return useQuery({
    queryKey: ["artists", ids],
    queryFn: async () => {
      if (ids.length === 0) return [];
      const artists = await fetchArtists();
      return artists.filter((a) => ids.includes(a.id));
    },
    enabled: ids.length > 0,
    staleTime: 30_000,
  });
}

export function useEvents() {
  return useQuery({ queryKey: ["events"], queryFn: fetchEvents, staleTime: 30_000 });
}

export function useEventBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ["events", slug],
    queryFn: async () => {
      const events = await fetchEvents();
      return events.find((e) => e.slug === slug) ?? null;
    },
    enabled: !!slug,
    staleTime: 30_000,
  });
}

export function useEventsByClubId(clubId: string | undefined) {
  return useQuery({
    queryKey: ["events", "club", clubId],
    queryFn: async () => {
      const events = await fetchEvents();
      return events
        .filter((e) => e.clubId === clubId)
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    },
    enabled: !!clubId,
    staleTime: 30_000,
  });
}

export function useFeaturedEvents() {
  return useQuery({
    queryKey: ["events", "featured"],
    queryFn: async () => {
      const events = await fetchEvents();
      return events
        .filter((e) => e.isFeatured && isUpcoming(e.eventDate))
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    },
    staleTime: 30_000,
  });
}

export function useThisWeekendEvents() {
  return useQuery({
    queryKey: ["events", "this-weekend"],
    queryFn: async () => {
      const events = await fetchEvents();
      return events
        .filter((e) => isThisWeekend(e.eventDate) || isWithinDays(e.eventDate, 7))
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    },
    staleTime: 30_000,
  });
}

export function useUpcomingEvents(count?: number) {
  return useQuery({
    queryKey: ["events", "upcoming", count],
    queryFn: async () => {
      const events = await fetchEvents();
      const sorted = events
        .filter((e) => isUpcoming(e.eventDate))
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
      return typeof count === "number" ? sorted.slice(0, count) : sorted;
    },
    staleTime: 30_000,
  });
}

function matchesFilters(
  e: EventItem,
  clubs: Club[],
  selectedCities: string[],
  searchQuery: string,
  dateFilter: string,
  nearMeEnabled: boolean,
  userLocation: { lat: number; lng: number } | null,
  radiusKm: number,
): { ok: boolean; distanceKm?: number } {
  const club = clubs.find((c) => c.id === e.clubId);
  if (!club) return { ok: false };

  if (selectedCities.length > 0 && !selectedCities.includes(club.city)) return { ok: false };

  const q = searchQuery.trim().toLowerCase();
  if (q) {
    const hay = `${e.title} ${e.description} ${club.name} ${club.city}`.toLowerCase();
    if (!hay.includes(q)) return { ok: false };
  }

  if (dateFilter === "weekend" && !isThisWeekend(e.eventDate)) return { ok: false };
  if (dateFilter === "week" && !isWithinDays(e.eventDate, 7)) return { ok: false };
  if (dateFilter === "month" && !isWithinDays(e.eventDate, 30)) return { ok: false };

  let distanceKm: number | undefined;
  if (nearMeEnabled && userLocation) {
    distanceKm = haversineKm(userLocation, { lat: club.lat, lng: club.lng });
    if (distanceKm > radiusKm) return { ok: false };
  }
  return { ok: true, distanceKm };
}

export function useFilteredEvents() {
  const selectedCities = useAppStore((s) => s.selectedCities);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const dateFilter = useAppStore((s) => s.dateFilter);
  const sortBy = useAppStore((s) => s.sortBy);
  const nearMeEnabled = useAppStore((s) => s.nearMeEnabled);
  const userLocation = useAppStore((s) => s.userLocation);
  const radiusKm = useAppStore((s) => s.radiusKm);
  const { data: events } = useEvents();
  const { data: clubs } = useClubs();

  if (!events || !clubs) return [];

  const list = events
    .map((e) => ({
      e,
      m: matchesFilters(
        e,
        clubs,
        selectedCities,
        searchQuery,
        dateFilter,
        nearMeEnabled,
        userLocation,
        radiusKm,
      ),
    }))
    .filter((x) => x.m.ok);

  const sortFn = (a: (typeof list)[number], b: (typeof list)[number]) => {
    if (sortBy === "distance" && a.m.distanceKm != null && b.m.distanceKm != null) {
      return a.m.distanceKm - b.m.distanceKm;
    }
    if (sortBy === "name") return a.e.title.localeCompare(b.e.title);
    return a.e.eventDate.localeCompare(b.e.eventDate);
  };
  return list.sort(sortFn).map((x) => x.e);
}

export function useFilteredClubs() {
  const selectedCities = useAppStore((s) => s.selectedCities);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const sortBy = useAppStore((s) => s.sortBy);
  const nearMeEnabled = useAppStore((s) => s.nearMeEnabled);
  const userLocation = useAppStore((s) => s.userLocation);
  const radiusKm = useAppStore((s) => s.radiusKm);
  const { data: clubs } = useClubs();

  if (!clubs) return [];

  const q = searchQuery.trim().toLowerCase();
  const list = clubs
    .map((c) => {
      const distanceKm =
        nearMeEnabled && userLocation
          ? haversineKm(userLocation, { lat: c.lat, lng: c.lng })
          : undefined;
      return { c, distanceKm };
    })
    .filter(({ c, distanceKm }) => {
      if (selectedCities.length > 0 && !selectedCities.includes(c.city)) return false;
      if (q) {
        const hay = `${c.name} ${c.city} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (nearMeEnabled && userLocation && distanceKm! > radiusKm) return false;
      return true;
    });

  const sortFn = (a: (typeof list)[number], b: (typeof list)[number]) => {
    if (sortBy === "distance" && a.distanceKm != null && b.distanceKm != null) {
      return a.distanceKm - b.distanceKm;
    }
    return a.c.name.localeCompare(b.c.name);
  };
  return list.sort(sortFn).map((x) => x.c);
}

export function useDistanceTo(coords: { lat: number; lng: number } | undefined) {
  const userLocation = useAppStore((s) => s.userLocation);
  if (!coords || !userLocation) return null;
  return haversineKm(userLocation, coords);
}

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function shortcodeToId(sc: string): bigint {
  let id = 0n;
  for (let i = 0; i < sc.length; i++) {
    id = id * 64n + BigInt(BASE64_ALPHABET.indexOf(sc[i]));
  }
  return id;
}

// ---- Instagram posts ----

async function fetchClubPosts(): Promise<ClubPost[]> {
  const { data } = await supabase()
    .from("club_posts")
    .select("*")
    .order("post_date", { ascending: false });
  return (data ?? []).map((r) => ({
    shortcode: r.shortcode,
    clubId: r.club_id,
    instagramHandle: r.instagram_handle,
    imageUrl: r.image_url,
    caption: r.caption,
    postDate: r.post_date,
    createdAt: r.created_at,
  }));
}

export function useClubPosts(clubId: string | undefined) {
  return useQuery({
    queryKey: ["club-posts", clubId],
    queryFn: async () => {
      const { data } = await supabase()
        .from("club_posts")
        .select("*")
        .eq("club_id", clubId)
        .order("post_date", { ascending: false })
        .limit(5);
      return (data ?? [])
        .map((r) => ({
          shortcode: r.shortcode,
          clubId: r.club_id,
          instagramHandle: r.instagram_handle,
          imageUrl: r.image_url,
          caption: r.caption,
          postDate: r.post_date,
          createdAt: r.created_at,
        }))
        .sort((a, b) => {
          const ia = shortcodeToId(a.shortcode);
          const ib = shortcodeToId(b.shortcode);
          if (ib !== ia) return ib > ia ? 1 : -1;
          return new Date(b.postDate).getTime() - new Date(a.postDate).getTime();
        });
    },
    enabled: !!clubId,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

async function fetchClubPostsWithClub(): Promise<ClubPostWithClub[]> {
  const { data: posts } = await supabase()
    .from("club_posts")
    .select("*, clubs(name, city, slug, logo_url)")
    .order("post_date", { ascending: false });
  return ((posts ?? []) as Array<Record<string, unknown>>).map((r) => {
    const club = r.clubs as Record<string, unknown> | null;
    return {
      shortcode: r.shortcode as string,
      clubId: r.club_id as string,
      instagramHandle: r.instagram_handle as string,
      imageUrl: r.image_url as string,
      caption: (r.caption as string) ?? null,
      postDate: r.post_date as string,
      createdAt: r.created_at as string,
      clubName: (club?.name as string) ?? "",
      clubCity: (club?.city as string) ?? "",
      clubSlug: (club?.slug as string) ?? "",
      clubLogoUrl: (club?.logo_url as string) ?? "",
    };
  });
}

export function useAllClubPosts() {
  return useQuery({
    queryKey: ["club-posts", "all"],
    queryFn: fetchClubPostsWithClub,
    staleTime: 60_000,
  });
}

// ---- Admin mutations ----

export function useCreateClub() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (club: Omit<Club, "id" | "slug"> & { slug: string }) => {
      const { data, error } = await supabase()
        .from("clubs")
        .insert({
          slug: club.slug,
          name: club.name,
          instagram_handle: club.instagramHandle,
          description: club.description,
          address: club.address,
          city: club.city,
          lat: club.lat,
          lng: club.lng,
          logo_url: club.logoUrl,
          website_url: club.websiteUrl ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clubs"] });
    },
  });
}

export function useUpdateClub() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string } & Partial<Club>) => {
      const dbPatch: Record<string, string | number | boolean | null> = {};
      const { error } = await supabase().from("clubs").update(dbPatch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clubs"] });
    },
  });
}

export function useDeleteClub() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase().from("clubs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clubs"] });
    },
  });
}

export function useCreateArtist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (artist: Omit<Artist, "id">) => {
      const { data, error } = await supabase()
        .from("artists")
        .insert({
          slug: artist.slug,
          name: artist.name,
          instagram_handle: artist.instagramHandle ?? null,
          genre: artist.genre,
          image_url: artist.imageUrl,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["artists"] });
    },
  });
}

export function useUpdateArtist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string } & Partial<Artist>) => {
      const dbPatch: Record<string, string | number | boolean | null> = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.instagramHandle !== undefined) dbPatch.instagram_handle = patch.instagramHandle;
      if (patch.genre !== undefined) dbPatch.genre = patch.genre;
      if (patch.imageUrl !== undefined) dbPatch.image_url = patch.imageUrl;
      const { error } = await supabase().from("artists").update(dbPatch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["artists"] });
    },
  });
}

export function useDeleteArtist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase().from("artists").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["artists"] });
    },
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (event: {
      slug: string;
      clubId: string;
      title: string;
      description: string;
      eventDate: string;
      doorsOpen: string;
      coverCharge: string;
      imageUrl: string;
      isFeatured: boolean;
      artistIds: string[];
      instagramPostUrl?: string;
    }) => {
      const { data: ev, error } = await supabase()
        .from("events")
        .insert({
          slug: event.slug,
          club_id: event.clubId,
          title: event.title,
          description: event.description,
          event_date: event.eventDate,
          doors_open: event.doorsOpen,
          cover_charge: event.coverCharge,
          image_url: event.imageUrl,
          is_featured: event.isFeatured,
          instagram_post_url: event.instagramPostUrl ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      if (event.artistIds.length > 0) {
        const { error: eaErr } = await supabase()
          .from("event_artists")
          .insert(event.artistIds.map((aid) => ({ event_id: ev.id, artist_id: aid })));
        if (eaErr) throw eaErr;
      }
      return ev;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      artistIds,
      ...patch
    }: { id: string; artistIds?: string[] } & Partial<EventItem>) => {
      const dbPatch: Record<string, string | number | boolean | null> = {};
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.eventDate !== undefined) dbPatch.event_date = patch.eventDate;
      if (patch.doorsOpen !== undefined) dbPatch.doors_open = patch.doorsOpen;
      if (patch.coverCharge !== undefined) dbPatch.cover_charge = patch.coverCharge;
      if (patch.imageUrl !== undefined) dbPatch.image_url = patch.imageUrl;
      if (patch.isFeatured !== undefined) dbPatch.is_featured = patch.isFeatured;
      if (patch.clubId !== undefined) dbPatch.club_id = patch.clubId;
      if (Object.keys(dbPatch).length > 0) {
        const { error } = await supabase().from("events").update(dbPatch).eq("id", id);
        if (error) throw error;
      }
      if (artistIds) {
        await supabase().from("event_artists").delete().eq("event_id", id);
        if (artistIds.length > 0) {
          const { error } = await supabase()
            .from("event_artists")
            .insert(artistIds.map((aid) => ({ event_id: id, artist_id: aid })));
          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase().from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useUpdatePostCaption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      shortcode,
      caption,
    }: {
      shortcode: string;
      caption: string;
    }) => {
      const { error } = await supabase()
        .from("club_posts")
        .update({ caption })
        .eq("shortcode", shortcode);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["club-posts"] });
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
}


