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
// sign in / get started when logged out, dashboard link + avatar when logged in.
export default function Nav() {
  return (
    <header className="w-full">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex items-center gap-3">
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
            <UserButton
              appearance={{ elements: { avatarBox: "h-9 w-9" } }}
            />
          </SignedIn>
        </div>
      </nav>
    </header>
  );
}
