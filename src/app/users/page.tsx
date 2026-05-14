import { EntityPage } from "@/components/domain/entity-page";
import { AppShell } from "@/components/layout/app-shell";
import { readUser } from "@/lib/auth";

export default async function Page() {
  const user = await readUser();
  const canWrite = user?.role === "ADMIN";
  return (
    <AppShell>
      <EntityPage
        title="Пользователи"
        endpoint="/api/users"
        detailBase="/users"
        canWrite={canWrite}
        writeRolesLabel="ADMIN"
        columns={[
          { key: "fullName", label: "ФИО" },
          { key: "email", label: "Email" },
          { key: "role", label: "Роль" },
          { key: "isActive", label: "Активен" },
        ]}
        fields={[
          { name: "fullName", label: "ФИО" },
          { name: "email", label: "Email" },
          { name: "password", label: "Пароль", type: "password" },
          {
            name: "role",
            label: "Роль",
            options: [
              "ADMIN",
              "SUPERUSER",
              "RESOURCE_HEAD",
              "RESOURCE_MANAGER",
              "JUNIOR_MANAGER",
              "RESOURCE_ADMIN",
              "EXPERT",
            ],
          },
        ]}
      />
    </AppShell>
  );
}
