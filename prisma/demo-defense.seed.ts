import fs from "fs";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

function loadEnv() {
  if (!fs.existsSync(".env")) return;
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed
      .slice(index + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const parsedUrl = new URL(databaseUrl);
const isLocalDatabase = ["127.0.0.1", "localhost"].includes(parsedUrl.hostname);
const safeDatabaseUrl = databaseUrl.replace(
  /:\/\/([^:]+):([^@]+)@/,
  "://$1:***@",
);

if (!isLocalDatabase) {
  throw new Error(
    `Refusing to seed non-local database: ${safeDatabaseUrl}`,
  );
}

const prisma = new PrismaClient();
const password = "Demo12345!";
const demoPrefix = "DEMO_DEFENSE";
const demoComment = "Демонстрационные данные для защиты ВКР";

type CleanupReport = {
  archived: string[];
  deleted: string[];
  unchanged: string[];
};

const cleanup: CleanupReport = {
  archived: [],
  deleted: [],
  unchanged: [],
};

async function deleteSessions(sessionIds: string[], reason: string) {
  if (!sessionIds.length) return;
  await prisma.generatedReport.deleteMany({
    where: { sessionId: { in: sessionIds } },
  });
  await prisma.auditLog.deleteMany({ where: { sessionId: { in: sessionIds } } });
  await prisma.adaptiveChoiceHistory.deleteMany({
    where: { sessionId: { in: sessionIds } },
  });
  await prisma.answerDiagnosticProfile.deleteMany({
    where: { answer: { sessionId: { in: sessionIds } } },
  });
  await prisma.suspiciousEvent.deleteMany({
    where: { sessionId: { in: sessionIds } },
  });
  await prisma.testResult.deleteMany({
    where: { sessionId: { in: sessionIds } },
  });
  await prisma.topicResult.deleteMany({
    where: { sessionId: { in: sessionIds } },
  });
  await prisma.candidateAnswer.deleteMany({
    where: { sessionId: { in: sessionIds } },
  });
  await prisma.testSession.deleteMany({ where: { id: { in: sessionIds } } });
  cleanup.deleted.push(`${reason}: ${sessionIds.length} session(s)`);
}

async function deleteDemoDefenseData() {
  const sessions = await prisma.testSession.findMany({
    where: {
      OR: [
        { token: { startsWith: "demo-defense-" } },
        { candidate: { fullName: { startsWith: demoPrefix } } },
        { vacancy: { title: { startsWith: demoPrefix } } },
        { test: { title: { startsWith: demoPrefix } } },
      ],
    },
    select: { id: true },
  });
  await deleteSessions(
    sessions.map((session) => session.id),
    "Deleted previous DEMO_DEFENSE sessions",
  );

  const demoTests = await prisma.test.findMany({
    where: { title: { startsWith: demoPrefix } },
    select: { id: true, title: true },
  });
  for (const test of demoTests) {
    await prisma.questionRubric.deleteMany({
      where: { question: { topic: { testId: test.id } } },
    });
    await prisma.answerOption.deleteMany({
      where: { question: { topic: { testId: test.id } } },
    });
    await prisma.question.deleteMany({
      where: { topic: { testId: test.id } },
    });
    await prisma.topic.deleteMany({ where: { testId: test.id } });
    await prisma.test.delete({ where: { id: test.id } });
    cleanup.deleted.push(`Deleted previous DEMO_DEFENSE test: ${test.title}`);
  }

  await prisma.candidate.deleteMany({
    where: {
      OR: [
        { fullName: { startsWith: demoPrefix } },
        { email: "ivanov.demo@example.com" },
      ],
    },
  });
  cleanup.deleted.push("Deleted previous DEMO_DEFENSE candidate records");

  await prisma.vacancy.deleteMany({
    where: { title: { startsWith: demoPrefix } },
  });
  cleanup.deleted.push("Deleted previous DEMO_DEFENSE vacancy records");

  await prisma.company.deleteMany({
    where: { name: { startsWith: demoPrefix } },
  });
  cleanup.deleted.push("Deleted previous DEMO_DEFENSE company records");
}

async function archiveOldSeedData() {
  const oldSessionIds = (
    await prisma.testSession.findMany({
      where: { token: { in: ["demo-open-token", "demo-completed-token"] } },
      select: { id: true },
    })
  ).map((session) => session.id);
  await deleteSessions(oldSessionIds, "Deleted old seed demo-token sessions");

  const oldTestTitles = [
    "JavaScript / Frontend",
    "Backend / SQL / API",
    "Большой адаптивный Fullstack-тест",
    "Демо адаптивности: «хороший» vs «плохой»",
  ];
  const oldTests = await prisma.test.findMany({
    where: { title: { in: oldTestTitles } },
    select: { id: true, title: true },
  });
  if (oldTests.length) {
    const testIds = oldTests.map((test) => test.id);
    await prisma.question.updateMany({
      where: { topic: { testId: { in: testIds } } },
      data: { isActive: false },
    });
    await prisma.test.updateMany({
      where: { id: { in: testIds } },
      data: { isActive: false },
    });
    cleanup.archived.push(
      `Deactivated old seed tests: ${oldTests.map((test) => test.title).join(", ")}`,
    );
  } else {
    cleanup.unchanged.push("Old seed tests were not found");
  }

  const draft = await prisma.test.findFirst({
    where: { title: "Middle Frontend " },
    include: { sessions: { select: { id: true } } },
  });
  if (draft && draft.sessions.length === 0) {
    await prisma.question.updateMany({
      where: { topic: { testId: draft.id } },
      data: { isActive: false },
    });
    await prisma.test.update({
      where: { id: draft.id },
      data: { isActive: false },
    });
    cleanup.archived.push("Deactivated unused draft test: Middle Frontend ");
  } else if (draft) {
    cleanup.unchanged.push("Left Middle Frontend unchanged because it has sessions");
  }

  const oldVacancies = await prisma.vacancy.updateMany({
    where: {
      title: {
        in: [
          "Frontend-разработчик Junior",
          "Backend-разработчик Middle",
          "Fullstack-разработчик Middle",
        ],
      },
    },
    data: { status: "ARCHIVED" },
  });
  cleanup.archived.push(`Archived old seed vacancies: ${oldVacancies.count}`);

  const oldCandidates = await prisma.candidate.updateMany({
    where: { comment: "Seed" },
    data: { status: "ARCHIVED" },
  });
  cleanup.archived.push(`Archived old seed candidates with comment=Seed: ${oldCandidates.count}`);

  const oldCompanies = await prisma.company.updateMany({
    where: { name: { in: ["ООО «СВКэтс»", "ООО «ТехноЗаказчик»"] } },
    data: { isArchived: true },
  });
  cleanup.archived.push(`Archived old seed companies: ${oldCompanies.count}`);
}

async function upsertDemoUsers() {
  const passwordHash = await bcrypt.hash(password, 10);
  const expert = await prisma.user.upsert({
    where: { email: "expert.demo@example.com" },
    update: {
      fullName: `${demoPrefix} Технический эксперт`,
      passwordHash,
      role: "EXPERT",
      isActive: true,
    },
    create: {
      fullName: `${demoPrefix} Технический эксперт`,
      email: "expert.demo@example.com",
      passwordHash,
      role: "EXPERT",
      isActive: true,
    },
  });
  const manager = await prisma.user.upsert({
    where: { email: "manager.demo@example.com" },
    update: {
      fullName: `${demoPrefix} Менеджер ресурсного обеспечения`,
      passwordHash,
      role: "RESOURCE_MANAGER",
      isActive: true,
    },
    create: {
      fullName: `${demoPrefix} Менеджер ресурсного обеспечения`,
      email: "manager.demo@example.com",
      passwordHash,
      role: "RESOURCE_MANAGER",
      isActive: true,
    },
  });
  return { expert, manager };
}

async function createOption(
  questionId: string,
  text: string,
  isCorrect: boolean,
  order: number,
) {
  return prisma.answerOption.create({
    data: { questionId, text, isCorrect, order },
  });
}

async function createDemoData(managerId: string) {
  const company = await prisma.company.create({
    data: {
      name: `${demoPrefix} ООО «Интегратор»`,
      contactPerson: "Петров Петр Петрович",
      email: "contact@integrator-demo.ru",
      phone: "+7 900 000-00-00",
      inn: "7700000003",
      comment: "Демонстрационная компания для защиты ВКР",
      isArchived: false,
    },
  });

  const vacancy = await prisma.vacancy.create({
    data: {
      companyId: company.id,
      title: `${demoPrefix} Middle Frontend React Developer`,
      specialization: "Frontend",
      level: "MIDDLE",
      status: "OPEN",
      requirements:
        "React, TypeScript, Web API, понимание хуков React и работы со списками. Демонстрационная вакансия для защиты ВКР",
    },
  });

  const candidate = await prisma.candidate.create({
    data: {
      fullName: `${demoPrefix} Иванов Иван Сергеевич`,
      email: "ivanov.demo@example.com",
      phone: "+7 900 111-11-11",
      specialization: "Frontend",
      desiredLevel: "MIDDLE",
      status: "TEST_ASSIGNED",
      vacancyId: vacancy.id,
      comment: "Демонстрационный кандидат для защиты ВКР",
      resumeText: demoComment,
    },
  });

  const test = await prisma.test.create({
    data: {
      title: `${demoPrefix} Frontend React Middle`,
      specialization: "Frontend",
      targetLevel: "MIDDLE",
      isActive: true,
      description: "Демонстрационный тест для показа адаптивного выбора вопросов",
    },
  });

  const reactTopic = await prisma.topic.create({
    data: {
      testId: test.id,
      title: "React",
      description: demoComment,
      order: 1,
      isRequired: true,
    },
  });
  const tsTopic = await prisma.topic.create({
    data: {
      testId: test.id,
      title: "TypeScript",
      description: demoComment,
      order: 2,
      isRequired: true,
    },
  });
  const webApiTopic = await prisma.topic.create({
    data: {
      testId: test.id,
      title: "Web API",
      description: demoComment,
      order: 3,
      isRequired: false,
    },
  });

  const q1 = await prisma.question.create({
    data: {
      topicId: reactTopic.id,
      text: "Что делает хук useState в React?",
      type: "SINGLE_CHOICE",
      difficulty: 1,
      weight: 1,
      timeLimitSec: 60,
      keywords: [],
      isActive: true,
    },
  });
  await createOption(q1.id, "Выполняет HTTP-запрос", false, 1);
  await createOption(q1.id, "Хранит состояние компонента", true, 2);
  await createOption(q1.id, "Создает новый компонент", false, 3);
  await createOption(q1.id, "Подключает роутинг", false, 4);

  const q2 = await prisma.question.create({
    data: {
      topicId: reactTopic.id,
      text: "Объясните, чем отличается useEffect с пустым массивом зависимостей от useEffect без массива зависимостей.",
      type: "TEXT",
      difficulty: 2,
      weight: 2,
      timeLimitSec: 120,
      referenceAnswer:
        "useEffect выполняется после рендера. Если указан пустой массив зависимостей, эффект выполняется один раз после монтирования компонента. Если массив зависимостей не указан, эффект выполняется после каждого рендера. Массив зависимостей управляет повторным выполнением эффекта.",
      keywords: [
        "useEffect",
        "массив зависимостей",
        "пустой массив",
        "монтирование",
        "каждый рендер",
      ],
      isActive: true,
    },
  });

  const q3 = await prisma.question.create({
    data: {
      topicId: reactTopic.id,
      text: "Что произойдет, если в useEffect не указать массив зависимостей?",
      type: "SINGLE_CHOICE",
      difficulty: 2,
      weight: 2,
      timeLimitSec: 60,
      keywords: [],
      isActive: true,
    },
  });
  await createOption(q3.id, "Эффект выполнится только один раз после монтирования", false, 1);
  await createOption(q3.id, "Эффект не выполнится", false, 2);
  await createOption(
    q3.id,
    "Эффект будет выполняться после каждого рендера компонента",
    true,
    3,
  );
  await createOption(q3.id, "Компонент перестанет обновляться", false, 4);

  await prisma.questionRubric.create({
    data: {
      questionId: q2.id,
      keyConcepts: [
        {
          id: "effect-after-render",
          text: "useEffect выполняется после рендера",
          weight: 1,
        },
        {
          id: "empty-deps",
          text: "пустой массив зависимостей означает выполнение один раз после монтирования",
          weight: 2,
        },
        {
          id: "no-deps",
          text: "отсутствие массива зависимостей означает выполнение после каждого рендера",
          weight: 2,
        },
        {
          id: "deps-control",
          text: "массив зависимостей управляет повторным выполнением эффекта",
          weight: 1,
        },
      ],
      requiredElements: [
        {
          id: "empty-deps-required",
          text: "пустой массив зависимостей означает выполнение один раз после монтирования",
        },
        {
          id: "no-deps-required",
          text: "отсутствие массива зависимостей означает выполнение после каждого рендера",
        },
      ],
      acceptedPhrasings: [
        { text: "пустой массив" },
        { text: "массив зависимостей []" },
        { text: "без массива зависимостей" },
        { text: "после каждого render" },
        { text: "при каждом рендере" },
        { text: "после каждого рендера" },
      ],
      commonErrors: [
        {
          id: "deps-not-explained",
          text: "кандидат не объясняет роль массива зависимостей",
          severity: "high",
        },
        {
          id: "empty-and-no-deps-confused",
          text: "кандидат путает пустой массив зависимостей и отсутствие массива зависимостей",
          severity: "high",
        },
      ],
      followupRules: [
        {
          elementText:
            "отсутствие массива зависимостей означает выполнение после каждого рендера",
          followupQuestionId: q3.id,
          questionId: q3.id,
        },
        {
          errorText: "кандидат не объясняет роль массива зависимостей",
          followupQuestionId: q3.id,
          questionId: q3.id,
        },
      ],
      minCompleteness: 0.7,
      requiresExpertReview: false,
    },
  });

  const q4 = await prisma.question.create({
    data: {
      topicId: tsTopic.id,
      text: "Для чего в TypeScript используется интерфейс?",
      type: "SINGLE_CHOICE",
      difficulty: 2,
      weight: 1,
      timeLimitSec: 60,
      keywords: [],
      isActive: true,
    },
  });
  await createOption(q4.id, "Для описания структуры объекта", true, 1);
  await createOption(q4.id, "Для запуска приложения", false, 2);
  await createOption(q4.id, "Для подключения CSS", false, 3);
  await createOption(q4.id, "Для отправки HTTP-запроса", false, 4);

  const q5 = await prisma.question.create({
    data: {
      topicId: reactTopic.id,
      text: "Почему при работе со списками в React важно задавать свойство key?",
      type: "TEXT",
      difficulty: 3,
      weight: 3,
      timeLimitSec: 120,
      referenceAnswer:
        "Свойство key помогает React сопоставлять элементы списка между рендерами, корректно выполнять reconciliation, снижать риск некорректного обновления элементов и должно быть стабильным и уникальным.",
      keywords: ["key", "список", "reconciliation", "уникальный", "стабильный"],
      isActive: true,
    },
  });
  await prisma.questionRubric.create({
    data: {
      questionId: q5.id,
      keyConcepts: [
        {
          id: "key-identity",
          text: "key помогает React сопоставлять элементы списка между рендерами",
          weight: 2,
        },
        {
          id: "reconciliation",
          text: "key используется при reconciliation",
          weight: 1,
        },
        {
          id: "stable-unique",
          text: "key должен быть стабильным и уникальным",
          weight: 2,
        },
      ],
      requiredElements: [
        {
          id: "identity-required",
          text: "key помогает React сопоставлять элементы списка между рендерами",
        },
        {
          id: "stable-required",
          text: "key должен быть стабильным и уникальным",
        },
      ],
      acceptedPhrasings: [
        { text: "сопоставлять элементы" },
        { text: "между рендерами" },
        { text: "reconciliation" },
        { text: "стабильный ключ" },
        { text: "уникальный ключ" },
      ],
      commonErrors: [
        {
          id: "only-warning",
          text: "кандидат считает, что key нужен только для удаления warning",
          severity: "medium",
        },
        {
          id: "index-always-ok",
          text: "кандидат предлагает использовать index как универсальное решение",
          severity: "medium",
        },
      ],
      followupRules: [],
      minCompleteness: 0.7,
      requiresExpertReview: false,
    },
  });

  const session = await prisma.testSession.create({
    data: {
      candidateId: candidate.id,
      vacancyId: vacancy.id,
      testId: test.id,
      token: `demo-defense-${crypto.randomBytes(16).toString("hex")}`,
      status: "CREATED",
      expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      createdById: managerId,
    },
  });

  return {
    company,
    vacancy,
    candidate,
    test,
    topics: { reactTopic, tsTopic, webApiTopic },
    questions: { q1, q2, q3, q4, q5 },
    session,
  };
}

async function main() {
  console.log(`DATABASE_URL=${safeDatabaseUrl}`);
  console.log("Confirmed local development database.");

  await deleteDemoDefenseData();
  await archiveOldSeedData();
  const users = await upsertDemoUsers();
  const demo = await createDemoData(users.manager.id);

  const result = {
    database: {
      safeDatabaseUrl,
      host: parsedUrl.hostname,
      database: parsedUrl.pathname.slice(1),
      isProduction: false,
    },
    cleanup,
    users: {
      expert: {
        id: users.expert.id,
        email: users.expert.email,
        role: users.expert.role,
        isActive: users.expert.isActive,
      },
      manager: {
        id: users.manager.id,
        email: users.manager.email,
        role: users.manager.role,
        isActive: users.manager.isActive,
      },
    },
    demo: {
      companyId: demo.company.id,
      vacancyId: demo.vacancy.id,
      candidateId: demo.candidate.id,
      testId: demo.test.id,
      topicIds: {
        React: demo.topics.reactTopic.id,
        TypeScript: demo.topics.tsTopic.id,
        "Web API": demo.topics.webApiTopic.id,
      },
      questionIds: {
        q1: demo.questions.q1.id,
        q2: demo.questions.q2.id,
        q3: demo.questions.q3.id,
        q4: demo.questions.q4.id,
        q5: demo.questions.q5.id,
      },
      sessionId: demo.session.id,
      token: demo.session.token,
      takeUrl: `/take/${demo.session.token}`,
      sessionUrl: `/sessions/${demo.session.id}`,
      pdfUrl: `/api/reports/session/${demo.session.id}/pdf`,
    },
  };

  console.log(JSON.stringify(result, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

