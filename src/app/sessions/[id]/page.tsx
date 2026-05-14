export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { SessionAutoRefresh } from "@/components/domain/session-auto-refresh";
import { prisma } from "@/lib/db";
import { labelValue, suspiciousEventLabel } from "@/lib/labels";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let session = await prisma.testSession.findUniqueOrThrow({
    where: { id },
    include: {
      candidate: true,
      vacancy: { include: { company: true } },
      test: true,
      answers: {
        include: { question: { include: { topic: true } } },
        orderBy: { createdAt: "asc" },
      },
      topicResults: { include: { topic: true } },
      result: true,
      suspiciousEvents: { orderBy: { createdAt: "desc" } },
    },
  });
  if (
    session.expiresAt < new Date() &&
    !["COMPLETED", "EXPIRED", "CANCELLED"].includes(session.status)
  ) {
    session = await prisma.testSession.update({
      where: { id: session.id },
      data: { status: "EXPIRED" },
      include: {
        candidate: true,
        vacancy: { include: { company: true } },
        test: true,
        answers: {
          include: { question: { include: { topic: true } } },
          orderBy: { createdAt: "asc" },
        },
        topicResults: { include: { topic: true } },
        result: true,
        suspiciousEvents: { orderBy: { createdAt: "desc" } },
      },
    });
  }
  const hasCheatingSignals = session.suspiciousEvents.length > 0;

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
          <p>Срок действия ссылки: {session.expiresAt.toLocaleString("ru-RU")}</p>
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
            <h2 className="font-semibold">Итоговый результат</h2>
            <p>
              {session.result.totalPercent}% · {session.result.calculatedLevel}
            </p>
            <p>{session.result.recommendation}</p>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card p-4">
            <h2 className="font-semibold">История адаптивного выбора</h2>
            {session.answers.map((answer, index) => (
              <p className="border-b py-2 text-sm" key={answer.id}>
                {index + 1}. {answer.question.topic.title}: сложность{" "}
                {answer.question.difficulty},{" "}
                {answer.isCorrect ? "верно" : "неверно"}, {answer.score}/
                {answer.maxScore}, {answer.timeSpentSec} сек.
              </p>
            ))}
            <div className="mt-3 space-y-1">
              {session.topicResults.map((result) => (
                <p className="text-sm" key={result.id}>
                  Освоение темы «{result.topic.title}»:{" "}
                  {result.masteryScore.toFixed(2)} · {result.percent}%
                </p>
              ))}
            </div>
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
