const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const answerOptions = [
  { text: "Самый лучший ответ", isCorrect: true, order: 1 },
  { text: "Хороший ответ", isCorrect: false, order: 2 },
  { text: "Средний ответ", isCorrect: false, order: 3 },
  { text: "Слабый ответ", isCorrect: false, order: 4 },
];

const questions = [
  {
    text: "Вопрос 1. Стартовый вопрос средней сложности: выберите лучший вариант решения задачи.",
    difficulty: 2,
    weight: 1,
    timeLimitSec: 45,
  },
  {
    text: "Вопрос 2. Альтернативный стартовый вопрос: оцените техническое решение.",
    difficulty: 3,
    weight: 1.2,
    timeLimitSec: 50,
  },
  {
    text: "Вопрос 3. Простой контрольный вопрос после ошибки: выберите наиболее безопасный подход.",
    difficulty: 1,
    weight: 0.8,
    timeLimitSec: 35,
  },
  {
    text: "Вопрос 4. Базовый вопрос для восстановления после неверного ответа.",
    difficulty: 2,
    weight: 0.9,
    timeLimitSec: 40,
  },
  {
    text: "Вопрос 5. Средний вопрос: выберите оптимальное инженерное решение.",
    difficulty: 3,
    weight: 1.5,
    timeLimitSec: 60,
  },
  {
    text: "Вопрос 6. Средне-сложный вопрос: определите лучший вариант архитектуры.",
    difficulty: 3,
    weight: 1.8,
    timeLimitSec: 65,
  },
  {
    text: "Вопрос 7. Сложный вопрос после серии правильных ответов: выберите наиболее масштабируемое решение.",
    difficulty: 4,
    weight: 2,
    timeLimitSec: 80,
  },
  {
    text: "Вопрос 8. Сложный вопрос с повышенным весом: выберите лучший способ диагностики проблемы.",
    difficulty: 4,
    weight: 2.4,
    timeLimitSec: 90,
  },
  {
    text: "Вопрос 9. Максимально сложный вопрос: выберите экспертное решение для критичной системы.",
    difficulty: 5,
    weight: 3,
    timeLimitSec: 100,
  },
  {
    text: "Вопрос 10. Финальный экспертный вопрос с самым большим весом.",
    difficulty: 5,
    weight: 3.5,
    timeLimitSec: 110,
  },
];

async function main() {
  const title = "Демо адаптивности выбора вопросов";

  await prisma.test.deleteMany({
    where: {
      OR: [{ title }, { specialization: "Adaptive Demo" }],
    },
  });

  const test = await prisma.test.create({
    data: {
      title,
      description:
        "Специальный тест для демонстрации адаптивного выбора следующего вопроса. Если отвечать правильно, сложность следующих вопросов растет. Если ошибаться, система уходит к более простым вопросам.",
      specialization: "Adaptive Demo",
      targetLevel: "MIDDLE",
      isActive: true,
      topics: {
        create: [
          {
            title: "Демонстрация адаптивности",
            description:
              "Одна обязательная тема с вопросами разной сложности и веса.",
            order: 1,
            isRequired: true,
            questions: {
              create: questions.map((question) => ({
                ...question,
                type: "SINGLE_CHOICE",
                referenceAnswer: "Самый лучший ответ",
                options: {
                  create: answerOptions,
                },
              })),
            },
          },
        ],
      },
    },
    include: {
      topics: {
        include: {
          questions: {
            include: { options: true },
            orderBy: [{ difficulty: "asc" }, { weight: "asc" }],
          },
        },
      },
    },
  });

  const questionCount = test.topics.reduce(
    (sum, topic) => sum + topic.questions.length,
    0,
  );

  console.log(
    JSON.stringify(
      {
        id: test.id,
        title: test.title,
        topics: test.topics.length,
        questions: questionCount,
        correctAnswer: "Самый лучший ответ",
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
