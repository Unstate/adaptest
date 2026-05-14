import { NextRequest } from "next/server";
import { idParam } from "@/lib/api";
import { authError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { permissions } from "@/lib/rbac";

export async function GET(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    return Response.json(
      await prisma.question.findUniqueOrThrow({
        where: { id },
        include: { topic: true, options: { orderBy: { order: "asc" } } },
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
    const user = await requireUser(permissions.testsWrite);
    const id = await idParam(ctx);
    const data = await req.json();
    const options = Array.isArray(data.options) ? data.options : null;
    delete data.options;
    data.weight = Math.min(5, Math.max(0.1, Number(data.weight) || 1));

    const question = await prisma.$transaction(async (tx) => {
      const updated = await tx.question.update({
        where: { id },
        data: {
          text: String(data.text ?? ""),
          type: data.type,
          difficulty: Number(data.difficulty),
          weight: Number(data.weight ?? 1),
          timeLimitSec: Number(data.timeLimitSec ?? 60),
          referenceAnswer: data.referenceAnswer || null,
          keywords: data.keywords ?? undefined,
          isActive:
            typeof data.isActive === "boolean" ? data.isActive : undefined,
        },
      });

      if (options) {
        await tx.answerOption.deleteMany({ where: { questionId: id } });
        if (options.length) {
          await tx.answerOption.createMany({
            data: options.map(
              (
                option: { text: string; isCorrect?: boolean },
                index: number,
              ) => ({
                questionId: id,
                text: option.text,
                isCorrect: Boolean(option.isCorrect),
                order: index + 1,
              }),
            ),
          });
        }
      }

      return tx.question.findUniqueOrThrow({
        where: { id: updated.id },
        include: { topic: true, options: { orderBy: { order: "asc" } } },
      });
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE",
        entityType: "Question",
        entityId: id,
      },
    });

    return Response.json(question);
  } catch (e) {
    return authError(e);
  }
}

export async function DELETE(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(permissions.testsWrite);
    const id = await idParam(ctx);
    const item = await prisma.question.update({
      where: { id },
      data: { isActive: false },
      include: { topic: true, options: { orderBy: { order: "asc" } } },
    });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE",
        entityType: "Question",
        entityId: id,
        metadata: { isActive: false, operation: "soft_delete" },
      },
    });
    return Response.json(item);
  } catch (e) {
    return authError(e);
  }
}
