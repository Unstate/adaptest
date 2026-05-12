import { NextRequest } from "next/server";
import { authError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_: NextRequest) {
  try {
    const user = await requireUser(["ADMIN", "SUPERUSER"]);
    const message =
      "Проверка резервного копирования выполнена. В опытной версии системы резервное копирование имитируется и фиксируется в журнале событий";

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "BACKUP_MOCK",
        entityType: "Maintenance",
        metadata: {
          message,
          checkedAt: new Date().toISOString(),
        },
      },
    });

    return Response.json({ message });
  } catch (error) {
    return authError(error);
  }
}
