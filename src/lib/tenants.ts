// Demo tenants for the Nexora Agent Playground.
//
// Nexora is multi-tenant: every business gets its own isolated workspace
// with its own agents, channels and knowledge base, and a user can belong
// to more than one workspace with a different role in each. This file
// seeds three fictional workspaces so the switcher has something real to
// switch between. No real business data is used anywhere.

export type TenantRole = "Owner" | "Admin" | "Member";

export interface Tenant {
  id: string;
  /** URL-style identifier, e.g. "cedar-and-co". */
  slug: string;
  name: string;
  industry: string;
  plan: "Starter" | "Growth" | "Scale";
  /** The signed-in demo user's role in this workspace. */
  role: TenantRole;
  members: number;
  /** Micro-agents switched on for this workspace. */
  agents: string[];
  /** Customer channels connected for this workspace. */
  channels: string[];
  /** Solid colour used for the workspace initial tile. */
  color: string;
}

export const DEMO_TENANTS: Tenant[] = [
  {
    id: "cedar-and-co",
    slug: "cedar-and-co",
    name: "Cedar & Co. Furniture",
    industry: "Furniture retail",
    plan: "Growth",
    role: "Owner",
    members: 6,
    agents: ["Lead", "Content", "Proposal", "Inbox", "Knowledge"],
    channels: ["WhatsApp", "Instagram", "Email"],
    color: "#18517c",
  },
  {
    id: "bloom-dental",
    slug: "bloom-dental",
    name: "Bloom Dental Studio",
    industry: "Dental clinic",
    plan: "Starter",
    role: "Admin",
    members: 4,
    agents: ["Inbox", "Meeting", "Knowledge"],
    channels: ["WhatsApp", "Email"],
    color: "#0e7c86",
  },
  {
    id: "atlas-fitness",
    slug: "atlas-fitness",
    name: "Atlas Fitness Club",
    industry: "Fitness club",
    plan: "Scale",
    role: "Member",
    members: 12,
    agents: ["Lead", "Content", "Campaign", "Inbox", "Meeting", "Knowledge"],
    channels: ["WhatsApp", "Instagram", "Messenger", "Email"],
    color: "#334155",
  },
];

export function tenantInitials(name: string): string {
  const words = name.replace(/&/g, " ").split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "my-business";
}
