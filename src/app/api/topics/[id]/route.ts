import { getRoute, patchRoute, deleteRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = getRoute("topic", {
  test: true,
  questions: { include: { options: true } },
});
export const PATCH = patchRoute("topic", "Topic", permissions.testsWrite);
export const DELETE = deleteRoute(
  "topic",
  "Topic",
  permissions.testsWrite,
  null,
);
