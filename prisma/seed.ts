import { PrismaClient, QuestionType, VacancyLevel } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const users = [
  ["Администратор", "admin@adaptest.local", "ADMIN"],
  ["Технический администратор", "superuser@adaptest.local", "SUPERUSER"],
  ["Начальник отдела", "head@adaptest.local", "RESOURCE_HEAD"],
  ["Менеджер ресурсов", "manager@adaptest.local", "RESOURCE_MANAGER"],
  ["Младший менеджер", "junior@adaptest.local", "JUNIOR_MANAGER"],
  [
    "Администратор ресурсного обеспечения",
    "resource-admin@adaptest.local",
    "RESOURCE_ADMIN",
  ],
  ["Технический эксперт", "expert@adaptest.local", "EXPERT"],
] as const;

const questionTemplates = [
  "Какой подход лучше всего подходит для данной задачи?",
  "Что произойдет при выполнении описанного сценария?",
  "Какой вариант реализации наиболее устойчив к ошибкам?",
  "Какой инструмент или механизм следует применить?",
  "Какой признак указывает на корректную архитектуру решения?",
  "Что нужно проверить при code review?",
  "Какой вариант ответа лучше отражает промышленную практику?",
  "Как правильно обработать ошибочную ситуацию?",
  "Что важнее всего для производительности в этом случае?",
  "Какой критерий говорит о готовности решения к эксплуатации?",
  "Какое ограничение безопасности здесь критично?",
  "Какой следующий шаг будет технически корректным?",
];

async function addQuestion(topicId: string, index: number, type: QuestionType) {
  const difficulty = ((index - 1) % 5) + 1;
  const question = await prisma.question.create({
    data: {
      topicId,
      text: `${questionTemplates[(index - 1) % questionTemplates.length]} Вопрос ${index}.`,
      type,
      difficulty,
      weight: difficulty >= 4 ? 1.5 : 1,
      timeLimitSec: 45 + difficulty * 15,
      referenceAnswer:
        "Ответ должен упоминать проверку требований, обработку ошибок и измеримый результат.",
      keywords: ["требования", "ошибка", "результат"],
    },
  });

  if (type !== "TEXT") {
    await prisma.answerOption.createMany({
      data: [
        {
          questionId: question.id,
          text: "Выбрать решение, соответствующее требованиям и ограничениям",
          isCorrect: true,
          order: 1,
        },
        {
          questionId: question.id,
          text: "Игнорировать ограничения и исправить позже",
          isCorrect: false,
          order: 2,
        },
        {
          questionId: question.id,
          text: "Оставить поведение без проверки",
          isCorrect: false,
          order: 3,
        },
        {
          questionId: question.id,
          text: "Оптимизировать без измерений",
          isCorrect: type === "MULTIPLE_CHOICE",
          order: 4,
        },
      ],
    });
  }

  return question;
}

