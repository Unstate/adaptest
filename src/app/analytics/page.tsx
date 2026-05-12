export const dynamic = "force-dynamic";

import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/db";
import { labelValue } from "@/lib/labels";

export default async function Analytics() {
  const sessions = await prisma.testSession.findMany({
    include: {
      candidate: true,
      vacancy: { include: { company: true } },
      test: true,
      result: true,
      suspiciousEvents: true,
      topicResults: { include: { topic: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const completed = sessions.filter((session) => session.status === "COMPLETED");
  const results = completed.flatMap((session) => session.result ?? []);
  const average = results.length
    ? Math.round(
        results.reduce((sum, result) => sum + result.totalPercent, 0) /
          results.length,
      )
    : 0;
  const recommended = results.filter((result) =>
    result.recommendation.startsWith("Рекомендован"),
  ).length;
  const suspiciousTotal = sessions.reduce(
    (sum, session) => sum + session.suspiciousEvents.length,
    0,
  );

  const topicMap = new Map<
    string,
    { id: string; title: string; total: number; count: number }
  >();
  for (const session of sessions) {
    for (const topicResult of session.topicResults) {
      const current = topicMap.get(topicResult.topicId) ?? {
        id: topicResult.topicId,
        title: topicResult.topic.title,
        total: 0,
        count: 0,
      };
      current.total += topicResult.percent;
      current.count += 1;
      topicMap.set(topicResult.topicId, current);
    }
  }
  const topics = [...topicMap.values()]
    .map((topic) => ({
      id: topic.id,
      title: topic.title,
      average: Math.round(topic.total / topic.count),
      count: topic.count,
    }))
    .sort((a, b) => a.average - b.average);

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

        <div className="grid gap-4 md:grid-cols-5">
          {[
            ["Всего сессий", sessions.length],
            ["Завершены", completed.length],
            ["Средний результат", `${average}%`],
            ["Рекомендованы", recommended],
            ["Подозрительные события", suspiciousTotal],
          ].map(([label, value]) => (
            <div className="card p-4" key={label}>
              <div className="label">{label}</div>
              <div className="text-2xl font-semibold">{value}</div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card p-4">
            <h2 className="font-semibold">Средние результаты по темам</h2>
            <div className="mt-3 space-y-3">
              {topics.map((topic) => (
                <div key={topic.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{topic.title}</span>
                    <span>
                      {topic.average}% · {topic.count} сесс.
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded bg-slate-100">
                    <div
                      className="h-full bg-blue-600"
                      style={{ width: `${topic.average}%` }}
                    />
                  </div>
                </div>
              ))}
              {!topics.length && (
                <p className="text-sm text-slate-500">
                  Данных по темам пока нет.
                </p>
              )}
            </div>
          </section>

          <section className="card p-4">
            <h2 className="font-semibold">Последние результаты</h2>
            <div className="mt-3 space-y-2">
              {completed.slice(0, 8).map((session) => (
                <div className="rounded border p-3 text-sm" key={session.id}>
                  <p className="font-medium">{session.candidate.fullName}</p>
                  <p className="text-slate-500">
                    {session.vacancy.title} · {session.test.title}
                  </p>
                  <p>
                    {session.result?.totalPercent ?? "-"}% ·{" "}
                    {session.result?.calculatedLevel ?? "-"} ·{" "}
                    {session.suspiciousEvents.length} подозр. событий
                  </p>
                </div>
              ))}
            </div>
          </section>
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
                <th>События</th>
                <th>Рекомендация</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td>{session.candidate.fullName}</td>
                  <td>{session.vacancy.company.name}</td>
                  <td>{session.vacancy.title}</td>
                  <td>{session.test.title}</td>
                  <td>{labelValue(session.status)}</td>
                  <td>{session.result?.totalPercent ?? "-"}</td>
                  <td>{session.suspiciousEvents.length}</td>
                  <td>{session.result?.recommendation ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
