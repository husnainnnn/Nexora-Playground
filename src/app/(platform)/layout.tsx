"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { normalizePathname } from "@/lib/paths";

interface NavItem {
  href: string;
  label: string;
  live?: boolean;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

// Platform shell mirroring the Nexora FYP: SuperAgent dashboard, the
// three departments with their micro-agents, UC-10 approvals, channels,
// analytics and settings. Sections light up day by day in the playground.
const NAV: NavGroup[] = [
  {
    heading: "Platform",
    items: [{ href: "/dashboard/", label: "Dashboard (SuperAgent)" }],
  },
  {
    heading: "Marketing",
    items: [
      { href: "/marketing/leads/", label: "Lead Agent" },
      { href: "/marketing/content/", label: "Content Agent" },
      { href: "/marketing/campaigns/", label: "Campaign Agent" },
    ],
  },
  {
    heading: "Sales",
    items: [
      { href: "/sales/proposals/", label: "Proposal Agent" },
      { href: "/sales/inbox/", label: "Inbox Agent" },
    ],
  },
  {
    heading: "Operations",
    items: [
      { href: "/operations/meetings/", label: "Meeting Agent" },
      { href: "/operations/knowledge/", label: "Knowledge Agent", live: true },
    ],
  },
  {
    heading: "Control",
    items: [
      { href: "/approvals/", label: "Approvals (UC-10)" },
      { href: "/channels/", label: "Channels" },
      { href: "/analytics/", label: "Analytics" },
      { href: "/settings/", label: "Settings" },
    ],
  },
];

function normalize(path: string): string {
  const clean = normalizePathname(path);
  return clean.endsWith("/") ? clean : `${clean}/`;
}

export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = normalize(usePathname() ?? "/");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
      <aside className="shrink-0 lg:w-60">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
            Demo workspace
          </p>
          <p className="px-2 pb-3 text-sm font-semibold text-nexora-900">
            Cedar &amp; Co. Furniture
          </p>
          <nav aria-label="Nexora platform" className="space-y-4">
            {NAV.map((group) => (
              <div key={group.heading}>
                <p className="px-2 pb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">
                  {group.heading}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = pathname === normalize(item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={
                            active
                              ? "flex items-center justify-between rounded-md bg-nexora-700 px-2.5 py-2 text-sm font-medium text-white"
                              : "flex items-center justify-between rounded-md px-2.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-nexora-50 hover:text-nexora-800"
                          }
                        >
                          {item.label}
                          {item.live && (
                            <span
                              className={
                                active
                                  ? "rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-nexora-800"
                                  : "rounded-full bg-nexora-teal px-1.5 py-0.5 text-[10px] font-bold text-white"
                              }
                            >
                              LIVE
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
