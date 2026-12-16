import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-xs px-4 py-8 text-center text-sm text-muted">
        Page not found.{" "}
        <Link href="/" className="text-accent">
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
