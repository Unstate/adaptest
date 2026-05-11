import { getRoute, patchRoute, deleteRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = getRoute("user", undefined);
export const PATCH = patchRoute("user", "User", permissions.users);
export const DELETE = deleteRoute("user", "User", permissions.users, {
  isActive: false,
});
