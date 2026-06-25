import fs from "fs";
import PDFDocument from "pdfkit";
import { prisma } from "./db";
import { suspiciousEventLabel } from "./labels";

function registerReadableFont(doc: PDFKit.PDFDocument) {
  const candidates = [
    "C:/Windows/Fonts/arial.ttf",
    "C:/Windows/Fonts/calibri.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  ];
  const fontPath = candidates.find((candidate) => fs.existsSync(candidate));
  if (fontPath) {
    doc.registerFont("regular", fontPath);
    doc.font("regular");
  }
}

function section(doc: PDFKit.PDFDocument, title: string) {
  doc.moveDown(0.8).fontSize(13).fillColor("#0f172a").text(title).moveDown(0.3);
  doc
    .moveTo(doc.x, doc.y)
    .lineTo(555, doc.y)
    .strokeColor("#cbd5e1")
    .stroke()
    .moveDown(0.5);
  doc.fillColor("#0f172a");
}

function row(
  doc: PDFKit.PDFDocument,
  label: string,
  value: string | number | null | undefined,
) {
  doc
    .fontSize(10)
    .fillColor("#475569")
    .text(`${label}: `, { continued: true })
    .fillColor("#0f172a")
    .text(String(value ?? "-"));
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function jsonList(value: unknown): string {
  if (!Array.isArray(value) || !value.length) return "-";
  return value
    .map((item) => {
      if (typeof item === "string") return item;
      const row = item as { text?: string; label?: string; id?: string };
      return String(row.text ?? row.label ?? row.id ?? "");
    })
    .filter(Boolean)
    .join(", ");
}

export async function buildSessionPdf(sessionId: string) {
  const session = await prisma.testSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: {
      candidate: true,
      vacancy: { include: { company: true } },
      test: true,
      result: true,
      suspiciousEvents: { orderBy: { createdAt: "desc" } },
      answers: {
        include: {
          diagnosticProfile: true,
          question: { include: { topic: true, options: true } },
        },
      },
      topicResults: { include: { topic: true } },
      adaptiveChoices: {
        include: { chosenQuestion: { include: { topic: true } } },
        orderBy: { chosenAt: "asc" },
      },
    },
  });

  const chunks: Buffer[] = [];
  const doc = new PDFDocument({ margin: 40, size: "A4", bufferPages: true });
  registerReadableFont(doc);

  doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
  const done = new Promise<Buffer>((resolve) =>
    doc.on("end", () => resolve(Buffer.concat(chunks))),
  );

  doc
    .fontSize(16)
    .fillColor("#0f172a")
    .text("Индивидуальный отчет по результатам технического тестирования", {
      align: "center",
    });
  doc
    .moveDown(0.8)
    .fontSize(9)
    .fillColor("#64748b")
    .text(`Дата формирования: ${new Date().toLocaleString("ru-RU")}`, {
      align: "right",
    });

  section(doc, "Кандидат и назначение");
  row(doc, "ФИО кандидата", session.candidate.fullName);
  row(doc, "Email", session.candidate.email);
  row(doc, "Телефон", session.candidate.phone);
  row(doc, "Специализация кандидата", session.candidate.specialization);
  row(doc, "Желаемый уровень", session.candidate.desiredLevel);
  row(doc, "Статус кандидата", session.candidate.status);
  row(doc, "Комментарий", session.candidate.comment);
  row(doc, "Резюме", session.candidate.resumeText);
  row(doc, "Компания-заказчик", session.vacancy.company.name);
  row(doc, "Вакансия", session.vacancy.title);
  row(doc, "Требования вакансии", session.vacancy.requirements);
  row(doc, "Тест", session.test.title);
  row(doc, "Описание теста", session.test.description);
  row(doc, "Дата начала", session.startedAt?.toLocaleString("ru-RU"));
  row(doc, "Дата завершения", session.completedAt?.toLocaleString("ru-RU"));

  section(doc, "Итоговый результат");
  if (session.result) {
    row(doc, "Итоговый процент", `${session.result.totalPercent}%`);
    row(
      doc,
      "Баллы",
      `${session.result.totalScore.toFixed(2)} из ${session.result.maxScore.toFixed(2)}`,
    );
    row(doc, "Предполагаемый уровень", session.result.calculatedLevel);
    row(
      doc,
      "Сильные стороны",
      asStringArray(session.result.strengths).join(", ") || "не выявлены",
    );
    row(
      doc,
      "Слабые стороны",
      asStringArray(session.result.weaknesses).join(", ") || "не выявлены",
    );
    row(doc, "Рекомендация", session.result.recommendation);
    if (session.result.suspiciousEventsCount > 2) {
      doc
        .moveDown(0.4)
        .fillColor("#b45309")
        .text("Достоверность результата требует дополнительной проверки.")
        .fillColor("#0f172a");
    }
  } else {
    doc.fontSize(10).text("Результат еще не рассчитан.");
  }

  section(doc, "Результаты по техническим темам");
  session.topicResults.forEach((result) => {
    row(
      doc,
      result.topic.title,
      `${Math.round(result.percent)}% (${result.score}/${result.maxScore}), mastery ${result.masteryScore.toFixed(2)}`,
    );
  });

  section(doc, "Подозрительная активность");
  row(doc, "Количество событий", session.suspiciousEvents.length);
  if (!session.suspiciousEvents.length) {
    doc.fontSize(10).text("События не зафиксированы.");
  }
  session.suspiciousEvents.forEach((event, index) => {
    doc
      .fontSize(9)
      .text(
        `${index + 1}. ${event.createdAt.toLocaleString("ru-RU")} — ${suspiciousEventLabel[event.type] ?? event.type}`,
      );
  });

  section(doc, "История адаптивного выбора");
  if (!session.adaptiveChoices.length) {
    doc.fontSize(10).text("История выбора не зафиксирована.");
  }
  session.adaptiveChoices.forEach((choice, index) => {
    doc
      .fontSize(9)
      .text(
        `${index + 1}. ${choice.chosenQuestion.topic.title}: ${choice.reason}; вопрос: ${choice.chosenQuestion.text}${
          choice.detectedGap ? `; пробел: ${choice.detectedGap}` : ""
        }`,
      );
  });

  doc.addPage();
  section(doc, "Ответы кандидата");
  session.answers.forEach((answer, index) => {
    const selectedIds = Array.isArray(answer.selectedOptionIds)
      ? answer.selectedOptionIds.map(String)
      : [];
    const selectedOptions = answer.question.options
      .filter((option) => selectedIds.includes(option.id))
      .map((option) => option.text);
    const candidateAnswer =
      answer.answerText || selectedOptions.join(", ") || "-";

    doc
      .fontSize(10)
      .fillColor("#0f172a")
      .text(`${index + 1}. ${answer.question.text}`);
    doc
      .fontSize(9)
      .fillColor("#475569")
      .text(
        `Тема: ${answer.question.topic.title}; сложность: ${answer.question.difficulty}; время: ${answer.timeSpentSec} сек.`,
      );
    if (answer.question.options.length > 0) {
      doc.text(
        `Варианты: ${answer.question.options
          .map((option) => `${option.isCorrect ? "✓ " : ""}${option.text}`)
          .join(" | ")}`,
      );
    }
    doc.fillColor("#0f172a").text(`Ответ кандидата: ${candidateAnswer}`);
    doc.text(
      `Правильность: ${answer.isCorrect ? "верно" : "неверно"}; балл: ${answer.score}/${answer.maxScore}`,
    );
    doc.moveDown(0.6);
  });

  section(doc, "Диагностический профиль открытых ответов");
  const diagnosticAnswers = session.answers.filter(
    (answer) => answer.diagnosticProfile,
  );
  if (!diagnosticAnswers.length) {
    doc
      .fontSize(10)
      .text("Диагностические профили открытых ответов отсутствуют.");
  }
  diagnosticAnswers.forEach((answer, index) => {
    const profile = answer.diagnosticProfile;
    if (!profile) return;
    doc
      .fontSize(10)
      .fillColor("#0f172a")
      .text(`${index + 1}. ${answer.question.text}`);
    row(doc, "Ответ", answer.answerText || "-");
    row(doc, "Раскрытые понятия", jsonList(profile.revealedConcepts));
    row(doc, "Нераскрытые элементы", jsonList(profile.missingElements));
    row(doc, "Выявленные ошибки", jsonList(profile.detectedErrors));
    row(doc, "Содержательные пробелы", jsonList(profile.detectedGaps));
    row(doc, "Полнота", `${Math.round(profile.completenessScore * 100)}%`);
    row(
      doc,
      "Экспертная проверка",
      profile.needsExpertReview ? "требуется" : "не требуется",
    );
    row(doc, "Заключение", profile.summary);
    doc.moveDown(0.6);
  });

  const pageCount = doc.bufferedPageRange().count;
  for (let i = 0; i < pageCount; i += 1) {
    doc.switchToPage(i);
    doc
      .fontSize(8)
      .fillColor("#94a3b8")
      .text(`АдапТест · страница ${i + 1} из ${pageCount}`, 40, 785, {
        align: "center",
      });
  }

  doc.end();
  return done;
}
