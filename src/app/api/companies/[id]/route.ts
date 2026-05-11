import { getRoute, patchRoute, deleteRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = getRoute("company", { vacancies: true });
export const PATCH = patchRoute(
  "company",
  "Company",
  permissions.companiesWrite,
);
export const DELETE = deleteRoute(
  "company",
  "Company",
  permissions.companiesWrite,
  { isArchived: true },
);
