import { EntityPage } from "@/components/domain/entity-page";
import { AppShell } from "@/components/layout/app-shell";

export default function Page() {
  return (
    <AppShell>
      <EntityPage
        title="Компании-заказчики"
        endpoint="/api/companies"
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
          { name: "comment", label: "Комментарий" },
        ]}
      />
    </AppShell>
  );
}
