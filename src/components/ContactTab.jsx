'use client';

export default function ContactTab() {
  return (
    <a
      href="mailto:hello@getbirdie.uk"
      className="fixed right-0 top-1/2 -translate-y-1/2 z-40 flex items-center justify-center px-3 py-8 bg-land hover:bg-land/90 text-foreground shadow-soft hover:shadow-lift transition-all font-fredoka"
      aria-label="Contact us"
      title="Contact us"
    >
      <span className="transform -rotate-90 text-xs font-semibold tracking-widest whitespace-nowrap">
        Contact
      </span>
    </a>
  );
}
