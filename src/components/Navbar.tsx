import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, Moon, Sun, X, Shield } from "lucide-react";
import { useState } from "react";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/events", label: "Events" },
  { to: "/clubs", label: "Clubs" },
  { to: "/map", label: "Map" },
] as const;

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.65 0.25 295)" />
            <stop offset="100%" stopColor="oklch(0.65 0.22 0)" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#lg)" />
        <path d="M8 23V9h2.6l6.4 9V9h2.6v14h-2.6l-6.4-9v9H8z" fill="white" />
      </svg>
      <span className="font-display text-lg font-extrabold tracking-tight">NightOut</span>
      <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
        Serbia
      </span>
    </Link>
  );
}

export function Navbar() {
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active =
                n.to === "/"
                  ? pathname === "/"
                  : pathname === n.to || pathname.startsWith(n.to + "/");
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={cn(
                    "relative px-4 py-2 text-sm font-medium transition-colors",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {n.label}
                  {active ? (
                    <span className="absolute -bottom-[1px] left-2 right-2 h-[2px] rounded-full bg-primary" />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggle}
              aria-label="Toggle theme"
              className="grid h-9 w-9 place-items-center rounded-full border border-border bg-surface hover:bg-surface-elevated transition-colors"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/admin"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-surface-elevated transition-colors"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Link>
            <button
              type="button"
              className="md:hidden grid h-9 w-9 place-items-center rounded-full border border-border bg-surface"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer — outside <header> so fixed positioning works correctly */}
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal>
          <div
            className="absolute inset-0 bg-black/80"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-0 h-full w-72 border-l border-border bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-full border border-border text-white bg-neutral-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-8 flex flex-col gap-1">
              {NAV.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-4 py-3 text-base font-medium text-white hover:bg-white/10"
                >
                  {n.label}
                </Link>
              ))}
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-3 text-base font-medium text-white"
              >
                <Shield className="h-4 w-4" /> Admin
              </Link>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
