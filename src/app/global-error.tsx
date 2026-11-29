"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 32, color: "#14212B" }}>
        <h1>SafePlate is temporarily unavailable</h1>
        <p>Please try again in a moment.{error.digest ? ` Reference: ${error.digest}` : ""}</p>
        <button onClick={reset} style={{ minHeight: 44, padding: "0 16px" }}>Try again</button>
      </body>
    </html>
  );
}
