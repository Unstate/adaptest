import { listRoute, createRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = listRoute("topic", {
  test: true,
  questions: { include: { options: true } },
});
export const POST = createRoute("topic", "Topic", permissions.testsWrite);
