# Описание ключевого функционала системы «АдапТест» для построения блок-схем

Документ подготовлен по фактически найденным исходным файлам проекта. Исходный код приложения не изменялся. Если элемент заявлен в предметной области, но не найден в коде, это указано явно.

## 1. Общая архитектура проекта

### Стек технологий

- Next.js App Router, React, TypeScript: страницы и API-маршруты находятся в `src/app`.
- Prisma ORM: схема данных описана в `prisma/schema.prisma`, клиент Prisma инициализируется в `src/lib/db.ts`.
- PostgreSQL: подключается через `DATABASE_URL`; Docker-конфигурация находится в `docker-compose.yml`.
- Tailwind CSS: глобальные стили `src/app/globals.css`, конфигурация `tailwind.config.js`, `postcss.config.js`.
- JWT-cookie авторизация: функции `createToken`, `readUser`, `requireUser` находятся в `src/lib/auth.ts`.
- bcrypt: хеширование и проверка паролей в `src/lib/auth.ts`.
- PDFKit: генерация PDF-отчета в `src/lib/reports.ts`.
- ExcelJS: XLSX-экспорт в `src/lib/export.ts`.
- PapaParse и `xlsx`: импорт CSV/XLSX в `src/lib/import.ts`.
- lucide-react: иконки в клиентских компонентах, например `src/app/login/page.tsx`, `src/components/domain/entity-page.tsx`, `src/components/domain/test-editor.tsx`.

### Frontend/backend части

- Frontend реализован страницами App Router:
  - главная панель: `src/app/page.tsx`;
  - вход: `src/app/login/page.tsx`;
  - справочники и списки: `src/app/companies/page.tsx`, `src/app/vacancies/page.tsx`, `src/app/candidates/page.tsx`, `src/app/tests/page.tsx`, `src/app/sessions/page.tsx`;
  - карточки: `src/app/candidates/[id]/page.tsx`, `src/app/vacancies/[id]/page.tsx`, `src/app/companies/[id]/page.tsx`, `src/app/users/[id]/page.tsx`, `src/app/sessions/[id]/page.tsx`;
  - редактор теста: `src/app/tests/[id]/page.tsx` + `src/components/domain/test-editor.tsx`;
  - прохождение теста кандидатом: `src/app/take/[token]/page.tsx`;
  - импорт: `src/app/import/page.tsx` + `src/components/domain/import-client.tsx`;
  - аналитика: `src/app/analytics/page.tsx`;
  - журнал: `src/app/logs/page.tsx`;
  - обслуживание: `src/app/maintenance/page.tsx`.
- Backend реализован API-маршрутами `src/app/api/**/route.ts`.
- Общие серверные библиотеки находятся в `src/lib`:
  - `src/lib/auth.ts` - авторизация, JWT, проверка роли;
  - `src/lib/rbac.ts` - матрица прав;
  - `src/lib/crud.ts` - фабрики CRUD-маршрутов;
  - `src/lib/adaptive-engine.ts` - выбор следующего вопроса;
  - `src/lib/scoring.ts` - проверка ответа и расчет результата;
  - `src/lib/suspicious-events.ts` - фиксация подозрительной активности;
  - `src/lib/import.ts` - парсинг и валидация импорта;
  - `src/lib/export.ts` - CSV/XLSX;
  - `src/lib/reports.ts` - PDF-отчет;
  - `src/lib/delete-entity.ts` - каскадное удаление бизнес-сущностей.

### Структура каталогов

- `src/app` - страницы и API-маршруты Next.js.
- `src/components/domain` - крупные клиентские компоненты предметной области: универсальная страница сущности, редактор тестов, клиент импорта, список сессий.
- `src/components/layout` - оболочка приложения и навигация.
- `src/components/ui` - UI-компоненты, найден компонент уведомлений `Toast`.
- `src/lib` - серверные и общие функции.
- `prisma` - Prisma-схема, миграции и seed.
- `scripts` - найден скрипт `scripts/create-adaptive-demo-test.js`.
- `docs` - существующая документация и созданный текущий файл.

### Точка входа приложения

- Корневой layout: `src/app/layout.tsx`.
- Главная страница авторизованного пользователя: `src/app/page.tsx`.
- Страница входа: `src/app/login/page.tsx`.
- Оболочка внутренних страниц: `src/components/layout/app-shell.tsx`.
- Публичная страница кандидата по токену: `src/app/take/[token]/page.tsx`.

### Основные конфигурационные файлы

- `package.json` - зависимости и команды запуска.
- `next.config.mjs` - конфигурация Next.js.
- `tsconfig.json` - TypeScript.
- `eslint.config.mjs` - ESLint.
- `tailwind.config.js`, `postcss.config.js` - CSS.
- `prisma/schema.prisma` - схема БД.
- `docker-compose.yml` - PostgreSQL.
- `.env.example` - пример переменных окружения.

### Запуск проекта

Команды указаны в `package.json` и `README.md`:

- `npm install` - установка зависимостей;
- `docker compose up -d` - запуск PostgreSQL из `docker-compose.yml`;
- `npx prisma migrate dev` - применение миграций;
- `npx prisma db seed` - наполнение демо-данными из `prisma/seed.ts`;
- `npm run dev` - запуск dev-сервера Next.js;
- `npm run build` - production-сборка;
- `npm run start` - запуск собранного приложения;
- `npm run lint` - ESLint;
- `npm run typecheck` - TypeScript-проверка.

### Внешние сервисы и базы данных

- PostgreSQL используется как основная БД, схема задана в `prisma/schema.prisma`, подключение в `src/lib/db.ts`.
- Bitrix-интеграция как реальная внешняя интеграция не найдена. Найден только mock/check API `src/app/api/integrations/bitrix/check/route.ts`, который после авторизации возвращает успешный тестовый ответ.
- Резервное копирование реализовано частично: найден mock-check `src/app/api/maintenance/backup-check/route.ts`, который пишет событие `BACKUP_MOCK` в `AuditLog`.

### Важные переменные окружения

Файл: `.env.example`.

- `DATABASE_URL` - строка подключения PostgreSQL, используется Prisma datasource в `prisma/schema.prisma`.
- `JWT_SECRET` - секрет подписи JWT в `src/lib/auth.ts`; если не задан, используется `"dev-secret"`.
- `NEXT_PUBLIC_APP_URL` - публичный URL приложения; прямое использование в найденных исходниках не обнаружено.

## 2. Основные сущности данных

Все модели данных реализованы в `prisma/schema.prisma`.

### User

- Назначение: внутренний пользователь системы.
- Поля: `id`, `fullName`, `email`, `passwordHash`, `role`, `isActive`, `createdAt`, `updatedAt`.
- Связи: `sessionsCreated` с `TestSession`, `auditLogs` с `AuditLog`.
- Использование: авторизация `src/app/api/auth/login/route.ts`, RBAC `src/lib/auth.ts`, управление пользователями `src/app/api/users/route.ts`, `src/app/api/users/[id]/route.ts`, UI `src/app/users/page.tsx`, `src/app/users/[id]/page.tsx`.

### Role

- Тип: enum в `prisma/schema.prisma`.
- Значения: `ADMIN`, `SUPERUSER`, `RESOURCE_HEAD`, `RESOURCE_MANAGER`, `JUNIOR_MANAGER`, `RESOURCE_ADMIN`, `EXPERT`, `CANDIDATE`.
- Назначение: разграничение доступа.
- Использование: `src/lib/rbac.ts`, `src/lib/auth.ts`, `src/components/layout/app-shell.tsx`, страницы списков через `hasRole`.

### Company

- Назначение: компания-заказчик.
- Поля: `id`, `name`, `inn`, `contactPerson`, `email`, `phone`, `comment`, `isArchived`, `createdAt`, `updatedAt`.
- Связи: `vacancies`.
- Использование: API `src/app/api/companies/route.ts`, `src/app/api/companies/[id]/route.ts`, UI `src/app/companies/page.tsx`, `src/app/companies/[id]/page.tsx`, импорт `src/app/api/import/candidates/route.ts`, отчеты `src/lib/reports.ts`.

### Vacancy

- Назначение: вакансия компании.
- Поля: `id`, `companyId`, `title`, `specialization`, `level`, `requirements`, `status`, `createdAt`, `updatedAt`.
- Связи: `company`, `candidates`, `sessions`.
- Ограничение: `@@unique([companyId, title])`.
- Использование: API `src/app/api/vacancies/route.ts`, `src/app/api/vacancies/[id]/route.ts`, UI `src/app/vacancies/page.tsx`, `src/app/vacancies/[id]/page.tsx`, создание сессии `src/app/api/sessions/route.ts`, импорт `src/app/api/import/candidates/route.ts`.

### Candidate

- Назначение: кандидат на вакансию.
- Поля: `id`, `fullName`, `email`, `phone`, `resumeText`, `specialization`, `desiredLevel`, `status`, `comment`, `vacancyId`, `createdAt`, `updatedAt`.
- Связи: `vacancy`, `sessions`.
- Использование: API `src/app/api/candidates/route.ts`, `src/app/api/candidates/[id]/route.ts`, UI `src/app/candidates/page.tsx`, `src/app/candidates/[id]/page.tsx`, создание тестовой сессии `src/app/api/sessions/route.ts`, страница прохождения `src/app/take/[token]/page.tsx`.

### Test

