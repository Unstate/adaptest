import { listRoute, createRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = listRoute("company", { vacancies: true });
export const POST = createRoute(
  "company",
  "Company",
  permissions.companiesWrite,
);
