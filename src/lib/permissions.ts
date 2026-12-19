import type { Staff, StaffRole } from "@prisma/client";

export type Permission =
  | "admin:access" | "staff:manage" | "settings:manage" | "settings:payments" | "settings:tax"
  | "orders:read" | "orders:manage" | "orders:refund" | "customers:read" | "customers:manage"
  | "enquiries:manage" | "appointments:manage" | "products:read" | "products:write"
  | "inventory:manage" | "content:manage" | "media:manage" | "pos:access" | "shifts:own" | "audit:read";

const matrix: Record<StaffRole, ReadonlySet<Permission>> = {
  OWNER: new Set(["admin:access", "staff:manage", "settings:manage", "settings:payments", "settings:tax", "orders:read", "orders:manage", "orders:refund", "customers:read", "customers:manage", "enquiries:manage", "appointments:manage", "products:read", "products:write", "inventory:manage", "content:manage", "media:manage", "pos:access", "shifts:own", "audit:read"]),
  MANAGER: new Set(["admin:access", "orders:read", "orders:manage", "orders:refund", "customers:read", "customers:manage", "enquiries:manage", "appointments:manage", "products:read", "products:write", "inventory:manage", "content:manage", "media:manage", "pos:access", "shifts:own", "audit:read"]),
  CASHIER: new Set(["pos:access", "customers:read", "shifts:own"]),
  CONTENT: new Set(["admin:access", "products:read", "products:write", "content:manage", "media:manage"]),
  SUPPORT: new Set(["admin:access", "orders:read", "orders:manage", "customers:read", "customers:manage", "enquiries:manage", "appointments:manage"]),
};

export function can(staff: Pick<Staff, "role" | "active"> | null | undefined, permission: Permission): boolean {
  return !!staff?.active && matrix[staff.role]?.has(permission) === true;
}

export function permissionFor(pathname: string, method: string): Permission {
  const path = pathname.replace(/^\/api\/admin\/?/, "");
  const write = !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());
  if (path.startsWith("staff")) return "staff:manage";
  if (path.startsWith("audit")) return "audit:read";
  if (path.startsWith("settings")) return "settings:manage";
  if (path.startsWith("upload")) return "media:manage";
  if (path.startsWith("orders")) {
    if (path.includes("refund")) return "orders:refund";
    return write ? "orders:manage" : "orders:read";
  }
  if (path.startsWith("products")) return write ? "products:write" : "products:read";
  if (path.startsWith("enquiries")) return "enquiries:manage";
  if (path.startsWith("appointments")) return "appointments:manage";
  if (path.startsWith("reviews") || path.startsWith("testimonials")) return "content:manage";
  return "admin:access";
}

export const permissionsByRole = Object.fromEntries(
  Object.entries(matrix).map(([role, permissions]) => [role, [...permissions].sort()]),
) as Record<StaffRole, Permission[]>;
