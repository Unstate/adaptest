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
        adaptiveChoices: { orderBy: { chosenAt: "asc" } },
        answers: { include: { diagnosticProfile: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return Response.json(
      sessions.map((s) => {
        const profiles = s.answers.flatMap((answer) =>
          answer.diagnosticProfile ? [answer.diagnosticProfile] : [],
        );
        return {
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
          contentGapsCount: profiles.reduce(
            (sum, profile) =>
              sum +
              (Array.isArray(profile.detectedGaps)
                ? profile.detectedGaps.length
                : 0),
            0,
          ),
          needsExpertReviewCount: profiles.filter(
            (profile) => profile.needsExpertReview,
          ).length,
          adaptiveChoiceReason: s.adaptiveChoices.at(-1)?.reason ?? "",
        };
      }),
    );
  } catch (e) {
    return authError(e);
  }
}
