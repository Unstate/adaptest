import Link from "next/link";
import { LogOut } from "lucide-react";
import { readUser } from "@/lib/auth";
import { hasRole, permissions } from "@/lib/rbac";
import { roleLabel } from "@/lib/labels";
import { SidebarNav } from "./sidebar-nav";

const baseNav = [
  ["/", "Панель"],
  ["/companies", "Компании"],
  ["/vacancies", "Вакансии"],
  ["/candidates", "Кандидаты"],
  ["/sessions", "Сессии"],
  ["/tests", "Тесты"],
  ["/analytics", "Аналитика"],
  ["/import", "Импорт"],
  ["/logs", "Журнал"],
  ["/maintenance", "Обслуживание"],
  ["/integrations/bitrix", "Bitrix"],
] as const;

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await readUser();
  const items = baseNav.filter(
    ([href]) =>
      (href !== "/logs" || hasRole(user?.role, permissions.logs)) &&
      (href !== "/import" || hasRole(user?.role, permissions.import)) &&
      (href !== "/maintenance" ||
        hasRole(user?.role, ["ADMIN", "SUPERUSER"])),
  );

  const navItems =
    user?.role === "ADMIN"
      ? ([["/users", "Пользователи"], ...items] as const)
      : items;

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-white p-4 md:block">
        <Link
          className="mb-6 block rounded-md text-xl font-semibold hover:text-blue-700"
          href="/"
        >
          АдапТест
        </Link>
        <SidebarNav items={navItems} />
        <form
          action="/api/auth/logout"
          method="post"
          className="absolute bottom-4"
        >
          <button className="btn secondary" type="submit">
            <LogOut size={16} />
            Выйти
          </button>
        </form>
      </aside>
      <main className="md:pl-64">
        <header className="border-b bg-white px-6 py-3 text-sm text-slate-600">
          {user?.fullName ?? "Гость"} ·{" "}
          {user?.role ? roleLabel[user.role] : "без роли"}
        </header>
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