async function makeTest(
  title: string,
  specialization: string,
  targetLevel: VacancyLevel,
  topics: string[],
  questionsPerTopic = 5,
) {
  const test = await prisma.test.create({
    data: {
      title,
      description: `Демонстрационный тест: ${title}`,
      specialization,
      targetLevel,
    },
  });

  for (let topicIndex = 0; topicIndex < topics.length; topicIndex += 1) {
    const topic = await prisma.topic.create({
      data: {
        testId: test.id,
        title: topics[topicIndex],
        description: `Проверка навыков по теме «${topics[topicIndex]}»`,
        order: topicIndex + 1,
        isRequired: true,
      },
    });

    const createdQuestions = [];
    for (let i = 1; i <= questionsPerTopic; i += 1) {
      const type =
        i % 6 === 0
          ? "TEXT"
          : i % 4 === 0
            ? "MULTIPLE_CHOICE"
            : "SINGLE_CHOICE";
      createdQuestions.push(await addQuestion(topic.id, i, type));
    }

    const openQuestion = createdQuestions.find(
      (question) => question.type === "TEXT",
    );
    const followupQuestion = createdQuestions.find(
      (question) => question.id !== openQuestion?.id,
    );
    if (openQuestion && followupQuestion) {
      await prisma.questionRubric.create({
        data: {
          questionId: openQuestion.id,
          keyConcepts: [
            {
              id: "requirements",
              text: "проверка требований",
              weight: 1,
              synonyms: ["требования", "условия задачи", "критерии"],
            },
            {
              id: "errors",
              text: "обработка ошибок",
              weight: 1,
              synonyms: ["ошибка", "исключение", "валидация"],
            },
          ],
          requiredElements: [
            {
              id: "measurable-result",
              text: "измеримый результат",
              synonyms: ["метрика", "критерий успеха", "результат"],
            },
            {
              id: "risk-check",
              text: "проверка рисков",
              synonyms: ["риск", "ограничение", "проверка"],
            },
          ],
          acceptedPhrasings: [
            { text: "сначала проверить требования" },
            { text: "описать обработку ошибок" },
            { text: "оценить результат по метрике" },
          ],
          commonErrors: [
            {
              id: "ignore-errors",
              text: "игнорировать ошибки",
              severity: "high",
            },
            {
              id: "no-measurement",
              text: "без измерений",
              severity: "medium",
            },
          ],
          followupRules: [
            {
              elementText: "измеримый результат",
              followupQuestionId: followupQuestion.id,
            },
            {
              errorText: "игнорировать ошибки",
              followupQuestionId: followupQuestion.id,
            },
          ],
          minCompleteness: 0.7,
          requiresExpertReview: false,
        },
      });
    }
  }

  return test;
}

async function makeAdaptiveDemoTest() {
  const test = await prisma.test.create({
    data: {
      title: "Демо адаптивности: «хороший» vs «плохой»",
      description:
        "Демонстрирует адаптивный подбор сложности. Во всех вопросах два варианта ответа: «хороший» (правильный) и «плохой» (неправильный). Если кандидат отвечает «хороший» — алгоритм повышает сложность следующего вопроса; если «плохой» — сложность снижается.",
      specialization: "Adaptive Demo",
      targetLevel: "MIDDLE",
    },
  });

  const topic = await prisma.topic.create({
    data: {
      testId: test.id,
      title: "Адаптивная демонстрация",
      description:
        "Вопросы разной сложности (1–5). Алгоритм по результату каждого ответа выбирает следующий вопрос ближе к текущему уровню владения темой.",
      order: 1,
      isRequired: true,
    },
  });

  const adaptiveQuestions: Array<{ text: string; difficulty: number }> = [
    {
      text: "Простой вопрос №1 (уровень 1): выберите свой ответ.",
      difficulty: 1,
    },
    {
      text: "Простой вопрос №2 (уровень 1): выберите свой ответ.",
      difficulty: 1,
    },
    {
      text: "Простой вопрос №3 (уровень 1): выберите свой ответ.",
      difficulty: 1,
    },
    {
      text: "Лёгкий вопрос №1 (уровень 2): выберите свой ответ.",
      difficulty: 2,
    },
    {
      text: "Лёгкий вопрос №2 (уровень 2): выберите свой ответ.",
      difficulty: 2,
    },
    {
      text: "Лёгкий вопрос №3 (уровень 2): выберите свой ответ.",
      difficulty: 2,
    },
    {
      text: "Средний вопрос №1 (уровень 3): выберите свой ответ.",
      difficulty: 3,
    },
    {
      text: "Средний вопрос №2 (уровень 3): выберите свой ответ.",
      difficulty: 3,
    },
    {
      text: "Средний вопрос №3 (уровень 3): выберите свой ответ.",
      difficulty: 3,
    },
    {
      text: "Сложный вопрос №1 (уровень 4): выберите свой ответ.",
      difficulty: 4,
    },
    {
      text: "Сложный вопрос №2 (уровень 4): выберите свой ответ.",
      difficulty: 4,
    },
    {
      text: "Сложный вопрос №3 (уровень 4): выберите свой ответ.",
      difficulty: 4,
    },
    {
      text: "Очень сложный вопрос №1 (уровень 5): выберите свой ответ.",
      difficulty: 5,
    },
    {
      text: "Очень сложный вопрос №2 (уровень 5): выберите свой ответ.",
      difficulty: 5,
    },
    {
      text: "Очень сложный вопрос №3 (уровень 5): выберите свой ответ.",
      difficulty: 5,
    },
  ];

  for (const template of adaptiveQuestions) {
    const question = await prisma.question.create({
      data: {
        topicId: topic.id,
        text: template.text,
        type: "SINGLE_CHOICE",
        difficulty: template.difficulty,
        weight: template.difficulty >= 4 ? 1.5 : 1,
        timeLimitSec: 60 + template.difficulty * 15,
        keywords: [],
      },
    });
    await prisma.answerOption.createMany({
      data: [
        { questionId: question.id, text: "хороший", isCorrect: true, order: 1 },
        { questionId: question.id, text: "плохой", isCorrect: false, order: 2 },
      ],
    });
  }

  return test;
}

