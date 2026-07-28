import Nav from "@/components/Nav";

export const metadata = {
  title: "Your Watches - Birdie",
};

export default function DashboardLayout({ children }) {
  return (
    <div className="bg-sky-wash min-h-dvh">
      <Nav />
      <div className="mx-auto max-w-5xl px-6 py-8">{children}</div>
    </div>
  );
}
