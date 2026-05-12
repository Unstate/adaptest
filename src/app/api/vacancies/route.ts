import { listRoute, createRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
export const GET = listRoute(
  "vacancy",
  { company: true, candidates: true },
  undefined,
  ["title", "specialization", "requirements"],
);
export const POST = createRoute(
  "vacancy",
  "Vacancy",
  permissions.vacanciesWrite,
);
