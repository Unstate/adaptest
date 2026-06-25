import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function addOption(
  questionId: string,
  text: string,
  isCorrect: boolean,
  order: number,
) {
  await prisma.answerOption.create({
    data: { questionId, text, isCorrect, order },
  });
}

async function deleteDemoTest(title: string) {
  const test = await prisma.test.findFirst({ where: { title } });
  if (!test) return;
  await prisma.generatedReport.deleteMany({
    where: { session: { testId: test.id } },
  });
  await prisma.auditLog.deleteMany({ where: { session: { testId: test.id } } });
  await prisma.adaptiveChoiceHistory.deleteMany({
    where: { session: { testId: test.id } },
  });
  await prisma.answerDiagnosticProfile.deleteMany({
    where: { answer: { session: { testId: test.id } } },
  });
  await prisma.suspiciousEvent.deleteMany({
    where: { session: { testId: test.id } },
  });
  await prisma.testResult.deleteMany({ where: { session: { testId: test.id } } });
  await prisma.topicResult.deleteMany({ where: { session: { testId: test.id } } });
  await prisma.candidateAnswer.deleteMany({
    where: { session: { testId: test.id } },
  });
  await prisma.testSession.deleteMany({ where: { testId: test.id } });
  await prisma.questionRubric.deleteMany({
    where: { question: { topic: { testId: test.id } } },
  });
  await prisma.answerOption.deleteMany({
    where: { question: { topic: { testId: test.id } } },
  });
  await prisma.question.deleteMany({ where: { topic: { testId: test.id } } });
  await prisma.topic.deleteMany({ where: { testId: test.id } });
  await prisma.test.delete({ where: { id: test.id } });
}

