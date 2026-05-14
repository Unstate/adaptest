import { EntityPage } from "@/components/domain/entity-page";
import { AppShell } from "@/components/layout/app-shell";
import { readUser } from "@/lib/auth";
import { hasRole, permissions } from "@/lib/rbac";

export default async function Page() {
  const user = await readUser();
  const canWrite = hasRole(user?.role, permissions.vacanciesWrite);
  return (
    <AppShell>
      <EntityPage
        title="Вакансии"
        endpoint="/api/vacancies"
        detailBase="/vacancies"
        canWrite={canWrite}
        writeRolesLabel="ADMIN, RESOURCE_MANAGER, RESOURCE_ADMIN"
        columns={[
          { key: "title", label: "Название" },
          { key: "specialization", label: "Специализация" },
          { key: "level", label: "Уровень" },
          { key: "status", label: "Статус" },
          { key: "company.name", label: "Компания" },
        ]}
        fields={[
          {
            name: "companyId",
            label: "Компания",
            relation: {
              endpoint: "/api/companies",
              labelPath: "name",
              placeholder: "Выберите компанию",
            },
          },
          { name: "title", label: "Название" },
          { name: "specialization", label: "Специализация" },
          {
            name: "level",
            label: "Уровень",
            options: ["JUNIOR", "MIDDLE", "SENIOR"],
          },
          {
            name: "status",
            label: "Статус",
            options: ["OPEN", "PAUSED", "CLOSED", "ARCHIVED"],
          },
          { name: "requirements", label: "Требования", required: false },
        ]}
        filters={[
          {
            name: "companyId",
            label: "Компания",
            relation: {
              endpoint: "/api/companies",
              labelPath: "name",
              placeholder: "Все компании",
            },
          },
          {
            name: "level",
            label: "Уровень",
            options: ["JUNIOR", "MIDDLE", "SENIOR"],
          },
          {
            name: "status",
            label: "Статус",
            options: ["OPEN", "PAUSED", "CLOSED", "ARCHIVED"],
          },
        ]}
      />
    </AppShell>
  );
}
