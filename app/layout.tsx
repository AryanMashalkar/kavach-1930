import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PwaRegister } from "@/components/PwaRegister";
import { LangProvider } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kavach-1930: AI shield against digital-arrest and UPI scams",
  description:
    "Check a suspicious call, chat or screenshot. Get a risk verdict, the exact sentences that give the scam away, a Hindi or English explanation and a ready-to-file complaint draft for helpline 1930.",
  applicationName: "Kavach-1930",
  appleWebApp: { capable: true, title: "Kavach", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b1b3f",
};

const themeScript = `try{var t=localStorage.getItem('kavach-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}try{if(localStorage.getItem('kavach-lang')==='hi')document.documentElement.lang='hi'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <LangProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <PwaRegister />
        </LangProvider>
      </body>
    </html>
  );
}
