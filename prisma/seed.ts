import { PrismaClient, QuestionType, VacancyLevel } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
const users = [
  ["Администратор", "admin@adaptest.local", "ADMIN"],
  ["Технический администратор", "superuser@adaptest.local", "SUPERUSER"],
  ["Начальник отдела", "head@adaptest.local", "RESOURCE_HEAD"],
  ["Менеджер ресурсов", "manager@adaptest.local", "RESOURCE_MANAGER"],
  ["Младший менеджер", "junior@adaptest.local", "JUNIOR_MANAGER"],
  ["Администратор РО", "resource-admin@adaptest.local", "RESOURCE_ADMIN"],
  ["Технический эксперт", "expert@adaptest.local", "EXPERT"],
] as const;
async function addQuestion(topicId: string, i: number, type: QuestionType) {
  const q = await prisma.question.create({
    data: {
      topicId,
      text: `Вопрос ${i}: выберите корректное утверждение по теме`,
      type,
      difficulty: ((i - 1) % 5) + 1,
      weight: 1,
      timeLimitSec: 45 + i * 3,
      referenceAnswer: "ключевой ответ",
      keywords: ["api", "sql", "react"],
    },
  });
  if (type !== "TEXT") {
    await prisma.answerOption.createMany({
      data: [
        {
          questionId: q.id,
          text: "Корректный вариант",
          isCorrect: true,
          order: 1,
        },
        {
          questionId: q.id,
          text: "Неверный вариант",
          isCorrect: false,
          order: 2,
        },
        {
          questionId: q.id,
          text: "Частично неверный вариант",
          isCorrect: false,
          order: 3,
        },
      ],
    });
  }
  return q;
}
async function makeTest(
  title: string,
  specialization: string,
  targetLevel: VacancyLevel,
  topics: string[],
) {
  const test = await prisma.test.create({
    data: {
      title,
      description: `Демо-тест ${title}`,
      specialization,
      targetLevel,
    },
  });
  for (let t = 0; t < topics.length; t++) {
    const topic = await prisma.topic.create({
      data: {
        testId: test.id,
        title: topics[t],
        description: `Тема ${topics[t]}`,
        order: t + 1,
        isRequired: true,
      },
    });
    for (let i = 1; i <= 5; i++)
      await addQuestion(
        topic.id,
        i,
        i === 5 ? "TEXT" : i === 4 ? "MULTIPLE_CHOICE" : "SINGLE_CHOICE",
      );
  }
  return test;
}
async function main() {
  await prisma.generatedReport.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.suspiciousEvent.deleteMany();
  await prisma.testResult.deleteMany();
  await prisma.topicResult.deleteMany();
  await prisma.candidateAnswer.deleteMany();
  await prisma.testSession.deleteMany();
  await prisma.answerOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.test.deleteMany();
  await prisma.candidate.deleteMany();
  await prisma.vacancy.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();
  const passwordHash = await bcrypt.hash("password123", 10);
  for (const [fullName, email, role] of users)
    await prisma.user.create({ data: { fullName, email, role, passwordHash } });
  const manager = await prisma.user.findUniqueOrThrow({
    where: { email: "manager@adaptest.local" },
  });
  const c1 = await prisma.company.create({
    data: {
      name: "ООО «СВКэтс»",
      inn: "7700000001",
      contactPerson: "Иван Петров",
      email: "hr@svcats.local",
      phone: "+7 495 100-00-01",
      comment: "Внутренний заказчик",
    },
  });
  const c2 = await prisma.company.create({
    data: {
      name: "ООО «ТехноЗаказчик»",
      inn: "7700000002",
      contactPerson: "Анна Смирнова",
      email: "contact@techno.local",
      phone: "+7 495 100-00-02",
    },
  });
  const v1 = await prisma.vacancy.create({
    data: {
      companyId: c1.id,
      title: "Frontend-разработчик Junior",
      specialization: "Frontend",
      level: "JUNIOR",
      requirements: "JavaScript, React, HTML/CSS",
    },
  });
  const v2 = await prisma.vacancy.create({
    data: {
      companyId: c2.id,
      title: "Backend-разработчик Middle",
      specialization: "Backend",
      level: "MIDDLE",
      requirements: "Node.js, SQL, API",
    },
  });
  const v3 = await prisma.vacancy.create({
    data: {
      companyId: c1.id,
      title: "Fullstack-разработчик Middle",
      specialization: "Fullstack",
      level: "MIDDLE",
      requirements: "React, API, SQL",
    },
  });
  const candidates = [];
  for (const data of [
    {
      fullName: "Алексей Иванов",
      email: "alexey@example.com",
      phone: "+79990000001",
      specialization: "Frontend",
      desiredLevel: "JUNIOR",
      vacancyId: v1.id,
    },
    {
      fullName: "Мария Сергеева",
      email: "maria@example.com",
      phone: "+79990000002",
      specialization: "Backend",
      desiredLevel: "MIDDLE",
      vacancyId: v2.id,
    },
    {
      fullName: "Дмитрий Орлов",
      email: "dmitry@example.com",
      phone: "+79990000003",
      specialization: "Fullstack",
      desiredLevel: "MIDDLE",
      vacancyId: v3.id,
    },
    {
      fullName: "Елена Кузнецова",
      email: "elena@example.com",
      phone: "+79990000004",
      specialization: "Frontend",
      desiredLevel: "JUNIOR",
      vacancyId: v1.id,
    },
    {
      fullName: "Павел Морозов",
      email: "pavel@example.com",
      phone: "+79990000005",
      specialization: "Backend",
      desiredLevel: "MIDDLE",
      vacancyId: v2.id,
    },
  ] as any[])
    candidates.push(
      await prisma.candidate.create({
        data: {
          ...data,
          status: "NEW",
          resumeText: "Демо-резюме",
          comment: "Seed",
        },
      }),
    );
  const t1 = await makeTest("JavaScript / Frontend", "Frontend", "JUNIOR", [
    "JavaScript",
    "React",
    "HTML/CSS",
  ]);
  const t2 = await makeTest("Backend / SQL / API", "Backend", "MIDDLE", [
    "SQL",
    "HTTP API",
    "Node.js",
  ]);
  await prisma.testSession.create({
    data: {
      candidateId: candidates[0].id,
      vacancyId: v1.id,
      testId: t1.id,
      token: "demo-open-token",
      expiresAt: new Date(Date.now() + 7 * 86400000),
      createdById: manager.id,
    },
  });
  const completed = await prisma.testSession.create({
    data: {
      candidateId: candidates[1].id,
      vacancyId: v2.id,
      testId: t2.id,
      token: "demo-completed-token",
      status: "COMPLETED",
      expiresAt: new Date(Date.now() + 7 * 86400000),
      startedAt: new Date(Date.now() - 3600000),
      completedAt: new Date(Date.now() - 1800000),
      createdById: manager.id,
    },
  });
  const qs = await prisma.question.findMany({
    where: { topic: { testId: t2.id } },
    include: { options: true, topic: true },
    take: 8,
    orderBy: { difficulty: "asc" },
  });
  for (const q of qs) {
    const selected = q.options.filter((o) => o.isCorrect).map((o) => o.id);
    const correct = q.type === "TEXT" ? true : selected.length > 0;
    const max = q.weight * q.difficulty;
    await prisma.candidateAnswer.create({
      data: {
        sessionId: completed.id,
        questionId: q.id,
        selectedOptionIds: selected,
        answerText: q.type === "TEXT" ? "api sql react" : "",
        isCorrect: correct,
        correctnessCoefficient: correct ? 1 : 0,
        score: correct ? max : 0,
        maxScore: max,
        timeSpentSec: 30 + q.difficulty,
      },
    });
  }
  for (const topic of await prisma.topic.findMany({
    where: { testId: t2.id },
  })) {
    const answers = await prisma.candidateAnswer.findMany({
      where: { sessionId: completed.id, question: { topicId: topic.id } },
    });
    const score = answers.reduce((a, b) => a + b.score, 0),
      max = answers.reduce((a, b) => a + b.maxScore, 0);
    await prisma.topicResult.create({
      data: {
        sessionId: completed.id,
        topicId: topic.id,
        score,
        maxScore: max,
        percent: max ? (score / max) * 100 : 0,
        masteryScore: 0.75,
      },
    });
  }
  await prisma.suspiciousEvent.createMany({
    data: [
      {
        sessionId: completed.id,
        type: "BLUR_WINDOW",
        metadata: { demo: true },
      },
      {
        sessionId: completed.id,
        type: "COPY_ATTEMPT",
        metadata: { demo: true },
      },
    ],
  });
  const total = await prisma.candidateAnswer.aggregate({
    where: { sessionId: completed.id },
    _sum: { score: true, maxScore: true },
  });
  const totalPercent = Math.round(
    ((total._sum.score || 0) / (total._sum.maxScore || 1)) * 100,
  );
  await prisma.testResult.create({
    data: {
      sessionId: completed.id,
      totalScore: total._sum.score || 0,
      maxScore: total._sum.maxScore || 0,
      totalPercent,
      calculatedLevel:
        totalPercent >= 80
          ? "Senior"
          : totalPercent >= 60
            ? "Middle"
            : "Junior",
      strengths: ["SQL", "HTTP API"],
      weaknesses: [],
      recommendation: "Рекомендован к дальнейшему рассмотрению",
      suspiciousEventsCount: 2,
    },
  });
  await prisma.auditLog.createMany({
    data: [
      {
        userId: manager.id,
        action: "CREATE",
        entityType: "Seed",
        metadata: { demo: true },
      },
      {
        sessionId: completed.id,
        action: "TEST_COMPLETED",
        entityType: "TestSession",
        entityId: completed.id,
      },
    ],
  });
}
main().finally(() => prisma.$disconnect());
