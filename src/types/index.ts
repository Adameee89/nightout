export type City = string;

export const CITIES = [
  "Novi Sad",
  "Belgrade",
  "Niš",
  "Subotica",
  "Kragujevac",
  "Novi Pazar",
] as const;

export type Coords = { lat: number; lng: number };

export type Club = {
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
};

export type Artist = {
  id: string;
  slug: string;
  name: string;
  instagramHandle?: string;
  genre: string;
  imageUrl: string;
};

export type EventItem = {
  id: string;
  slug: string;
  clubId: string;
  title: string;
  description: string;
  eventDate: string;
  doorsOpen: string;
  coverCharge: string;
  instagramPostUrl?: string;
  imageUrl: string;
  isFeatured: boolean;
  artistIds: string[];
};

export type ClubPost = {
  shortcode: string;
  clubId: string;
  instagramHandle: string;
  imageUrl: string;
  caption: string | null;
  postDate: string;
  createdAt: string;
};

export type ClubPostWithClub = ClubPost & {
  clubName: string;
  clubCity: string;
  clubSlug: string;
  clubLogoUrl: string;
};

export type DateFilter = "all" | "weekend" | "week" | "month";
export type SortBy = "date" | "distance" | "name";
