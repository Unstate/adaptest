import { NextRequest } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { permissions } from "@/lib/rbac";
export async function GET(req: NextRequest) {
  try {
    await requireUser();
    await prisma.testSession.updateMany({
      where: {
        expiresAt: { lt: new Date() },
        status: { in: ["CREATED", "IN_PROGRESS"] },
      },
      data: { status: "EXPIRED" },
    });
    const q = req.nextUrl.searchParams.get("q") || "";
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
    const pageSize = Math.min(
      100,
      Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") || 20)),
    );
    const shouldPaginate = req.nextUrl.searchParams.has("page");
    const hasSuspicious = req.nextUrl.searchParams.get("hasSuspicious");
    const where = {
      status: (req.nextUrl.searchParams.get("status") as never) || undefined,
      candidate: q
        ? { fullName: { contains: q, mode: "insensitive" as const } }
        : undefined,
      testId: req.nextUrl.searchParams.get("testId") || undefined,
      vacancyId: req.nextUrl.searchParams.get("vacancyId") || undefined,
      suspiciousEvents:
        hasSuspicious === "true"
          ? { some: {} }
          : hasSuspicious === "false"
            ? { none: {} }
            : undefined,
    };
    const [items, total] = await Promise.all([
      prisma.testSession.findMany({
        where,
        include: {
          candidate: true,
          vacancy: { include: { company: true } },
          test: true,
          result: true,
          suspiciousEvents: true,
        },
        orderBy: { createdAt: "desc" },
        ...(shouldPaginate
          ? { skip: (page - 1) * pageSize, take: pageSize }
          : {}),
      }),
      shouldPaginate ? prisma.testSession.count({ where }) : Promise.resolve(0),
    ]);
    if (shouldPaginate) return Response.json({ items, total, page, pageSize });
    return Response.json(items);
  } catch (e) {
    return authError(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(permissions.sessionsWrite);
    const rawData = await req.json();
    const data = Object.fromEntries(
      Object.entries(rawData).filter(([, value]) => value !== ""),
    );
    const expiresAtRaw = data.expiresAt ? String(data.expiresAt) : "";
    if (expiresAtRaw && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(expiresAtRaw)) {
      throw Object.assign(
        new Error(
          "Некорректный срок действия ссылки. Выберите дату и время в календаре.",
        ),
        { status: 400 },
      );
    }
    const expiresAt = new Date(expiresAtRaw || Date.now() + 7 * 86400000);
    if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
      throw Object.assign(
        new Error(
          "Некорректный срок действия ссылки. Выберите будущую дату и время.",
        ),
        { status: 400 },
      );
    }
    const token = crypto.randomBytes(24).toString("hex");
    const item = await prisma.testSession.create({
      data: {
        candidateId: String(data.candidateId),
        vacancyId: String(data.vacancyId),
        testId: String(data.testId),
        expiresAt,
        token,
        createdById: user.id,
      },
    });
    await prisma.candidate.update({
      where: { id: String(data.candidateId) },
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
