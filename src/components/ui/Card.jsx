export default function Card({ children, className = "", as: Tag = "div", ...props }) {
  return (
    <Tag
      className={`bg-card rounded-card shadow-lg shadow-foreground/5 border border-border ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
