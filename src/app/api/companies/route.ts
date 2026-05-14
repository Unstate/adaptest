import { NextRequest } from "next/server";
import { createRoute } from "@/lib/crud";
import { authError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { permissions } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const q = req.nextUrl.searchParams.get("q") || "";
    const isArchived = req.nextUrl.searchParams.get("isArchived");
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
    const pageSize = Math.min(
      100,
      Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") || 20)),
    );
    const shouldPaginate = req.nextUrl.searchParams.has("page");
    const where = {
      isArchived:
        isArchived === "true" ? true : isArchived === "false" ? false : undefined,
      OR: q
        ? [
            { name: { contains: q, mode: "insensitive" as const } },
            { inn: { contains: q, mode: "insensitive" as const } },
            { contactPerson: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { phone: { contains: q, mode: "insensitive" as const } },
          ]
        : undefined,
    };
    const [items, total] = await Promise.all([
      prisma.company.findMany({
        where,
        include: { vacancies: true },
        orderBy: { createdAt: "desc" },
        ...(shouldPaginate
          ? { skip: (page - 1) * pageSize, take: pageSize }
          : {}),
      }),
      shouldPaginate ? prisma.company.count({ where }) : Promise.resolve(0),
    ]);
    if (shouldPaginate) return Response.json({ items, total, page, pageSize });
    return Response.json(items);
  } catch (error) {
    return authError(error);
  }
}

export const POST = createRoute(
  "company",
  "Company",
  permissions.companiesWrite,
);
