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
    "A public replica of Nexora, an AI micro-agent platform for businesses: SuperAgent routing, Marketing, Sales and Operations agents, and a human approval gate (UC-10) before anything goes out. Demo data only.",
  keywords: ["Nexora", "AI agents", "micro-agents", "multi-tenant", "human in the loop", "business automation"],
  openGraph: {
    title: "Nexora Agent Playground",
    description:
      "Seven micro-agents across Marketing, Sales and Operations, routed by a SuperAgent and gated by human approval. Try the full platform replica on demo data.",
    url: "https://husnainnnn.github.io/Nexora-Playground/",
    siteName: "Nexora Agent Playground",
    type: "website",
    images: [
      {
        url: "logo.png",
        width: 737,
        height: 452,
        alt: "NexoraAI — AI-driven business scaling",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nexora Agent Playground",
    description:
      "Try the full Nexora platform replica: seven micro-agents, SuperAgent routing and human approval before anything goes out.",
    images: ["logo.png"],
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
