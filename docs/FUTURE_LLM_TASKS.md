# Future LLM Tasks

Адаптивный алгоритм: `src/lib/adaptive-engine.ts`. Расчет: `src/lib/scoring.ts`. Отчеты: `src/lib/reports.ts`, export: `src/lib/export.ts`. RBAC: `src/lib/rbac.ts`, `src/lib/auth.ts`. Новая роль добавляется в Prisma enum Role, seed и permissions. Новый тип вопроса добавляется в enum QuestionType и `evaluateAnswer`. PDF-шаблон меняется в `buildSessionPdf`. Реальный Bitrix подключать вместо mock API `/api/integrations/bitrix/check`.
