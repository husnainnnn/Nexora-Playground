"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { normalizePathname } from "@/lib/paths";
import TenantSwitcher from "@/components/TenantSwitcher";
import { useTenant } from "@/components/TenantProvider";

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
    items: [{ href: "/dashboard/", label: "Dashboard (SuperAgent)", live: true }],
  },
  {
    heading: "Marketing",
    items: [
      { href: "/marketing/leads/", label: "Lead Agent", live: true },
      { href: "/marketing/content/", label: "Content Agent", live: true },
      { href: "/marketing/campaigns/", label: "Campaign Agent", live: true },
    ],
  },
  {
    heading: "Sales",
    items: [
      { href: "/sales/proposals/", label: "Proposal Agent", live: true },
      { href: "/sales/inbox/", label: "Inbox Agent", live: true },
    ],
  },
  {
    heading: "Operations",
    items: [
      { href: "/operations/meetings/", label: "Meeting Agent", live: true },
      { href: "/operations/knowledge/", label: "Knowledge Agent", live: true },
    ],
  },
  {
    heading: "Control",
    items: [
      { href: "/approvals/", label: "Approvals (UC-10)", live: true },
      { href: "/channels/", label: "Channels", live: true },
      { href: "/analytics/", label: "Analytics", live: true },
      { href: "/settings/", label: "Settings", live: true },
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
  const { tenant, user } = useTenant();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
      <aside className="shrink-0 lg:w-60">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="pb-4">
            <TenantSwitcher />
          </div>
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
      <div className="min-w-0 flex-1">
        <div className="mb-6 rounded-xl border border-slate-200 bg-white px-5 py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-base font-semibold text-nexora-900">
              {tenant.name}
            </p>
            <p className="text-xs font-medium text-slate-500">
              {tenant.industry} · {tenant.plan} plan · {tenant.members}{" "}
              {tenant.members === 1 ? "member" : "members"} · your role:{" "}
              {tenant.role}
            </p>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {user
              ? `Signed in as ${user.name}. `
              : "You are browsing as a guest. "}
            Agents on: {tenant.agents.join(", ")}. Channels connected:{" "}
            {tenant.channels.join(", ")}. Switch workspace in the sidebar
            to see another business&apos;s setup — each tenant is isolated.
          </p>
          {!user && (
            <p className="mt-2 text-sm">
              <Link
                href="/login/"
                className="font-semibold text-nexora-700 hover:text-nexora-800"
              >
                Sign in with the demo account
              </Link>{" "}
              <span className="text-slate-500">or</span>{" "}
              <Link
                href="/signup/"
                className="font-semibold text-nexora-700 hover:text-nexora-800"
              >
                create your own workspace
              </Link>
              <span className="text-slate-500">.</span>
            </p>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
