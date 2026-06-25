import { NextRequest } from "next/server";
import { createRoute } from "@/lib/crud";
import { authError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { permissions } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const q = req.nextUrl.searchParams.get("q") || "";
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
    const pageSize = Math.min(
      100,
      Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") || 20)),
    );
    const shouldPaginate = req.nextUrl.searchParams.has("page");
    const isActiveParam = req.nextUrl.searchParams.get("isActive");
    const where = {
      specialization:
        req.nextUrl.searchParams.get("specialization") || undefined,
      targetLevel:
        (req.nextUrl.searchParams.get("targetLevel") as never) || undefined,
      isActive:
        isActiveParam === "true"
          ? true
          : isActiveParam === "false"
            ? false
            : undefined,
      OR: q
        ? [
            { title: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
            { specialization: { contains: q, mode: "insensitive" as const } },
          ]
        : undefined,
    };

    const [items, total] = await Promise.all([
      prisma.test.findMany({
        where,
        include: {
          topics: {
            include: { questions: { include: { options: true, rubric: true } } },
            orderBy: { order: "asc" },
          },
          sessions: true,
        },
        orderBy: { createdAt: "desc" },
        ...(shouldPaginate
          ? { skip: (page - 1) * pageSize, take: pageSize }
          : {}),
      }),
      shouldPaginate ? prisma.test.count({ where }) : Promise.resolve(0),
    ]);

    if (shouldPaginate) return Response.json({ items, total, page, pageSize });
    return Response.json(items);
  } catch (error) {
    return authError(error);
  }
}

export const POST = createRoute("test", "Test", permissions.testsWrite);
