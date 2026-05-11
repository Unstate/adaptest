| Пункт           | Где проверять                               | Данные                 | Ожидаемый результат                 |
| --------------- | ------------------------------------------- | ---------------------- | ----------------------------------- |
| Авторизация     | /login                                      | manager@adaptest.local | Вход на dashboard                   |
| Токен кандидата | /take/demo-open-token                       | seed                   | Открывается тест                    |
| RBAC            | /users под manager                          | seed                   | 403 API, меню ограничено            |
| Импорт          | /import                                     | CSV шаблон             | Создаются company/vacancy/candidate |
| CRUD            | /candidates, /companies, /vacancies, /tests | seed                   | Создание и список                   |
| Сессия          | /sessions                                   | ID из таблиц           | Генерируется /take/token            |
| Адаптивность    | /sessions/[id]                              | пройденный тест        | Видна история сложностей и mastery  |
| События         | кандидатский экран                          | blur/copy/paste        | Записи SuspiciousEvent              |
| Отчеты          | /sessions/[id]                              | completed session      | PDF/XLSX/CSV скачиваются            |
| Журнал          | /logs                                       | любые действия         | AuditLog отображается               |
