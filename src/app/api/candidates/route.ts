import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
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
    const where: any = {
        OR: q
          ? [
              { fullName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
              { specialization: { contains: q, mode: "insensitive" } },
            ]
          : undefined,
        vacancyId: req.nextUrl.searchParams.get("vacancyId") || undefined,
        desiredLevel:
          ((req.nextUrl.searchParams.get("desiredLevel") ||
            req.nextUrl.searchParams.get("level")) as never) || undefined,
        status: (req.nextUrl.searchParams.get("status") as never) || undefined,
      };
    const [items, total] = await Promise.all([
      prisma.candidate.findMany({
        where,
        include: { vacancy: { include: { company: true } }, sessions: true },
        orderBy: { createdAt: "desc" },
        ...(shouldPaginate
          ? { skip: (page - 1) * pageSize, take: pageSize }
          : {}),
      }),
      shouldPaginate ? prisma.candidate.count({ where }) : Promise.resolve(0),
    ]);
    if (shouldPaginate) return Response.json({ items, total, page, pageSize });
    return Response.json(items);
  } catch (e) {
    return authError(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(permissions.candidatesWrite);
    const rawData = await req.json();
    const data = Object.fromEntries(
      Object.entries(rawData).filter(([, value]) => value !== ""),
    );
    const item = await prisma.candidate.create({ data: data as any });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE",
        entityType: "Candidate",
        entityId: item.id,
      },
    });
    return Response.json(item, { status: 201 });
  } catch (e) {
    return authError(e);
  }
}
