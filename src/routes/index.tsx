import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronDown, MapPin, CalendarDays, Music2, Sparkles,
} from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { EventCard } from "@/components/EventCard";
import { ClubCard } from "@/components/ClubCard";
import { InstagramEventCard } from "@/components/InstagramEventCard";
import { useAppStore } from "@/store/useAppStore";
import {
  useCities, useClubs, useFeaturedEvents,
  useThisWeekendEvents, useAllClubPosts,
} from "@/hooks/useData";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NightOut Serbia — Every Party. Every Night." },
      {
        name: "description",
        content:
          "Featured nights and this weekend's parties across Novi Sad, Belgrade and Serbia. Discover every venue with the complete nightlife map.",
      },
      { property: "og:title", content: "NightOut Serbia — Every Party. Every Night." },
      {
        property: "og:description",
        content: "Featured nights and this weekend's parties across Serbia.",
      },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "NightOut Serbia" },
      { name: "twitter:description", content: "Every party. Every night." },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

/* ------------------------------------------------------------------ */
/*  Equalizer background – client-only, mounts after hydration         */
/* ------------------------------------------------------------------ */
function EqualizerBg() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  const bars = Array.from({ length: 40 }, (_, i) => {
    const h = 20 + ((Math.sin(i * 12.9898 + 100) * 43758.5453) % 1) * 70;
    const dur = 0.3 + ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 0.7;
    const delay = ((Math.sin(i * 12.9898 + 50) * 43758.5453) % 1) * 1.5;
    return {
      id: i,
      height: `${h.toFixed(1)}%`,
      dur: `${dur.toFixed(2)}s`,
      delay: `${delay.toFixed(2)}s`,
    };
  });

  return (
    <div className="pointer-events-none absolute inset-0 z-0 flex items-end justify-end overflow-hidden pr-[4%] sm:pr-[6%] pb-[10vh]">
      <div className="flex items-end gap-[3px] sm:gap-[4px] h-4/5 opacity-[0.3] sm:opacity-[0.25]">
        {bars.map((b) => (
          <div
            key={b.id}
            className="eq-bar"
            style={{
              height: b.height,
              "--dur": b.dur,
              "--delay": b.delay,
            } as React.CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Animated stat counter                                              */
/* ------------------------------------------------------------------ */
function AnimatedCounter({
  end,
  suffix = "",
  label,
  icon,
}: {
  end: number;
  suffix?: string;
  label: string;
  icon: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const duration = 1800;
    const startTime = performance.now();
    let raf: number;
    function tick(now: number) {
      const p = Math.min((now - startTime) / duration, 1);
      setCount(Math.floor(p * end));
      if (p < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isInView, end]);

  return (
    <div ref={ref} className="flex flex-col items-center gap-1">
      <span className="text-muted-foreground">{icon}</span>
      <span className="font-display text-2xl font-extrabold tabular-nums sm:text-3xl">
        {count}
        {suffix}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Section reveal wrapper                                             */
/* ------------------------------------------------------------------ */
const sectionVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" as const } },
};

function Section({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
      variants={sectionVariants}
      className={className}
    >
      {children}
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/*  Home page                                                          */
/* ------------------------------------------------------------------ */
function Home() {
  const selectedCity = useAppStore((s) => s.selectedCity);
  const setSelectedCity = useAppStore((s) => s.setSelectedCity);
  const { data: clubs } = useClubs();
  const { data: cities } = useCities();
  const { data: featured } = useFeaturedEvents();
  const { data: weekend } = useThisWeekendEvents();
  const { data: instagramPosts } = useAllClubPosts();
  const eventsRef = useRef<HTMLDivElement | null>(null);

  const [quickCity, setQuickCity] = useState<string | null>(null);

  const handleCityPill = (city: string) => {
    if (quickCity === city) {
      setQuickCity(null);
      setSelectedCity("All");
    } else {
      setQuickCity(city);
      setSelectedCity(city);
    }
    eventsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const topCities = (cities ?? []).slice(0, 5);
  const instaFeed = (instagramPosts ?? []).slice(0, 10);

  return (
    <div>
      {/* ================================================================ */}
      {/*  HERO                                                             */}
      {/* ================================================================ */}
      <section className="relative isolate flex min-h-[92vh] items-center overflow-hidden">
        <EqualizerBg />
        <div
          className="absolute inset-0 z-0 opacity-[0.03]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6">
          {/* Live indicator */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-2 text-xs font-medium text-muted-foreground"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            Nightlife · Novi Sad · Belgrade
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="mt-6 font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl md:text-8xl"
          >
            Every Party.
            <br />
            <span className="neon-glow bg-gradient-to-r from-primary via-accent-pink to-primary bg-clip-text text-transparent">
              Every Night.
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="mt-6 max-w-xl text-base text-muted-foreground sm:text-lg"
          >
            Clubs and parties across all Serbia. One feed for every dancefloor.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="mt-10 flex gap-3"
          >
            <Link
              to="/events"
              className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-all duration-300 hover:shadow-[0_0_30px] hover:shadow-primary/50 hover:opacity-95"
            >
              Browse all events
            </Link>
            <Link
              to="/map"
              className="inline-flex items-center justify-center rounded-full border border-border bg-surface/60 px-6 py-3 text-sm font-semibold backdrop-blur-sm transition-all duration-300 hover:bg-surface-elevated hover:shadow-[0_0_20px] hover:shadow-primary/20"
            >
              Open the map
            </Link>
          </motion.div>
        </div>

        {/* Stats strip */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="absolute bottom-0 left-0 right-0 z-10 border-t border-border/50 bg-background/60 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-4xl items-center justify-around py-4 sm:py-5">
            <AnimatedCounter end={clubs?.length ?? 0} label="Venues" icon={<Music2 className="h-4 w-4" />} />
            <AnimatedCounter end={(cities ?? []).length} label="Cities" icon={<MapPin className="h-4 w-4" />} />
            <AnimatedCounter
              end={(featured ?? []).length + (weekend ?? []).length}
              label="Events"
              icon={<CalendarDays className="h-4 w-4" />}
            />
            <AnimatedCounter end={instagramPosts?.length ?? 0} suffix="+" label="Posts" icon={<Sparkles className="h-4 w-4" />} />
          </div>
        </motion.div>

        {/* Scroll down */}
        <button
          type="button"
          onClick={() => eventsRef.current?.scrollIntoView({ behavior: "smooth" })}
          className="bounce-soft absolute bottom-28 left-1/2 z-20 hidden -translate-x-1/2 sm:grid h-10 w-10 place-items-center rounded-full border border-border bg-surface/70 backdrop-blur"
          aria-label="Scroll down"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </section>

      {/* ================================================================ */}
      {/*  THIS WEEK'S LINEUP                                              */}
      {/* ================================================================ */}
      <Section>
        <div ref={eventsRef} className="mx-auto max-w-7xl px-4 sm:px-6 pt-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
                This Week's <span className="text-primary">Lineup</span>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The next seven days, sorted by date.
              </p>
            </div>
            <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
              {(weekend ?? []).length} event{(weekend ?? []).length === 1 ? "" : "s"}
            </span>
          </div>

          {!weekend || weekend.length === 0 ? (
            <p className="mt-8 text-muted-foreground">Nothing this weekend — yet.</p>
          ) : (
            <>
              {/* Mobile horizontal snap-scroll */}
              <div className="mt-6 flex gap-4 overflow-x-auto pb-2 no-scrollbar md:hidden">
                {weekend.map((e, i) => (
                  <motion.div
                    key={e.id}
                    className="w-[78vw] shrink-0"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08, duration: 0.4 }}
                  >
                    <EventCard event={e} />
                  </motion.div>
                ))}
              </div>
              {/* Desktop grid */}
              <motion.div
                className="mt-6 hidden gap-6 md:grid md:grid-cols-2 lg:grid-cols-3"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-40px" }}
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.06 } },
                }}
              >
                {weekend.map((e) => (
                  <motion.div
                    key={e.id}
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: { opacity: 1, y: 0 },
                    }}
                  >
                    <EventCard event={e} />
                  </motion.div>
                ))}
              </motion.div>
            </>
          )}
        </div>
      </Section>

      {/* ================================================================ */}
      {/*  HEADLINER SPOTLIGHT                                             */}
      {/* ================================================================ */}
      {featured && featured.length > 0 && (
        <Section>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-20">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
                  <span className="text-accent-pink">Headliner</span>
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Big nights we&apos;d hate for you to miss.
                </p>
              </div>
              <Link
                to="/events"
                className="hidden whitespace-nowrap text-xs font-semibold text-primary hover:underline sm:block"
              >
                View all →
              </Link>
            </div>
            <div className="mt-6">
              <EventCard event={featured[0]} variant="spotlight" />
            </div>
            {featured.length > 1 && (
              <motion.div
                className="mt-6 grid gap-6 md:grid-cols-2"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-40px" }}
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.08 } },
                }}
              >
                {featured.slice(1).map((e) => (
                  <motion.div
                    key={e.id}
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: { opacity: 1, y: 0 },
                    }}
                  >
                    <EventCard event={e} />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </Section>
      )}

      {/* ================================================================ */}
      {/*  EXPLORE CLUBS                                                   */}
      {/* ================================================================ */}
      <Section>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
                Explore <span className="text-primary">Venues</span>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {clubs?.length ?? 0} venues across Serbia.
              </p>
            </div>
          </div>

          {/* City pills */}
          {topCities.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                onClick={() => { setQuickCity(null); setSelectedCity("All"); }}
                className={
                  "rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 " +
                  (!quickCity
                    ? "border-primary bg-primary/20 text-primary"
                    : "border-border bg-surface/60 text-muted-foreground hover:border-primary/50 hover:text-foreground")
                }
              >
                All
              </button>
              {topCities.map((city) => (
                <button
                  key={city}
                  onClick={() => handleCityPill(city)}
                  className={
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 " +
                    (quickCity === city
                      ? "border-primary bg-primary/20 text-primary shadow-[0_0_10px] shadow-primary/30"
                      : "border-border bg-surface/60 text-muted-foreground hover:border-primary/50 hover:text-foreground")
                  }
                >
                  {city}
                </button>
              ))}
            </div>
          )}

          {/* Club grid */}
          <motion.div
            className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-40px" }}
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.05 } },
            }}
          >
            {(clubs ?? []).map((c) => (
              <motion.div
                key={c.id}
                variants={{
                  hidden: { opacity: 0, y: 20, scale: 0.96 },
                  visible: { opacity: 1, y: 0, scale: 1 },
                }}
              >
                <ClubCard club={c} />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </Section>

      {/* ================================================================ */}
      {/*  ON THE FLOOR – Instagram feed                                   */}
      {/* ================================================================ */}
      {instaFeed.length > 0 && (
        <Section>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-20 pb-16">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
                  On the <span className="text-accent-pink">Floor</span>
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Latest from the dancefloor.
                </p>
              </div>
              <Link
                to="/admin/posts"
                className="hidden whitespace-nowrap text-xs font-semibold text-primary hover:underline sm:block"
              >
                View all →
              </Link>
            </div>
            <div className="mt-6 flex gap-4 overflow-x-auto pb-2 no-scrollbar">
              {instaFeed.map((post, i) => (
                <motion.div
                  key={post.shortcode}
                  className="w-[260px] shrink-0"
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.04, duration: 0.3 }}
                >
                  <InstagramEventCard post={post} />
                </motion.div>
              ))}
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}
