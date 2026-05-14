import { EntityPage } from "@/components/domain/entity-page";
import { AppShell } from "@/components/layout/app-shell";
import { readUser } from "@/lib/auth";
import { hasRole, permissions } from "@/lib/rbac";

export default async function Page() {
  const user = await readUser();
  const canWrite = hasRole(user?.role, permissions.testsWrite);

  return (
    <AppShell>
      <EntityPage
        title="Тесты"
        endpoint="/api/tests"
        detailBase="/tests"
        canWrite={canWrite}
        writeRolesLabel="ADMIN, EXPERT"
        columns={[
          { key: "title", label: "Название" },
          { key: "specialization", label: "Специализация" },
          { key: "targetLevel", label: "Целевой уровень" },
          { key: "isActive", label: "Активен" },
        ]}
        fields={[
          { name: "title", label: "Название" },
          { name: "description", label: "Описание", required: false },
          { name: "specialization", label: "Специализация" },
          {
            name: "targetLevel",
            label: "Уровень",
            options: ["JUNIOR", "MIDDLE", "SENIOR"],
          },
        ]}
        filters={[
          {
            name: "specialization",
            label: "Специализация",
            options: [
              "Frontend",
              "Backend",
              "Fullstack",
              "JavaScript / Frontend",
              "Backend / SQL / API",
              "Adaptive Demo",
            ],
          },
          {
            name: "targetLevel",
            label: "Целевой уровень",
            options: ["JUNIOR", "MIDDLE", "SENIOR"],
          },
          {
            name: "isActive",
            label: "Активность",
            options: [
              { value: "true", label: "Активные" },
              { value: "false", label: "Неактивные" },
            ],
          },
        ]}
      />
    </AppShell>
  );
}
