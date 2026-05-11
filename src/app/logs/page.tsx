export const dynamic = "force-dynamic";

import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/db";
import { auditActionLabel } from "@/lib/labels";

export default async function Logs() {
  const logs = await prisma.auditLog.findMany({
    take: 200,
    orderBy: { createdAt: "desc" },
    include: { user: true, session: { include: { candidate: true } } },
  });

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Журнал событий</h1>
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
        </div>
      </div>
    </AppShell>
  );
}
