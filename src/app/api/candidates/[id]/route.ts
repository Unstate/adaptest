import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { permissions } from "@/lib/rbac";
import { idParam } from "@/lib/api";
export async function GET(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    return Response.json(
      await prisma.candidate.findUniqueOrThrow({
        where: { id },
        include: {
          vacancy: { include: { company: true } },
          sessions: {
            include: { test: true, result: true, suspiciousEvents: true },
          },
        },
      }),
    );
  } catch (e) {
    return authError(e);
  }
}
export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(permissions.candidatesWrite);
    const id = await idParam(ctx);
    const rawData = await req.json();
    const data = Object.fromEntries(
      Object.entries(rawData).filter(([, value]) => value !== ""),
    );
    const item = await prisma.candidate.update({
      where: { id },
      data: data as any,
    });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE",
        entityType: "Candidate",
        entityId: id,
      },
    });
    return Response.json(item);
  } catch (e) {
    return authError(e);
  }
}
export async function DELETE(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(permissions.candidatesWrite);
    const id = await idParam(ctx);
    const item = await prisma.candidate.update({
      where: { id },
      data: { status: "ARCHIVED" },
    });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "DELETE",
        entityType: "Candidate",
        entityId: id,
      },
    });
    return Response.json(item);
  } catch (e) {
    return authError(e);
  }
}