- Назначение: тест по специализации и уровню.
- Поля: `id`, `title`, `description`, `specialization`, `targetLevel`, `isActive`, `createdAt`, `updatedAt`.
- Связи: `topics`, `sessions`.
- Использование: API `src/app/api/tests/route.ts`, `src/app/api/tests/[id]/route.ts`, редактор `src/components/domain/test-editor.tsx`, прохождение теста `src/app/api/take/[token]/start/route.ts`.

### Topic

- Назначение: тема/категория внутри теста.
- Поля: `id`, `testId`, `title`, `description`, `order`, `isRequired`, `createdAt`, `updatedAt`.
- Связи: `test`, `questions`, `results`.
- Использование: API `src/app/api/topics/route.ts`, `src/app/api/topics/[id]/route.ts`, редактор `src/components/domain/test-editor.tsx`, адаптивный выбор `src/lib/adaptive-engine.ts`, расчет результатов `src/lib/scoring.ts`.

### Question

- Назначение: вопрос теста.
- Поля: `id`, `topicId`, `text`, `type`, `difficulty`, `weight`, `timeLimitSec`, `referenceAnswer`, `keywords`, `isActive`, `createdAt`, `updatedAt`.
- Связи: `topic`, `options`, `answers`, `suspiciousEvents`.
- Типы: `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TEXT`.
- Использование: API `src/app/api/questions/route.ts`, `src/app/api/questions/[id]/route.ts`, редактор `src/components/domain/test-editor.tsx`, проверка ответа `src/lib/scoring.ts`, выбор следующего вопроса `src/lib/adaptive-engine.ts`.

### AnswerOption

- Назначение: вариант ответа для вопроса с выбором.
- Поля: `id`, `questionId`, `text`, `isCorrect`, `order`.
- Связи: `question`.
- Использование: создание/редактирование вопросов `src/app/api/questions/route.ts`, `src/app/api/questions/[id]/route.ts`, проверка ответов `src/lib/scoring.ts`, отображение кандидату `src/app/take/[token]/page.tsx`.

### TestSession

- Назначение: назначенная кандидату попытка прохождения теста и одноразовая ссылка.
- Поля: `id`, `candidateId`, `vacancyId`, `testId`, `token`, `tempPasswordHash`, `status`, `expiresAt`, `startedAt`, `completedAt`, `createdById`, `createdAt`, `updatedAt`.
- Связи: `candidate`, `vacancy`, `test`, `createdBy`, `answers`, `topicResults`, `result`, `suspiciousEvents`, `auditLogs`, `reports`.
- Использование: API `src/app/api/sessions/route.ts`, `src/app/api/sessions/[id]/route.ts`, `src/app/api/take/[token]/*`, UI `src/components/domain/sessions-client.tsx`, `src/app/sessions/[id]/page.tsx`.

### CandidateAnswer

- Назначение: сохраненный ответ кандидата.
- Поля: `id`, `sessionId`, `questionId`, `answerText`, `selectedOptionIds`, `isCorrect`, `correctnessCoefficient`, `score`, `maxScore`, `timeSpentSec`, `createdAt`.
- Связи: `session`, `question`.
- Использование: сохранение ответа `src/app/api/take/[token]/answer/route.ts`, `src/app/api/sessions/[id]/answer/route.ts`, расчет результата `src/lib/scoring.ts`, отчет `src/lib/reports.ts`.

### TopicResult

- Назначение: агрегированный результат по теме.
- Поля: `id`, `sessionId`, `topicId`, `score`, `maxScore`, `percent`, `masteryScore`.
- Связи: `session`, `topic`.
- Ограничение: `@@unique([sessionId, topicId])`.
- Использование: обновление после ответа `src/app/api/take/[token]/answer/route.ts`, `src/app/api/sessions/[id]/answer/route.ts`, выбор следующего вопроса `src/lib/adaptive-engine.ts`, отображение `src/app/sessions/[id]/page.tsx`.

### TestResult

- Назначение: итоговый результат тестирования.
- Поля: `id`, `sessionId`, `totalScore`, `maxScore`, `totalPercent`, `calculatedLevel`, `strengths`, `weaknesses`, `recommendation`, `suspiciousEventsCount`, `createdAt`, `updatedAt`.
- Связи: `session`.
- Использование: расчет `src/lib/scoring.ts`, сохранение `src/app/api/take/[token]/answer/route.ts`, ручное завершение/перерасчет `src/app/api/sessions/[id]/complete/route.ts`, отчеты `src/lib/reports.ts`.

### SuspiciousEvent

- Назначение: событие подозрительной активности кандидата.
- Поля: `id`, `sessionId`, `questionId`, `type`, `metadata`, `userAgent`, `ipAddress`, `createdAt`.
- Связи: `session`, `question`.
- Типы: `BLUR_WINDOW`, `COPY_ATTEMPT`, `PASTE_ATTEMPT`, `TIME_EXCEEDED`, `TAB_CLOSE_ATTEMPT`, `TEST_CLOSED`, `REUSE_TOKEN_ATTEMPT`.
- Использование: клиент `src/app/take/[token]/page.tsx`, API `src/app/api/take/[token]/event/route.ts`, функция `src/lib/suspicious-events.ts`, результаты `src/lib/scoring.ts`.

### AuditLog

- Назначение: журнал действий.
- Поля: `id`, `userId`, `sessionId`, `action`, `entityType`, `entityId`, `metadata`, `createdAt`.
- Связи: `user`, `session`.
- Использование: `src/lib/auth.ts`, `src/lib/crud.ts`, `src/lib/audit.ts`, API создания/изменения сущностей, `src/app/api/logs/route.ts`, `src/app/logs/page.tsx`.

### GeneratedReport

- Назначение: запись о сформированном отчете.
- Поля: `id`, `sessionId`, `type`, `fileName`, `createdAt`.
- Связи: `session`.
- Использование: PDF API `src/app/api/reports/session/[id]/pdf/route.ts`. Для CSV/XLSX сохранение `GeneratedReport` не найдено.

## 3. Роли пользователей и разграничение доступа

### Реально реализованные роли

Роли заданы enum `Role` в `prisma/schema.prisma` и матрицей `permissions` в `src/lib/rbac.ts`:

- `ADMIN`;
- `SUPERUSER`;
- `RESOURCE_HEAD`;
- `RESOURCE_MANAGER`;
- `JUNIOR_MANAGER`;
- `RESOURCE_ADMIN`;
- `EXPERT`;
- `CANDIDATE`.

Роль `CANDIDATE` есть в enum, но вход кандидата через `/login` как внутреннего пользователя не реализован. Кандидат проходит тест по токену `/take/[token]` без JWT.

### Авторизация и аутентификация

- Файл: `src/app/api/auth/login/route.ts`.
- Входные данные: JSON `{ email, password }`.
- Алгоритм:
  1. По email ищется пользователь `prisma.user.findUnique`.
  2. Проверяется `user.isActive`.
  3. Проверяется пароль через `verifyPassword` из `src/lib/auth.ts`.
  4. При ошибке создается `AuditLog` с `LOGIN_FAILED`.
  5. При успехе создается JWT через `createToken`.
  6. Cookie `adaptest_session` записывается с `httpOnly`, `sameSite: "lax"`, сроком `8 * 60 * 60`.
  7. Создается `AuditLog` с `LOGIN`.
- Результат: `{ ok: true, user: { id, email, fullName, role } }` или `401`.

- Файл: `src/lib/auth.ts`.
- Функции:
  - `hashPassword(password)` - bcrypt hash;
  - `verifyPassword(password, hash)` - bcrypt compare;
  - `createToken(user)` - JWT HS256 на 8 часов;
  - `readUser()` - чтение и проверка cookie `adaptest_session`;
  - `requireUser(allowed?)` - обязательная авторизация и проверка роли;
  - `authError(error)` - унифицированный ответ `401`, `403`, `400`, `500`.

### Проверки доступа

| Файл | Функция/компонент | Входные данные | Результат проверки |
|---|---|---|---|
| `src/lib/auth.ts` | `requireUser(allowed?)` | Cookie JWT, массив разрешенных ролей | Возвращает пользователя, либо бросает `401`/`403`; при `403` пишет `ACCESS_DENIED` |
| `src/lib/rbac.ts` | `hasRole(role, allowed)` | Роль пользователя, список ролей | `true`/`false` для UI |
| `src/components/layout/app-shell.tsx` | `AppShell` | `readUser()`, `permissions` | Показывает пункты меню по роли |
| `src/app/page.tsx` | `Dashboard` | `readUser()` | Неавторизованный пользователь перенаправляется на `/login` |
| `src/app/api/users/route.ts` | `POST = createRoute(..., permissions.users)` | JWT пользователя | Создание пользователя только `ADMIN` |
| `src/app/api/logs/route.ts` | `GET` | JWT пользователя | Журнал доступен `ADMIN`, `SUPERUSER`, `RESOURCE_HEAD` |
| `src/app/api/import/candidates/route.ts` | `POST` | JWT пользователя | Импорт доступен `ADMIN`, `SUPERUSER`, `RESOURCE_MANAGER`, `RESOURCE_ADMIN` |
| `src/app/api/questions/route.ts` | `POST` | JWT пользователя | Создание вопроса доступно `ADMIN`, `EXPERT` |
| `src/app/api/questions/[id]/route.ts` | `PATCH`, `DELETE` | JWT пользователя | Изменение/деактивация вопроса доступны `ADMIN`, `EXPERT` |
| `src/app/api/topics/[id]/route.ts` | `PATCH`, `DELETE` | JWT пользователя | Изменение/удаление темы доступны `ADMIN`, `EXPERT` |
| `src/app/api/sessions/route.ts` | `POST` | JWT пользователя | Создание сессии доступно `ADMIN`, `RESOURCE_MANAGER`, `RESOURCE_ADMIN` |
| `src/app/api/maintenance/backup-check/route.ts` | `POST` | JWT пользователя | Mock backup доступен `ADMIN`, `SUPERUSER` |

