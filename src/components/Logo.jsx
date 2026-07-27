import Link from "next/link";

// Paper-airplane logo mark. `floating` adds a gentle idle animation for the
// hero; leave it off for the nav so the header stays calm.
export function PaperPlane({ className = "" }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M28.5 4.2 3.9 14.1c-1.1.44-1.03 2.03.11 2.37l8.03 2.4 2.4 8.03c.34 1.14 1.93 1.21 2.37.11L28.5 4.2Z"
        fill="var(--color-sky-500)"
      />
      <path
        d="M28.5 4.2 12.04 18.87l2.4 8.03c.34 1.14 1.93 1.21 2.37.11L28.5 4.2Z"
        fill="var(--color-coral)"
      />
    </svg>
  );
}

export default function Logo({ floating = false, href = "/" }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 group">
      <PaperPlane
        className={`h-7 w-7 transition-transform group-hover:-translate-y-0.5 ${
          floating ? "animate-float" : ""
        }`}
      />
      <span className="text-xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-fredoka-one)", color: "var(--color-coral)" }}>
        Birdie
      </span>
    </Link>
  );
}
