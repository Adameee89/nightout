import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  cities: string[];
  selected: string[];
  onChange: (cities: string[]) => void;
  className?: string;
};

export function CityCombobox({ cities, selected, onChange, className }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = cities.filter((c) => c.toLowerCase().includes(query.toLowerCase()));

  const allSelected = selected.length === cities.length;
  const noneSelected = selected.length === 0;

  function toggleAll() {
    if (noneSelected || allSelected) {
      onChange([]);
    } else {
      onChange([...cities]);
    }
  }

  function toggle(city: string) {
    if (selected.includes(city)) {
      onChange(selected.filter((s) => s !== city));
    } else {
      onChange([...selected, city]);
    }
  }

  const triggerLabel = noneSelected
    ? "All cities"
    : selected.length === 1
      ? selected[0]
      : `${selected.length} cities`;

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "inline-flex h-10 min-w-[140px] items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 text-sm font-semibold transition-colors hover:bg-surface",
          !noneSelected && "border-primary/40 text-foreground",
        )}
      >
        <span className={cn("truncate", noneSelected && "text-muted-foreground")}>
          {triggerLabel}
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-1.5 w-[220px] overflow-hidden rounded-xl border border-border bg-popover shadow-xl">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search cities..."
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              autoFocus
            />
            {query && (
              <button onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-[260px] overflow-y-auto py-1">
            <button
              type="button"
              onClick={toggleAll}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
            >
              <div className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                allSelected ? "border-primary bg-primary text-primary-foreground" : "border-border",
              )}>
                {allSelected && <Check className="h-3 w-3" />}
              </div>
              <span>All cities</span>
            </button>

            <div className="mx-2 my-1 h-px bg-border" />

            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">No cities found</p>
            ) : (
              filtered.map((city) => {
                const isSelected = selected.includes(city);
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => toggle(city)}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                  >
                    <div className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                      isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border",
                    )}>
                      {isSelected && <Check className="h-3 w-3" />}
                    </div>
                    <span>{city}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
