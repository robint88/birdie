export default function Card({ children, className = "", as: Tag = "div", ...props }) {
  return (
    <Tag
      className={`bg-white rounded-card shadow-soft border border-sky-50 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
