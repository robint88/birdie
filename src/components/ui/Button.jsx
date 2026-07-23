import Link from "next/link";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-all disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-200";

const sizes = {
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

const variants = {
  primary:
    "bg-coral text-white shadow-soft hover:bg-coral-dark hover:shadow-lift hover:-translate-y-0.5",
  sky: "bg-sky-500 text-white shadow-soft hover:bg-sky-600 hover:-translate-y-0.5",
  ghost: "bg-white/70 text-ink border border-sky-100 hover:bg-white hover:border-sky-200",
  danger: "bg-white text-coral-dark border border-coral/30 hover:bg-coral/10",
};

// Renders an <a> (via next/link) when `href` is provided, otherwise a <button>.
export default function Button({
  children,
  href,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  const classes = `${base} ${sizes[size]} ${variants[variant]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
