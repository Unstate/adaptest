export const dynamic = "force-dynamic";

import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/db";
import { labelValue } from "@/lib/labels";

export default async function Analytics() {
  const rows = await prisma.testSession.findMany({
    include: {
      candidate: true,
      vacancy: { include: { company: true } },
      test: true,
      result: true,
      suspiciousEvents: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h1 className="text-2xl font-semibold">Аналитика</h1>
          <div className="flex gap-2">
            <a className="btn" href="/api/analytics/export.xlsx">
              Скачать XLSX
            </a>
            <a className="btn secondary" href="/api/analytics/export.csv">
              Скачать CSV
            </a>
          </div>
        </div>
        <div className="card overflow-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Кандидат</th>
                <th>Компания</th>
                <th>Вакансия</th>
                <th>Тест</th>
                <th>Статус сессии</th>
                <th>Итог</th>
                <th>Подозрительные события</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((session) => (
                <tr key={session.id}>
                  <td>{session.candidate.fullName}</td>
                  <td>{session.vacancy.company.name}</td>
                  <td>{session.vacancy.title}</td>
                  <td>{session.test.title}</td>
                  <td>{labelValue(session.status)}</td>
                  <td>{session.result?.totalPercent ?? "-"}</td>
                  <td>{session.suspiciousEvents.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
