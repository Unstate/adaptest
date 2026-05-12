import { EntityPage } from "@/components/domain/entity-page";
import { AppShell } from "@/components/layout/app-shell";

export default function Page() {
  return (
    <AppShell>
      <EntityPage
        title="Компании-заказчики"
        endpoint="/api/companies"
        detailBase="/companies"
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
          { name: "inn", label: "ИНН", required: false },
          { name: "contactPerson", label: "Контактное лицо", required: false },
          { name: "email", label: "Email", required: false },
          { name: "phone", label: "Телефон", required: false },
          { name: "comment", label: "Комментарий", required: false },
        ]}
      />
    </AppShell>
  );
}
