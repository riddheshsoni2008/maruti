"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card px-4 py-10 text-center text-sm text-muted">
      <p>Something went wrong. Please check the internet / database.</p>
      <button type="button" className="btn mt-4" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
