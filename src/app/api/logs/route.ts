import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, authError } from "@/lib/auth";
import { permissions } from "@/lib/rbac";
export async function GET(req: NextRequest) {
  try {
    await requireUser(permissions.logs);
    const q = req.nextUrl.searchParams.get("q") || "";
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
    const pageSize = Math.min(
      100,
      Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") || 20)),
    );
    const shouldPaginate = req.nextUrl.searchParams.has("page");
    const action =
      (req.nextUrl.searchParams.get("action") as never) || undefined;
    const dateFrom = req.nextUrl.searchParams.get("dateFrom");
    const dateTo = req.nextUrl.searchParams.get("dateTo");
    const where: any = {
      action,
      entityType: req.nextUrl.searchParams.get("entityType") || undefined,
      sessionId: req.nextUrl.searchParams.get("sessionId") || undefined,
      createdAt:
        dateFrom || dateTo
          ? {
              gte: dateFrom ? new Date(dateFrom) : undefined,
              lte: dateTo ? new Date(`${dateTo}T23:59:59.999`) : undefined,
            }
          : undefined,
      OR: q
        ? [
            { user: { email: { contains: q, mode: "insensitive" } } },
            { user: { fullName: { contains: q, mode: "insensitive" } } },
            {
              session: {
                candidate: {
                  fullName: { contains: q, mode: "insensitive" },
                },
              },
            },
            { entityType: { contains: q, mode: "insensitive" } },
          ]
        : undefined,
    };
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: { user: true, session: { include: { candidate: true } } },
        orderBy: { createdAt: "desc" },
        skip: shouldPaginate ? (page - 1) * pageSize : 0,
        take: shouldPaginate ? pageSize : 200,
      }),
      shouldPaginate ? prisma.auditLog.count({ where }) : Promise.resolve(0),
    ]);
    if (shouldPaginate) return Response.json({ items, total, page, pageSize });
    return Response.json(items);
  } catch (e) {
    return authError(e);
  }
}
