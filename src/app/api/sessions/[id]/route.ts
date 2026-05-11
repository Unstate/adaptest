import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { idParam } from "@/lib/api";
export async function GET(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    return Response.json(
      await prisma.testSession.findUniqueOrThrow({
        where: { id },
        include: {
          candidate: true,
          vacancy: { include: { company: true } },
          test: {
            include: {
              topics: {
                include: { questions: { include: { options: true } } },
              },
            },
          },
          answers: {
            include: { question: { include: { topic: true, options: true } } },
          },
          topicResults: { include: { topic: true } },
          result: true,
          suspiciousEvents: true,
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
    await requireUser();
    const id = await idParam(ctx);
    return Response.json(
      await prisma.testSession.update({
        where: { id },
        data: await req.json(),
      }),
    );
  } catch (e) {
    return authError(e);
  }
}
