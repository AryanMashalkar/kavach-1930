import type { Metadata, Viewport } from "next";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kavach-1930: AI shield against digital-arrest and UPI scams",
  description:
    "Check a suspicious call, chat or screenshot. Get a risk verdict, the exact sentences that give the scam away, a Hindi or English explanation and a ready-to-file complaint draft for helpline 1930.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b1b3f",
};

const themeScript = `try{var t=localStorage.getItem('kavach-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Header />
        <main>{children}</main>
        <footer className="mx-auto max-w-5xl px-4 py-10 text-sm text-muted">
          <p>
            Kavach-1930 is a prototype built for BUILD 2036. Samples are fictional. If you have lost money, call{" "}
            <a className="font-bold text-accent-text underline" href="tel:1930">1930</a> immediately.
          </p>
        </footer>
      </body>
    </html>
  );
}
