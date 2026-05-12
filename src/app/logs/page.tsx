export const dynamic = "force-dynamic";

import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/db";
import { auditActionLabel } from "@/lib/labels";

export default async function Logs({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || 1));
  const pageSize = 20;
  const q = params.q || "";
  const where = {
    OR: q
      ? [
          { user: { email: { contains: q, mode: "insensitive" as const } } },
          { user: { fullName: { contains: q, mode: "insensitive" as const } } },
          {
            session: {
              candidate: {
                fullName: { contains: q, mode: "insensitive" as const },
              },
            },
          },
          { entityType: { contains: q, mode: "insensitive" as const } },
        ]
      : undefined,
  };
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: { user: true, session: { include: { candidate: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function pageHref(nextPage: number) {
    const url = new URLSearchParams();
    if (q) url.set("q", q);
    url.set("page", String(nextPage));
    return `/logs?${url.toString()}`;
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h1 className="text-2xl font-semibold">Журнал событий</h1>
          <form className="flex gap-2">
            <input
              className="input w-full md:w-96"
              name="q"
              defaultValue={q}
              placeholder="Поиск по пользователю, кандидату, сущности"
            />
            <button className="btn secondary" type="submit">
              Найти
            </button>
          </form>
        </div>
        <div className="card overflow-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Пользователь</th>
                <th>Кандидат</th>
                <th>Событие</th>
                <th>Сущность</th>
                <th>Детали</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.createdAt.toLocaleString("ru-RU")}</td>
                  <td>{log.user?.email || "система"}</td>
                  <td>{log.session?.candidate.fullName || "-"}</td>
                  <td>{auditActionLabel[log.action] ?? log.action}</td>
                  <td>{log.entityType}</td>
                  <td>
                    <code>{JSON.stringify(log.metadata)}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!logs.length && (
            <p className="p-4 text-sm text-slate-500">События не найдены</p>
          )}
          <div className="flex items-center justify-between border-t p-3 text-sm text-slate-600">
            <span>
              Страница {page} из {totalPages}. Всего событий: {total}
            </span>
            <div className="flex gap-2">
              <a
                className={`btn secondary ${page <= 1 ? "pointer-events-none opacity-50" : ""}`}
                href={pageHref(Math.max(1, page - 1))}
              >
                Назад
              </a>
              <a
                className={`btn secondary ${page >= totalPages ? "pointer-events-none opacity-50" : ""}`}
                href={pageHref(Math.min(totalPages, page + 1))}
              >
                Вперед
              </a>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
