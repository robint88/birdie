import Link from "next/link";
import { SignUpButton, SignedIn, SignedOut } from "@clerk/nextjs";
import Button from "@/components/ui/Button";
import Nav from "@/components/Nav";
import { BirdieGlobe } from "@/components/birdie-globe";
import { isSeptemberOfferLive } from "@/lib/promo";

function PaperPlane({ className, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M21.5 3.5 2.8 10.2c-.9.3-.9 1.6.1 1.9l6.6 1.9 1.9 6.6c.3 1 1.6 1 1.9.1L21.5 3.5Z" />
      <path d="m21.5 3.5-11 11" />
    </svg>
  );
}

function PaperPlaneColored({ className, ...props }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...props}>
      <path
        d="M21.5 3.5 2.8 10.2c-.9.3-.9 1.6.1 1.9l6.6 1.9 1.9 6.6c.3 1 1.6 1 1.9.1L21.5 3.5Z"
        className="fill-coral"
      />
      <path
        d="M21.5 3.5 11.5 14.1l1.9 6.6c.3 1 1.6 1 1.9.1L21.5 3.5Z"
        className="fill-sky"
      />
    </svg>
  );
}

function Cloud({ className, ...props }) {
  return (
    <svg viewBox="0 0 120 60" fill="currentColor" className={className} aria-hidden="true" {...props}>
      <path d="M30 50a18 18 0 0 1-2-35.8A24 24 0 0 1 73 12a16 16 0 0 1 22 15 13 13 0 0 1-3 26H30Z" />
    </svg>
  );
}

function Sparkle({ className, ...props }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...props}>
      <path d="M12 0c.6 6.5 5.5 11.4 12 12-6.5.6-11.4 5.5-12 12-.6-6.5-5.5-11.4-12-12C6.5 11.4 11.4 6.5 12 0Z" />
    </svg>
  );
}

export function BirdieHero() {
  return (
    <section className="relative overflow-hidden bg-background">
      {/* soft sky wash at the top */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[70%] bg-gradient-to-b from-sky/12 to-transparent"
      />

      {/* drifting clouds */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[60%] overflow-hidden">
        <Cloud className="animate-birdie-drift absolute left-[6%] top-16 w-24 text-sky/15" />
        <Cloud className="animate-birdie-float-slow absolute right-[10%] top-10 w-32 text-sky/12" />
        <Cloud className="animate-birdie-drift absolute left-[38%] top-28 w-20 text-coral/10" style={{ animationDelay: "-3s" }} />
      </div>

      {/* twinkling sparkles */}
      <Sparkle className="animate-birdie-twinkle pointer-events-none absolute left-[18%] top-24 w-4 text-coral/60" />
      <Sparkle className="animate-birdie-twinkle pointer-events-none absolute right-[24%] top-40 w-3 text-sky/70" style={{ animationDelay: "-1.2s" }} />
      <Sparkle className="animate-birdie-twinkle pointer-events-none absolute left-[46%] top-14 w-2.5 text-coral/50" style={{ animationDelay: "-2s" }} />

      {/* dotted flight path with a plane gliding along it */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 left-0 h-40 w-full text-sky/40"
        viewBox="0 0 1200 160"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M-20 120 C 200 20, 420 20, 620 90 S 1020 150, 1240 40"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray="2 14"
          className="animate-birdie-dash"
        />
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10 text-coral"
        style={{
          offsetPath:
            "path('M-20 120 C 200 20, 420 20, 620 90 S 1020 150, 1240 40')",
          animation: "birdie-glide 14s ease-in-out infinite",
        }}
      >
        <PaperPlane className="h-4 w-4 sm:h-6 sm:w-6 -rotate-12" />
      </div>

      {/* Real Nav overlaid on hero top band */}
      <div className="relative z-20">
        <Nav />
      </div>

      <div className="relative mx-auto flex max-w-6xl flex-col px-5 pb-24 pt-6 sm:px-8 lg:pb-32">
        {/* hero grid - deliberately asymmetric */}
        <div className="mt-8 grid items-center gap-10 lg:mt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
          {/* copy column */}
          <div className="max-w-xl">
            {isSeptemberOfferLive() && (
              <Link href="/subscribe" className="mb-6 inline-block">
                <span className="inline-flex items-center gap-2 rounded-full bg-coral/20 px-4 py-2 text-sm font-bold text-coral hover:bg-coral/30 transition-colors shadow-sm cursor-pointer">
                  🐦 £1 for your first month, throughout September - use code SOCIAL1
                </span>
              </Link>
            )}
            <h1 className="font-display text-5xl leading-tight tracking-tight text-foreground sm:text-6xl lg:text-7xl" style={{ fontWeight: 700 }}>
              Name your price, and{" "}
              <span className="relative inline-block text-sky">
                a little birdie
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 20"
                  className="absolute -bottom-1 left-0 w-full text-coral/70 h-4"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M10 14 Q100 2 200 14 T390 14"
                    stroke="currentColor"
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                </svg>
              </span>{" "}
              will tell you when it drops
            </h1>

            <p className="mt-8 text-lg leading-relaxed text-muted-foreground text-pretty">
              Birdie's a flight price alert that actually gets it. Give us your route, your dates, and your budget - we'll check multiple times a day and email the moment a flight hits your price. No spreadsheets, no refreshing Skyscanner at 2am. Just us, quietly watching the sky.
            </p>

            <div id="start" className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <SignedOut>
                <SignUpButton fallbackRedirectUrl="/subscribe" mode="modal">
                  <button type="button" className="group inline-flex items-center gap-2 rounded-xl bg-coral px-5 py-2.5 font-bold text-coral-foreground transition-transform hover:-translate-y-0.5 active:translate-y-0">
                    Start tracking
                    <PaperPlane className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </button>
                </SignUpButton>
              </SignedOut>
              <SignedIn>
                <Button href="/dashboard/new">
                  Create a watch
                </Button>
              </SignedIn>
            </div>
          </div>

          {/* illustration column: spinning globe with orbiting birds + planes */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative aspect-square">
              {/* bold color-block halo behind the globe */}
              <div
                aria-hidden="true"
                className="animate-birdie-float-slow absolute inset-2 rounded-[42%_58%_58%_42%/48%_42%_58%_52%] bg-coral/20"
              />

              <BirdieGlobe className="animate-birdie-float-slow absolute inset-6" />

              {/* little sparkles */}
              <Sparkle className="animate-birdie-twinkle absolute right-4 top-2 z-30 w-5 text-coral/80" />
              <Sparkle className="animate-birdie-twinkle absolute bottom-6 left-2 z-30 w-4 text-sky/80" style={{ animationDelay: "-1.5s" }} />
            </div>
          </div>
        </div>

      </div>

      {/* hand-drawn wavy divider at the bottom */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0">
        <svg viewBox="0 0 1200 60" className="h-10 w-full text-card" fill="none" preserveAspectRatio="none">
          <path
            d="M0 30 C 150 60, 300 0, 450 24 S 750 60, 900 30 1200 12 1200 12 V60 H0 Z"
            fill="currentColor"
          />
        </svg>
      </div>
    </section>
  );
}