### Функции по ролям

- `ADMIN`: управление пользователями, компаниями, вакансиями, кандидатами, тестами, темами, вопросами, сессиями, просмотр аналитики, импорт, журнал, обслуживание.
- `SUPERUSER`: просмотр большинства данных, импорт, журнал, аналитика, обслуживание; создание тестов не разрешено по `permissions.testsWrite`.
- `RESOURCE_HEAD`: просмотр результатов, аналитики и журнала; запись в кандидатов/сессии не разрешена.
- `RESOURCE_MANAGER`: работа с кандидатами, вакансиями, сессиями, просмотр тестов и аналитики, импорт.
- `JUNIOR_MANAGER`: запись кандидатов разрешена; создание сессий не разрешено.
- `RESOURCE_ADMIN`: компании, вакансии, кандидаты, сессии, импорт, аналитика.
- `EXPERT`: управление тестами, темами и вопросами.
- `CANDIDATE`: внутренняя роль есть в БД, но фактический сценарий кандидата реализован через токен `/take/[token]`.

## 4. Подсистема сбора данных

### Создание кандидата

- Пользовательский сценарий: внутренний пользователь открывает `/candidates`, заполняет форму, нажимает «Создать».
- Frontend:
  - `src/app/candidates/page.tsx` задает поля и права;
  - `src/components/domain/entity-page.tsx` реализует форму, поиск, фильтры, валидацию и отправку.
- Backend:
  - `POST /api/candidates`;
  - файл `src/app/api/candidates/route.ts`;
  - функция `POST`.
- Входные данные: `fullName`, `email`, `phone`, `specialization`, `desiredLevel`, `status`, опционально `vacancyId`.
- Проверки:
  - на frontend: обязательность полей, email regex, телефон через `formatRussianPhone` и `isRussianPhone` из `src/lib/phone.ts`;
  - на backend: `requireUser(permissions.candidatesWrite)`, фильтрация пустых значений.
- Действия в БД:
  - `prisma.candidate.create`;
  - `prisma.auditLog.create` с `CREATE`, `Candidate`.
- Выходные данные: созданный `Candidate`, HTTP `201`.
- Ошибки: `401`, `403`, Prisma-ошибки, ошибки валидации frontend.

### Импорт кандидатов из файлов

- Реализовано частично как CSV/XLSX импорт кандидатов, компаний и вакансий.
- Frontend:
  - страница `src/app/import/page.tsx`;
  - клиент `src/components/domain/import-client.tsx`.
- Backend:
  - `POST /api/import/candidates`;
  - файл `src/app/api/import/candidates/route.ts`.
- Функции:
  - `parseImportFile(file)` в `src/lib/import.ts`;
  - `validateRow(row, index)` в `src/lib/import.ts`;
  - `formatRussianPhone`, `isRussianPhone` в `src/lib/phone.ts`.
- Формат строк: `company_name`, `vacancy_title`, `specialization`, `level`, `candidate_full_name`, `candidate_email`, `candidate_phone`, `resume`, `status`.
- Алгоритм:
  1. Пользователь выбирает `.csv` или `.xlsx`.
  2. Клиент отправляет `multipart/form-data`.
  3. API проверяет роль `permissions.import`.
  4. Файл парсится через `XLSX.read` или `Papa.parse`.
  5. Каждая строка валидируется: обязательные поля и российский телефон.
  6. Компания создается/обновляется через `prisma.company.upsert`.
  7. Вакансия создается через `upsert`, при ошибке fallback на `prisma.vacancy.create`.
  8. Кандидат создается через `prisma.candidate.create`.
  9. В журнал пишется `IMPORT`.
- Выходные данные: `{ total, success, report }`.
- Ошибки: нет файла (`400`), недостаточно прав, невалидные строки попадают в `report` и не сохраняются.

### Получение данных из внешних систем

- Реальная загрузка из внешних систем не найдена.
- Найден mock Bitrix:
  - страница `src/app/integrations/bitrix/page.tsx`;
  - клиент `src/components/domain/bitrix-client.tsx`;
  - API `src/app/api/integrations/bitrix/check/route.ts`.
- Поведение: после `requireUser()` возвращает `{ ok: true, message: ... }`.

## 5. Подсистема управления тестами

### Создание теста

- Путь пользователя: `/tests`.
- Frontend: `src/app/tests/page.tsx`, `src/components/domain/entity-page.tsx`.
- API: `POST /api/tests`, файл `src/app/api/tests/route.ts`.
- Функции: `createRoute("test", "Test", permissions.testsWrite)` из `src/lib/crud.ts`.
- Входные данные: `title`, `description`, `specialization`, `targetLevel`.
- Проверки:
  - frontend: обязательность и длина `title`;
  - backend: `requireUser(["ADMIN", "EXPERT"])`.
- БД: создается `Test`, пишется `AuditLog CREATE`.
- Ошибки: `401`, `403`, Prisma-ошибки.

### Редактирование и удаление теста

- Путь: `/tests/[id]`.
- Frontend: `src/app/tests/[id]/page.tsx`, `src/components/domain/test-editor.tsx`.
- API:
  - `PATCH /api/tests/[id]`, файл `src/app/api/tests/[id]/route.ts`;
  - `DELETE /api/tests/[id]`, тот же файл.
- Функции: `patchRoute`, `deleteRoute` из `src/lib/crud.ts`.
- БД:
  - PATCH обновляет `Test`;
  - DELETE вызывает `deleteEntity("test", id)` и физически удаляет тест после удаления связанных сессий через `src/lib/delete-entity.ts`.
- Ограничение: только `ADMIN`, `EXPERT`.

### Создание, редактирование и удаление темы

- Путь: `/tests/[id]`.
- Frontend: `TestEditor` в `src/components/domain/test-editor.tsx`.
- API:
  - `POST /api/topics`, файл `src/app/api/topics/route.ts`;
  - `PATCH /api/topics/[id]`, `DELETE /api/topics/[id]`, файл `src/app/api/topics/[id]/route.ts`.
- Входные данные: `testId`, `title`, `description`, `order`, `isRequired`.
- Проверки:
  - frontend: `title` 3-100 символов, `description` до 500, `order` целое от 1;
  - backend: `requireUser(permissions.testsWrite)`.
- Удаление:
  - перед удалением считаются `topicResult` и `candidateAnswer`;
  - если тема использовалась, возвращается `409`;
  - иначе `prisma.topic.delete`.

### Создание, редактирование и удаление вопроса

- Путь: `/tests/[id]`.
- Frontend: `src/components/domain/test-editor.tsx`.
- API:
  - `POST /api/questions`, файл `src/app/api/questions/route.ts`;
  - `PATCH /api/questions/[id]`, `DELETE /api/questions/[id]`, файл `src/app/api/questions/[id]/route.ts`.
- Входные данные: `topicId`, `text`, `type`, `difficulty`, `weight`, `timeLimitSec`, `referenceAnswer`, `keywords`, `options`, `isActive`.
- Проверки frontend:
  - текст вопроса 3-500;
  - сложность целая 1-5;
  - вес 0.1-5;
  - время ответа минимум 10 секунд;
  - для вариантов минимум 2 и максимум 10;
  - корректные индексы правильных вариантов;
  - для `SINGLE_CHOICE` только один правильный вариант;
  - для `TEXT` требуется эталонный ответ минимум 3 символа.
- Проверки backend:
  - роль `ADMIN` или `EXPERT`;
  - вес ограничивается `0.1..5`;
  - `difficulty`, `timeLimitSec` приводятся к числам.
- Удаление вопроса: фактически не физическое удаление, а деактивация `isActive: false`.
- Связывание: вопрос связан с темой через `topicId`; тест связан с вопросом через `Topic.testId`.

## 6. Генерация ссылки на тестирование

- Кто может создать: `ADMIN`, `RESOURCE_MANAGER`, `RESOURCE_ADMIN`.
- UI:
  - страница `/sessions`, файл `src/app/sessions/page.tsx`;
  - компонент `src/components/domain/sessions-client.tsx`.
- API:
  - `POST /api/sessions`;
  - файл `src/app/api/sessions/route.ts`.
- Входные данные: `candidateId`, `vacancyId`, `testId`, `expiresAt`.
- Алгоритм:
  1. UI загружает списки кандидатов, вакансий, тестов через `/api/candidates`, `/api/vacancies`, `/api/tests`.
  2. Пользователь выбирает кандидата, вакансию, тест и срок действия ссылки.
  3. Frontend проверяет обязательность полей и будущую дату `expiresAt`.
  4. API проверяет `requireUser(permissions.sessionsWrite)`.
  5. API проверяет формат `expiresAt` regex `YYYY-MM-DDTHH:mm`.
  6. Если дата пустая, используется `Date.now() + 7 * 86400000`.
  7. Если дата невалидна или не в будущем, возвращается `400`.
  8. Создается токен `crypto.randomBytes(24).toString("hex")`.
  9. Создается `TestSession` со статусом `CREATED`.
  10. Кандидат обновляется в статус `TEST_ASSIGNED`.
  11. В журнал пишется `CREATE TestSession`.
  12. API возвращает созданную сессию и `takeUrl: /take/{token}`.
  13. Frontend копирует абсолютную ссылку в clipboard.
