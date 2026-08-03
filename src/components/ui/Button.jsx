import Link from "next/link";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40";

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-5 py-2.5 text-base",
};

const variants = {
  primary:
    "bg-coral text-coral-foreground shadow-soft hover:shadow-lift hover:-translate-y-0.5 active:translate-y-0",
  ghost: "text-foreground hover:bg-accent/10",
  danger: "bg-destructive text-foreground shadow-soft hover:shadow-lift hover:bg-destructive hover:-translate-y-0.5 active:translate-y-0",
  success: "bg-land text-foreground shadow-soft hover:shadow-lift hover:-translate-y-0.5 active:translate-y-0",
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
