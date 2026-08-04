'use client';

export default function ContactTab() {
  return (
    <a
      href="mailto:hello@getbirdie.uk"
      className="fixed right-0 top-1/2 -translate-y-1/2 z-40 flex items-center justify-center w-12 h-12 bg-coral hover:bg-coral/90 text-coral-foreground shadow-soft hover:shadow-lift transition-all"
      aria-label="Contact us"
      title="Contact us"
    >
      <span className="transform -rotate-90 text-xs font-semibold tracking-widest whitespace-nowrap">
        Contact
      </span>
    </a>
  );
}