- Хранение токена: поле `TestSession.token`, уникальное в `prisma/schema.prisma`.
- Срок действия: поле `TestSession.expiresAt`.
- Повторное открытие:
  - если статус `COMPLETED`, API `GET /api/take/[token]` пишет `REUSE_TOKEN_ATTEMPT` и возвращает `{ completed: true, message }`;
  - если статус `CANCELLED`, возвращает `409`;
  - если срок истек, статус обновляется на `EXPIRED`, возвращается `410`.
- Невалидная ссылка: `GET /api/take/[token]` возвращает `404`.

## 7. Подсистема проведения тестирования

### Открытие ссылки и проверка валидности

- Frontend: `src/app/take/[token]/page.tsx`.
- API: `GET /api/take/[token]`, файл `src/app/api/take/[token]/route.ts`.
- Вход: `token` из URL.
- До шага: существует или не существует `TestSession`.
- После шага:
  - валидная сессия возвращается с `candidate`, `vacancy`, `test`, `result`;
  - невалидная ссылка дает `404`;
  - завершенная сессия дает `completed: true` и фиксирует `REUSE_TOKEN_ATTEMPT`;
  - просроченная сессия становится `EXPIRED`.

### Старт теста

- Frontend: функция `start()` в `src/app/take/[token]/page.tsx`.
- API: `POST /api/take/[token]/start`, файл `src/app/api/take/[token]/start/route.ts`.
- Вход: `token`.
- Состояние до: `TestSession.status` обычно `CREATED`.
- Алгоритм:
  1. Загружается сессия с тестом, темами, вопросами, ответами и `topicResults`.
  2. Проверяется `COMPLETED`, `CANCELLED`, `expiresAt`.
  3. Сессия обновляется: `status = IN_PROGRESS`, `startedAt = прежнее значение или new Date`.
  4. Выбирается первый вопрос через `chooseNextQuestion`.
  5. Пишется `AuditLog TEST_STARTED`.
- Выход: `{ session, nextQuestion }`.

### Отображение вопроса

- Frontend: `src/app/take/[token]/page.tsx`.
- Вопрос содержит `id`, `text`, `type`, `difficulty`, `timeLimitSec`, `options`.
- Для `SINGLE_CHOICE` отображаются radio input.
- Для `MULTIPLE_CHOICE` отображаются checkbox input.
- Для `TEXT` отображается textarea.
- Кнопка ответа активна только если выбран вариант или текст не пустой.

### Отправка и сохранение ответа

- Frontend: функция `answer()` в `src/app/take/[token]/page.tsx`.
- API: `POST /api/take/[token]/answer`, файл `src/app/api/take/[token]/answer/route.ts`.
- Вход: `questionId`, `selectedOptionIds`, `answerText`, `timeSpentSec`.
- Алгоритм:
  1. По токену загружается сессия.
  2. Проверяется, что статус не `COMPLETED` и не `CANCELLED`.
  3. Загружается вопрос с вариантами и темой.
  4. Ответ проверяется функцией `evaluateAnswer`.
  5. Максимальный балл считается как `question.weight * question.difficulty`.
  6. Создается `CandidateAnswer`.
  7. Обновляется `TopicResult` через `updateMastery`.
  8. Загружается обновленная сессия с ответами.
  9. Выбирается следующий вопрос через `chooseNextQuestion`.
  10. Если следующего вопроса нет, рассчитывается итог через `calculateResult`, сохраняется `TestResult`, сессия становится `COMPLETED`, кандидат получает `TEST_COMPLETED`, пишется `TEST_COMPLETED`.
- Выход: `{ answer, nextQuestion, completed }`.

### Адаптивный подбор вопросов

- Реализован в виде эвристики, не найдена ML/IRT-модель.
- Файл: `src/lib/adaptive-engine.ts`.
- Функции:
  - `updateMastery(current, correct, difficulty)`;
  - `targetDifficulties(mastery)`;
  - `chooseNextQuestion(input)`.
- Данные выбора:
  - темы теста с вопросами;
  - уже данные ответы;
  - текущие `TopicResult.masteryScore`;
  - активность вопроса `isActive`;
  - сложность `difficulty`;
  - обязательность темы `isRequired`;
  - порядок темы `order`;
  - лимит вопросов `maxQuestions`, по умолчанию 10.
- Алгоритм `chooseNextQuestion`:
  1. Если число ответов >= `maxQuestions`, вернуть `null`.
  2. Сформировать множество уже заданных вопросов.
  3. Отсортировать темы по `order`.
  4. Оставить темы, где есть активные незаданные вопросы.
  5. Посчитать количество ответов по темам.
  6. Выбрать первую обязательную тему, где дано меньше 2 ответов; если такой нет, выбрать первую активную тему.
  7. Получить `masteryScore` темы из `TopicResult`.
  8. Если mastery нет и последний ответ был в этой теме, вычислить mastery от 0.5 через `updateMastery`.
  9. Если это первый вопрос, целевые сложности `[2, 3]`; иначе целевые сложности по `targetDifficulties`.
  10. Найти активный незаданный вопрос выбранной темы с точным попаданием в целевую сложность.
  11. Если точного нет, выбрать ближайший по сложности.
  12. Если кандидатов нет, вернуть `null`.
- `targetDifficulties`:
  - mastery < 0.35: `[1, 2]`;
  - mastery < 0.7: `[3]`;
  - иначе `[4, 5]`.
- `updateMastery`:
  - delta = `(0.15 * difficulty) / 3`;
  - при правильном ответе mastery увеличивается;
  - при неправильном уменьшается;
  - результат ограничивается `[0, 1]`.

## 8. Алгоритм проверки ответов

- Файл: `src/lib/scoring.ts`.
- Функция: `evaluateAnswer(question, payload)`.

### Поддерживаемые типы вопросов

- `SINGLE_CHOICE`;
- `MULTIPLE_CHOICE`;
- `TEXT`.

### Проверка SINGLE_CHOICE

- Правильный ответ хранится в `AnswerOption.isCorrect`.
- Берется первый правильный вариант `question.options.find((o) => o.isCorrect)?.id`.
- Ответ считается правильным, если `payload.selectedOptionIds[0]` совпадает с этим id.
- Коэффициент: `1` или `0`.
- Частичная правильность не реализована.

### Проверка MULTIPLE_CHOICE

- Правильные варианты: все `AnswerOption` с `isCorrect = true`.
- Выбранные и правильные id сортируются и сравниваются как строки.
- Ответ верен только при полном совпадении непустого набора.
- Частичная правильность не реализована.

### Проверка TEXT

- `referenceAnswer` хранится в модели, но фактическая проверка использует `keywords`.
- Если `keywords` не массив или пустой, ответ получает `coefficient = 0`, `isCorrect = false`, `markedForReview = true`.
- Если ключевые слова есть:
  - текст переводится в нижний регистр;
  - считается число найденных ключевых слов;
  - `coefficient = found / keywords.length`;
  - `isCorrect = coefficient >= 0.7`.
- Ручная проверка `markedForReview` дальше в найденных маршрутах не обрабатывается.

### Баллы

- Файл: `src/app/api/take/[token]/answer/route.ts`.
- `maxScore = question.weight * question.difficulty`.
- `score = coefficient * maxScore`.
- Сохраняется в `CandidateAnswer.score` и `CandidateAnswer.maxScore`.

### Пропущенные ответы

- Frontend не позволяет отправить пустой ответ: `canAnswer` в `src/app/take/[token]/page.tsx`.
- Backend отдельной логики пропущенного ответа не содержит.

### Истечение времени

- Frontend фиксирует событие `TIME_EXCEEDED` после `question.timeLimitSec`.
- Файл: `src/app/take/[token]/page.tsx`.
- API: `POST /api/take/[token]/event`.
- Истечение времени не блокирует отправку ответа и не снижает балл напрямую. Оно учитывается только как подозрительное событие в `calculateResult` через количество событий.

## 9. Контроль подозрительных действий кандидата

### Общая фиксация

- Frontend: `src/app/take/[token]/page.tsx`.
- API: `POST /api/take/[token]/event`, файл `src/app/api/take/[token]/event/route.ts`.
- Серверная функция: `recordSuspiciousEvent` в `src/lib/suspicious-events.ts`.
- БД: `SuspiciousEvent`, `AuditLog`.
- Влияние на результат: количество событий передается в `calculateResult`; если `percent >= 70` и событий больше 2, рекомендация требует дополнительной проверки. Прямого снижения баллов нет.

### Реализованные события

