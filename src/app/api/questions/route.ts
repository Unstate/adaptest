import { NextRequest } from "next/server";
import { listRoute } from "@/lib/crud";
import { permissions } from "@/lib/rbac";
import { authError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const GET = listRoute("question", { topic: true, options: true });

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(permissions.testsWrite);
    const data = await req.json();
    const options = Array.isArray(data.options) ? data.options : [];
    delete data.options;
    data.weight = Math.min(5, Math.max(0.1, Number(data.weight) || 1));

    const question = await prisma.question.create({
      data: {
        ...data,
        difficulty: Number(data.difficulty),
        weight: Number(data.weight ?? 1),
        timeLimitSec: Number(data.timeLimitSec ?? 60),
        options: options.length
          ? {
              create: options.map(
                (
                  option: { text: string; isCorrect?: boolean },
                  index: number,
                ) => ({
                  text: option.text,
                  isCorrect: Boolean(option.isCorrect),
                  order: index + 1,
                }),
              ),
            }
          : undefined,
      },
      include: { topic: true, options: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE",
        entityType: "Question",
        entityId: question.id,
      },
    });

    return Response.json(question, { status: 201 });
  } catch (e) {
    return authError(e);
  }
}
