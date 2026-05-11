import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { permissions } from "@/lib/rbac";
export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const q = req.nextUrl.searchParams.get("q") || "";
    const items = await prisma.candidate.findMany({
      where: {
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
          (req.nextUrl.searchParams.get("level") as never) || undefined,
        status: (req.nextUrl.searchParams.get("status") as never) || undefined,
      },
      include: { vacancy: { include: { company: true } }, sessions: true },
      orderBy: { createdAt: "desc" },
    });
    return Response.json(items);
  } catch (e) {
    return authError(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(permissions.candidatesWrite);
    const data = await req.json();
    const item = await prisma.candidate.create({ data });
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
