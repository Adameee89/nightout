import { Link } from "@tanstack/react-router";
import { Instagram } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="font-display text-2xl font-extrabold">NightOut Serbia</div>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Every club, every night. We track what's happening in Novi Sad and Belgrade so you never
            miss a good party.
          </p>
        </div>
        <div>
          <div className="text-sm font-semibold mb-3">Explore</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/events" className="hover:text-foreground">
                All events
              </Link>
            </li>
            <li>
              <Link to="/clubs" className="hover:text-foreground">
                Clubs
              </Link>
            </li>
            <li>
              <Link to="/map" className="hover:text-foreground">
                Map
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold mb-3">Follow</div>
          <a
            href="#"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <Instagram className="h-4 w-4" /> @nightout.rs
          </a>
        </div>
      </div>
      <div className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} NightOut Serbia · Built for the dancefloor
      </div>
    </footer>
  );
}
