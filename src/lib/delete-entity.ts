import { prisma } from "@/lib/db";

async function deleteSessions(sessionIds: string[]) {
  if (!sessionIds.length) return;
  await prisma.generatedReport.deleteMany({ where: { sessionId: { in: sessionIds } } });
  await prisma.auditLog.deleteMany({ where: { sessionId: { in: sessionIds } } });
  await prisma.suspiciousEvent.deleteMany({ where: { sessionId: { in: sessionIds } } });
  await prisma.testResult.deleteMany({ where: { sessionId: { in: sessionIds } } });
  await prisma.topicResult.deleteMany({ where: { sessionId: { in: sessionIds } } });
  await prisma.candidateAnswer.deleteMany({ where: { sessionId: { in: sessionIds } } });
  await prisma.testSession.deleteMany({ where: { id: { in: sessionIds } } });
}

async function deleteCandidate(id: string) {
  const sessions = await prisma.testSession.findMany({
    where: { candidateId: id },
    select: { id: true },
  });
  await deleteSessions(sessions.map((session) => session.id));
  return prisma.candidate.delete({ where: { id } });
}

async function deleteVacancy(id: string) {
  const sessions = await prisma.testSession.findMany({
    where: { vacancyId: id },
    select: { id: true },
  });
  await deleteSessions(sessions.map((session) => session.id));
  const candidates = await prisma.candidate.findMany({
    where: { vacancyId: id },
    select: { id: true },
  });
  for (const candidate of candidates) {
    await deleteCandidate(candidate.id);
  }
  return prisma.vacancy.delete({ where: { id } });
}

async function deleteCompany(id: string) {
  const vacancies = await prisma.vacancy.findMany({
    where: { companyId: id },
    select: { id: true },
  });
  for (const vacancy of vacancies) {
    await deleteVacancy(vacancy.id);
  }
  return prisma.company.delete({ where: { id } });
}

async function deleteTest(id: string) {
  const sessions = await prisma.testSession.findMany({
    where: { testId: id },
    select: { id: true },
  });
  await deleteSessions(sessions.map((session) => session.id));
  return prisma.test.delete({ where: { id } });
}

async function deleteUser(id: string) {
  await prisma.auditLog.updateMany({ where: { userId: id }, data: { userId: null } });
  await prisma.testSession.updateMany({
    where: { createdById: id },
    data: { createdById: null },
  });
  return prisma.user.delete({ where: { id } });
}

export async function deleteEntity(model: string, id: string) {
  if (model === "candidate") return deleteCandidate(id);
  if (model === "vacancy") return deleteVacancy(id);
  if (model === "company") return deleteCompany(id);
  if (model === "test") return deleteTest(id);
  if (model === "user") return deleteUser(id);
  return (prisma as any)[model].delete({ where: { id } });
}
