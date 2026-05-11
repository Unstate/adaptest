import { getRoute, patchRoute, deleteRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = getRoute("test", {
  topics: { include: { questions: { include: { options: true } } } },
  sessions: true,
});
export const PATCH = patchRoute("test", "Test", permissions.testsWrite);
export const DELETE = deleteRoute("test", "Test", permissions.testsWrite, {
  isActive: false,
});
