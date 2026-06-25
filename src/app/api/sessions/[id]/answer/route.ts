import { NextRequest } from "next/server";
import { idParam } from "@/lib/api";
import { authError, requireUser } from "@/lib/auth";
import { processSessionAnswer } from "@/lib/session-answer";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const id = await idParam(ctx);
    const payload = await req.json();
    return Response.json(await processSessionAnswer(id, payload));
  } catch (e) {
    return authError(e);
  }
}
