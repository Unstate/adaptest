import { prisma } from "@/lib/db";
import { requireUser, authError } from "@/lib/auth";
import { toXlsx } from "@/lib/export";
function jsonList(value: unknown) {
  if (!Array.isArray(value) || !value.length) return "";
  return value
    .map((item) =>
      typeof item === "string"
        ? item
        : String(
            (item as { text?: string; label?: string; id?: string }).text ??
              (item as { text?: string; label?: string; id?: string }).label ??
              (item as { text?: string; label?: string; id?: string }).id ??
              "",
          ),
    )
    .filter(Boolean)
    .join("; ");
}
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
    });
    const rows = sessions.map((s) => {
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
        totalPercent: s.result?.totalPercent ?? "",
        level: s.result?.calculatedLevel ?? "",
        startedAt: s.startedAt?.toISOString() ?? "",
        completedAt: s.completedAt?.toISOString() ?? "",
        suspiciousEventsCount: s.suspiciousEvents.length,
        recommendation: s.result?.recommendation ?? "",
        diagnosticProfile: profiles
          .map((profile) => profile.summary)
          .join(" | "),
        contentGaps: profiles
          .flatMap((profile) => jsonList(profile.detectedGaps))
          .filter(Boolean)
          .join(" | "),
        detectedErrors: profiles
          .flatMap((profile) => jsonList(profile.detectedErrors))
          .filter(Boolean)
          .join(" | "),
        needsExpertReviewCount: profiles.filter(
          (profile) => profile.needsExpertReview,
        ).length,
        adaptiveChoiceReason: s.adaptiveChoices.at(-1)?.reason ?? "",
      };
    });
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
