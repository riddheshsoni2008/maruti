"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-xs px-4 py-8 text-center text-sm text-muted">
        <p>Something went wrong. Please check the internet / database.</p>
        <button type="button" className="btn mt-4" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}
