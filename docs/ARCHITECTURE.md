# Architecture

Next.js App Router содержит страницы и API routes. Prisma работает с PostgreSQL. Кандидатский поток идет через `/take/[token]`: проверка токена, старт, один вопрос за раз, сохранение ответа, адаптивный выбор, завершение и расчет. Отчеты генерируются API routes через PDFKit/ExcelJS.