| Событие | Где отслеживается | Что сохраняется | Влияние |
|---|---|---|---|
| Потеря фокуса окна | `window.addEventListener("blur")` в `src/app/take/[token]/page.tsx` | `type: BLUR_WINDOW`, `questionId`, `userAgent` | Увеличивает счетчик подозрительных событий |
| Смена вкладки/скрытие документа | `document.visibilitychange` в `src/app/take/[token]/page.tsx` | `BLUR_WINDOW`, metadata `{ visibility: "hidden" }` | Увеличивает счетчик |
| Копирование | `onCopy` на `<main>` в `src/app/take/[token]/page.tsx` | `COPY_ATTEMPT` | Увеличивает счетчик |
| Вставка | `onPaste` textarea для текстового ответа в `src/app/take/[token]/page.tsx` | `PASTE_ATTEMPT` | Увеличивает счетчик |
| Превышение времени | `setTimeout` на вопрос в `src/app/take/[token]/page.tsx` | `TIME_EXCEEDED`, metadata `{ limit }` | Увеличивает счетчик, показывает toast кандидату |
| Попытка закрыть вкладку | `beforeunload` + `navigator.sendBeacon` в `src/app/take/[token]/page.tsx` | `TEST_CLOSED`, metadata `{ reason: "beforeunload" }` | API переводит сессию в `CANCELLED`, если она не `COMPLETED` |
| Повторное открытие завершенной ссылки | `GET /api/take/[token]` | `REUSE_TOKEN_ATTEMPT`, metadata `{ token }` | Увеличивает счетчик, повторное прохождение не разрешается |

### Не реализовано

- Выход курсора за пределы окна: реализация не найдена.
- Нечеловеческие движения мыши: реализация не найдена.
- Отдельное событие `TAB_CLOSE_ATTEMPT` в enum есть, но фактический клиент отправляет `TEST_CLOSED`; использование `TAB_CLOSE_ATTEMPT` не найдено.
- Порог автоматической блокировки по числу событий не найден.
- Менеджер/администратор видит события на странице `src/app/sessions/[id]/page.tsx`; кандидат видит только toast для превышения времени и стандартное предупреждение браузера при закрытии вкладки.

## 10. Подсистема анализа и обработки результатов

- Файл расчета: `src/lib/scoring.ts`.
- Функция: `calculateResult(answers, events)`.
- Где вызывается:
  - автоматически при последнем ответе: `src/app/api/take/[token]/answer/route.ts`;
  - при ручном завершении/перерасчете: `src/app/api/sessions/[id]/complete/route.ts`, `src/app/api/sessions/[id]/recalculate/route.ts`.

### Алгоритм

1. `totalScore` = сумма `CandidateAnswer.score`.
2. `maxScore` = сумма `CandidateAnswer.maxScore`.
3. `totalPercent` = `round(totalScore / maxScore * 100)`, если maxScore > 0.
4. По каждому ответу агрегируется тема:
   - score;
   - max;
   - mastery, начиная с 0.5;
   - mastery меняется на `((isCorrect ? 0.15 : -0.15) * difficulty) / 3`.
5. По каждой теме формируются `topicId`, `title`, `score`, `maxScore`, `percent`, `masteryScore`.
6. `calculatedLevel` определяется функцией `levelByPercent`:
   - < 40: `Junior-`;
   - < 60: `Junior`;
   - < 80: `Middle`;
   - иначе `Senior`.
7. `strengths` - темы с percent >= 75.
8. `weaknesses` - темы с percent < 60.
9. `recommendation` определяется функцией `recommendation(percent, suspicious)`.
10. `suspiciousEventsCount` = `events.length`.

### Отображение

- Карточка сессии: `src/app/sessions/[id]/page.tsx`.
- Список сессий с фильтром подозрительной активности: `src/components/domain/sessions-client.tsx`.
- Аналитика: `src/app/analytics/page.tsx`, API `src/app/api/analytics/route.ts`.
- Главная панель: `src/app/page.tsx`.

### Фильтры и поиск

- Кандидаты: `q`, `vacancyId`, `desiredLevel`, `status` в `src/app/api/candidates/route.ts`.
- Сессии: `q`, `status`, `testId`, `vacancyId`, `hasSuspicious` в `src/app/api/sessions/route.ts`.
- Тесты: `q`, `specialization`, `targetLevel`, `isActive` в `src/app/api/tests/route.ts`.
- Вакансии: `q`, `companyId`, `level`, `status` в `src/app/api/vacancies/route.ts`.
- Компании: `q`, `isArchived` в `src/app/api/companies/route.ts`.
- Журнал: `q`, `action`, `entityType` в `src/app/api/logs/route.ts`.

## 11. Формирование отчетов

### PDF-отчет по сессии

- Реализован.
- API: `GET /api/reports/session/[id]/pdf`.
- Файл API: `src/app/api/reports/session/[id]/pdf/route.ts`.
- Генератор: `buildSessionPdf(sessionId)` в `src/lib/reports.ts`.
- Данные:
  - кандидат;
  - вакансия и компания;
  - тест;
  - результат;
  - события подозрительной активности;
  - ответы;
  - результаты по темам.
- Формат: `application/pdf`.
- Сохранение факта генерации: создается `GeneratedReport` с `type: "PDF"`, пишется `AuditLog REPORT_GENERATED`.
- Доступ: любой авторизованный внутренний пользователь через `requireUser()`.

### CSV/XLSX отчет по сессии

- API:
  - `GET /api/reports/session/[id]/csv`, файл `src/app/api/reports/session/[id]/csv/route.ts`;
  - `GET /api/reports/session/[id]/xlsx`, файл `src/app/api/reports/session/[id]/xlsx/route.ts`.
- Генерация:
  - CSV: `toCsv` в `src/lib/export.ts`;
  - XLSX: `toXlsx` в `src/lib/export.ts`.
- Данные: кандидат, тест, тема, вопрос, сложность, ответ, правильность, баллы, итоговый процент.
- Сохранение `GeneratedReport` для CSV/XLSX не найдено.

### Экспорт аналитики

- API:
  - `GET /api/analytics/export.csv`, файл `src/app/api/analytics/export.csv/route.ts`;
  - `GET /api/analytics/export.xlsx`, файл `src/app/api/analytics/export.xlsx/route.ts`.
- Данные: кандидат, email, компания, вакансия, тест, статус сессии, процент, уровень, даты, число подозрительных событий, рекомендация.

### DOCX

- Генерация DOCX: реализация не найдена.

## 12. Поиск, фильтрация и просмотр данных

### Поиск кандидатов

- UI: `src/app/candidates/page.tsx`, `src/components/domain/entity-page.tsx`.
- API: `GET /api/candidates`.
- Параметры: `q`, `page`, `pageSize`, `vacancyId`, `desiredLevel`, `level`, `status`.
- Результат: список кандидатов с `vacancy.company` и `sessions`.

### Фильтрация по компании

- Для вакансий: `GET /api/vacancies?companyId=...`, файл `src/app/api/vacancies/route.ts`.
- Для компаний: `GET /api/companies?q=...&isArchived=...`, файл `src/app/api/companies/route.ts`.

### Фильтрация по тестам

- Тесты: `GET /api/tests?specialization=...&targetLevel=...&isActive=...`.
- Сессии по тесту: `GET /api/sessions?testId=...`.

### Фильтрация по датам

- В списках кандидатов, тестов, вакансий, компаний и сессий фильтрация по датам не найдена.
- Даты отображаются в карточках и отчетах, но API-параметров `dateFrom/dateTo` не обнаружено.

### Просмотр результатов и истории

- Карточка сессии: `src/app/sessions/[id]/page.tsx`.
- API: `GET /api/sessions/[id]`, файл `src/app/api/sessions/[id]/route.ts`.
- Карточка кандидата: `src/app/candidates/[id]/page.tsx`.
- API: `GET /api/candidates/[id]`, файл `src/app/api/candidates/[id]/route.ts`, включает `sessions` с `test`, `result`, `suspiciousEvents`.

## 13. Административные функции

### Управление пользователями

- UI: `src/app/users/page.tsx`, `src/app/users/[id]/page.tsx`.
- API: `src/app/api/users/route.ts`, `src/app/api/users/[id]/route.ts`.
- Доступ: `POST`, `PATCH`, `DELETE` только `ADMIN`; `GET /api/users` в коде создан через `listRoute(..., undefined)`, то есть требует только авторизации, не `permissions.users`.
- Создание/смена пароля: `createRoute`/`patchRoute` в `src/lib/crud.ts` при наличии `password` создает `passwordHash`.

### Управление ролями

- Роль хранится в поле `User.role`.
- Изменение роли возможно через PATCH пользователя `src/app/api/users/[id]/route.ts`.
- Отдельная сущность Role или справочник ролей не реализованы.

### Настройки системы

- Отдельная подсистема настроек не найдена.

### Резервное копирование

- Реализовано частично как mock.
- UI: `src/app/maintenance/page.tsx`, `src/components/domain/maintenance-client.tsx`.
- API: `POST /api/maintenance/backup-check`, файл `src/app/api/maintenance/backup-check/route.ts`.
- Доступ: `ADMIN`, `SUPERUSER`.
- Действие: запись `BACKUP_MOCK` в `AuditLog`.

### Просмотр логов

- UI: `src/app/logs/page.tsx`.
- API: `GET /api/logs`, файл `src/app/api/logs/route.ts`.
- Доступ: `ADMIN`, `SUPERUSER`, `RESOURCE_HEAD`.
- Фильтры: `q`, `action`, `entityType`, `page`, `pageSize`.

### Технические функции SuperUser

- Доступ к обслуживанию mock-backup и журналам подтвержден.
- Специальные технические операции кроме mock Bitrix и mock backup не найдены.

## 14. API и маршруты

### API-маршруты

