export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/db";
import { labelValue } from "@/lib/labels";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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
