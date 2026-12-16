import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card px-4 py-10 text-center text-sm text-muted">
      Not found.{" "}
      <Link href="/" className="text-accent">
        Go to dashboard
      </Link>
    </div>
  );
}