| Метод | URL | Назначение | Доступ | Основные модели/функции |
|---|---|---|---|---|
| POST | `/api/auth/login` | Вход | публично | `User`, `verifyPassword`, `createToken` |
| POST | `/api/auth/logout` | Выход | публично | очистка cookie |
| GET | `/api/auth/me` | Текущий пользователь | публично | `readUser` |
| GET | `/api/candidates` | Список/поиск кандидатов | авторизован | `Candidate` |
| POST | `/api/candidates` | Создание кандидата | candidatesWrite | `Candidate`, `AuditLog` |
| GET | `/api/candidates/[id]` | Карточка кандидата | авторизован | `Candidate`, `TestSession` |
| PATCH | `/api/candidates/[id]` | Изменение кандидата | candidatesWrite | `Candidate` |
| DELETE | `/api/candidates/[id]` | Удаление кандидата с каскадом | candidatesWrite | `deleteEntity` |
| GET | `/api/companies` | Список компаний | авторизован | `Company` |
| POST | `/api/companies` | Создание компании | companiesWrite | `createRoute` |
| GET | `/api/companies/[id]` | Карточка компании | авторизован | `Company` |
| PATCH | `/api/companies/[id]` | Изменение компании | companiesWrite | `patchRoute` |
| DELETE | `/api/companies/[id]` | Удаление компании с каскадом | companiesWrite | `deleteEntity` |
| GET | `/api/vacancies` | Список вакансий | авторизован | `Vacancy` |
| POST | `/api/vacancies` | Создание вакансии | vacanciesWrite | `createRoute` |
| GET | `/api/vacancies/[id]` | Карточка вакансии | авторизован | `Vacancy` |
| PATCH | `/api/vacancies/[id]` | Изменение вакансии | vacanciesWrite | `patchRoute` |
| DELETE | `/api/vacancies/[id]` | Удаление вакансии с каскадом | vacanciesWrite | `deleteEntity` |
| GET | `/api/tests` | Список тестов | авторизован | `Test`, `Topic`, `Question` |
| POST | `/api/tests` | Создание теста | testsWrite | `createRoute` |
| GET | `/api/tests/[id]` | Карточка теста | авторизован | `Test` |
| PATCH | `/api/tests/[id]` | Изменение теста | testsWrite | `patchRoute` |
| DELETE | `/api/tests/[id]` | Удаление теста | testsWrite | `deleteEntity` |
| GET | `/api/topics` | Список тем | авторизован | `listRoute` |
| POST | `/api/topics` | Создание темы | testsWrite | `createRoute` |
| GET | `/api/topics/[id]` | Карточка темы | авторизован | `Topic` |
| PATCH | `/api/topics/[id]` | Изменение темы | testsWrite | `Topic` |
| DELETE | `/api/topics/[id]` | Удаление темы | testsWrite | `TopicResult`, `CandidateAnswer` |
| GET | `/api/questions` | Список вопросов | авторизован | `Question` |
| POST | `/api/questions` | Создание вопроса | testsWrite | `Question`, `AnswerOption` |
| GET | `/api/questions/[id]` | Карточка вопроса | авторизован | `Question` |
| PATCH | `/api/questions/[id]` | Изменение вопроса | testsWrite | transaction, `AnswerOption` |
| DELETE | `/api/questions/[id]` | Деактивация вопроса | testsWrite | `Question.isActive=false` |
| GET | `/api/sessions` | Список сессий | авторизован | `TestSession` |
| POST | `/api/sessions` | Создание ссылки | sessionsWrite | `crypto.randomBytes`, `TestSession` |
| GET | `/api/sessions/[id]` | Карточка сессии | авторизован | `TestSession` |
| PATCH | `/api/sessions/[id]` | Изменение сессии | авторизован | `TestSession` |
| POST | `/api/sessions/[id]/start` | Старт сессии менеджером/API | авторизован | `chooseNextQuestion` |
| POST | `/api/sessions/[id]/answer` | Запись ответа менеджером/API | авторизован | `evaluateAnswer`, `chooseNextQuestion` |
| POST | `/api/sessions/[id]/complete` | Завершение/расчет результата | авторизован | `calculateResult` |
| POST | `/api/sessions/[id]/recalculate` | Перерасчет | авторизован | re-export complete |
| GET | `/api/take/[token]` | Проверка ссылки кандидата | token | `TestSession`, `recordSuspiciousEvent` |
| POST | `/api/take/[token]/start` | Старт кандидатом | token | `chooseNextQuestion` |
| POST | `/api/take/[token]/answer` | Ответ кандидата | token | `evaluateAnswer`, `calculateResult` |
| POST | `/api/take/[token]/event` | Подозрительное событие | token | `recordSuspiciousEvent` |
| GET | `/api/reports/session/[id]/pdf` | PDF отчет | авторизован | `buildSessionPdf` |
| GET | `/api/reports/session/[id]/csv` | CSV отчет | авторизован | `toCsv` |
| GET | `/api/reports/session/[id]/xlsx` | XLSX отчет | авторизован | `toXlsx` |
| GET | `/api/analytics` | Аналитика | авторизован | `TestSession`, `TestResult` |
| GET | `/api/analytics/export.csv` | CSV аналитики | авторизован | `toCsv` |
| GET | `/api/analytics/export.xlsx` | XLSX аналитики | авторизован | `toXlsx` |
| POST | `/api/import/candidates` | Импорт CSV/XLSX | import | `parseImportFile`, `validateRow` |
| GET | `/api/logs` | Журнал | logs | `AuditLog` |
| POST | `/api/integrations/bitrix/check` | Mock Bitrix check | авторизован | mock response |
| POST | `/api/maintenance/backup-check` | Mock backup | `ADMIN`, `SUPERUSER` | `AuditLog BACKUP_MOCK` |
| GET | `/api/users` | Список пользователей | авторизован | `listRoute` |
| POST | `/api/users` | Создание пользователя | `ADMIN` | `hashPassword` |
| GET | `/api/users/[id]` | Карточка пользователя | авторизован | `getRoute` |
| PATCH | `/api/users/[id]` | Изменение пользователя | `ADMIN` | `hashPassword` |
| DELETE | `/api/users/[id]` | Удаление пользователя | `ADMIN` | `deleteEntity` |

### Page-маршруты

- `/` - `src/app/page.tsx`, dashboard.
- `/login` - `src/app/login/page.tsx`.
- `/logout` - `src/app/logout/page.tsx`.
- `/companies` - `src/app/companies/page.tsx`.
- `/companies/[id]` - `src/app/companies/[id]/page.tsx`.
- `/vacancies` - `src/app/vacancies/page.tsx`.
- `/vacancies/[id]` - `src/app/vacancies/[id]/page.tsx`.
- `/candidates` - `src/app/candidates/page.tsx`.
- `/candidates/[id]` - `src/app/candidates/[id]/page.tsx`.
- `/tests` - `src/app/tests/page.tsx`.
- `/tests/[id]` - `src/app/tests/[id]/page.tsx`.
- `/sessions` - `src/app/sessions/page.tsx`.
- `/sessions/[id]` - `src/app/sessions/[id]/page.tsx`.
- `/take/[token]` - `src/app/take/[token]/page.tsx`.
- `/analytics` - `src/app/analytics/page.tsx`.
- `/import` - `src/app/import/page.tsx`.
- `/logs` - `src/app/logs/page.tsx`.
- `/maintenance` - `src/app/maintenance/page.tsx`.
- `/integrations/bitrix` - `src/app/integrations/bitrix/page.tsx`.
- `/users` - `src/app/users/page.tsx`.
- `/users/[id]` - `src/app/users/[id]/page.tsx`.

Middleware-файл в исходниках не найден.

## 15. Frontend-компоненты и пользовательские сценарии

### Страница входа

- Файл: `src/app/login/page.tsx`.
- Данные: email, password.
- API: `POST /api/auth/login`.
- Состояния: `loading`, `error`, `fieldErrors`.
- Действия: валидация пустых полей, отправка логина, переход на `/`.

### Панель администратора/менеджера

- Файл: `src/app/page.tsx`.
- Данные: счетчики кандидатов, вакансий, тестов, сессий, завершенных сессий, последние результаты и логи.
- Доступ: неавторизованный пользователь перенаправляется на `/login`.

### Список кандидатов

- Файлы: `src/app/candidates/page.tsx`, `src/components/domain/entity-page.tsx`.
- API: `GET/POST /api/candidates`, `PATCH/DELETE /api/candidates/[id]`.
- Действия: поиск, фильтр по вакансии/уровню/статусу, создание, архивирование, удаление, переход в карточку.

### Карточка кандидата

- Файл: `src/app/candidates/[id]/page.tsx`.
- API/БД: `GET /api/candidates/[id]` и/или прямой Prisma-запрос на странице.
- Данные: кандидат, вакансия, компания, сессии, результаты, подозрительные события.

### Список тестов

- Файлы: `src/app/tests/page.tsx`, `src/components/domain/entity-page.tsx`.
- API: `GET/POST /api/tests`.
- Действия: поиск, фильтр по специализации/уровню/активности, создание теста, переход в редактор.

### Редактор теста

- Файлы: `src/app/tests/[id]/page.tsx`, `src/components/domain/test-editor.tsx`.
- API: `PATCH /api/tests/[id]`, `POST /api/topics`, `PATCH/DELETE /api/topics/[id]`, `POST /api/questions`, `PATCH/DELETE /api/questions/[id]`.
- Состояния: `saving`, `creatingTopic`, `editingTopicId`, `creatingQuestion`, `editingQuestionId`, `formErrors`, `toast`.
- Действия: изменение теста, создание/редактирование/удаление темы, создание/редактирование/деактивация вопроса.

### Страница прохождения теста

