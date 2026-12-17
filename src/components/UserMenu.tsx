"use client";

import Link from "next/link";
import { useTenant } from "@/components/TenantProvider";

// Header session control: a Sign in button when signed out, and the
// signed-in demo user's name with a Sign out button otherwise.

export default function UserMenu() {
  const { user, signOut } = useTenant();

  if (!user) {
    return (
      <Link
        href="/login/"
        className="rounded-lg bg-nexora-700 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
      >
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-40 truncate text-sm font-medium text-slate-700 md:block">
        {user.name}
      </span>
      <button
        type="button"
        onClick={signOut}
        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
      >
        Sign out
      </button>
    </div>
  );
}
