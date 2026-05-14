export const roleLabel: Record<string, string> = {
  ADMIN: "Администратор",
  SUPERUSER: "Технический администратор",
  RESOURCE_HEAD: "Начальник отдела",
  RESOURCE_MANAGER: "Менеджер ресурсов",
  JUNIOR_MANAGER: "Младший менеджер",
  RESOURCE_ADMIN: "Администратор ресурсного обеспечения",
  EXPERT: "Технический эксперт",
  CANDIDATE: "Кандидат",
};

export const statusLabel: Record<string, string> = {
  OPEN: "Открыта",
  PAUSED: "На паузе",
  CLOSED: "Закрыта",
  ARCHIVED: "В архиве",
  NEW: "Новый",
  IN_PROGRESS: "В работе",
  TEST_ASSIGNED: "Тест назначен",
  TEST_COMPLETED: "Тест завершен",
  REJECTED: "Отклонен",
  HIRED: "Принят",
  CREATED: "Создана",
  COMPLETED: "Завершена",
  EXPIRED: "Просрочена",
  CANCELLED: "Отменена",
};

export const auditActionLabel: Record<string, string> = {
  LOGIN: "Вход пользователя",
  LOGIN_FAILED: "Неуспешный вход",
  CREATE: "Создание записи",
  UPDATE: "Обновление записи",
  DELETE: "Удаление или архивирование",
  IMPORT: "Импорт данных",
  EXPORT: "Экспорт данных",
  REPORT_GENERATED: "Формирование отчета",
  ACCESS_DENIED: "Запрещенный доступ",
  TEST_STARTED: "Начало тестирования",
  TEST_COMPLETED: "Завершение тестирования",
  SUSPICIOUS_EVENT: "Подозрительная активность",
  BACKUP_MOCK: "Проверка резервного копирования",
};

export const suspiciousEventLabel: Record<string, string> = {
  BLUR_WINDOW: "Потеря фокуса окна",
  COPY_ATTEMPT: "Попытка копирования",
  PASTE_ATTEMPT: "Попытка вставки",
  TIME_EXCEEDED: "Превышение времени ответа",
  TAB_CLOSE_ATTEMPT: "Попытка закрытия вкладки",
  TEST_CLOSED: "Закрыл тест",
  REUSE_TOKEN_ATTEMPT: "Повторное использование ссылки",
};

export const questionTypeLabel: Record<string, string> = {
  SINGLE_CHOICE: "Один вариант",
  MULTIPLE_CHOICE: "Несколько вариантов",
  TEXT: "Текстовый ответ",
};

export const fieldLabel: Record<string, string> = {
  fullName: "ФИО",
  email: "Email",
  phone: "Телефон",
  role: "Роль",
  isActive: "Активен",
  name: "Название",
  inn: "ИНН",
  contactPerson: "Контактное лицо",
  comment: "Комментарий",
  title: "Название",
  specialization: "Специализация",
  level: "Уровень",
  desiredLevel: "Желаемый уровень",
  targetLevel: "Целевой уровень",
  status: "Статус",
  isArchived: "В архиве",
  isActiveTest: "Активен",
  "company.name": "Компания",
  "vacancy.title": "Вакансия",
};

export function labelValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "Да" : "Нет";
  const text = String(value);
  return (
    roleLabel[text] ??
    statusLabel[text] ??
    auditActionLabel[text] ??
    suspiciousEventLabel[text] ??
    questionTypeLabel[text] ??
    text
  );
}
