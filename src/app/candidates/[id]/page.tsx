export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { EntityEditForm } from "@/components/domain/entity-edit-form";
import { readUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { labelValue } from "@/lib/labels";
import { hasRole, permissions } from "@/lib/rbac";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await readUser();
  const canWrite = hasRole(user?.role, permissions.candidatesWrite);
  const candidate = await prisma.candidate.findUniqueOrThrow({
    where: { id },
    include: {
      vacancy: { include: { company: true } },
      sessions: { include: { test: true, result: true } },
    },
  });

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">{candidate.fullName}</h1>
        <div className="card space-y-2 p-4 text-sm">
          <p>
            {candidate.email} · {candidate.phone ?? "телефон не указан"}
          </p>
          <p>
            {candidate.specialization} · {candidate.desiredLevel} ·{" "}
            {labelValue(candidate.status)}
          </p>
          <p>
            {candidate.vacancy?.company.name ?? "Компания не указана"} /{" "}
            {candidate.vacancy?.title ?? "Вакансия не указана"}
          </p>
          <p>{candidate.resumeText ?? "Резюме не указано"}</p>
        </div>
        <EntityEditForm
          title="Редактировать кандидата"
          endpoint={`/api/candidates/${candidate.id}`}
          canWrite={canWrite}
          writeRolesLabel="ADMIN, RESOURCE_MANAGER, JUNIOR_MANAGER, RESOURCE_ADMIN"
          initialValues={{
            fullName: candidate.fullName,
            email: candidate.email,
            phone: candidate.phone,
            specialization: candidate.specialization,
            desiredLevel: candidate.desiredLevel,
            status: candidate.status,
            vacancyId: candidate.vacancyId,
            resumeText: candidate.resumeText,
            comment: candidate.comment,
          }}
          fields={[
            { name: "fullName", label: "ФИО" },
            { name: "email", label: "Email", type: "email" },
            { name: "phone", label: "Телефон", type: "tel" },
            { name: "specialization", label: "Специализация" },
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
                "ARCHIVED",
              ],
            },
            {
              name: "vacancyId",
              label: "Вакансия",
              required: false,
              relation: {
                endpoint: "/api/vacancies",
                labelPath: "title",
                placeholder: "Без вакансии",
                currentLabel: candidate.vacancy?.title,
              },
            },
            {
              name: "resumeText",
              label: "Резюме",
              type: "textarea",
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
        <section className="card p-4">
          <h2 className="font-semibold">Связанные тестовые сессии</h2>
          {candidate.sessions.map((session) => (
            <p className="border-b py-2 text-sm" key={session.id}>
              <Link
                className="text-blue-700 hover:text-blue-900"
                href={`/sessions/${session.id}`}
              >
                {session.test.title}
              </Link>{" "}
              · {labelValue(session.status)} ·{" "}
              {session.result?.totalPercent ?? "-"}%
              {session.result && (
                <>
                  <a
                    className="ml-2 text-blue-700 hover:text-blue-900"
                    href={`/api/reports/session/${session.id}/pdf`}
                  >
                    PDF
                  </a>
                  <a
                    className="ml-2 text-blue-700 hover:text-blue-900"
                    href={`/api/reports/session/${session.id}/xlsx`}
                  >
                    XLSX
                  </a>
                </>
              )}
            </p>
          ))}
          {!candidate.sessions.length && (
            <p className="py-2 text-sm text-slate-500">Сессии не назначены</p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
