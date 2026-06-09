import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Coords } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const DAY_SHORT = ["Ned", "Pon", "Uto", "Sre", "Čet", "Pet", "Sub"];
const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Maj",
  "Jun",
  "Jul",
  "Avg",
  "Sep",
  "Okt",
  "Nov",
  "Dec",
];

export function parseEventDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function formatEventDateLong(iso: string): string {
  const d = parseEventDate(iso);
  return `${DAY_SHORT[d.getDay()]}, ${d.getDate()} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatEventDateBadge(iso: string): string {
  const d = parseEventDate(iso);
  const days = ["NED", "PON", "UTO", "SRE", "ČET", "PET", "SUB"];
  const months = [
    "JAN",
    "FEB",
    "MAR",
    "APR",
    "MAJ",
    "JUN",
    "JUL",
    "AVG",
    "SEP",
    "OKT",
    "NOV",
    "DEC",
  ];
  return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;
}

export function isThisWeekend(iso: string, now: Date = new Date()): boolean {
  const d = parseEventDate(iso);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = today.getDay();
  const fridayOffset = (5 - day + 7) % 7;
  const friday = new Date(today);
  friday.setDate(today.getDate() + fridayOffset);
  const sunday = new Date(friday);
  sunday.setDate(friday.getDate() + 2);
  return d >= friday && d <= sunday;
}

export function isWithinDays(iso: string, days: number, now: Date = new Date()): boolean {
  const d = parseEventDate(iso);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(today);
  end.setDate(today.getDate() + days);
  return d >= today && d <= end;
}

export function isUpcoming(iso: string, now: Date = new Date()): boolean {
  const d = parseEventDate(iso);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return d >= today;
}

/** Great-circle distance between two lat/lng points, in km. */
export function haversineKm(a: Coords, b: Coords): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function logoFallback(name: string): string {
  const initial = name.charAt(0).toUpperCase();
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=7c3aed&color=fff&size=128`;
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

/* ------------------------------------------------------------------ */
/*  Gemini extracted data helpers (inline in caption field)            */
/* ------------------------------------------------------------------ */
const EXTRACTED_PREFIX = "__gemini_extracted__::";

export type GeminiExtractedData = {
  isEvent: boolean;
  eventName?: string | null;
  date?: string | null;
  time?: string | null;
  djName?: string | null;
  ticketPrice?: string | null;
  dressCode?: string | null;
  isFree?: boolean | null;
  _approved?: boolean;
  _rejected?: boolean;
};

export function stripGeminiSuffix(caption: string | null): string | null {
  if (!caption) return null;
  const idx = caption.indexOf(EXTRACTED_PREFIX);
  if (idx === -1) return caption;
  return caption.slice(0, idx) || null;
}

export function parseGeminiExtracted(caption: string | null): GeminiExtractedData | null {
  if (!caption) return null;
  const idx = caption.indexOf(EXTRACTED_PREFIX);
  if (idx === -1) return null;
  try {
    return JSON.parse(caption.slice(idx + EXTRACTED_PREFIX.length));
  } catch {
    return null;
  }
}

export function encodeGeminiData(
  rawCaption: string | null,
  extracted: GeminiExtractedData,
): string {
  const text = rawCaption ? stripGeminiSuffix(rawCaption) || "" : "";
  return `${text}${EXTRACTED_PREFIX}${JSON.stringify(extracted, null, 0)}`;
}

export function makeGeminiSlug(shortcode: string, eventName: string): string {
  const base = eventName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base}-${shortcode}`;
}
