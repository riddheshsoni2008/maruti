"use client";

import { useActionState } from "react";
import { unlock, type UnlockState } from "./actions";

const START: UnlockState = {};

export function UnlockForm() {
  const [state, action, pending] = useActionState(unlock, START);
  return (
    <form action={action} className="card p-4">
      <label className="label" htmlFor="pin">
        PIN
      </label>
      <input
        id="pin"
        name="pin"
        type="password"
        className="input"
        autoComplete="current-password"
        autoFocus
        required
        maxLength={200}
      />
      <button type="submit" className="btn mt-3 w-full" disabled={pending}>
        {pending ? "Checking…" : "Open"}
      </button>
      {state.error && (
        <p role="alert" className="mt-3 text-sm text-neg">
          {state.error}
        </p>
      )}
    </form>
  );
}