- Файл: `src/app/take/[token]/page.tsx`.
- API: `GET /api/take/[token]`, `POST /api/take/[token]/start`, `POST /api/take/[token]/answer`, `POST /api/take/[token]/event`.
- Состояния: загрузка, ошибка, завершено, не начато, вопрос отображен, отправка ответа.
- Действия: старт, выбор ответа, ввод текста, отправка, фиксация событий.

### Страница результата/сессии

- Файл: `src/app/sessions/[id]/page.tsx`.
- Данные: сессия, кандидат, вакансия, тест, ответы, результаты, подозрительные события.
- Действия: скачать PDF/XLSX/CSV.

### Страница отчетов

- Отдельная страница `/reports` не найдена.
- Формирование отчетов доступно из `src/app/sessions/[id]/page.tsx`.

## 16. События, состояния и переходы

- Состояние: «Пользователь не авторизован»
  - Предыдущее состояние: отсутствует cookie `adaptest_session` или JWT невалиден.
  - Условие перехода: пользователь открывает внутреннюю страницу.
  - Следующее состояние: редирект на `/login`.
  - Функции: `readUser`.
  - Файлы: `src/lib/auth.ts`, `src/app/page.tsx`.

- Состояние: «Пользователь авторизован»
  - Предыдущее состояние: форма логина отправлена.
  - Условие перехода: пользователь активен, пароль корректен.
  - Следующее состояние: доступ к dashboard.
  - Функции: `verifyPassword`, `createToken`.
  - Файлы: `src/app/api/auth/login/route.ts`, `src/lib/auth.ts`.

- Состояние: «Кандидат создан»
  - Предыдущее состояние: менеджер заполнил форму.
  - Условие перехода: данные валидны, роль входит в `permissions.candidatesWrite`.
  - Следующее состояние: кандидат доступен для выбора при создании сессии.
  - Функции: `POST /api/candidates`.
  - Файлы: `src/app/candidates/page.tsx`, `src/components/domain/entity-page.tsx`, `src/app/api/candidates/route.ts`.

- Состояние: «Ссылка создана»
  - Предыдущее состояние: выбраны кандидат, вакансия, тест и срок.
  - Условие перехода: `expiresAt` в будущем.
  - Следующее состояние: ссылка `/take/[token]` может быть открыта.
  - Функции: `crypto.randomBytes`, `prisma.testSession.create`.
  - Файлы: `src/components/domain/sessions-client.tsx`, `src/app/api/sessions/route.ts`.

- Состояние: «Ссылка открыта»
  - Предыдущее состояние: кандидат перешел по `/take/[token]`.
  - Условие перехода: токен найден, сессия не истекла и не отменена.
  - Следующее состояние: экран старта теста.
  - Функции: `GET /api/take/[token]`.
  - Файлы: `src/app/take/[token]/page.tsx`, `src/app/api/take/[token]/route.ts`.

- Состояние: «Тест начат»
  - Предыдущее состояние: кандидат нажал «Начать тест».
  - Условие перехода: сессия не завершена, не отменена, не просрочена.
  - Следующее состояние: вопрос отображен.
  - Функции: `chooseNextQuestion`.
  - Файлы: `src/app/api/take/[token]/start/route.ts`, `src/lib/adaptive-engine.ts`.

- Состояние: «Вопрос отображен»
  - Предыдущее состояние: API вернул `nextQuestion`.
  - Условие перехода: вопрос не `null`.
  - Следующее состояние: ответ может быть отправлен.
  - Функции: React state `setQuestion`.
  - Файлы: `src/app/take/[token]/page.tsx`.

- Состояние: «Ответ отправлен»
  - Предыдущее состояние: пользователь выбрал вариант или ввел текст.
  - Условие перехода: `canAnswer = true`.
  - Следующее состояние: ответ проверяется сервером.
  - Функции: `answer()`.
  - Файлы: `src/app/take/[token]/page.tsx`.

- Состояние: «Ответ сохранен»
  - Предыдущее состояние: сервер получил payload ответа.
  - Условие перехода: вопрос найден, сессия не завершена.
  - Следующее состояние: выбирается следующий вопрос или завершается тест.
  - Функции: `evaluateAnswer`, `prisma.candidateAnswer.create`, `updateMastery`.
  - Файлы: `src/app/api/take/[token]/answer/route.ts`, `src/lib/scoring.ts`, `src/lib/adaptive-engine.ts`.

- Состояние: «Подозрительное действие зафиксировано»
  - Предыдущее состояние: blur/copy/paste/time exceeded/close/reuse.
  - Условие перехода: клиент отправил событие или API обнаружил reuse.
  - Следующее состояние: событие видно в карточке сессии и учитывается в рекомендации.
  - Функции: `recordEvent`, `recordSuspiciousEvent`.
  - Файлы: `src/app/take/[token]/page.tsx`, `src/app/api/take/[token]/event/route.ts`, `src/lib/suspicious-events.ts`.

- Состояние: «Тест завершен»
  - Предыдущее состояние: `chooseNextQuestion` вернул `null`.
  - Условие перехода: достигнут лимит вопросов или нет активных незаданных вопросов.
  - Следующее состояние: результат рассчитан.
  - Функции: `calculateResult`.
  - Файлы: `src/app/api/take/[token]/answer/route.ts`, `src/lib/scoring.ts`.

- Состояние: «Результат рассчитан»
  - Предыдущее состояние: получены все ответы и события.
  - Условие перехода: `calculateResult` завершен.
  - Следующее состояние: менеджер может смотреть сессию и скачать отчет.
  - Функции: `prisma.testResult.upsert`.
  - Файлы: `src/app/api/take/[token]/answer/route.ts`, `src/app/sessions/[id]/page.tsx`.

- Состояние: «Отчет сформирован»
  - Предыдущее состояние: пользователь нажал download PDF/XLSX/CSV.
  - Условие перехода: пользователь авторизован, сессия найдена.
  - Следующее состояние: файл возвращен браузеру.
  - Функции: `buildSessionPdf`, `toCsv`, `toXlsx`.
  - Файлы: `src/app/api/reports/session/[id]/pdf/route.ts`, `src/app/api/reports/session/[id]/csv/route.ts`, `src/app/api/reports/session/[id]/xlsx/route.ts`.

## 17. Возможные блок-схемы, которые нужно построить

1. Алгоритм авторизации пользователя
   - Цель: вход внутреннего пользователя.
   - Вход: email, password.
   - Выход: JWT cookie или отказ.
   - Функции: `verifyPassword`, `createToken`, `readUser`.
   - Ветвления: пользователь найден, активен, пароль верен.
   - Файлы: `src/app/login/page.tsx`, `src/app/api/auth/login/route.ts`, `src/lib/auth.ts`.

2. Алгоритм создания кандидата
   - Цель: сохранить кандидата.
   - Вход: форма кандидата.
   - Выход: `Candidate`.
   - Ветвления: валидность формы, права пользователя.
   - Файлы: `src/app/candidates/page.tsx`, `src/components/domain/entity-page.tsx`, `src/app/api/candidates/route.ts`.

3. Алгоритм создания и настройки теста
   - Цель: создать тест, темы и вопросы.
   - Вход: данные теста, темы, вопросы.
   - Выход: `Test`, `Topic`, `Question`, `AnswerOption`.
   - Ветвления: роль `ADMIN/EXPERT`, тип вопроса, валидация вариантов.
   - Файлы: `src/app/tests/page.tsx`, `src/app/tests/[id]/page.tsx`, `src/components/domain/test-editor.tsx`, `src/app/api/tests/route.ts`, `src/app/api/topics/route.ts`, `src/app/api/questions/route.ts`.

4. Алгоритм генерации временной ссылки
   - Цель: создать `TestSession` и token.
   - Вход: `candidateId`, `vacancyId`, `testId`, `expiresAt`.
   - Выход: `/take/[token]`.
   - Ветвления: срок валиден, роль разрешена.
   - Файлы: `src/components/domain/sessions-client.tsx`, `src/app/api/sessions/route.ts`.

5. Алгоритм прохождения тестирования кандидатом
   - Цель: провести кандидата от открытия ссылки до завершения.
   - Вход: token, ответы.
   - Выход: `TestResult`.
   - Ветвления: ссылка валидна, сессия завершена/истекла, есть следующий вопрос.
   - Файлы: `src/app/take/[token]/page.tsx`, `src/app/api/take/[token]/*`.

6. Алгоритм адаптивного выбора следующего вопроса
   - Цель: выбрать следующий активный вопрос.
   - Вход: темы, вопросы, ответы, `TopicResult`.
   - Выход: `Question` или `null`.
   - Ветвления: лимит 10, обязательные темы, mastery, целевая сложность.
   - Файлы: `src/lib/adaptive-engine.ts`.

7. Алгоритм проверки ответа
   - Цель: определить правильность и балл.
   - Вход: вопрос, варианты/текст ответа.
   - Выход: `isCorrect`, `coefficient`, `score`.
   - Ветвления: `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TEXT`.
   - Файлы: `src/lib/scoring.ts`, `src/app/api/take/[token]/answer/route.ts`.

8. Алгоритм фиксации подозрительных действий
   - Цель: сохранить события в БД.
   - Вход: тип события, questionId, metadata.
   - Выход: `SuspiciousEvent`, `AuditLog`.
   - Ветвления: тип `TEST_CLOSED` переводит сессию в `CANCELLED`.
   - Файлы: `src/app/take/[token]/page.tsx`, `src/app/api/take/[token]/event/route.ts`, `src/lib/suspicious-events.ts`.