async function main() {
  const title = "Демо: смешанный адаптивный тест с открытым вопросом";
  const oldTitle = "Demo Mixed Adaptive Test with Open Answer";
  const specialization = "Демо адаптивности и открытых ответов";

  await deleteDemoTest(title);
  await deleteDemoTest(oldTitle);

  const company = await prisma.company.upsert({
    where: { name: "ООО «Демо адаптивности»" },
    update: {
      contactPerson: "Демо HR",
      email: "demo-adaptive@example.com",
      phone: "+7 999 111 22 33",
      comment: "Данные для демонстрации смешанного адаптивного теста",
    },
    create: {
      name: "ООО «Демо адаптивности»",
      contactPerson: "Демо HR",
      email: "demo-adaptive@example.com",
      phone: "+7 999 111 22 33",
      comment: "Данные для демонстрации смешанного адаптивного теста",
    },
  });

  const vacancy = await prisma.vacancy.upsert({
    where: {
      companyId_title: {
        companyId: company.id,
        title: "Backend-разработчик Middle, демо адаптивности",
      },
    },
    update: { specialization, level: "MIDDLE", status: "OPEN" },
    create: {
      companyId: company.id,
      title: "Backend-разработчик Middle, демо адаптивности",
      specialization,
      level: "MIDDLE",
      requirements:
        "REST API, SQL, безопасность, обработка ошибок, проектирование endpoint.",
    },
  });

  const email = "adaptive.russian.demo@example.com";
  let candidate = await prisma.candidate.findFirst({ where: { email } });
  if (candidate) {
    candidate = await prisma.candidate.update({
      where: { id: candidate.id },
      data: {
        vacancyId: vacancy.id,
        status: "TEST_ASSIGNED",
        specialization,
        desiredLevel: "MIDDLE",
        fullName: "Демо Кандидат Смешанный Тест",
      },
    });
  } else {
    candidate = await prisma.candidate.create({
      data: {
        fullName: "Демо Кандидат Смешанный Тест",
        email,
        phone: "+7 999 111 22 44",
        resumeText:
          "Демо-кандидат для проверки адаптивности, открытых вопросов и диагностического профиля.",
        specialization,
        desiredLevel: "MIDDLE",
        status: "TEST_ASSIGNED",
        vacancyId: vacancy.id,
      },
    });
  }

  const manager = await prisma.user.findFirst({
    where: { email: "manager@adaptest.local" },
  });

  const test = await prisma.test.create({
    data: {
      title,
      description:
        "Демонстрирует одиночный выбор, множественный выбор, открытый ответ с экспертной рубрикой, содержательные пробелы и адаптивный выбор уточняющего вопроса.",
      specialization,
      targetLevel: "MIDDLE",
      isActive: true,
    },
  });

  const topic = await prisma.topic.create({
    data: {
      testId: test.id,
      title: "Проектирование REST API",
      description:
        "Проверка проектирования endpoint, валидации, авторизации, обработки ошибок и надежности.",
      order: 1,
      isRequired: true,
    },
  });

  const open = await prisma.question.create({
    data: {
      topicId: topic.id,
      text: "Опишите, как спроектировать REST endpoint для создания заказа в интернет-магазине. Укажите, что нужно проверить до сохранения данных и как обработать ошибки.",
      type: "TEXT",
      difficulty: 2,
      weight: 1.5,
      timeLimitSec: 180,
      referenceAnswer:
        "Полный ответ должен упоминать валидацию входных данных, проверку прав пользователя, транзакционное сохранение заказа, обработку ошибок и понятные HTTP-ответы.",
      keywords: ["валидация", "авторизация", "ошибки", "транзакция"],
    },
  });

  const followup = await prisma.question.create({
    data: {
      topicId: topic.id,
      text: "Уточните, какие проверки прав доступа и бизнес-ограничений нужно выполнить перед созданием заказа.",
      type: "TEXT",
      difficulty: 2,
      weight: 1.2,
      timeLimitSec: 120,
      referenceAnswer:
        "Нужно проверить авторизованного пользователя, право создать заказ, доступность товаров, корректность цены на сервере и допустимость операции.",
      keywords: ["авторизация", "право", "товары", "цена"],
    },
  });

  await prisma.questionRubric.create({
    data: {
      questionId: open.id,
      keyConcepts: [
        {
          id: "validation",
          text: "валидация входных данных",
          weight: 1.2,
          synonyms: ["валидация", "проверка данных", "проверить payload"],
        },
        {
          id: "access",
          text: "проверка прав доступа",
          weight: 1.2,
          synonyms: ["авторизация", "права", "доступ пользователя"],
        },
        {
          id: "transaction",
          text: "транзакционное сохранение",
          weight: 1,
          synonyms: ["транзакция", "атомарно", "rollback"],
        },
        {
          id: "errors",
          text: "обработка ошибок",
          weight: 1,
          synonyms: ["обработка ошибок", "HTTP ошибка", "сообщение об ошибке"],
        },
      ],
      requiredElements: [
        {
          id: "validate-payload",
          text: "проверить обязательные поля заказа",
          synonyms: ["обязательные поля", "состав заказа", "payload"],
        },
        {
          id: "check-access",
          text: "проверить права пользователя",
          synonyms: ["права пользователя", "авторизация", "доступ пользователя"],
        },
        {
          id: "handle-errors",
          text: "вернуть понятный HTTP-ответ при ошибке",
          synonyms: ["HTTP статус", "код ошибки", "сообщение об ошибке"],
        },
      ],
      acceptedPhrasings: [
        { text: "сначала валидировать входные данные" },
        { text: "проверить права пользователя" },
        { text: "сохранять заказ в транзакции" },
        { text: "вернуть корректный HTTP статус" },
      ],
      commonErrors: [
        {
          id: "no-access-check",
          text: "не проверять права доступа",
          severity: "high",
        },
        { id: "ignore-errors", text: "игнорировать ошибки", severity: "high" },
        {
          id: "no-transaction",
          text: "сохранять без транзакции",
          severity: "medium",
        },
      ],
      followupRules: [
        {
          elementText: "проверить права пользователя",
          followupQuestionId: followup.id,
        },
        {
          errorText: "не проверять права доступа",
          followupQuestionId: followup.id,
        },
      ],
      minCompleteness: 0.7,
      requiresExpertReview: false,
    },
  });

  await prisma.questionRubric.create({
    data: {
      questionId: followup.id,
      keyConcepts: [
        {
          id: "auth",
          text: "авторизация",
          weight: 1,
          synonyms: ["проверка пользователя", "токен", "право"],
        },
        {
          id: "business-rules",
          text: "бизнес-ограничения",
          weight: 1,
          synonyms: ["наличие товара", "цена", "остатки"],
        },
      ],
      requiredElements: [
        {
          id: "user-can-order",
          text: "пользователь имеет право создать заказ",
          synonyms: ["право создать заказ", "доступ"],
        },
        {
          id: "products-available",
          text: "товары доступны и цена корректна",
          synonyms: ["товары доступны", "цена корректна", "остатки"],
        },
      ],
      acceptedPhrasings: [
        { text: "проверить авторизацию и доступность товаров" },
      ],
      commonErrors: [
        { id: "trust-client-price", text: "доверять цене с клиента", severity: "high" },
      ],
      followupRules: [],
      minCompleteness: 0.65,
      requiresExpertReview: false,
    },
  });

  const q1 = await prisma.question.create({
    data: {
      topicId: topic.id,
      text: "Какой HTTP-метод обычно используют для создания нового заказа?",
      type: "SINGLE_CHOICE",
      difficulty: 1,
      weight: 1,
      timeLimitSec: 45,
      keywords: [],
    },
  });
  await addOption(q1.id, "GET", false, 1);
  await addOption(q1.id, "POST", true, 2);
  await addOption(q1.id, "DELETE", false, 3);

  const q2 = await prisma.question.create({
    data: {
      topicId: topic.id,
      text: "Какие проверки относятся к надежному созданию заказа? Выберите все подходящие варианты.",
      type: "MULTIPLE_CHOICE",
      difficulty: 3,
      weight: 1.3,
      timeLimitSec: 90,
      keywords: [],
    },
  });
  await addOption(q2.id, "Проверить обязательные поля запроса", true, 1);
  await addOption(
    q2.id,
    "Проверить доступность товаров и цену на сервере",
    true,
    2,
  );
  await addOption(q2.id, "Полностью доверять данным из браузера", false, 3);
  await addOption(
    q2.id,
    "Вернуть понятный код ошибки при невалидном запросе",
    true,
    4,
  );

  const q3 = await prisma.question.create({
    data: {
      topicId: topic.id,
      text: "Какой код ответа лучше вернуть, если обязательное поле заказа не передано?",
      type: "SINGLE_CHOICE",
      difficulty: 3,
      weight: 1,
      timeLimitSec: 60,
      keywords: [],
    },
  });
  await addOption(q3.id, "200 OK", false, 1);
  await addOption(q3.id, "400 Bad Request", true, 2);
  await addOption(q3.id, "500 Internal Server Error", false, 3);

  const q4 = await prisma.question.create({
    data: {
      topicId: topic.id,
      text: "Что лучше сделать, если создание заказа и списание остатков должны сохраниться согласованно?",
      type: "SINGLE_CHOICE",
      difficulty: 4,
      weight: 1.5,
      timeLimitSec: 75,
      keywords: [],
    },
  });
  await addOption(q4.id, "Сохранить заказ и остатки в одной транзакции", true, 1);
  await addOption(
    q4.id,
    "Сначала вернуть успех клиенту, а остатки списать позже",
    false,
    2,
  );
  await addOption(q4.id, "Игнорировать ошибку списания остатков", false, 3);

  const q5 = await prisma.question.create({
    data: {
      topicId: topic.id,
      text: "Какие признаки говорят, что endpoint готов к промышленной эксплуатации?",
      type: "MULTIPLE_CHOICE",
      difficulty: 5,
      weight: 1.7,
      timeLimitSec: 120,
      keywords: [],
    },
  });
  await addOption(q5.id, "Есть валидация и понятные ошибки", true, 1);
  await addOption(q5.id, "Логируются ключевые ошибки", true, 2);
  await addOption(q5.id, "Авторизация отключена ради скорости", false, 3);
  await addOption(q5.id, "Критичные операции выполняются атомарно", true, 4);

  const session = await prisma.testSession.create({
    data: {
      candidateId: candidate.id,
      vacancyId: vacancy.id,
      testId: test.id,
      token: "russian-mixed-adaptive-demo",
      expiresAt: new Date(Date.now() + 14 * 86400000),
      createdById: manager?.id,
    },
  });

  console.log(
    JSON.stringify(
      {
        testId: test.id,
        sessionId: session.id,
        takeUrl: `http://localhost:3000/take/${session.token}`,
        adminSessionUrl: `http://localhost:3000/sessions/${session.id}`,
      },
      null,
      2,
    ),
  );
}

main().finally(async () => prisma.$disconnect());
