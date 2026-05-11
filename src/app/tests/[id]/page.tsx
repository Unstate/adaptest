export const dynamic = "force-dynamic";

import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/db";
import { labelValue } from "@/lib/labels";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const test = await prisma.test.findUniqueOrThrow({
    where: { id },
    include: {
      topics: {
        include: { questions: { include: { options: true } } },
        orderBy: { order: "asc" },
      },
    },
  });

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">{test.title}</h1>
        <div className="card space-y-2 p-4">
          <p>{test.description}</p>
          <p>
            {test.specialization} · {test.targetLevel} ·{" "}
            {labelValue(test.isActive)}
          </p>
        </div>
        {test.topics.map((topic) => (
          <section className="card p-4" key={topic.id}>
            <h2 className="font-semibold">
              {topic.order}. {topic.title}
            </h2>
            {topic.questions.map((question) => (
              <div className="border-b py-2 text-sm" key={question.id}>
                <p>
                  {question.text} · {question.type} · сложность{" "}
                  {question.difficulty} · вес {question.weight}
                </p>
                <p className="text-slate-500">
                  {question.options
                    .map(
                      (option) =>
                        `${option.isCorrect ? "✓ " : ""}${option.text}`,
                    )
                    .join(" | ")}
                </p>
              </div>
            ))}
          </section>
        ))}
      </div>
    </AppShell>
  );
}
