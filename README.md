# АдапТест

Система адаптивного тестирования технических навыков кандидатов для отдела ресурсного обеспечения ООО «СВКэтс».

## Стек

Next.js App Router, TypeScript, Tailwind CSS, Prisma ORM, PostgreSQL, bcrypt, JWT cookie, PDFKit, ExcelJS, PapaParse/XLSX.

## Требования

Node.js 20+, Docker, npm.

## Запуск

```bash
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Адрес: http://localhost:3000

## Учетные записи

Все пароли: `password123`.

- admin@adaptest.local
- superuser@adaptest.local
- head@adaptest.local
- manager@adaptest.local
- junior@adaptest.local
- resource-admin@adaptest.local
- expert@adaptest.local

## Основной сценарий

1. Войдите как `manager@adaptest.local`.
2. Откройте «Кандидаты», создайте или выберите кандидата.
3. Откройте «Сессии», создайте тестовую сессию по ID кандидата, вакансии и теста.
4. Скопируйте ссылку `/take/[token]` и откройте ее как кандидат.
5. Пройдите вопросы. Система фиксирует ответы, время и подозрительные события.
6. Откройте страницу сессии, проверьте историю адаптивности, результат и события.
7. Скачайте PDF, XLSX или CSV.
8. Откройте «Журнал» и проверьте audit-события.

## Проверки

```bash
npm run lint
npm run typecheck
```

## LLM-документация

Файлы для дальнейшей работы находятся в `/docs`.
 
## Дополнительно для демонстрации

- `/tests/[id]`: ADMIN и EXPERT могут редактировать темы, удалять неиспользуемые темы и деактивировать вопросы.
- `/candidates`, `/vacancies`, `/tests`, `/sessions`, `/logs`: доступны выпадающие фильтры, параметры сохраняются в URL.
- `/users/[id]`: ADMIN может редактировать пользователя и задать новый пароль.
- `/maintenance`: ADMIN и SUPERUSER могут выполнить mock-проверку резервного копирования. Результат фиксируется в журнале событий.

Команды полной проверки:

```bash
npm run typecheck
npm run lint
npm run build
```
