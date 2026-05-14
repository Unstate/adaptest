import { EntityPage } from "@/components/domain/entity-page";
import { AppShell } from "@/components/layout/app-shell";
import { readUser } from "@/lib/auth";
import { hasRole, permissions } from "@/lib/rbac";

export default async function Page() {
  const user = await readUser();
  const canWrite = hasRole(user?.role, permissions.companiesWrite);
  return (
    <AppShell>
      <EntityPage
        title="Компании-заказчики"
        endpoint="/api/companies"
        detailBase="/companies"
        canWrite={canWrite}
        writeRolesLabel="ADMIN, RESOURCE_ADMIN"
        columns={[
          { key: "name", label: "Название" },
          { key: "inn", label: "ИНН" },
          { key: "contactPerson", label: "Контактное лицо" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Телефон" },
          { key: "isArchived", label: "В архиве" },
        ]}
        fields={[
          { name: "name", label: "Название" },
          { name: "inn", label: "ИНН" },
          { name: "contactPerson", label: "Контактное лицо" },
          { name: "email", label: "Email" },
          { name: "phone", label: "Телефон" },
          { name: "comment", label: "Комментарий", required: false },
        ]}
        filters={[
          {
            name: "isArchived",
            label: "Архив",
            options: [
              { value: "false", label: "Активные" },
              { value: "true", label: "В архиве" },
            ],
          },
        ]}
      />
    </AppShell>
  );
}
