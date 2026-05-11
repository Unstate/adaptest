import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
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
      orderBy: { createdAt: "desc" },
    });
    return Response.json(
      sessions.map((s) => ({
        candidateFullName: s.candidate.fullName,
        candidateEmail: s.candidate.email,
        companyName: s.vacancy.company.name,
        vacancyTitle: s.vacancy.title,
        testTitle: s.test.title,
        sessionStatus: s.status,
        totalPercent: s.result?.totalPercent ?? null,
        level: s.result?.calculatedLevel ?? null,
        startedAt: s.startedAt,
        completedAt: s.completedAt,
        suspiciousEventsCount: s.suspiciousEvents.length,
        recommendation: s.result?.recommendation ?? "",
      })),
    );
  } catch (e) {
    return authError(e);
  }
}
