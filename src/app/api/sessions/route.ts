import { NextRequest } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { permissions } from "@/lib/rbac";
export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const q = req.nextUrl.searchParams.get("q") || "";
    const items = await prisma.testSession.findMany({
      where: {
        status: (req.nextUrl.searchParams.get("status") as never) || undefined,
        candidate: q
          ? { fullName: { contains: q, mode: "insensitive" } }
          : undefined,
        testId: req.nextUrl.searchParams.get("testId") || undefined,
        vacancyId: req.nextUrl.searchParams.get("vacancyId") || undefined,
      },
      include: {
        candidate: true,
        vacancy: { include: { company: true } },
        test: true,
        result: true,
        suspiciousEvents: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return Response.json(items);
  } catch (e) {
    return authError(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(permissions.sessionsWrite);
    const data = await req.json();
    const token = crypto.randomBytes(24).toString("hex");
    const item = await prisma.testSession.create({
      data: {
        candidateId: data.candidateId,
        vacancyId: data.vacancyId,
        testId: data.testId,
        expiresAt: new Date(data.expiresAt || Date.now() + 7 * 86400000),
        token,
        createdById: user.id,
      },
    });
    await prisma.candidate.update({
      where: { id: data.candidateId },
      data: { status: "TEST_ASSIGNED" },
    });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        sessionId: item.id,
        action: "CREATE",
        entityType: "TestSession",
        entityId: item.id,
      },
    });
    return Response.json(
      { ...item, takeUrl: `/take/${token}` },
      { status: 201 },
    );
  } catch (e) {
    return authError(e);
  }
}
