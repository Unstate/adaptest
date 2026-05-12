import { listRoute, createRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = listRoute("user", undefined, undefined, [
  "fullName",
  "email",
]);
export const POST = createRoute("user", "User", permissions.users);
