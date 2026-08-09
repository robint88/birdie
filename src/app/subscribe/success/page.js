import Link from 'next/link';
import MetaPixelSubscribe from '@/components/MetaPixelSubscribe';

export default function SuccessPage() {
  return (
    <div className="min-h-dvh bg-background flex flex-col items-center justify-center px-4">
      <MetaPixelSubscribe />
      <div className="text-center max-w-md">
        <div className="text-6xl mb-4">✓</div>
        <h1 className="text-3xl font-bold text-foreground mb-2 font-fredoka">
          Welcome to Birdie
        </h1>
        <p className="text-muted-foreground mb-8">
          Your subscription is active. You can now create unlimited flight watches.
        </p>

        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all px-6 py-3 bg-sky text-sky-foreground shadow hover:shadow-lg hover:-translate-y-1"
        >
          Go to dashboard
        </Link>

        <p className="text-xs text-muted-foreground mt-8">
          You'll receive an email confirmation shortly.
        </p>
      </div>
    </div>
  );
}
