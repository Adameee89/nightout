import { create } from "zustand";
import type { Coords, DateFilter, SortBy } from "@/types";

type State = {
  selectedCities: string[];
  searchQuery: string;
  dateFilter: DateFilter;
  sortBy: SortBy;
  userLocation: Coords | null;
  radiusKm: number;
  nearMeEnabled: boolean;
  locationStatus: "idle" | "loading" | "granted" | "denied";
  selectedCity: "All" | string;
};

type Actions = {
  setSelectedCities: (cities: string[]) => void;
  toggleCity: (c: string) => void;
  clearCities: () => void;
  setSearchQuery: (q: string) => void;
  setDateFilter: (f: DateFilter) => void;
  setSortBy: (s: SortBy) => void;
  requestUserLocation: () => Promise<void>;
  setRadiusKm: (km: number) => void;
  setNearMeEnabled: (v: boolean) => void;
  clearAllFilters: () => void;
  setSelectedCity: (c: "All" | string) => void;
};

export const useAppStore = create<State & Actions>((set, get) => ({
  selectedCities: [],
  searchQuery: "",
  dateFilter: "all",
  sortBy: "date",
  userLocation: null,
  radiusKm: 25,
  nearMeEnabled: false,
  locationStatus: "idle",
  selectedCity: "All",

  setSelectedCity: (c) => set({ selectedCity: c, selectedCities: c === "All" ? [] : [c] }),

  setSelectedCities: (next) =>
    set({
      selectedCities: next,
      selectedCity: next.length === 1 ? next[0] : "All",
    }),

  toggleCity: (c) =>
    set((s) => {
      const has = s.selectedCities.includes(c);
      const next = has ? s.selectedCities.filter((x) => x !== c) : [...s.selectedCities, c];
      return {
        selectedCities: next,
        selectedCity: next.length === 1 ? next[0] : "All",
      };
    }),

  clearCities: () => set({ selectedCities: [], selectedCity: "All" }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setDateFilter: (dateFilter) => set({ dateFilter }),
  setSortBy: (sortBy) => set({ sortBy }),

  requestUserLocation: async () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      set({ locationStatus: "denied" });
      return;
    }
    set({ locationStatus: "loading" });
    await new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          set({
            userLocation: {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            },
            locationStatus: "granted",
            nearMeEnabled: true,
          });
          resolve();
        },
        () => {
          set({ locationStatus: "denied", nearMeEnabled: false });
          resolve();
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
      );
    });
  },

  setRadiusKm: (radiusKm) => set({ radiusKm }),

  setNearMeEnabled: (nearMeEnabled) => {
    const s = get();
    if (nearMeEnabled && !s.userLocation) {
      void s.requestUserLocation();
      return;
    }
    set({ nearMeEnabled });
  },

  clearAllFilters: () =>
    set({
      selectedCities: [],
      selectedCity: "All",
      searchQuery: "",
      dateFilter: "all",
      sortBy: "date",
      nearMeEnabled: false,
    }),
}));
