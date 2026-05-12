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
    const topic = await prisma.topic.findUniqueOrThrow({
      where: { id },
      include: {
        test: true,
        questions: {
          include: { options: { orderBy: { order: "asc" } } },
          orderBy: [{ isActive: "desc" }, { difficulty: "asc" }],
        },
      },
    });
    return Response.json(topic);
  } catch (error) {
    return authError(error);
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

    const topic = await prisma.topic.update({
      where: { id },
      data: {
        title: String(data.title ?? "").trim(),
        description: data.description ? String(data.description) : null,
        order:
          data.order === undefined || data.order === ""
            ? undefined
            : Number(data.order),
        isRequired:
          typeof data.isRequired === "boolean" ? data.isRequired : undefined,
      },
      include: {
        questions: {
          include: { options: { orderBy: { order: "asc" } } },
          orderBy: [{ isActive: "desc" }, { difficulty: "asc" }],
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE",
        entityType: "Topic",
        entityId: id,
      },
    });

    return Response.json(topic);
  } catch (error) {
    return authError(error);
  }
}

export async function DELETE(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(permissions.testsWrite);
    const id = await idParam(ctx);

    const [topicResults, answers] = await Promise.all([
      prisma.topicResult.count({ where: { topicId: id } }),
      prisma.candidateAnswer.count({ where: { question: { topicId: id } } }),
    ]);

    if (topicResults > 0 || answers > 0) {
      return Response.json(
        {
          error: "Topic is used",
          detail:
            "Тему невозможно удалить, так как она используется в тесте. Можно изменить ее название или отключить связанные вопросы.",
        },
        { status: 409 },
      );
    }

    const topic = await prisma.topic.delete({ where: { id } });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "DELETE",
        entityType: "Topic",
        entityId: id,
      },
    });

    return Response.json(topic);
  } catch (error) {
    return authError(error);
  }
}
