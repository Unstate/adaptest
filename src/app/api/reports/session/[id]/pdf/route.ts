import { NextRequest } from "next/server";
import { buildSessionPdf } from "@/lib/reports";
import { requireUser, authError } from "@/lib/auth";
import { idParam } from "@/lib/api";
import { prisma } from "@/lib/db";
export async function GET(
  _: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const id = await idParam(ctx);
    const pdf = await buildSessionPdf(id);
    await prisma.generatedReport.create({
      data: { sessionId: id, type: "PDF", fileName: `session-${id}.pdf` },
    });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        sessionId: id,
        action: "REPORT_GENERATED",
        entityType: "GeneratedReport",
        metadata: { type: "PDF" },
      },
    });
    return new Response(new Uint8Array(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename=session-${id}.pdf`,
      },
    });
  } catch (e) {
    return authError(e);
  }
}
