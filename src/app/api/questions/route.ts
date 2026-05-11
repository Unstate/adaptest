import { listRoute, createRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = listRoute("question", { topic: true, options: true });
export const POST = createRoute("question", "Question", permissions.testsWrite);
