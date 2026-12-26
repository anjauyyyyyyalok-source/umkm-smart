import { Role } from "@prisma/client";

export type Permission =
  | "dashboard:read"
  | "pos:create"
  | "pos:read"
  | "pos:void"
  | "product:read"
  | "product:write"
  | "inventory:read"
  | "inventory:write"
  | "order:read"
  | "order:write"
  | "customer:read"
  | "customer:write"
  | "finance:read"
  | "finance:write"
  | "report:read"
  | "marketing:read"
  | "marketing:write"
  | "settings:read"
  | "settings:write"
  | "members:manage";

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  OWNER: [
    "dashboard:read",
    "pos:create",
    "pos:read",
    "pos:void",
    "product:read",
    "product:write",
    "inventory:read",
    "inventory:write",
    "order:read",
    "order:write",
    "customer:read",
    "customer:write",
    "finance:read",
    "finance:write",
    "report:read",
    "marketing:read",
    "marketing:write",
    "settings:read",
    "settings:write",
    "members:manage",
  ],
  ADMIN: [
    "dashboard:read",
    "pos:create",
    "pos:read",
    "pos:void",
    "product:read",
    "product:write",
    "inventory:read",
    "inventory:write",
    "order:read",
    "order:write",
    "customer:read",
    "customer:write",
    "finance:read",
    "finance:write",
    "report:read",
    "marketing:read",
    "marketing:write",
    "settings:read",
  ],
  KASIR: [
    "dashboard:read",
    "pos:create",
    "pos:read",
    "product:read",
    "customer:read",
    "customer:write",
    "order:read",
  ],
  STAFF: [
    "dashboard:read",
    "product:read",
    "inventory:read",
    "inventory:write",
    "order:read",
    "order:write",
    "customer:read",
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
