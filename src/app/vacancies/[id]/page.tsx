export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { EntityEditForm } from "@/components/domain/entity-edit-form";
import { readUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { labelValue } from "@/lib/labels";
import { hasRole, permissions } from "@/lib/rbac";

export default async function VacancyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await readUser();
  const canWrite = hasRole(user?.role, permissions.vacanciesWrite);
  const vacancy = await prisma.vacancy.findUniqueOrThrow({
    where: { id },
    include: {
      company: true,
      candidates: { include: { sessions: { include: { result: true } } } },
      sessions: { include: { candidate: true, test: true, result: true } },
    },
  });

  const completed = vacancy.sessions.filter(
    (session) => session.status === "COMPLETED",
  );
  const average =
    completed.length > 0
      ? Math.round(
          completed.reduce(
            (sum, session) => sum + (session.result?.totalPercent ?? 0),
            0,
          ) / completed.length,
        )
      : 0;

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">{vacancy.title}</h1>
            <p className="text-sm text-slate-600">
              {vacancy.company.name} · {vacancy.specialization} ·{" "}
              {vacancy.level}
            </p>
          </div>
          <span className="badge">{labelValue(vacancy.status)}</span>
        </div>

        <section className="card space-y-2 p-4">
          <h2 className="font-semibold">Описание вакансии</h2>
          <p className="text-sm text-slate-700">
            {vacancy.requirements || "Требования не заполнены"}
          </p>
          <p className="text-sm text-slate-500">
            ID вакансии: <code>{vacancy.id}</code>
          </p>
          <p className="text-sm text-slate-500">
            ID компании: <code>{vacancy.companyId}</code>
          </p>
        </section>

        <EntityEditForm
          title="Редактировать вакансию"
          endpoint={`/api/vacancies/${vacancy.id}`}
          canWrite={canWrite}
          initialValues={{
            companyId: vacancy.companyId,
            title: vacancy.title,
            specialization: vacancy.specialization,
            level: vacancy.level,
            status: vacancy.status,
            requirements: vacancy.requirements,
          }}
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
            {
              name: "requirements",
              label: "Требования",
              type: "textarea",
              required: false,
            },
          ]}
        />

        <div className="grid gap-4 md:grid-cols-4">
          {[
            ["Кандидаты", vacancy.candidates.length],
            ["Сессии", vacancy.sessions.length],
            ["Завершены", completed.length],
            ["Средний результат", `${average}%`],
          ].map(([label, value]) => (
            <div className="card p-4" key={label}>
              <div className="label">{label}</div>
              <div className="text-2xl font-semibold">{value}</div>
            </div>
          ))}
        </div>

        <section className="card overflow-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Кандидат</th>
                <th>Email</th>
                <th>Статус</th>
                <th>Сессий</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {vacancy.candidates.map((candidate) => (
                <tr key={candidate.id}>
                  <td>{candidate.fullName}</td>
                  <td>{candidate.email}</td>
                  <td>{labelValue(candidate.status)}</td>
                  <td>{candidate.sessions.length}</td>
                  <td>
                    <Link
                      className="btn secondary"
                      href={`/candidates/${candidate.id}`}
                    >
                      Открыть
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </AppShell>
  );
}
