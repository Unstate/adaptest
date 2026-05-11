import { EntityPage } from "@/components/domain/entity-page";
import { AppShell } from "@/components/layout/app-shell";

export default function Page() {
  return (
    <AppShell>
      <EntityPage
        title="Тесты"
        endpoint="/api/tests"
        detailBase="/tests"
        columns={[
          { key: "title", label: "Название" },
          { key: "specialization", label: "Специализация" },
          { key: "targetLevel", label: "Целевой уровень" },
          { key: "isActive", label: "Активен" },
        ]}
        fields={[
          { name: "title", label: "Название" },
          { name: "description", label: "Описание" },
          { name: "specialization", label: "Специализация" },
          {
            name: "targetLevel",
            label: "Уровень",
            options: ["JUNIOR", "MIDDLE", "SENIOR"],
          },
        ]}
      />
    </AppShell>
  );
}
