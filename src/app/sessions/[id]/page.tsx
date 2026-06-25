export const dynamic = "force-dynamic";

import Link from "next/link";
import { SessionAutoRefresh } from "@/components/domain/session-auto-refresh";
import { AppShell } from "@/components/layout/app-shell";
import { labelValue, suspiciousEventLabel } from "@/lib/labels";
import { prisma } from "@/lib/db";

function jsonList(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) return "-";
  return value
    .map((item) => {
      if (typeof item === "string") return item;
      const row = item as { text?: string; label?: string; id?: string };
      return String(row.text ?? row.label ?? row.id ?? "");
    })
    .filter(Boolean)
    .join(", ");
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const include = {
    candidate: true,
    vacancy: { include: { company: true } },
    test: true,
    answers: {
      include: {
        diagnosticProfile: true,
        question: { include: { topic: true } },
      },
      orderBy: { createdAt: "asc" as const },
    },
    topicResults: { include: { topic: true } },
    result: true,
    suspiciousEvents: { orderBy: { createdAt: "desc" as const } },
    adaptiveChoices: {
      include: { chosenQuestion: { include: { topic: true } } },
      orderBy: { chosenAt: "asc" as const },
    },
  };
  let session = await prisma.testSession.findUniqueOrThrow({
    where: { id },
    include,
  });
  if (
    session.expiresAt < new Date() &&
    !["COMPLETED", "EXPIRED", "CANCELLED"].includes(session.status)
  ) {
    session = await prisma.testSession.update({
      where: { id: session.id },
      data: { status: "EXPIRED" },
      include,
    });
  }
  const hasCheatingSignals = session.suspiciousEvents.length > 0;
  const diagnosticAnswers = session.answers.filter(
    (answer) => answer.diagnosticProfile,
  );

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">
          Тестовая сессия: {session.candidate.fullName}
        </h1>
        <SessionAutoRefresh status={session.status} />
        <div
          className={`card space-y-2 p-4 text-sm ${
            session.status === "EXPIRED" ? "border-red-300 bg-red-50" : ""
          }`}
        >
          <p>Статус: {labelValue(session.status)}</p>
          <p>
            Срок действия ссылки: {session.expiresAt.toLocaleString("ru-RU")}
          </p>
          {hasCheatingSignals && (
            <p className="font-medium text-red-700">
              Есть признаки списывания: зафиксирована подозрительная активность.
            </p>
          )}
          <p>
            Одноразовая ссылка:{" "}
            <Link
              className="text-blue-700 hover:text-blue-900"
              href={`/take/${session.token}`}
            >
              /take/{session.token}
            </Link>
          </p>
          <p>Компания: {session.vacancy.company.name}</p>
          <p>Вакансия: {session.vacancy.title}</p>
          <p>Тест: {session.test.title}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a className="btn" href={`/api/reports/session/${session.id}/pdf`}>
              Скачать PDF
            </a>
            <a
              className="btn secondary"
              href={`/api/reports/session/${session.id}/xlsx`}
            >
              Скачать XLSX
            </a>
            <a
              className="btn secondary"
              href={`/api/reports/session/${session.id}/csv`}
            >
              Скачать CSV
            </a>
          </div>
        </div>

        {session.result && (
          <div className="card space-y-2 p-4">
            <h2 className="font-semibold">Рекомендация</h2>
            <p>
              {session.result.totalPercent}% · {session.result.calculatedLevel}
            </p>
            <p>{session.result.recommendation}</p>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card p-4">
            <h2 className="font-semibold">Результаты по темам</h2>
            <div className="mt-3 space-y-1">
              {session.topicResults.map((result) => (
                <p className="text-sm" key={result.id}>
                  {result.topic.title}: {result.percent}% · освоение{" "}
                  {result.masteryScore.toFixed(2)}
                </p>
              ))}
              {!session.topicResults.length && (
                <p className="py-2 text-sm text-slate-500">
                  Результаты по темам пока не рассчитаны.
                </p>
              )}
            </div>
          </section>

          <section className="card p-4">
            <h2 className="font-semibold">История адаптивного выбора</h2>
            {session.adaptiveChoices.map((choice, index) => (
              <p className="border-b py-2 text-sm" key={choice.id}>
                {index + 1}. {choice.chosenQuestion.topic.title}:{" "}
                {choice.chosenQuestion.text} · {choice.reason}
                {choice.detectedGap ? ` · пробел: ${choice.detectedGap}` : ""}
              </p>
            ))}
            {!session.adaptiveChoices.length && (
              <p className="py-2 text-sm text-slate-500">
                История выбора пока не зафиксирована.
              </p>
            )}
          </section>
        </div>

        <section className="card p-4">
          <h2 className="font-semibold">
            Диагностический профиль открытого ответа
          </h2>
          {diagnosticAnswers.map((answer) => {
            const profile = answer.diagnosticProfile;
            if (!profile) return null;
            return (
              <div className="mt-3 border-t pt-3 text-sm" key={answer.id}>
                <p className="font-medium">{answer.question.text}</p>
                <p className="text-slate-600">
                  Ответ: {answer.answerText || "-"}
                </p>
                <p>Полнота: {Math.round(profile.completenessScore * 100)}%</p>
                <p>Раскрытые понятия: {jsonList(profile.revealedConcepts)}</p>
                <p>
                  Нераскрытые обязательные элементы:{" "}
                  {jsonList(profile.missingElements)}
                </p>
                <p>
                  Выявленные типовые ошибки: {jsonList(profile.detectedErrors)}
                </p>
                <p>Содержательные пробелы: {jsonList(profile.detectedGaps)}</p>
                <p>
                  Экспертная проверка:{" "}
                  {profile.needsExpertReview ? "требуется" : "не требуется"}
                </p>
                <p>Заключение: {profile.summary}</p>
              </div>
            );
          })}
          {!diagnosticAnswers.length && (
            <p className="py-2 text-sm text-slate-500">
              Диагностические профили открытых ответов пока не сформированы.
            </p>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card p-4">
            <h2 className="font-semibold">Ответы кандидата</h2>
            {session.answers.map((answer, index) => (
              <p className="border-b py-2 text-sm" key={answer.id}>
                {index + 1}. {answer.question.topic.title}: сложность{" "}
                {answer.question.difficulty},{" "}
                {answer.isCorrect ? "верно" : "неверно"}, {answer.score}/
                {answer.maxScore}, {answer.timeSpentSec} сек.
              </p>
            ))}
          </section>

          <section className="card p-4">
            <h2 className="font-semibold">Подозрительная активность</h2>
            {session.suspiciousEvents.map((event) => (
              <p className="border-b py-2 text-sm" key={event.id}>
                {event.createdAt.toLocaleString("ru-RU")} ·{" "}
                {suspiciousEventLabel[event.type] ?? event.type}
              </p>
            ))}
            {!session.suspiciousEvents.length && (
              <p className="py-2 text-sm text-slate-500">
                Событий не зафиксировано
              </p>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
