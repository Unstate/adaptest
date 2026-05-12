import { EntityPage } from "@/components/domain/entity-page";
import { AppShell } from "@/components/layout/app-shell";

export default function Page() {
  return (
    <AppShell>
      <EntityPage
        title="Кандидаты"
        endpoint="/api/candidates"
        detailBase="/candidates"
        columns={[
          { key: "fullName", label: "ФИО" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Телефон" },
          { key: "specialization", label: "Специализация" },
          { key: "desiredLevel", label: "Желаемый уровень" },
          { key: "status", label: "Статус" },
          { key: "vacancy.title", label: "Вакансия" },
        ]}
        fields={[
          { name: "fullName", label: "ФИО" },
          { name: "email", label: "Email" },
          { name: "phone", label: "Телефон", required: false },
          { name: "specialization", label: "Специализация" },
          {
            name: "desiredLevel",
            label: "Уровень",
            options: ["JUNIOR", "MIDDLE", "SENIOR"],
          },
          {
            name: "status",
            label: "Статус",
            options: [
              "NEW",
              "IN_PROGRESS",
              "TEST_ASSIGNED",
              "TEST_COMPLETED",
              "REJECTED",
              "HIRED",
            ],
          },
          {
            name: "vacancyId",
            label: "Вакансия",
            relation: {
              endpoint: "/api/vacancies",
              labelPath: "title",
              placeholder: "Без вакансии",
            },
            required: false,
          },
        ]}
        filters={[
          {
            name: "vacancyId",
            label: "Вакансия",
            relation: {
              endpoint: "/api/vacancies",
              labelPath: "title",
              placeholder: "Все вакансии",
            },
          },
          {
            name: "desiredLevel",
            label: "Желаемый уровень",
            options: ["JUNIOR", "MIDDLE", "SENIOR"],
          },
          {
            name: "status",
            label: "Статус",
            options: [
              "NEW",
              "IN_PROGRESS",
              "TEST_ASSIGNED",
              "TEST_COMPLETED",
              "REJECTED",
              "HIRED",
            ],
          },
        ]}
      />
    </AppShell>
  );
}
