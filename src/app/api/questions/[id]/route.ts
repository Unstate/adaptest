import { getRoute, patchRoute, deleteRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = getRoute("question", { topic: true, options: true });
export const PATCH = patchRoute("question", "Question", permissions.testsWrite);
export const DELETE = deleteRoute(
  "question",
  "Question",
  permissions.testsWrite,
  null,
);
