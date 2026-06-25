import { NextRequest } from "next/server";
import { tokenParam } from "@/lib/api";
import { prisma } from "@/lib/db";
import { processSessionAnswer } from "@/lib/session-answer";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  const token = await tokenParam(ctx);
  const payload = await req.json();
  const session = await prisma.testSession.findUniqueOrThrow({
    where: { token },
  });
  if (session.status === "COMPLETED") {
    return Response.json({ error: "Сессия завершена" }, { status: 409 });
  }
  if (session.status === "CANCELLED") {
    return Response.json(
      { error: "Тест не пройден: вкладка была закрыта" },
      { status: 409 },
    );
  }
  return Response.json(await processSessionAnswer(session.id, payload));
}
