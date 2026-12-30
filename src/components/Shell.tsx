import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import UserMenu from "@/components/UserMenu";

const NAV = [
  { href: "/", label: "Playground" },
  { href: "/knowledge-base/", label: "Knowledge Base" },
  { href: "/dashboard/", label: "Platform" },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src={logo}
              alt="NexoraAI logo"
              width={120}
              height={64}
              className="h-10 w-auto"
              priority
            />
            <span className="hidden text-sm font-medium text-slate-500 sm:block">
              Agent Playground
            </span>
          </Link>
          <nav aria-label="Playground" className="flex items-center gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-nexora-50 hover:text-nexora-800"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <UserMenu />
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-slate-500 sm:px-6">
          <p>
            Nexora Agent Playground — a public demo of Nexora, an AI
            micro-agent platform for businesses. Everything here runs on
            demo data in your browser; no real business data is used.
          </p>
          <nav aria-label="Footer" className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/dashboard/" className="font-medium text-slate-600 underline-offset-2 hover:text-nexora-800 hover:underline">
              Platform
            </Link>
            <Link href="/approvals/" className="font-medium text-slate-600 underline-offset-2 hover:text-nexora-800 hover:underline">
              Approvals (UC-10)
            </Link>
            <Link href="/knowledge-base/" className="font-medium text-slate-600 underline-offset-2 hover:text-nexora-800 hover:underline">
              Knowledge Base
            </Link>
            <a
              href="https://github.com/husnainnnn/Nexora-Playground"
              className="font-medium text-slate-600 underline-offset-2 hover:text-nexora-800 hover:underline"
            >
              Source on GitHub
            </a>
          </nav>
          <p className="mt-3">
            Nexora is a final-year project at FAST NUCES, Chiniot-Faisalabad
            Campus, by Husnain Sattar, Rana Umer Hassan and Abdul Moeed,
            supervised by Dr Ch. Usman Ghous.
          </p>
        </div>
      </footer>
    </div>
  );
}
