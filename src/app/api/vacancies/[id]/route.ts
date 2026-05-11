import { getRoute, patchRoute, deleteRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = getRoute("vacancy", { company: true, candidates: true });
export const PATCH = patchRoute(
  "vacancy",
  "Vacancy",
  permissions.vacanciesWrite,
);
export const DELETE = deleteRoute(
  "vacancy",
  "Vacancy",
  permissions.vacanciesWrite,
  null,
);
