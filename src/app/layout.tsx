import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Branly AI · Publication Outreach Engine",
  description: "Turn AI-cited third-party listicles into verified contacts, entry routes and tailored outreach.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
