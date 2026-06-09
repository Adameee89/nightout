import { useEffect, useRef, useState } from "react";
import {
  Search,
  MapPin,
  SlidersHorizontal,
  X,
  ArrowDownAZ,
  CalendarRange,
  LocateFixed,
  Loader2,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type DateFilter, type SortBy } from "@/types";
import { useAppStore } from "@/store/useAppStore";
import { useCities } from "@/hooks/useData";
import { CityCombobox } from "@/components/CityCombobox";

type Props = {
  showDateFilter?: boolean;
  showSort?: boolean;
  className?: string;
};

const DATE_OPTIONS: { value: DateFilter; label: string }[] = [
  { value: "all", label: "Any date" },
  { value: "weekend", label: "This weekend" },
  { value: "week", label: "Next 7 days" },
  { value: "month", label: "Next 30 days" },
];

const SORT_OPTIONS: {
  value: SortBy;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "date", label: "Soonest", icon: CalendarRange },
  { value: "distance", label: "Nearest", icon: MapPin },
  { value: "name", label: "A → Z", icon: ArrowDownAZ },
];

export function FilterBar({ showDateFilter = true, showSort = true, className }: Props) {
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);
  const selectedCities = useAppStore((s) => s.selectedCities);
  const setSelectedCities = useAppStore((s) => s.setSelectedCities);
  const clearCities = useAppStore((s) => s.clearCities);
  const dateFilter = useAppStore((s) => s.dateFilter);
  const setDateFilter = useAppStore((s) => s.setDateFilter);
  const sortBy = useAppStore((s) => s.sortBy);
  const setSortBy = useAppStore((s) => s.setSortBy);
  const nearMeEnabled = useAppStore((s) => s.nearMeEnabled);
  const setNearMeEnabled = useAppStore((s) => s.setNearMeEnabled);
  const radiusKm = useAppStore((s) => s.radiusKm);
  const setRadiusKm = useAppStore((s) => s.setRadiusKm);
  const userLocation = useAppStore((s) => s.userLocation);
  const locationStatus = useAppStore((s) => s.locationStatus);
  const requestUserLocation = useAppStore((s) => s.requestUserLocation);
  const clearAllFilters = useAppStore((s) => s.clearAllFilters);

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const { data: dbCities } = useCities();
  const cities = dbCities ?? [];
  const activeCityCount = selectedCities.length === cities.length ? 0 : selectedCities.length;

  const activeCount =
    activeCityCount +
    (dateFilter !== "all" ? 1 : 0) +
    (nearMeEnabled ? 1 : 0) +
    (sortBy !== "date" ? 1 : 0);

  return (
    <div
      className={cn(
        "relative rounded-3xl border border-border/70 bg-surface/60 shadow-2xl shadow-black/20 backdrop-blur-2xl",
        className,
      )}
    >
      {/* Glow accent */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/3 h-48 w-48 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--primary), transparent 70%)" }}
      />

      <div className="relative p-4 sm:p-5">
        {/* Row 1: search + city + near me + filters */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-2">
          <div className="relative min-w-0 flex-[2]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events, clubs, DJs or cities…"
              className="h-10 w-full rounded-xl border border-border bg-background/60 pl-9 pr-9 text-sm font-medium outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <CityCombobox
            cities={cities}
            selected={selectedCities}
            onChange={(next) => setSelectedCities(next)}
          />
          {selectedCities.length > 0 && selectedCities.length < cities.length && (
            <button
              type="button"
              onClick={() => clearCities()}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 shrink-0"
            >
              Clear
            </button>
          )}

          <div className="flex items-center gap-2">
            <NearMeButton
              active={nearMeEnabled}
              loading={locationStatus === "loading"}
              denied={locationStatus === "denied"}
              hasLocation={!!userLocation}
              radiusKm={radiusKm}
              onClick={() => {
                if (!userLocation) void requestUserLocation();
                else setNearMeEnabled(!nearMeEnabled);
              }}
            />
            <button
              type="button"
              onClick={() => setAdvancedOpen((v) => !v)}
              className={cn(
                "relative inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition",
                advancedOpen
                  ? "border-primary/40 bg-primary/10 text-foreground"
                  : "border-border bg-background/60 text-foreground/80 hover:bg-surface-elevated",
              )}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Filters</span>
              {activeCount > 0 && (
                <span className="ml-1 inline-grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                  {activeCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Advanced panel */}
        {advancedOpen && (
          <div className="mt-4 grid gap-5 rounded-2xl border border-border/70 bg-background/40 p-4 sm:p-5 lg:grid-cols-3">
            {/* Near me / radius */}
            <section className="space-y-3">
              <SectionHeader icon={MapPin} title="Distance" />
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{nearMeEnabled ? "Showing within" : "Disabled"}</span>
                <span className="font-bold text-foreground">{radiusKm} km</span>
              </div>
              <input
                type="range"
                min={1}
                max={300}
                step={1}
                value={radiusKm}
                disabled={!nearMeEnabled}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="range-themed w-full disabled:opacity-40"
              />
              <div className="flex flex-wrap gap-1.5">
                {[5, 15, 30, 50, 100].map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={!nearMeEnabled}
                    onClick={() => setRadiusKm(r)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium transition",
                      radiusKm === r && nearMeEnabled
                        ? "border-primary/60 bg-primary/15 text-foreground"
                        : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                      !nearMeEnabled && "opacity-40",
                    )}
                  >
                    {r} km
                  </button>
                ))}
              </div>
              {locationStatus === "denied" && (
                <p className="text-[11px] text-destructive">
                  Location blocked. Enable it in your browser to use "near me".
                </p>
              )}
            </section>

            {/* When */}
            {showDateFilter && (
              <section className="space-y-3">
                <SectionHeader icon={CalendarRange} title="When" />
                <div className="grid grid-cols-2 gap-1.5">
                  {DATE_OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => setDateFilter(o.value)}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-left text-sm font-medium transition",
                        dateFilter === o.value
                          ? "border-primary/60 bg-primary/15 text-foreground"
                          : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Sort */}
            {showSort && (
              <section className="space-y-3">
                <SectionHeader icon={ArrowDownAZ} title="Sort by" />
                <div className="flex flex-col gap-1.5">
                  {SORT_OPTIONS.map((o) => {
                    const Icon = o.icon;
                    const disabled = o.value === "distance" && !nearMeEnabled;
                    return (
                      <button
                        key={o.value}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSortBy(o.value)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border px-3 py-2 text-sm font-medium transition",
                          sortBy === o.value
                            ? "border-primary/60 bg-primary/15 text-foreground"
                            : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                          disabled && "opacity-40 cursor-not-allowed",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="h-4 w-4" />
                          {o.label}
                        </span>
                        {sortBy === o.value && <Check className="h-4 w-4 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="lg:col-span-3 flex justify-end">
              <button
                type="button"
                onClick={clearAllFilters}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Clear all filters
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
      <Icon className="h-3.5 w-3.5 text-primary" />
      {title}
    </div>
  );
}

function CityChip({
  label,
  active,
  onClick,
  accent,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
        active
          ? accent
            ? "border-transparent bg-gradient-to-r from-primary to-accent-pink text-white shadow-lg shadow-primary/30"
            : "border-primary/60 bg-primary/15 text-foreground"
          : "border-border bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {active && !accent && <Check className="h-3 w-3" />}
      {label}
    </button>
  );
}

function NearMeButton({
  active,
  loading,
  denied,
  hasLocation,
  radiusKm,
  onClick,
}: {
  active: boolean;
  loading: boolean;
  denied: boolean;
  hasLocation: boolean;
  radiusKm: number;
  onClick: () => void;
}) {
  // Subtle pulse when first asking
  const pulseRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (active && pulseRef.current) {
      pulseRef.current.animate(
        [
          { transform: "scale(1)", opacity: 0.6 },
          { transform: "scale(2.4)", opacity: 0 },
        ],
        { duration: 1600, iterations: Infinity, easing: "ease-out" },
      );
    }
  }, [active]);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className={cn(
        "relative inline-flex h-10 items-center gap-2 overflow-hidden rounded-xl border px-3 text-sm font-semibold transition",
        active
          ? "border-transparent bg-gradient-to-r from-primary to-accent-pink text-white shadow-lg shadow-primary/30"
          : denied
            ? "border-destructive/40 bg-destructive/10 text-destructive"
            : "border-border bg-background/60 text-foreground/90 hover:border-primary/40 hover:bg-surface-elevated",
      )}
      title={denied ? "Location permission denied" : "Find clubs near you"}
    >
      <span className="relative grid h-5 w-5 place-items-center">
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <LocateFixed className="h-4 w-4" />
        )}
        {active && (
          <span ref={pulseRef} className="absolute inset-0 rounded-full bg-white/50" aria-hidden />
        )}
      </span>
      <span className="hidden sm:inline">
        {active ? `Within ${radiusKm} km` : hasLocation ? "Near me" : "Near me"}
      </span>
    </button>
  );
}
