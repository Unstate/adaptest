export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { EntityEditForm } from "@/components/domain/entity-edit-form";
import { readUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { labelValue } from "@/lib/labels";
import { hasRole, permissions } from "@/lib/rbac";

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await readUser();
  const canWrite = hasRole(user?.role, permissions.companiesWrite);
  const company = await prisma.company.findUniqueOrThrow({
    where: { id },
    include: {
      vacancies: {
        include: {
          candidates: true,
          sessions: { include: { result: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">{company.name}</h1>
            <p className="text-sm text-slate-600">
              {company.contactPerson || "Контакт не указан"} ·{" "}
              {company.email || "email не указан"}
            </p>
          </div>
          <span className="badge">
            {company.isArchived ? "В архиве" : "Активна"}
          </span>
        </div>

        <section className="card space-y-2 p-4 text-sm">
          <p>ИНН: {company.inn || "-"}</p>
          <p>Телефон: {company.phone || "-"}</p>
          <p>Комментарий: {company.comment || "-"}</p>
          <p>
            ID компании: <code>{company.id}</code>
          </p>
        </section>

        <EntityEditForm
          title="Редактировать компанию"
          endpoint={`/api/companies/${company.id}`}
          canWrite={canWrite}
          initialValues={{
            name: company.name,
            inn: company.inn,
            contactPerson: company.contactPerson,
            email: company.email,
            phone: company.phone,
            comment: company.comment,
            isArchived: company.isArchived,
          }}
          fields={[
            { name: "name", label: "Название" },
            { name: "inn", label: "ИНН", required: false },
            {
              name: "contactPerson",
              label: "Контактное лицо",
              required: false,
            },
            { name: "email", label: "Email", type: "email", required: false },
            { name: "phone", label: "Телефон", type: "tel", required: false },
            {
              name: "isArchived",
              label: "В архиве",
              type: "checkbox",
              required: false,
            },
            {
              name: "comment",
              label: "Комментарий",
              type: "textarea",
              required: false,
            },
          ]}
        />

        <section className="card overflow-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Вакансия</th>
                <th>Специализация</th>
                <th>Уровень</th>
                <th>Статус</th>
                <th>Кандидаты</th>
                <th>Сессии</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {company.vacancies.map((vacancy) => (
                <tr key={vacancy.id}>
                  <td>{vacancy.title}</td>
                  <td>{vacancy.specialization}</td>
                  <td>{vacancy.level}</td>
                  <td>{labelValue(vacancy.status)}</td>
                  <td>{vacancy.candidates.length}</td>
                  <td>{vacancy.sessions.length}</td>
                  <td>
                    <Link
                      className="btn secondary"
                      href={`/vacancies/${vacancy.id}`}
                    >
                      Открыть
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!company.vacancies.length && (
            <p className="p-4 text-sm text-slate-500">Вакансии не созданы</p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
