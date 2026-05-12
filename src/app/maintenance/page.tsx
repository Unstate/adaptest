import { AppShell } from "@/components/layout/app-shell";
import { MaintenanceClient } from "@/components/domain/maintenance-client";
import { readUser } from "@/lib/auth";
import { hasRole } from "@/lib/rbac";

export default async function MaintenancePage() {
  const user = await readUser();
  const canUseMaintenance = hasRole(user?.role, ["ADMIN", "SUPERUSER"]);

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Обслуживание</h1>
        {canUseMaintenance ? (
          <MaintenanceClient />
        ) : (
          <div className="card p-4 text-sm text-slate-600">
            Недостаточно прав для выполнения действия.
          </div>
        )}
      </div>
    </AppShell>
  );
}
