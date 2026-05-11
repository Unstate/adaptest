export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { readUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { auditActionLabel } from "@/lib/labels";

export default async function Dashboard() {
  const user = await readUser();
  if (!user) redirect("/login");

  const [
    candidates,
    openVacancies,
    tests,
    sessions,
    completedSessions,
    results,
    logs,
  ] = await Promise.all([
    prisma.candidate.count(),
    prisma.vacancy.count({ where: { status: "OPEN" } }),
    prisma.test.count(),
    prisma.testSession.count(),
    prisma.testSession.count({ where: { status: "COMPLETED" } }),
    prisma.testResult.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { session: { include: { candidate: true, test: true } } },
    }),
    prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: { user: true },
    }),
  ]);

  const averageScore = results.length
    ? Math.round(
        results.reduce((sum, result) => sum + result.totalPercent, 0) /
          results.length,
      )
    : 0;

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Панель управления</h1>
        <div className="grid gap-4 md:grid-cols-6">
          {[
            ["Кандидаты", candidates],
            ["Активные вакансии", openVacancies],
            ["Тесты", tests],
            ["Сессии", sessions],
            ["Завершены", completedSessions],
            ["Средний балл", `${averageScore}%`],
          ].map(([label, value]) => (
            <div
              className="card p-4 transition hover:border-blue-200 hover:shadow-md"
              key={label}
            >
              <div className="label">{label}</div>
              <div className="text-2xl font-semibold">{value}</div>
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card p-4">
            <h2 className="font-semibold">Последние результаты</h2>
            {results.map((result) => (
              <p className="border-b py-2 text-sm" key={result.id}>
                {result.session.candidate.fullName}: {result.totalPercent}% ·{" "}
                {result.calculatedLevel}
              </p>
            ))}
          </section>
          <section className="card p-4">
            <h2 className="font-semibold">Последние события</h2>
            {logs.map((log) => (
              <p className="border-b py-2 text-sm" key={log.id}>
                {log.createdAt.toLocaleString("ru-RU")} ·{" "}
                {auditActionLabel[log.action] ?? log.action} ·{" "}
                {log.user?.email || "система"}
              </p>
            ))}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
