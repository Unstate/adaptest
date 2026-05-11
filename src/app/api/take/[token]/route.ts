import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { tokenParam } from "@/lib/api";
import { recordSuspiciousEvent } from "@/lib/suspicious-events";
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  const token = await tokenParam(ctx);
  const s = await prisma.testSession.findUnique({
    where: { token },
    include: { candidate: true, vacancy: true, test: true, result: true },
  });
  if (!s)
    return Response.json({ error: "Ссылка недействительна" }, { status: 404 });
  if (s.status === "COMPLETED") {
    await recordSuspiciousEvent({
      sessionId: s.id,
      type: "REUSE_TOKEN_ATTEMPT",
      metadata: { token },
      userAgent: req.headers.get("user-agent"),
    });
    return Response.json({
      completed: true,
      message: "Тестовая сессия завершена. Повторное прохождение недоступно",
    });
  }
  if (s.expiresAt < new Date())
    return Response.json({ error: "Ссылка просрочена" }, { status: 410 });
  return Response.json(s);
}
