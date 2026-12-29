"use client";
// The last line of defence: the whole app failed to render.
import { useEffect } from "react";
import { reportError } from "./launch/errors";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportError("app", error), [error]);
  return (
    <html lang="en">
      <body style={{ background: "#09090b", color: "#f4f4f5", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, textAlign: "center", padding: 24 }}>
        <div>
          <h1 style={{ fontSize: 24 }}>Japa hit a wall.</h1>
          <p style={{ color: "#a1a1aa" }}>Your progress is saved on this device.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: "8px 20px", borderRadius: 999, border: 0, background: "#fcd34d", fontWeight: 700 }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
