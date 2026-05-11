import { prisma } from "@/lib/db";
import { requireUser, authError } from "@/lib/auth";
import { toXlsx } from "@/lib/export";
export async function GET() {
  try {
    await requireUser();
    const sessions = await prisma.testSession.findMany({
      include: {
        candidate: true,
        vacancy: { include: { company: true } },
        test: true,
        result: true,
        suspiciousEvents: true,
      },
    });
    const rows = sessions.map((s) => ({
      candidateFullName: s.candidate.fullName,
      candidateEmail: s.candidate.email,
      companyName: s.vacancy.company.name,
      vacancyTitle: s.vacancy.title,
      testTitle: s.test.title,
      sessionStatus: s.status,
      totalPercent: s.result?.totalPercent ?? "",
      level: s.result?.calculatedLevel ?? "",
      startedAt: s.startedAt?.toISOString() ?? "",
      completedAt: s.completedAt?.toISOString() ?? "",
      suspiciousEventsCount: s.suspiciousEvents.length,
      recommendation: s.result?.recommendation ?? "",
    }));
    return new Response(await toXlsx(rows, "analytics"), {
      headers: {
        "content-type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": "attachment; filename=analytics.xlsx",
      },
    });
  } catch (e) {
    return authError(e);
  }
}
