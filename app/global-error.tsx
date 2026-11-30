"use client";

/** Last-resort boundary: renders its own html/body because the root layout failed. Inline styles only. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#0b1b3f", color: "#fff", margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800 }}>Something went wrong / कुछ गड़बड़ हो गई</h1>
          <p style={{ opacity: 0.85, maxWidth: 420, margin: "12px auto" }}>
            Please try again. If you have lost money, call 1930 now. / कृपया फिर कोशिश करें। पैसे गए हों तो अभी 1930 पर कॉल करें।
          </p>
          <button type="button" onClick={reset} style={{ marginTop: 12, minHeight: 48, padding: "0 24px", borderRadius: 14, border: 0, background: "#ff9933", color: "#1a1000", fontWeight: 700, fontSize: 16, cursor: "pointer" }}>
            Try again / फिर कोशिश करें
          </button>
        </div>
      </body>
    </html>
  );
}
