import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "Branly AI · Publication Outreach Engine",
  description: "Turn AI-cited third-party listicles into verified contacts, entry routes and tailored outreach.",
};

// Runs before first paint so the saved theme never flashes.
const THEME_SCRIPT = `try{var t=localStorage.getItem("branly-theme"),d=document.documentElement;d.dataset.theme=t==="light"?"light":"dark";if(!t||t==="aurora")d.dataset.bg="aurora"}catch(e){document.documentElement.dataset.theme="dark";document.documentElement.dataset.bg="aurora"}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" data-mode="agency" suppressHydrationWarning className={`${jakarta.variable} ${inter.variable} ${mono.variable} h-full`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
