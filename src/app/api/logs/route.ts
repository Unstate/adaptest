import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, authError } from "@/lib/auth";
import { permissions } from "@/lib/rbac";
export async function GET(req: NextRequest) {
  try {
    await requireUser(permissions.logs);
    const action =
      (req.nextUrl.searchParams.get("action") as never) || undefined;
    const items = await prisma.auditLog.findMany({
      where: {
        action,
        sessionId: req.nextUrl.searchParams.get("sessionId") || undefined,
      },
      include: { user: true, session: { include: { candidate: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return Response.json(items);
  } catch (e) {
    return authError(e);
  }
}
