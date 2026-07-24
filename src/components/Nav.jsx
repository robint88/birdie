import {
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import Logo from "@/components/Logo";
import Button from "@/components/ui/Button";

// Top nav used on the landing page and dashboard. Shows auth-aware actions:
// sign in / get started when logged out; dashboard + new-watch links + avatar
// when logged in.
export default function Nav() {
  return (
    <header className="w-full">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-3">
          <SignedOut>
            <SignInButton mode="modal">
              <button className="text-sm font-semibold text-ink-soft hover:text-ink">
                Sign in
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button size="md">Get started</Button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Button href="/dashboard" variant="ghost" size="md">
              Dashboard
            </Button>
            {/* New watch: full label on wider screens, compact "+" on mobile so
                the nav doesn't overflow. */}
            <Button href="/dashboard/new" size="md" aria-label="New watch">
              <span className="hidden sm:inline">+ New watch</span>
              <span className="sm:hidden">+</span>
            </Button>
            <UserButton appearance={{ elements: { avatarBox: "h-9 w-9" } }} />
          </SignedIn>
        </div>
      </nav>
    </header>
  );
}
