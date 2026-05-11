import { listRoute, createRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = listRoute("test", {
  topics: { include: { questions: { include: { options: true } } } },
  sessions: true,
});
export const POST = createRoute("test", "Test", permissions.testsWrite);
