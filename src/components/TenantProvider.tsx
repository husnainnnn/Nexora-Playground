"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { SessionUser } from "@/lib/auth";
import { DEMO_TENANTS, slugify, type Tenant } from "@/lib/tenants";

// Multi-tenant state for the playground: the list of workspaces the demo
// user belongs to, which one is active, and who is signed in. Persisted
// in localStorage so a refresh keeps the workspace you switched to and
// the workspace you created on the sign-up screen. Demo data only.

const TENANTS_KEY = "nexora-playground:custom-tenants";
const ACTIVE_KEY = "nexora-playground:active-tenant";
const SESSION_KEY = "nexora-playground:session";

interface StoreState {
  customTenants: Tenant[];
  activeId: string;
  user: SessionUser | null;
}

const DEFAULT_STATE: StoreState = {
  customTenants: [],
  activeId: DEMO_TENANTS[0].id,
  user: null,
};

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); the demo still works
    // for the current page view.
  }
}

// Tiny external store over localStorage. useSyncExternalStore renders
// DEFAULT_STATE during static prerender/hydration, then swaps in the
// persisted state on the client without a hydration mismatch.
let cache: StoreState | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): StoreState {
  if (cache) return cache;
  const savedTenants = readJson<Tenant[]>(TENANTS_KEY);
  const savedActive = readJson<string>(ACTIVE_KEY);
  const savedUser = readJson<SessionUser>(SESSION_KEY);
  cache = {
    customTenants: Array.isArray(savedTenants) ? savedTenants : [],
    activeId: savedActive ?? DEFAULT_STATE.activeId,
    user: savedUser?.email ? savedUser : null,
  };
  return cache;
}

function getServerSnapshot(): StoreState {
  return DEFAULT_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update(partial: Partial<StoreState>) {
  cache = { ...getSnapshot(), ...partial };
  if (partial.customTenants) writeJson(TENANTS_KEY, partial.customTenants);
  if (partial.activeId) writeJson(ACTIVE_KEY, partial.activeId);
  if ("user" in partial) writeJson(SESSION_KEY, partial.user ?? null);
  listeners.forEach((listener) => listener());
}

interface TenantContextValue {
  tenants: Tenant[];
  tenant: Tenant;
  switchTenant: (id: string) => void;
  createTenant: (name: string, industry: string) => Tenant;
  user: SessionUser | null;
  signIn: (user: SessionUser) => void;
  signOut: () => void;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export default function TenantProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const tenants = useMemo(
    () => [...DEMO_TENANTS, ...state.customTenants],
    [state.customTenants],
  );
  const tenant = tenants.find((item) => item.id === state.activeId) ?? tenants[0];

  const switchTenant = useCallback((id: string) => {
    update({ activeId: id });
  }, []);

  const createTenant = useCallback(
    (name: string, industry: string): Tenant => {
      const base = slugify(name);
      const taken = new Set(tenants.map((item) => item.id));
      let id = base;
      let suffix = 2;
      while (taken.has(id)) {
        id = `${base}-${suffix}`;
        suffix += 1;
      }
      const created: Tenant = {
        id,
        slug: id,
        name: name.trim(),
        industry,
        plan: "Starter",
        role: "Owner",
        members: 1,
        agents: ["Knowledge"],
        channels: ["Email"],
        color: "#1d659a",
      };
      update({
        customTenants: [...state.customTenants, created],
        activeId: created.id,
      });
      return created;
    },
    [state.customTenants, tenants],
  );

  const signIn = useCallback((user: SessionUser) => update({ user }), []);
  const signOut = useCallback(() => update({ user: null }), []);

  const value = useMemo<TenantContextValue>(
    () => ({
      tenants,
      tenant,
      switchTenant,
      createTenant,
      user: state.user,
      signIn,
      signOut,
    }),
    [tenants, tenant, switchTenant, createTenant, state.user, signIn, signOut],
  );

  return (
    <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
  );
}

export function useTenant(): TenantContextValue {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error("useTenant must be used inside TenantProvider");
  }
  return context;
}