async function main() {
  await prisma.generatedReport.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.adaptiveChoiceHistory.deleteMany();
  await prisma.answerDiagnosticProfile.deleteMany();
  await prisma.suspiciousEvent.deleteMany();
  await prisma.testResult.deleteMany();
  await prisma.topicResult.deleteMany();
  await prisma.candidateAnswer.deleteMany();
  await prisma.questionRubric.deleteMany();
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
  for (const [fullName, email, role] of users) {
    await prisma.user.create({ data: { fullName, email, role, passwordHash } });
  }
  const manager = await prisma.user.findUniqueOrThrow({
    where: { email: "manager@adaptest.local" },
  });

  const companyA = await prisma.company.create({
    data: {
      name: "ООО «СВКэтс»",
      inn: "7700000001",
      contactPerson: "Иван Петров",
      email: "hr@svcats.local",
      phone: "+7 495 100-00-01",
      comment: "Внутренний заказчик",
    },
  });
  const companyB = await prisma.company.create({
    data: {
      name: "ООО «ТехноЗаказчик»",
      inn: "7700000002",
      contactPerson: "Анна Смирнова",
      email: "contact@techno.local",
      phone: "+7 495 100-00-02",
    },
  });

  const frontendVacancy = await prisma.vacancy.create({
    data: {
      companyId: companyA.id,
      title: "Frontend-разработчик Junior",
      specialization: "Frontend",
      level: "JUNIOR",
      requirements:
        "JavaScript, TypeScript, React, HTML/CSS, базовое понимание HTTP.",
    },
  });
  const backendVacancy = await prisma.vacancy.create({
    data: {
      companyId: companyB.id,
      title: "Backend-разработчик Middle",
      specialization: "Backend",
      level: "MIDDLE",
      requirements:
        "Node.js или Rust, SQL, REST API, авторизация, диагностика ошибок.",
    },
  });
  const fullstackVacancy = await prisma.vacancy.create({
    data: {
      companyId: companyA.id,
      title: "Fullstack-разработчик Middle",
      specialization: "Fullstack",
      level: "MIDDLE",
      requirements: "React, API, SQL, Docker, базовый DevOps.",
    },
  });

  const candidates = [];
  for (const data of [
    {
      fullName: "Алексей Иванов",
      email: "alexey@example.com",
      phone: "+7 999 000 00 01",
      specialization: "Frontend",
      desiredLevel: "JUNIOR",
      vacancyId: frontendVacancy.id,
    },
    {
      fullName: "Мария Сергеева",
      email: "maria@example.com",
      phone: "+7 999 000 00 02",
      specialization: "Backend",
      desiredLevel: "MIDDLE",
      vacancyId: backendVacancy.id,
    },
    {
      fullName: "Дмитрий Орлов",
      email: "dmitry@example.com",
      phone: "+7 999 000 00 03",
      specialization: "Fullstack",
      desiredLevel: "MIDDLE",
      vacancyId: fullstackVacancy.id,
    },
    {
      fullName: "Елена Кузнецова",
      email: "elena@example.com",
      phone: "+7 999 000 00 04",
      specialization: "Frontend",
      desiredLevel: "JUNIOR",
      vacancyId: frontendVacancy.id,
    },
    {
      fullName: "Павел Морозов",
      email: "pavel@example.com",
      phone: "+7 999 000 00 05",
      specialization: "Backend",
      desiredLevel: "MIDDLE",
      vacancyId: backendVacancy.id,
    },
  ] as const) {
    candidates.push(
      await prisma.candidate.create({
        data: {
          ...data,
          status: "NEW",
          resumeText: "Демо-резюме с опытом коммерческой разработки.",
          comment: "Seed",
        },
      }),
    );
  }

  const frontendTest = await makeTest(
    "JavaScript / Frontend",
    "Frontend",
    "JUNIOR",
    ["JavaScript", "React", "HTML/CSS"],
  );
  const backendTest = await makeTest(
    "Backend / SQL / API",
    "Backend",
    "MIDDLE",
    ["SQL", "HTTP API", "Node.js"],
  );
  await makeTest(
    "Большой адаптивный Fullstack-тест",
    "Fullstack",
    "MIDDLE",
    ["JavaScript", "React", "Backend API", "SQL", "Безопасность"],
    12,
  );
  const shortAdaptiveTest = await makeAdaptiveDemoTest();

  await prisma.testSession.create({
    data: {
      candidateId: candidates[0].id,
      vacancyId: frontendVacancy.id,
      testId: shortAdaptiveTest.id,
      token: "demo-open-token",
      expiresAt: new Date(Date.now() + 7 * 86400000),
      createdById: manager.id,
    },
  });

  const completed = await prisma.testSession.create({
    data: {
      candidateId: candidates[1].id,
      vacancyId: backendVacancy.id,
      testId: backendTest.id,
      token: "demo-completed-token",
      status: "COMPLETED",
      expiresAt: new Date(Date.now() + 7 * 86400000),
      startedAt: new Date(Date.now() - 3600000),
      completedAt: new Date(Date.now() - 1800000),
      createdById: manager.id,
    },
  });

  const questions = await prisma.question.findMany({
    where: { topic: { testId: backendTest.id } },
    include: { options: true, topic: true },
    take: 10,
    orderBy: { difficulty: "asc" },
  });

  for (const question of questions) {
    const selected = question.options
      .filter((option) => option.isCorrect)
      .map((option) => option.id);
    const correct = question.type === "TEXT" ? true : selected.length > 0;
    const maxScore = question.weight * question.difficulty;
    await prisma.candidateAnswer.create({
      data: {
        sessionId: completed.id,
        questionId: question.id,
        selectedOptionIds: selected,
        answerText:
          question.type === "TEXT" ? "требования ошибка результат" : "",
        isCorrect: correct,
        correctnessCoefficient: correct ? 1 : 0,
        score: correct ? maxScore : 0,
        maxScore,
        timeSpentSec: 30 + question.difficulty,
      },
    });
  }

  for (const topic of await prisma.topic.findMany({
    where: { testId: backendTest.id },
  })) {
    const answers = await prisma.candidateAnswer.findMany({
      where: { sessionId: completed.id, question: { topicId: topic.id } },
    });
    const score = answers.reduce((sum, answer) => sum + answer.score, 0);
    const maxScore = answers.reduce((sum, answer) => sum + answer.maxScore, 0);
    await prisma.topicResult.create({
      data: {
        sessionId: completed.id,
        topicId: topic.id,
        score,
        maxScore,
        percent: maxScore ? (score / maxScore) * 100 : 0,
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
