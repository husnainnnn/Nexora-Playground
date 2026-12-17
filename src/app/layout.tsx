import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Shell from "@/components/Shell";
import TenantProvider from "@/components/TenantProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://husnainnnn.github.io/Nexora-Playground/"),
  title: {
    default: "Nexora Agent Playground",
    template: "%s · Nexora Agent Playground",
  },
  description:
    "Try Nexora's AI micro-agents for businesses in a public demo: ask the Knowledge Base agent questions and see answers with sources. Demo data only.",
  keywords: ["Nexora", "AI agents", "micro-agents", "business automation", "knowledge base"],
  openGraph: {
    title: "Nexora Agent Playground",
    description:
      "A public demo of Nexora, an AI micro-agent platform for businesses. Try the Knowledge Base agent with cited answers.",
    url: "https://husnainnnn.github.io/Nexora-Playground/",
    siteName: "Nexora Agent Playground",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Nexora Agent Playground",
    description:
      "Try Nexora's AI micro-agents for businesses in a public demo, starting with the Knowledge Base agent.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white font-sans text-slate-800">
        <TenantProvider>
          <Shell>{children}</Shell>
        </TenantProvider>
      </body>
    </html>
  );
}
