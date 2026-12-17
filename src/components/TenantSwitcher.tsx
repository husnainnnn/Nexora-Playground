"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tenantInitials } from "@/lib/tenants";
import { useTenant } from "@/components/TenantProvider";

// Workspace switcher for the platform sidebar. In Nexora each business
// is a separate tenant: switching workspace changes which agents,
// channels and data you are looking at, and your role can differ per
// workspace.

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 text-slate-400"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 text-nexora-teal"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export default function TenantSwitcher() {
  const { tenants, tenant, switchTenant } = useTenant();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
        Workspace
      </p>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left transition-colors hover:border-nexora-300 hover:bg-nexora-50"
      >
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
          style={{ backgroundColor: tenant.color }}
          aria-hidden="true"
        >
          {tenantInitials(tenant.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-nexora-900">
            {tenant.name}
          </span>
          <span className="block text-xs text-slate-500">
            {tenant.plan} plan · {tenant.role}
          </span>
        </span>
        <ChevronIcon />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
          <p className="px-2.5 pt-1.5 pb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">
            Switch workspace
          </p>
          <ul role="listbox" aria-label="Your workspaces">
            {tenants.map((item) => {
              const active = item.id === tenant.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      switchTenant(item.id);
                      setOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-nexora-50"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    >
                      {tenantInitials(item.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-800">
                        {item.name}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {item.industry} · {item.role}
                      </span>
                    </span>
                    {active && <CheckIcon />}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-1 border-t border-slate-100 pt-1">
            <Link
              href="/signup/"
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2.5 py-2 text-sm font-medium text-nexora-700 transition-colors hover:bg-nexora-50 hover:text-nexora-800"
            >
              Create a new workspace
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
