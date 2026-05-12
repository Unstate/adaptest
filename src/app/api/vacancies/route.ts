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
    const where = {
      companyId: req.nextUrl.searchParams.get("companyId") || undefined,
      level: (req.nextUrl.searchParams.get("level") as never) || undefined,
      status: (req.nextUrl.searchParams.get("status") as never) || undefined,
      OR: q
        ? [
            { title: { contains: q, mode: "insensitive" as const } },
            { specialization: { contains: q, mode: "insensitive" as const } },
            { requirements: { contains: q, mode: "insensitive" as const } },
          ]
        : undefined,
    };

    const [items, total] = await Promise.all([
      prisma.vacancy.findMany({
        where,
        include: { company: true, candidates: true },
        orderBy: { createdAt: "desc" },
        ...(shouldPaginate
          ? { skip: (page - 1) * pageSize, take: pageSize }
          : {}),
      }),
      shouldPaginate ? prisma.vacancy.count({ where }) : Promise.resolve(0),
    ]);

    if (shouldPaginate) return Response.json({ items, total, page, pageSize });
    return Response.json(items);
  } catch (error) {
    return authError(error);
  }
}

export const POST = createRoute(
  "vacancy",
  "Vacancy",
  permissions.vacanciesWrite,
);
