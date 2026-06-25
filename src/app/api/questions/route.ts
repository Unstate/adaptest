import { NextRequest } from "next/server";
import { authError, requireUser } from "@/lib/auth";
import { listRoute } from "@/lib/crud";
import { prisma } from "@/lib/db";
import { permissions } from "@/lib/rbac";

export const GET = listRoute("question", {
  topic: true,
  options: true,
  rubric: true,
});

function rubricPayload(data: Record<string, unknown>) {
  const rubric = data.rubric as Record<string, unknown> | undefined;
  if (!rubric || data.type !== "TEXT") return undefined;
  return {
    keyConcepts: rubric.keyConcepts ?? [],
    requiredElements: rubric.requiredElements ?? [],
    acceptedPhrasings: rubric.acceptedPhrasings ?? [],
    commonErrors: rubric.commonErrors ?? [],
    followupRules: rubric.followupRules ?? [],
    minCompleteness: Number(rubric.minCompleteness ?? 0.7),
    requiresExpertReview: Boolean(rubric.requiresExpertReview),
    version: Number(rubric.version ?? 1),
  };
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(permissions.testsWrite);
    const data = await req.json();
    const options = Array.isArray(data.options) ? data.options : [];
    const rubric = rubricPayload(data);
    delete data.options;
    delete data.rubric;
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
        rubric: rubric ? { create: rubric } : undefined,
      },
      include: { topic: true, options: true, rubric: true },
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