9. Алгоритм завершения тестирования и расчета результата
   - Цель: рассчитать результат после последнего вопроса.
   - Вход: ответы и события.
   - Выход: `TestResult`, `TopicResult`, статус `COMPLETED`.
   - Ветвления: наличие следующего вопроса, число подозрительных событий.
   - Файлы: `src/app/api/take/[token]/answer/route.ts`, `src/lib/scoring.ts`.

10. Алгоритм формирования отчета
   - Цель: сформировать PDF/CSV/XLSX.
   - Вход: `sessionId`.
   - Выход: файл.
   - Ветвления: формат отчета, сессия найдена, пользователь авторизован.
   - Файлы: `src/app/api/reports/session/[id]/pdf/route.ts`, `src/lib/reports.ts`, `src/lib/export.ts`.

11. Общий алгоритм работы системы
   - Цель: связать роли, создание данных, тестирование и анализ.
   - Вход: пользователи, кандидаты, тесты, сессии.
   - Выход: результаты и отчеты.
   - Ветвления: права доступа, валидность ссылки, адаптивный выбор, завершение.
   - Файлы: `src/app/**`, `src/app/api/**`, `src/lib/**`, `prisma/schema.prisma`.

## 18. Сводная таблица функций

| № | Функция/алгоритм | Назначение | Файл | Входные данные | Выходные данные | Условия ветвления | Ошибки/исключения |
|---|---|---|---|---|---|---|---|
| 1 | `hashPassword` | Хеширование пароля | `src/lib/auth.ts` | password | bcrypt hash | нет | bcrypt error |
| 2 | `verifyPassword` | Проверка пароля | `src/lib/auth.ts` | password, hash | boolean | совпал/не совпал | bcrypt error |
| 3 | `createToken` | Создание JWT | `src/lib/auth.ts` | `SessionUser` | JWT | срок 8h | jose error |
| 4 | `readUser` | Чтение пользователя из cookie | `src/lib/auth.ts` | cookie | user/null | token есть/нет, валиден/невалиден | возвращает null |
| 5 | `requireUser` | Проверка авторизации и роли | `src/lib/auth.ts` | allowed roles | user | нет login, нет роли | `401`, `403` |
| 6 | `authError` | Унификация ошибок API | `src/lib/auth.ts` | error | JSON Response | status | `500` fallback |
| 7 | `hasRole` | Проверка роли для UI | `src/lib/rbac.ts` | role, allowed | boolean | роль входит/не входит | нет |
| 8 | `listRoute` | Универсальный список | `src/lib/crud.ts` | model, query params | массив или pagination | есть `page`, есть `q` | auth/Prisma |
| 9 | `createRoute` | Универсальное создание | `src/lib/crud.ts` | model, body | item | модель user с password | auth/Prisma |
| 10 | `patchRoute` | Универсальное изменение | `src/lib/crud.ts` | id, body | item | модель user с password | auth/Prisma |
| 11 | `deleteRoute` | Универсальное удаление | `src/lib/crud.ts` | id | item | soft/null | auth/Prisma |
| 12 | `deleteEntity` | Каскадное удаление | `src/lib/delete-entity.ts` | model, id | deleted item | candidate/vacancy/company/test/user | Prisma |
| 13 | `parseImportFile` | Парсинг CSV/XLSX | `src/lib/import.ts` | File | rows | расширение `.xlsx` | parse error |
| 14 | `validateRow` | Валидация строки импорта | `src/lib/import.ts` | row, index | ok/error | обязательные поля, телефон | report error |
| 15 | `formatRussianPhone` | Нормализация телефона | `src/lib/phone.ts` | value | `+7 ...` | длина/префикс | нет |
| 16 | `isRussianPhone` | Проверка телефона | `src/lib/phone.ts` | value | boolean | regex | нет |
| 17 | `updateMastery` | Изменение mastery | `src/lib/adaptive-engine.ts` | current, correct, difficulty | number | correct true/false | ограничение 0..1 |
| 18 | `targetDifficulties` | Целевые сложности | `src/lib/adaptive-engine.ts` | mastery | массив сложностей | <0.35, <0.7, >=0.7 | нет |
| 19 | `chooseNextQuestion` | Адаптивный выбор вопроса | `src/lib/adaptive-engine.ts` | topics, answers, topicResults | question/null | лимит, темы, mastery, сложность | null при отсутствии |
| 20 | `evaluateAnswer` | Проверка ответа | `src/lib/scoring.ts` | question, payload | correctness | тип вопроса | text без keywords |
| 21 | `levelByPercent` | Расчет уровня | `src/lib/scoring.ts` | percent | level | пороги 40/60/80 | нет |
| 22 | `recommendation` | Рекомендация | `src/lib/scoring.ts` | percent, suspicious | string | percent>=70, suspicious<=2 | нет |
| 23 | `calculateResult` | Итоговый результат | `src/lib/scoring.ts` | answers, events | result object | maxScore > 0, темы | нет |
| 24 | `recordSuspiciousEvent` | Сохранение события | `src/lib/suspicious-events.ts` | sessionId, type, metadata | event | нет | Prisma |
| 25 | `buildSessionPdf` | PDF-отчет | `src/lib/reports.ts` | sessionId | Buffer | есть/нет result, events | findUniqueOrThrow |
| 26 | `toCsv` | CSV-экспорт | `src/lib/export.ts` | rows | string | rows empty | нет |
| 27 | `toXlsx` | XLSX-экспорт | `src/lib/export.ts` | rows, sheet | Buffer | rows empty | ExcelJS |
| 28 | `POST /api/auth/login` | Вход | `src/app/api/auth/login/route.ts` | email/password | cookie/user | user active/password | `401` |
| 29 | `POST /api/sessions` | Генерация ссылки | `src/app/api/sessions/route.ts` | candidateId/vacancyId/testId/expiresAt | session/takeUrl | дата валидна/будущая | `400`, `403` |
| 30 | `GET /api/take/[token]` | Проверка ссылки | `src/app/api/take/[token]/route.ts` | token | session/error | not found/completed/cancelled/expired | `404`, `409`, `410` |
| 31 | `POST /api/take/[token]/start` | Старт теста | `src/app/api/take/[token]/start/route.ts` | token | session/nextQuestion | completed/cancelled/expired | `409`, `410` |
| 32 | `POST /api/take/[token]/answer` | Ответ кандидата | `src/app/api/take/[token]/answer/route.ts` | questionId, answer | answer/next/completed | есть следующий вопрос | `409`, Prisma |
| 33 | `POST /api/take/[token]/event` | Событие кандидата | `src/app/api/take/[token]/event/route.ts` | type, questionId, metadata | event | `TEST_CLOSED` | Prisma |
| 34 | `POST /api/sessions/[id]/complete` | Ручной расчет | `src/app/api/sessions/[id]/complete/route.ts` | sessionId | result | нет | auth/Prisma |
| 35 | `buildQuestionPayload` | Подготовка вопроса | `src/components/domain/test-editor.tsx` | form | payload/errors | type, options, difficulty | form errors |
| 36 | `recordEvent` | Отправка suspicious event | `src/app/take/[token]/page.tsx` | type, metadata | fetch | debounce 2 сек | ignored fetch error |
| 37 | `answer` | Отправка ответа UI | `src/app/take/[token]/page.tsx` | state вопроса | next state | completed true/false | toast error |
| 38 | `submit` в `SessionsClient` | Создание сессии UI | `src/components/domain/sessions-client.tsx` | form | toast/list reload | валидация формы | toast error |

## 19. Недостающие или неясные элементы

- Роль `Candidate` как полноценный пользователь с логином/паролем: реализация не найдена. Кандидат проходит тест только по токену.
- Middleware Next.js для защиты страниц: реализация не найдена. Защита выполняется в API через `requireUser`, а часть страниц проверяет `readUser` или скрывает элементы по роли.
- Отдельная страница отчетов `/reports`: реализация не найдена. Отчеты скачиваются из карточки сессии.
- DOCX-отчеты: реализация не найдена.
- Фильтрация по датам в списках: реализация не найдена.
- Реальная интеграция Bitrix: реализация не найдена; есть только mock-check.
- Реальное резервное копирование: реализовано частично как mock-запись в журнал.
- Выход курсора за пределы окна: реализация не найдена.
- Нечеловеческие движения мыши: реализация не найдена.
- `TAB_CLOSE_ATTEMPT`: enum есть, но фактическая отправка этого типа не найдена.
- Автоматическое снижение балла за подозрительные события: реализация не найдена; события влияют только на текст рекомендации.
- Частично правильные ответы для `MULTIPLE_CHOICE`: реализация не найдена; требуется полное совпадение.
- Ручная проверка текстовых ответов, помеченных `markedForReview`: реализация не найдена.
- Использование `Question.referenceAnswer` при проверке текстовых ответов: реализовано частично; поле хранится и показывается в редакторе/отчете, но проверка выполняется по `keywords`.
- `TestSession.tempPasswordHash`: поле есть в модели, фактическое использование не найдено.
- Генерация `GeneratedReport` для CSV/XLSX: реализация не найдена; запись создается только для PDF.
- Заявленное архивирование кандидата в старой документации отличается от текущего API: `src/app/api/candidates/[id]/route.ts` вызывает физическое каскадное удаление через `deleteEntity`, а UI также имеет отдельное архивирование через PATCH статуса.
