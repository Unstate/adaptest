import { Role } from "@prisma/client";
export const roleLabels: Record<Role, string> = {
  ADMIN: "Администратор",
  SUPERUSER: "Технический администратор",
  RESOURCE_HEAD: "Начальник отдела",
  RESOURCE_MANAGER: "Менеджер",
  JUNIOR_MANAGER: "Младший менеджер",
  RESOURCE_ADMIN: "Администратор РО",
  EXPERT: "Эксперт",
  CANDIDATE: "Кандидат",
};
export const permissions = {
  users: ["ADMIN"],
  import: ["ADMIN", "SUPERUSER", "RESOURCE_MANAGER", "RESOURCE_ADMIN"],
  logs: ["ADMIN", "SUPERUSER", "RESOURCE_HEAD"],
  analytics: [
    "ADMIN",
    "SUPERUSER",
    "RESOURCE_HEAD",
    "RESOURCE_MANAGER",
    "RESOURCE_ADMIN",
  ],
  testsWrite: ["ADMIN", "EXPERT"],
  testsRead: [
    "ADMIN",
    "SUPERUSER",
    "RESOURCE_HEAD",
    "EXPERT",
    "RESOURCE_MANAGER",
  ],
  deleteBusiness: ["ADMIN"],
  sessionsWrite: ["ADMIN", "RESOURCE_MANAGER", "RESOURCE_ADMIN"],
  candidatesWrite: [
    "ADMIN",
    "RESOURCE_MANAGER",
    "JUNIOR_MANAGER",
    "RESOURCE_ADMIN",
  ],
  vacanciesWrite: ["ADMIN", "RESOURCE_MANAGER", "RESOURCE_ADMIN"],
  companiesWrite: ["ADMIN", "RESOURCE_ADMIN"],
} as const;
export function hasRole(role: Role | undefined, allowed: readonly string[]) {
  return !!role && allowed.includes(role);
}
