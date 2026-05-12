export const dynamic = "force-dynamic";

import { AppShell } from "@/components/layout/app-shell";
import { TestEditor } from "@/components/domain/test-editor";
import { prisma } from "@/lib/db";
import { readUser } from "@/lib/auth";
import { hasRole, permissions } from "@/lib/rbac";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await readUser();
  const canEdit = hasRole(user?.role, permissions.testsWrite);
  const test = await prisma.test.findUniqueOrThrow({
    where: { id },
    include: {
      topics: {
        include: { questions: { include: { options: true } } },
        orderBy: { order: "asc" },
      },
    },
  });

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Редактирование теста</h1>
          <p className="text-sm text-slate-500">
            ID теста: <code>{test.id}</code>
          </p>
        </div>
        <TestEditor initialTest={test} canEdit={canEdit} />
      </div>
    </AppShell>
  );
}
